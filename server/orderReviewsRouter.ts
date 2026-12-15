import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import express, { type Request, type Response } from 'express';
import {
  DEFAULT_SUPABASE_ANON_KEY,
  DEFAULT_SUPABASE_URL,
  normalizeSupabaseProjectUrl,
} from '../src/services/supabaseClient.js';
import {
  extractOrderLineItems,
  toOrderLifecycleState,
} from '../src/utils/inventoryOrderEngine.js';
import {
  computeProductReviewSummary,
  mergeProductReviews,
  type ProductReview,
} from '../src/utils/productReviewsEngine.js';

export interface OrderReviewItemDTO {
  product_id: string;
  quantity: number;
  is_reviewed: boolean;
  name: string;
  image_url: string;
  existing_review?: {
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
}

const SITE_CONTENT_TABLE = 'site_content';
const SITE_CONTENT_ROW_ID = 'main_config';

const reviewIpRateMap = new Map<string, { count: number; resetAt: number }>();

function isReviewRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = reviewIpRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    reviewIpRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 25;
}

function normalizeDigits(raw: unknown): string {
  return String(raw || '').replace(/[^0-9]/g, '');
}

function normalizeNameForMatch(raw: unknown): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function phonesMatch(a: unknown, b: unknown): boolean {
  const da = normalizeDigits(a);
  const db = normalizeDigits(b);
  if (da.length < 8 || db.length < 8) return false;
  return da === db || da.endsWith(db) || db.endsWith(da);
}

function isTrustedOrigin(req: Request): boolean {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const origin = String(req.headers.origin || '').trim();
  if (!origin) {
    return String(req.headers['x-requested-with'] || '').toLowerCase() === 'xmlhttprequest';
  }
  try {
    const parsedOrigin = new URL(origin);
    if (host && parsedOrigin.host.toLowerCase() === host) return true;
    const appUrl = String(process.env.APP_URL || '').trim();
    if (appUrl && /^https?:\/\//i.test(appUrl)) {
      const parsedApp = new URL(appUrl);
      if (parsedOrigin.host.toLowerCase() === parsedApp.host.toLowerCase()) return true;
    }
    return false;
  } catch {
    return false;
  }
}

let cachedServerSupabase: SupabaseClient | null = null;

function getServerSupabaseClient(): SupabaseClient {
  if (cachedServerSupabase) return cachedServerSupabase;
  const url = normalizeSupabaseProjectUrl(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL
  );
  const key = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      DEFAULT_SUPABASE_ANON_KEY
  ).trim();
  cachedServerSupabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedServerSupabase;
}

interface ResolvedOrderContext {
  orderId: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  status: string;
  items: Array<{ productId?: string; productName: string; quantity: number }>;
}

async function loadSiteContentRow(supabase: SupabaseClient): Promise<Record<string, unknown>> {
  try {
    const { data, error } = await supabase
      .from(SITE_CONTENT_TABLE)
      .select('content_data')
      .eq('id', SITE_CONTENT_ROW_ID)
      .maybeSingle();
    if (!error && data && data.content_data && typeof data.content_data === 'object') {
      return data.content_data as Record<string, unknown>;
    }
  } catch {
    // ignore
  }
  return {};
}

async function resolveOrderForReview(
  supabase: SupabaseClient,
  orderIdentifier: string,
  siteContent: Record<string, unknown>
): Promise<ResolvedOrderContext | null> {
  const cleanId = String(orderIdentifier || '').trim();
  if (!cleanId) return null;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanId);
  let matchedRow: Record<string, unknown> | null = null;

  // 1. Tra cứu trong bảng project_orders (có đầy đủ order_code & items)
  try {
    const query = supabase.from('project_orders').select('*').limit(1);
    const { data, error } = isUuid
      ? await query.eq('id', cleanId)
      : await query.eq('order_code', cleanId);
    if (!error && Array.isArray(data) && data[0]) {
      matchedRow = data[0] as Record<string, unknown>;
    }
  } catch {
    // ignore if table absent
  }

  // 2. Fallback sang bảng orders
  if (!matchedRow) {
    try {
      const { data, error } = isUuid
        ? await supabase.from('orders').select('*').eq('id', cleanId).limit(1)
        : await supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(120);
      if (!error && Array.isArray(data)) {
        const hit = isUuid
          ? data[0]
          : data.find(
              (r) =>
                String((r as Record<string, unknown>).order_code || '').toUpperCase() ===
                  cleanId.toUpperCase() ||
                String((r as Record<string, unknown>).id || '').toUpperCase() ===
                  cleanId.toUpperCase()
            );
        if (hit) matchedRow = hit as Record<string, unknown>;
      }
    } catch {
      // ignore
    }
  }

  if (!matchedRow) return null;

  const orderId = String(matchedRow.id || cleanId);
  const orderCode = String(
    matchedRow.order_code || matchedRow.orderCode || orderId.slice(-8).toUpperCase()
  );

  // Áp dụng trạng thái mới nhất từ site_content.orderStatuses nếu Admin đã cập nhật
  const orderStatuses =
    siteContent.orderStatuses && typeof siteContent.orderStatuses === 'object'
      ? (siteContent.orderStatuses as Record<string, { status?: string; deleted?: boolean }>)
      : {};
  const mut = orderStatuses[orderId] || orderStatuses[orderCode];
  if (mut?.deleted) return null;

  const effectiveStatus = String(mut?.status || matchedRow.status || 'pending');
  const rawItems = extractOrderLineItems({
    items: matchedRow.items as Array<Record<string, unknown>> | undefined,
    items_summary: String(matchedRow.items_summary ?? matchedRow.itemsSummary ?? ''),
  });
  const items = rawItems.map((item) => ({
    productId: item.productId,
    productName: String(item.productName || '').trim(),
    quantity: item.quantity,
  }));

  return {
    orderId,
    orderCode,
    customerName: String(
      matchedRow.customer_name || matchedRow.customerName || 'Khách hàng Hạt Lành'
    ).trim(),
    customerPhone: String(
      matchedRow.customer_phone || matchedRow.customerPhone || matchedRow.phone || ''
    ).trim(),
    status: effectiveStatus,
    items,
  };
}

async function loadExistingReviewsForOrder(
  supabase: SupabaseClient,
  orderId: string,
  orderCode: string,
  siteContent: Record<string, unknown>
): Promise<ProductReview[]> {
  const fromSite = Array.isArray(siteContent.productReviews)
    ? (siteContent.productReviews as ProductReview[])
    : [];
  let fromTable: ProductReview[] = [];

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);
    const { data, error } = isUuid
      ? await supabase.from('product_reviews').select('*').eq('order_uuid', orderId)
      : await supabase.from('product_reviews').select('*').eq('order_code', orderCode);
    if (!error && Array.isArray(data)) {
      fromTable = data.map((row) => ({
        id: String(row.review_uuid || row.id),
        productId: String(row.product_code || row.product_id || ''),
        orderId: row.order_uuid ? String(row.order_uuid) : undefined,
        orderCode: row.order_code ? String(row.order_code) : undefined,
        customerName: String(row.customer_name || ''),
        customerPhone: row.customer_phone ? String(row.customer_phone) : undefined,
        purchasedQuantity: Math.max(1, Math.round(Number(row.purchased_quantity) || 1)),
        rating: Math.min(5, Math.max(1, Math.round(Number(row.rating) || 5))),
        comment: String(row.comment || ''),
        createdAt: String(row.created_at || new Date().toISOString()),
        verifiedPurchase: Boolean(row.verified_purchase ?? true),
      }));
    }
  } catch {
    // table optional
  }

  return mergeProductReviews(fromSite, fromTable).filter(
    (r) =>
      (r.orderId && r.orderId === orderId) ||
      (r.orderCode && orderCode && r.orderCode.toUpperCase() === orderCode.toUpperCase())
  );
}

export function createOrderReviewsRouter(): express.Router {
  const router = express.Router();

  // API 1: Lấy danh sách sản phẩm trong đơn hàng COMPLETED để hiển thị form đánh giá từng món
  router.get('/api/orders/:orderId/review-items', async (req: Request, res: Response) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (isReviewRateLimited(clientIp)) {
      res.status(429).json({
        success: false,
        message: 'Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau 1 phút.',
      });
      return;
    }

    const orderIdParam = String(req.params.orderId || '').trim();
    const callerPhone = String(
      req.headers['x-customer-phone'] || req.query.phone || ''
    ).trim();

    if (!orderIdParam || orderIdParam.length > 80) {
      res.status(400).json({ success: false, message: 'Mã đơn hàng không hợp lệ.' });
      return;
    }
    if (normalizeDigits(callerPhone).length < 8) {
      res.status(401).json({
        success: false,
        message: 'Vui lòng cung cấp số điện thoại đặt hàng để xác thực chủ đơn.',
      });
      return;
    }

    try {
      const supabase = getServerSupabaseClient();
      const siteContent = await loadSiteContentRow(supabase);
      const orderCtx = await resolveOrderForReview(supabase, orderIdParam, siteContent);

      if (!orderCtx) {
        res.status(404).json({
          success: false,
          message: 'Không tìm thấy đơn hàng tương ứng trên hệ thống.',
        });
        return;
      }

      if (!phonesMatch(orderCtx.customerPhone, callerPhone)) {
        res.status(403).json({
          success: false,
          message: 'Số điện thoại không khớp với người đặt đơn hàng này.',
        });
        return;
      }

      if (toOrderLifecycleState(orderCtx.status) !== 'COMPLETED') {
        res.status(400).json({
          success: false,
          message: 'Chỉ có thể đánh giá các đơn hàng đã giao thành công (Đã hoàn thành).',
        });
        return;
      }

      const catalogProducts = Array.isArray(siteContent.products)
        ? (siteContent.products as Array<Record<string, unknown>>)
        : [];
      const existingReviews = await loadExistingReviewsForOrder(
        supabase,
        orderCtx.orderId,
        orderCtx.orderCode,
        siteContent
      );

      // Gộp các sản phẩm trong đơn kèm tên, ảnh và trạng thái is_reviewed
      const itemsMap = new Map<string, OrderReviewItemDTO>();
      for (const line of orderCtx.items) {
        const matchedProd = catalogProducts.find((p) => {
          const pid = String(p.id || '').trim();
          const pNorm = normalizeNameForMatch(p.name);
          const lNorm = normalizeNameForMatch(line.productName);
          return (
            (line.productId && pid === line.productId) ||
            (pNorm && lNorm && (pNorm === lNorm || pNorm.includes(lNorm) || lNorm.includes(pNorm)))
          );
        });

        const resolvedPid = String(
          matchedProd?.id || line.productId || normalizeNameForMatch(line.productName)
        );
        if (!resolvedPid) continue;

        const existingRev = existingReviews.find((r) => r.productId === resolvedPid) || null;
        const prev = itemsMap.get(resolvedPid);
        if (prev) {
          prev.quantity += Math.max(1, line.quantity);
        } else {
          itemsMap.set(resolvedPid, {
            product_id: resolvedPid,
            quantity: Math.max(1, line.quantity),
            is_reviewed: Boolean(existingRev),
            name: String(matchedProd?.name || line.productName),
            image_url: String(matchedProd?.imageUrl || ''),
            existing_review: existingRev
              ? {
                  rating: existingRev.rating,
                  comment: existingRev.comment,
                  createdAt: existingRev.createdAt,
                }
              : null,
          });
        }
      }

      res.json({
        success: true,
        orderId: orderCtx.orderId,
        orderCode: orderCtx.orderCode,
        customerName: orderCtx.customerName,
        items: Array.from(itemsMap.values()),
      });
    } catch (err) {
      console.error('Lỗi GET /api/orders/:orderId/review-items:', err);
      res.status(500).json({
        success: false,
        message: 'Không thể tải danh sách sản phẩm cần đánh giá lúc này.',
      });
    }
  });

  // API 2: Nhận dữ liệu đánh giá sao & góp ý cho từng sản phẩm trong đơn hàng COMPLETED
  router.post('/api/reviews', async (req: Request, res: Response) => {
    if (!isTrustedOrigin(req)) {
      res.status(403).json({
        success: false,
        message: 'Yêu cầu không hợp lệ (sai nguồn gốc truy cập).',
      });
      return;
    }

    const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (isReviewRateLimited(clientIp)) {
      res.status(429).json({
        success: false,
        message: 'Gửi quá nhiều đánh giá trong 1 phút. Vui lòng thử lại sau.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const orderIdParam = String(body.orderId || '').trim();
    const productIdParam = String(body.productId || '').trim();
    const callerPhone = String(
      req.headers['x-customer-phone'] || body.customerPhone || ''
    ).trim();
    const ratingNum = Math.round(Number(body.rating));
    const commentText = String(body.comment || '').trim();

    if (!orderIdParam || orderIdParam.length > 80) {
      res.status(400).json({ success: false, message: 'Thiếu mã đơn hàng hợp lệ.' });
      return;
    }
    if (!productIdParam || productIdParam.length > 120) {
      res.status(400).json({ success: false, message: 'Thiếu mã sản phẩm cần đánh giá.' });
      return;
    }
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({
        success: false,
        message: 'Điểm đánh giá phải từ 1 đến 5 sao.',
      });
      return;
    }
    if (commentText.length < 4 || commentText.length > 1000) {
      res.status(400).json({
        success: false,
        message: 'Nội dung góp ý cần từ 4 đến 1000 ký tự.',
      });
      return;
    }
    if (normalizeDigits(callerPhone).length < 8) {
      res.status(401).json({
        success: false,
        message: 'Vui lòng xác thực bằng số điện thoại đặt hàng.',
      });
      return;
    }

    try {
      const supabase = getServerSupabaseClient();
      const siteContent = await loadSiteContentRow(supabase);
      const orderCtx = await resolveOrderForReview(supabase, orderIdParam, siteContent);

      if (!orderCtx) {
        res.status(404).json({
          success: false,
          message: 'Không tìm thấy đơn hàng để gửi đánh giá.',
        });
        return;
      }

      if (!phonesMatch(orderCtx.customerPhone, callerPhone)) {
        res.status(403).json({
          success: false,
          message: 'Số điện thoại xác thực không khớp với đơn hàng này.',
        });
        return;
      }

      if (toOrderLifecycleState(orderCtx.status) !== 'COMPLETED') {
        res.status(400).json({
          success: false,
          message: 'Đơn hàng chưa hoàn thành nên chưa thể gửi đánh giá.',
        });
        return;
      }

      const catalogProducts = Array.isArray(siteContent.products)
        ? (siteContent.products as Array<Record<string, unknown>>)
        : [];
      const targetProd = catalogProducts.find((p) => String(p.id || '') === productIdParam);
      const targetNormName = normalizeNameForMatch(targetProd?.name || '');

      // Tính đúng purchased_quantity từ chi tiết đơn hàng trên server (chống giả mạo)
      let purchasedQty = 0;
      for (const line of orderCtx.items) {
        const lineNorm = normalizeNameForMatch(line.productName);
        const matches =
          (line.productId && line.productId === productIdParam) ||
          (targetNormName &&
            lineNorm &&
            (lineNorm === targetNormName ||
              lineNorm.includes(targetNormName) ||
              targetNormName.includes(lineNorm)));
        if (matches) {
          purchasedQty += Math.max(1, Math.round(Number(line.quantity) || 1));
        }
      }

      if (purchasedQty <= 0) {
        res.status(400).json({
          success: false,
          message: 'Sản phẩm này không nằm trong đơn hàng của bạn.',
        });
        return;
      }

      // Chống đánh giá 2 lần cùng (orderId, productId)
      const existingForOrder = await loadExistingReviewsForOrder(
        supabase,
        orderCtx.orderId,
        orderCtx.orderCode,
        siteContent
      );
      if (existingForOrder.some((r) => r.productId === productIdParam)) {
        res.status(400).json({
          success: false,
          message: 'Sản phẩm này trong đơn hàng đã được đánh giá rồi!',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const newReview: ProductReview = {
        id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId: productIdParam,
        orderId: orderCtx.orderId,
        orderCode: orderCtx.orderCode,
        customerName: orderCtx.customerName,
        customerPhone: orderCtx.customerPhone,
        purchasedQuantity: purchasedQty,
        rating: ratingNum,
        comment: commentText,
        createdAt: nowIso,
        verifiedPurchase: true,
      };

      // 1. Lưu vào bảng/RPC product_reviews nếu đã triển khai SQL schema
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        orderCtx.orderId
      );
      try {
        const { error: rpcErr } = await supabase.rpc('submit_verified_product_review', {
          p_product_code: productIdParam,
          p_customer_name: newReview.customerName,
          p_rating: ratingNum,
          p_comment: commentText,
          p_purchased_quantity: purchasedQty,
          p_order_uuid: isUuid ? orderCtx.orderId : null,
          p_order_code: orderCtx.orderCode,
          p_customer_phone: orderCtx.customerPhone || null,
          p_verified_purchase: true,
        });
        if (rpcErr && rpcErr.code === '23505') {
          res.status(400).json({
            success: false,
            message: 'Sản phẩm này trong đơn hàng đã được đánh giá rồi!',
          });
          return;
        }
      } catch {
        // Fallback sang site_content bên dưới
      }

      // 2. Đồng bộ bền vững vào site_content (productReviews + cập nhật average_rating của sản phẩm)
      const currentReviews = Array.isArray(siteContent.productReviews)
        ? (siteContent.productReviews as ProductReview[])
        : [];
      const nextReviews = mergeProductReviews([newReview], currentReviews);
      const summary = computeProductReviewSummary(nextReviews, productIdParam);

      const nextProducts = catalogProducts.map((p) =>
        String(p.id || '') === productIdParam ? { ...p, rating: summary.averageRating } : p
      );

      await supabase.from(SITE_CONTENT_TABLE).upsert(
        {
          id: SITE_CONTENT_ROW_ID,
          content_data: {
            ...siteContent,
            productReviews: nextReviews,
            products: nextProducts.length > 0 ? nextProducts : siteContent.products,
            updatedAt: nowIso,
          },
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      );

      res.json({
        success: true,
        review: newReview,
        totalReviews: summary.totalReviews,
        averageRating: summary.averageRating,
        message: 'Cảm ơn bạn đã gửi đánh giá! Điểm sao sản phẩm đã được cập nhật.',
      });
    } catch (err) {
      console.error('Lỗi POST /api/reviews:', err);
      res.status(500).json({
        success: false,
        message: 'Không thể lưu đánh giá lúc này. Vui lòng thử lại sau.',
      });
    }
  });

  return router;
}
