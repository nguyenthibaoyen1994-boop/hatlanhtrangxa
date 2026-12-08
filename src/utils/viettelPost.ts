export const VIETTEL_POST_CREATE_URL = 'https://viettelpost.vn/tao-don-le';
export const VIETTEL_POST_TRACK_URL = 'https://viettelpost.com.vn/tra-cuu-hanh-trinh-don/';
export const VIETTEL_POST_HOTLINE = '19008095';
export const VIETTEL_POST_CARRIER = 'Viettel Post';

export interface ViettelPostOrderSummaryInput {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  itemsSummary: string;
  totalAmount: number;
}

export function formatViettelPostClipboard({
  customerName,
  customerPhone,
  customerAddress,
  itemsSummary,
  totalAmount,
}: ViettelPostOrderSummaryInput): string {
  const formattedCod = new Intl.NumberFormat('vi-VN').format(
    Math.round(Number(totalAmount) || 0)
  );
  const safeItems = (itemsSummary || '').trim() || 'Sản phẩm nông sản sạch';
  return [
    `Người nhận: ${customerName.trim()} - ${customerPhone.trim()}`,
    `Địa chỉ: ${customerAddress.trim() || 'Nhận tại quầy'}`,
    `Hàng hóa: ${safeItems} (Hạt Lành Tràng Xá)`,
    `Thu hộ (COD): ${formattedCod}đ`,
  ].join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export type CanonicalOrderStatus =
  | 'Chờ xác nhận'
  | 'Đang giao hàng'
  | 'Đã hoàn thành'
  | 'Đã hủy';

/**
 * Chuẩn hóa mọi chuỗi trạng thái (tiếng Anh từ Supabase hoặc tiếng Việt) về 4 trạng thái chuẩn.
 */
export function canonicalizeRealtimeStatus(rawStatus: unknown): CanonicalOrderStatus {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (
    s === 'đang giao hàng' ||
    s === 'shipping' ||
    s === 'đang giao' ||
    s.includes('giao hàng')
  ) {
    return 'Đang giao hàng';
  }
  if (
    s === 'đã hoàn thành' ||
    s === 'đã giao / đã nhận' ||
    s === 'đã giao' ||
    s === 'delivered' ||
    s === 'completed' ||
    s === 'hoàn thành' ||
    s.includes('hoàn thành') ||
    s.includes('đã nhận')
  ) {
    return 'Đã hoàn thành';
  }
  if (
    s === 'đã hủy' ||
    s === 'cancelled' ||
    s === 'canceled' ||
    s === 'hủy đơn' ||
    s.includes('hủy')
  ) {
    return 'Đã hủy';
  }
  return 'Chờ xác nhận';
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function generateOrderUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Đảm bảo mọi mã ID gửi lên cột orders.id (kiểu uuid) của Supabase luôn là UUID hợp lệ
export function toValidOrderUuid(rawId: string): string {
  const trimmed = String(rawId || '').trim();
  if (UUID_REGEX.test(trimmed)) return trimmed.toLowerCase();
  if (!trimmed) return generateOrderUuid();

  // Chuyển chuỗi ID cũ (vd: ord-...) sang UUID tất định để Admin & Khách luôn khớp cùng 1 dòng
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ (ch + i), 2246822519);
    h4 = Math.imul(h4 ^ (ch * 31), 3266489917);
  }
  const hex = [h1, h2, h3, h4]
    .map((n) => (n >>> 0).toString(16).padStart(8, '0'))
    .join('');
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

