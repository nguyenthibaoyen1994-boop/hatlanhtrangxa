export interface ReviewNotificationTriggerInput {
  orderId: string;
  customerName: string;
  customerEmail?: string;
  fcmToken?: string;
  customerPhone?: string;
  productId?: string;
  productNames: string;
  forceResend?: boolean;
}

export interface ReviewNotificationTriggerResult {
  ok: boolean;
  reviewLink: string;
  pushSent: boolean;
  emailSent: boolean;
  deduplicated?: boolean;
  channelsNotConfigured?: boolean;
  error?: string;
}

/**
 * Tạo đường dẫn tương đối an toàn để mở trực tiếp hộp thoại đánh giá sản phẩm từ Email / Push Notification.
 */
export function buildOrderReviewActionUrl(params: {
  orderCode: string;
  productId?: string;
  customerPhone?: string;
}): string {
  const qs = new URLSearchParams();
  if (params.orderCode) qs.set('reviewOrder', params.orderCode);
  if (params.productId) qs.set('reviewProduct', params.productId);
  if (params.customerPhone) qs.set('reviewPhone', params.customerPhone);
  const query = qs.toString();
  return query ? `/?${query}` : '/';
}

/**
 * Gọi API máy chủ `/api/notifications/review-request` để gửi Firebase Push + Gmail mời đánh giá.
 * Tự động hạ cấp an toàn (trả về reviewLink) nếu mở từ file HTML offline không có server Node.js.
 */
export async function triggerRealTimeReviewRequest(
  input: ReviewNotificationTriggerInput
): Promise<ReviewNotificationTriggerResult> {
  const actionUrl = buildOrderReviewActionUrl({
    orderCode: input.orderId,
    productId: input.productId,
    customerPhone: input.customerPhone,
  });

  const origin =
    typeof window !== 'undefined' && /^https?:$/i.test(window.location.protocol)
      ? window.location.origin
      : '';
  const fallbackReviewLink = origin ? `${origin}${actionUrl}` : actionUrl;

  if (!origin) {
    return {
      ok: true,
      reviewLink: fallbackReviewLink,
      pushSent: false,
      emailSent: false,
      channelsNotConfigured: true,
    };
  }

  try {
    const resp = await fetch('/api/notifications/review-request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        user: {
          full_name: input.customerName || 'Quý khách',
          email: input.customerEmail || undefined,
          fcm_token: input.fcmToken || undefined,
        },
        orderId: input.orderId,
        productNames: input.productNames || 'Nông sản sạch Hạt Lành Tràng Xá',
        actionUrl,
        forceResend: Boolean(input.forceResend),
      }),
    });

    if (!resp.ok) {
      return {
        ok: false,
        reviewLink: fallbackReviewLink,
        pushSent: false,
        emailSent: false,
        error: `HTTP ${resp.status}`,
      };
    }

    const data = (await resp.json()) as {
      ok?: boolean;
      reviewLink?: string;
      deduplicated?: boolean;
      channels?: {
        push?: { sent?: boolean; status?: string };
        email?: { sent?: boolean; status?: string };
      };
    };

    const pushSent = Boolean(data.channels?.push?.sent);
    const emailSent = Boolean(data.channels?.email?.sent);
    const channelsNotConfigured =
      data.channels?.push?.status === 'not_configured' ||
      data.channels?.email?.status === 'not_configured';

    return {
      ok: Boolean(data.ok),
      reviewLink: data.reviewLink || fallbackReviewLink,
      pushSent,
      emailSent,
      deduplicated: data.deduplicated,
      channelsNotConfigured,
    };
  } catch {
    return {
      ok: true,
      reviewLink: fallbackReviewLink,
      pushSent: false,
      emailSent: false,
      channelsNotConfigured: true,
    };
  }
}

/**
 * Đọc tham số deep-link từ Email / Push Notification (?reviewOrder=...&reviewProduct=...&reviewPhone=...)
 */
export function readReviewDeepLinkFromUrl(): {
  reviewOrder: string;
  reviewProduct: string;
  reviewPhone: string;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const reviewOrder = (params.get('reviewOrder') || '').trim();
    const reviewProduct = (params.get('reviewProduct') || '').trim();
    const reviewPhone = (params.get('reviewPhone') || '').trim();
    if (!reviewOrder && !reviewProduct) return null;
    return { reviewOrder, reviewProduct, reviewPhone };
  } catch {
    return null;
  }
}
