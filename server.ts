import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createOrderReviewsRouter } from './server/orderReviewsRouter.js';
import {
  getNotificationChannelsStatus,
  sanitizeRelativeActionUrl,
  sendRealTimeReviewRequest,
} from './server/reviewNotificationService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

// Chống spam theo IP và theo từng mã đơn hàng (chỉ lưu trong bộ nhớ máy chủ)
const ipRateWindow = new Map<string, { count: number; resetAt: number }>();
const recentOrderDispatches = new Map<string, number>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateWindow.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRateWindow.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 15;
}

function isTrustedSameOrigin(req: Request): boolean {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const origin = String(req.headers.origin || '').trim();
  if (!origin) {
    // Cho phép gọi trực tiếp cùng máy chủ nếu có X-Requested-With
    return String(req.headers['x-requested-with'] || '').toLowerCase() === 'xmlhttprequest';
  }
  try {
    const parsedOrigin = new URL(origin);
    if (host && parsedOrigin.host.toLowerCase() === host) {
      return true;
    }
    const appUrl = String(process.env.APP_URL || '').trim();
    if (appUrl && /^https?:\/\//i.test(appUrl)) {
      const parsedApp = new URL(appUrl);
      if (parsedOrigin.host.toLowerCase() === parsedApp.host.toLowerCase()) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));
  app.use(createOrderReviewsRouter());

  // Kiểm tra trạng thái cấu hình kênh thông báo (chỉ trả boolean, không lộ bí mật)
  app.get('/api/notifications/status', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      ...getNotificationChannelsStatus(),
    });
  });

  // API gửi thông báo mời đánh giá theo thời gian thực (Firebase Push + Gmail SMTP)
  app.post('/api/notifications/review-request', async (req: Request, res: Response) => {
    if (!isTrustedSameOrigin(req)) {
      res.status(403).json({
        ok: false,
        error: 'Yêu cầu không hợp lệ (sai nguồn gốc truy cập).',
      });
      return;
    }

    const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Gửi quá nhiều yêu cầu trong 1 phút. Vui lòng thử lại sau.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const userObj = body.user && typeof body.user === 'object' ? body.user : {};
    const orderId = String(body.orderId || '').trim();
    const productNames = String(body.productNames || '').trim();
    const actionUrl = sanitizeRelativeActionUrl(String(body.actionUrl || '/'));

    if (!orderId || orderId.length > 80) {
      res.status(400).json({ ok: false, error: 'Thiếu hoặc sai định dạng mã đơn hàng.' });
      return;
    }

    const email = typeof userObj.email === 'string' ? userObj.email.trim() : '';
    const fcmToken = typeof userObj.fcm_token === 'string' ? userObj.fcm_token.trim() : '';
    const fullName =
      typeof userObj.full_name === 'string' && userObj.full_name.trim()
        ? userObj.full_name.trim()
        : 'Quý khách';

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Địa chỉ email khách hàng không hợp lệ.' });
      return;
    }

    // Chống gửi lặp lại cho cùng 1 đơn hàng trong vòng 2 phút (trừ khi forceResend = true)
    const now = Date.now();
    const lastSentAt = recentOrderDispatches.get(orderId) || 0;
    const forceResend = body.forceResend === true;
    if (!forceResend && now - lastSentAt < 120_000) {
      res.json({
        ok: true,
        deduplicated: true,
        orderId,
        message: 'Thông báo mời đánh giá cho đơn hàng này vừa được gửi trước đó.',
      });
      return;
    }

    const reqProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim();
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`)
      .split(',')[0]
      .trim();
    const requestOrigin = `${reqProto}://${reqHost}`;

    try {
      const result = await sendRealTimeReviewRequest(
        {
          user: {
            full_name: fullName,
            email: email || undefined,
            fcm_token: fcmToken || undefined,
          },
          orderId,
          productNames: productNames || 'Nông sản sạch Hạt Lành Tràng Xá',
          actionUrl,
        },
        requestOrigin
      );
      if (result.channels.push.sent || result.channels.email.sent) {
        recentOrderDispatches.set(orderId, now);
      }
      res.json(result);
    } catch (err) {
      console.error('Lỗi xử lý /api/notifications/review-request:', err);
      res.status(500).json({
        ok: false,
        error: 'Không thể xử lý yêu cầu gửi thông báo lúc này.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hạt Lành Tràng Xá server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
