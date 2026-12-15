import type { SupabaseClient } from '@supabase/supabase-js';
import { extractOrderLineItems, toOrderLifecycleState } from './inventoryOrderEngine';
import { normalizeProductRating } from './productMetrics';

export const PRODUCT_REVIEWS_LS_KEY = 'hltx_product_reviews_v1';

export interface ProductReview {
  id: string;
  productId: string;
  orderId?: string;
  orderCode?: string;
  customerName: string;
  customerPhone?: string;
  purchasedQuantity: number;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
  verifiedPurchase: boolean;
}

export interface ProductReviewSummary {
  totalReviews: number;
  averageRating: number;
  hasReviews: boolean;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface VerifiedPurchaseMatch {
  orderId: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  purchasedQuantity: number;
  status: string;
}

function normalizeText(value: unknown): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizePhone(value: unknown): string {
  return String(value || '').replace(/[\s.\-()+]+/g, '').trim();
}

export function normalizeReviewRating(raw: unknown): number {
  const num = Math.round(Number(raw) || 5);
  return Math.min(5, Math.max(1, num));
}

export function normalizeProductReview(raw: Record<string, unknown>): ProductReview | null {
  if (!raw || typeof raw !== 'object') return null;
  const productId = String(raw.productId || raw.product_code || raw.product_id || '').trim();
  const customerName = String(raw.customerName || raw.customer_name || '').trim();
  if (!productId || !customerName) return null;

  const id = String(
    raw.id ||
      raw.review_uuid ||
      `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  ).trim();
  const rating = normalizeReviewRating(raw.rating);
  const purchasedQuantity = Math.max(
    1,
    Math.round(Number(raw.purchasedQuantity ?? raw.purchased_quantity ?? 1) || 1)
  );
  const comment = String(raw.comment || '').trim();
  const createdAt = String(raw.createdAt || raw.created_at || new Date().toISOString());
  const orderId = raw.orderId || raw.order_uuid ? String(raw.orderId || raw.order_uuid) : undefined;
  const orderCode = raw.orderCode || raw.order_code ? String(raw.orderCode || raw.order_code) : undefined;
  const customerPhone =
    raw.customerPhone || raw.customer_phone
      ? String(raw.customerPhone || raw.customer_phone)
      : undefined;
  const verifiedPurchase =
    raw.verifiedPurchase !== undefined
      ? Boolean(raw.verifiedPurchase)
      : raw.verified_purchase !== undefined
        ? Boolean(raw.verified_purchase)
        : true;

  return {
    id,
    productId,
    orderId,
    orderCode,
    customerName,
    customerPhone,
    purchasedQuantity,
    rating,
    comment,
    createdAt,
    verifiedPurchase,
  };
}

/**
 * Truy vấn 1 (SQL tương đương):
 * SELECT COUNT(*) AS total_reviews, ROUND(AVG(rating), 1) AS average_rating
 * FROM product_reviews WHERE product_id = ?
 */
export function computeProductReviewSummary(
  reviews: ProductReview[],
  productId: string,
  fallbackRating?: unknown
): ProductReviewSummary {
  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const target = String(productId || '').trim();
  const matching = (Array.isArray(reviews) ? reviews : []).filter(
    (r) => r && String(r.productId || '').trim() === target
  );

  let sum = 0;
  for (const rev of matching) {
    const star = normalizeReviewRating(rev.rating) as 1 | 2 | 3 | 4 | 5;
    breakdown[star] = (breakdown[star] || 0) + 1;
    sum += star;
  }

  const totalReviews = matching.length;
  const averageRating =
    totalReviews > 0
      ? Math.round((sum / totalReviews) * 10) / 10
      : normalizeProductRating(fallbackRating);

  return {
    totalReviews,
    averageRating,
    hasReviews: totalReviews > 0,
    breakdown,
  };
}

/**
 * Truy vấn 2 (SQL tương đương):
 * SELECT pr.rating, pr.comment, pr.created_at, u.full_name AS customer_name, oi.quantity AS purchased_quantity
 * FROM product_reviews pr
 * JOIN users u ... JOIN order_items oi ...
 * WHERE pr.product_id = ?
 * ORDER BY pr.created_at DESC
 */
export function getProductReviewsDetail(
  reviews: ProductReview[],
  productId: string
): ProductReview[] {
  const target = String(productId || '').trim();
  return (Array.isArray(reviews) ? reviews : [])
    .filter((r) => r && String(r.productId || '').trim() === target)
    .sort((a, b) => {
      const tb = new Date(b.createdAt || 0).getTime() || 0;
      const ta = new Date(a.createdAt || 0).getTime() || 0;
      return tb - ta;
    });
}

/**
 * Xác thực khách hàng thực sự đã đặt mua sản phẩm từ danh sách đơn hàng (JOIN orders + order_items)
 * để lấy chính xác tên khách hàng và số lượng đã mua (purchased_quantity).
 */
export function findVerifiedOrderForProduct(
  orders: Array<Record<string, unknown>>,
  productId: string,
  productName: string,
  phoneOrOrderCode: string
): VerifiedPurchaseMatch | null {
  const rawQuery = String(phoneOrOrderCode || '').trim();
  if (!rawQuery) return null;

  const cleanPhone = normalizePhone(rawQuery);
  const upperCode = rawQuery.toUpperCase();
  const targetPid = String(productId || '').trim();
  const targetNormName = normalizeText(productName);

  const candidates = (Array.isArray(orders) ? orders : [])
    .filter((o) => {
      if (!o || typeof o !== 'object') return false;
      if (toOrderLifecycleState(o.status) === 'CANCELLED') return false;
      const ordPhone = normalizePhone(o.customer_phone ?? o.customerPhone ?? o.phone);
      const ordCode = String(o.order_code ?? o.orderCode ?? '').trim().toUpperCase();
      const phoneMatch =
        cleanPhone.length >= 8 &&
        ordPhone.length >= 8 &&
        (ordPhone === cleanPhone || ordPhone.endsWith(cleanPhone) || cleanPhone.endsWith(ordPhone));
      const codeMatch = Boolean(ordCode && (ordCode === upperCode || ordCode.includes(upperCode)));
      return phoneMatch || codeMatch;
    })
    .sort((a, b) => {
      const tb = new Date(String(b.created_at ?? b.createdAt ?? 0)).getTime() || 0;
      const ta = new Date(String(a.created_at ?? a.createdAt ?? 0)).getTime() || 0;
      return tb - ta;
    });

  for (const ord of candidates) {
    const lineItems = extractOrderLineItems({
      items: ord.items as Array<Record<string, unknown>> | undefined,
      items_summary: String(ord.items_summary ?? ord.itemsSummary ?? ''),
    });
    let qtySum = 0;
    for (const item of lineItems) {
      const itemPid = String(item.productId || '').trim();
      const itemNormName = normalizeText(item.productName);
      const matched =
        (itemPid && itemPid === targetPid) ||
        (itemNormName &&
          targetNormName &&
          (itemNormName === targetNormName ||
            itemNormName.includes(targetNormName) ||
            targetNormName.includes(itemNormName)));
      if (matched) {
        qtySum += Math.max(1, Math.round(Number(item.quantity) || 1));
      }
    }

    if (qtySum > 0) {
      return {
        orderId: String(ord.id || ''),
        orderCode: String(ord.order_code ?? ord.orderCode ?? String(ord.id || '').slice(-8).toUpperCase()),
        customerName: String(ord.customer_name ?? ord.customerName ?? 'Khách hàng Hạt Lành').trim(),
        customerPhone: String(ord.customer_phone ?? ord.customerPhone ?? ord.phone ?? '').trim(),
        purchasedQuantity: qtySum,
        status: String(ord.status || ''),
      };
    }
  }

  return null;
}

export function readProductReviewsLocal(): ProductReview[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRODUCT_REVIEWS_LS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeProductReview(item as Record<string, unknown>))
      .filter((r): r is ProductReview => Boolean(r));
  } catch {
    return [];
  }
}

export function saveProductReviewsLocal(reviews: ProductReview[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRODUCT_REVIEWS_LS_KEY, JSON.stringify(reviews));
  } catch {
    // ignore storage quota errors
  }
}

export function mergeProductReviews(...lists: Array<ProductReview[] | undefined>): ProductReview[] {
  const byKey = new Map<string, ProductReview>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const item = normalizeProductReview(raw as unknown as Record<string, unknown>);
      if (!item) continue;
      const dedupKey = item.orderId ? `${item.orderId}::${item.productId}` : item.id;
      const existing = byKey.get(dedupKey);
      if (!existing || new Date(item.createdAt).getTime() >= new Date(existing.createdAt).getTime()) {
        byKey.set(dedupKey, item);
      }
    }
  }
  return Array.from(byKey.values()).sort(
    (a, b) => (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
  );
}

export async function fetchProductReviewsFromSupabase(
  supabase: SupabaseClient | null
): Promise<ProductReview[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .select(
        'id, review_uuid, product_code, order_uuid, order_code, customer_name, customer_phone, purchased_quantity, rating, comment, verified_purchase, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(400);

    if (error || !Array.isArray(data)) return [];
    return data
      .map((row) =>
        normalizeProductReview({
          id: row.review_uuid || String(row.id),
          productId: row.product_code,
          orderId: row.order_uuid || undefined,
          orderCode: row.order_code || undefined,
          customerName: row.customer_name,
          customerPhone: row.customer_phone || undefined,
          purchasedQuantity: row.purchased_quantity,
          rating: row.rating,
          comment: row.comment,
          verifiedPurchase: row.verified_purchase,
          createdAt: row.created_at,
        })
      )
      .filter((r): r is ProductReview => Boolean(r));
  } catch {
    return [];
  }
}

export async function submitProductReviewToSupabase(
  supabase: SupabaseClient | null,
  review: ProductReview
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  if (!supabase) return { ok: false, skipped: true };

  // 1. Ưu tiên gọi RPC submit_verified_product_review nếu đã cài SQL schema
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      String(review.orderId || '')
    );
    const { error } = await supabase.rpc('submit_verified_product_review', {
      p_product_code: review.productId,
      p_customer_name: review.customerName,
      p_rating: normalizeReviewRating(review.rating),
      p_comment: review.comment,
      p_purchased_quantity: Math.max(1, Math.round(review.purchasedQuantity || 1)),
      p_order_uuid: isUuid ? review.orderId : null,
      p_order_code: review.orderCode || null,
      p_customer_phone: review.customerPhone || null,
      p_verified_purchase: review.verifiedPurchase,
    });
    if (!error) return { ok: true };

    const msg = String(error.message || '');
    if (error.code === '23505' || /duplicate key|unique constraint/i.test(msg)) {
      return {
        ok: false,
        error: 'Đơn hàng này đã gửi đánh giá cho sản phẩm này rồi!',
      };
    }

    // Fallback sang insert trực tiếp nếu chưa tạo RPC nhưng đã có bảng product_reviews
    const { error: insertErr } = await supabase.from('product_reviews').insert([
      {
        product_code: review.productId,
        order_uuid: isUuid ? review.orderId : null,
        order_code: review.orderCode || null,
        customer_name: review.customerName,
        customer_phone: review.customerPhone || null,
        purchased_quantity: Math.max(1, Math.round(review.purchasedQuantity || 1)),
        rating: normalizeReviewRating(review.rating),
        comment: review.comment,
        verified_purchase: review.verifiedPurchase,
      },
    ]);
    if (!insertErr) return { ok: true };
    if (insertErr.code === '23505') {
      return {
        ok: false,
        error: 'Đơn hàng này đã gửi đánh giá cho sản phẩm này rồi!',
      };
    }
    return { ok: false, skipped: true };
  } catch {
    return { ok: false, skipped: true };
  }
}

export async function deleteProductReviewFromSupabase(
  supabase: SupabaseClient | null,
  reviewId: string
): Promise<void> {
  if (!supabase || !reviewId) return;
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reviewId);
    if (isUuid) {
      await supabase.from('product_reviews').delete().eq('review_uuid', reviewId);
    } else if (/^\d+$/.test(reviewId)) {
      await supabase.from('product_reviews').delete().eq('id', Number(reviewId));
    }
  } catch {
    // ignore if table not created yet
  }
}

export function formatReviewDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
