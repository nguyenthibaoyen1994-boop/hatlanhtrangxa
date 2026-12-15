import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import nodemailer, { type Transporter } from 'nodemailer';

export interface ReviewNotificationUser {
  full_name: string;
  email?: string;
  fcm_token?: string;
}

export interface ReviewRequestPayload {
  user: ReviewNotificationUser;
  orderId: string | number;
  productNames: string;
  actionUrl: string;
}

export interface ChannelResult {
  attempted: boolean;
  sent: boolean;
  status: 'sent' | 'not_configured' | 'missing_recipient' | 'failed';
  message?: string;
}

export interface ReviewNotificationResult {
  ok: boolean;
  orderId: string;
  reviewLink: string;
  channels: {
    push: ChannelResult;
    email: ChannelResult;
  };
}

let firebaseInitAttempted = false;
let firebaseReady = false;
let cachedTransporter: Transporter | null = null;

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderControls(raw: string): string {
  return String(raw || '').replace(/[\r\n]+/g, ' ').trim();
}

export function sanitizeRelativeActionUrl(actionUrl: string): string {
  const cleaned = String(actionUrl || '').trim();
  // Chỉ cho phép đường dẫn tương đối bắt đầu bằng "/" (không cho phép "//", "http:", "javascript:", "data:")
  if (!cleaned.startsWith('/') || cleaned.startsWith('//') || /[\r\n]/.test(cleaned)) {
    return '/';
  }
  return cleaned.slice(0, 500);
}

export function resolveBaseAppUrl(requestOrigin?: string): string {
  const envUrl = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl) && !/MY_APP_URL/i.test(envUrl)) {
    return envUrl;
  }
  const fallback = String(requestOrigin || '').trim().replace(/\/+$/, '');
  if (fallback && /^https?:\/\//i.test(fallback)) {
    return fallback;
  }
  return 'http://localhost:3000';
}

function ensureFirebaseAdminInitialized(): boolean {
  if (getApps().length > 0) {
    firebaseReady = true;
    return true;
  }
  if (firebaseInitAttempted) {
    return firebaseReady;
  }
  firebaseInitAttempted = true;

  const rawJson = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  const hasAdcPath = Boolean(String(process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim());

  if (!rawJson && !hasAdcPath) {
    firebaseReady = false;
    return false;
  }

  try {
    if (rawJson) {
      const parsed = JSON.parse(rawJson) as ServiceAccount;
      initializeApp({
        credential: cert(parsed),
      });
    } else {
      initializeApp({
        credential: applicationDefault(),
      });
    }
    firebaseReady = true;
    return true;
  } catch (err) {
    console.error(
      'Không thể khởi tạo Firebase Admin:',
      err instanceof Error ? err.message : 'Lỗi cấu hình'
    );
    firebaseReady = false;
    return false;
  }
}

function getMailTransporter(): Transporter | null {
  const smtpUser = String(process.env.SMTP_USER || '').trim();
  const smtpPass = String(process.env.SMTP_PASS || '').trim();
  if (!smtpUser || !smtpPass) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  }
  return cachedTransporter;
}

export function getNotificationChannelsStatus(): {
  pushConfigured: boolean;
  emailConfigured: boolean;
} {
  const pushConfigured = Boolean(
    getApps().length > 0 ||
      String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim() ||
      String(process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim()
  );
  const emailConfigured = Boolean(
    String(process.env.SMTP_USER || '').trim() && String(process.env.SMTP_PASS || '').trim()
  );
  return { pushConfigured, emailConfigured };
}

export async function sendRealTimeReviewRequest(
  payload: ReviewRequestPayload,
  requestOrigin?: string
): Promise<ReviewNotificationResult> {
  const safeOrderId = stripHeaderControls(String(payload.orderId || '')).slice(0, 80);
  const safeCustomerName = stripHeaderControls(
    String(payload.user?.full_name || 'Quý khách')
  ).slice(0, 120);
  const safeProductNames = stripHeaderControls(
    String(payload.productNames || 'sản phẩm Hạt Lành Tràng Xá')
  ).slice(0, 300);
  const safeActionUrl = sanitizeRelativeActionUrl(payload.actionUrl);
  const baseUrl = resolveBaseAppUrl(requestOrigin);
  const fullReviewLink = `${baseUrl}${safeActionUrl}`;

  const title = `Đơn hàng #${safeOrderId} đã giao thành công!`;
  const body = `Bạn hài lòng với ${safeProductNames} chứ? Hãy đánh giá sao và gửi góp ý ngay nhé!`;

  const pushResult: ChannelResult = {
    attempted: false,
    sent: false,
    status: 'missing_recipient',
  };
  const emailResult: ChannelResult = {
    attempted: false,
    sent: false,
    status: 'missing_recipient',
  };

  // KÊNH 1: Gửi Push Notification về điện thoại (Nếu khách có cài App & lưu fcm_token)
  const fcmToken = stripHeaderControls(String(payload.user?.fcm_token || '')).slice(0, 512);
  if (fcmToken) {
    if (!ensureFirebaseAdminInitialized()) {
      pushResult.status = 'not_configured';
      pushResult.message = 'Chưa cấu hình FIREBASE_SERVICE_ACCOUNT_JSON trên máy chủ.';
    } else {
      pushResult.attempted = true;
      try {
        await getMessaging().send({
          token: fcmToken,
          notification: { title, body },
          data: {
            orderId: safeOrderId,
            url: safeActionUrl,
          },
        });
        pushResult.sent = true;
        pushResult.status = 'sent';
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi gửi Firebase Push';
        console.error('Lỗi gửi Firebase Push:', msg);
        pushResult.status = 'failed';
        pushResult.message = msg;
      }
    }
  }

  // KÊNH 2: Gửi Email mời đánh giá kèm nút bấm trực tiếp
  const recipientEmail = stripHeaderControls(String(payload.user?.email || '')).slice(0, 254);
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipientEmail);
  if (recipientEmail && isValidEmail) {
    const transporter = getMailTransporter();
    if (!transporter) {
      emailResult.status = 'not_configured';
      emailResult.message = 'Chưa cấu hình SMTP_USER / SMTP_PASS trên máy chủ.';
    } else {
      emailResult.attempted = true;
      const fromName = stripHeaderControls(
        String(process.env.SMTP_FROM_NAME || 'Hạt Lành Tràng Xá — Gieo Giá Trị Vàng')
      );
      const fromEmail = stripHeaderControls(String(process.env.SMTP_USER || ''));
      const htmlCustomer = escapeHtml(safeCustomerName);
      const htmlOrderId = escapeHtml(safeOrderId);
      const htmlProducts = escapeHtml(safeProductNames);
      const htmlLink = escapeHtml(fullReviewLink);

      try {
        await transporter.sendMail({
          from: `"${fromName}" <${fromEmail}>`,
          to: recipientEmail,
          subject: title,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #d1fae5; border-radius: 14px; background: #fffdf7; color: #14532d;">
              <h2 style="color: #14532d; margin-top: 0;">Cảm ơn ${htmlCustomer} đã ủng hộ Hạt Lành Tràng Xá!</h2>
              <p style="line-height: 1.6; color: #374151;">Đơn hàng <strong>#${htmlOrderId}</strong> gồm: <em>${htmlProducts}</em> đã được giao thành công.</p>
              <p style="line-height: 1.6; color: #374151;">Ý kiến của bạn giúp dự án nông sản sạch Trường THCS Tràng Xá - Phân hiệu Đông Bo phục vụ tốt hơn mỗi ngày. Hãy dành 1 phút đánh giá sao và gửi góp ý nhé:</p>
              <div style="text-align: center; margin: 28px 0;">
                <a href="${htmlLink}" style="background-color: #16a34a; color: #ffffff; padding: 12px 26px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">
                  Đánh giá sản phẩm ngay
                </a>
              </div>
              <p style="font-size: 12px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 12px;">
                Hạt Lành Tràng Xá — Gieo Giá Trị Vàng · Trường THCS Tràng Xá - Phân hiệu Đông Bo, Thái Nguyên
              </p>
            </div>
          `,
        });
        emailResult.sent = true;
        emailResult.status = 'sent';
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi gửi Email';
        console.error('Lỗi gửi Email:', msg);
        emailResult.status = 'failed';
        emailResult.message = msg;
      }
    }
  }

  return {
    ok: true,
    orderId: safeOrderId,
    reviewLink: fullReviewLink,
    channels: {
      push: pushResult,
      email: emailResult,
    },
  };
}
