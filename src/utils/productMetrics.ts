import { Product } from '../types';

/**
 * Chuẩn hóa điểm đánh giá sao về thang [1.0, 5.0] với chính xác 1 chữ số thập phân.
 * Mặc định 5.0 nếu sản phẩm chưa được Admin thiết lập đánh giá.
 */
export function normalizeProductRating(raw?: unknown): number {
  if (raw === undefined || raw === null || raw === '') return 5.0;
  const parsed = Number(String(raw).replace(',', '.').trim());
  if (!Number.isFinite(parsed)) return 5.0;
  const clamped = Math.min(5, Math.max(1, parsed));
  return Math.round(clamped * 10) / 10;
}

export function formatProductRating(raw?: unknown): string {
  return normalizeProductRating(raw).toFixed(1);
}

/**
 * Đọc số lượng sản phẩm đã bán thực tế (hỗ trợ cả soldCount và sold_count từ Supabase).
 * Không bao giờ tạo số ngẫu nhiên.
 */
export function getProductSoldCount(
  product?: Pick<Product, 'soldCount' | 'sold_count'> | null
): number {
  if (!product) return 0;
  const raw = product.soldCount !== undefined ? product.soldCount : product.sold_count;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed);
}

/**
 * Suy ra đơn vị hiển thị ngắn gọn từ quy cách đóng gói (hũ, gói, túi, chai, hộp, combo...).
 */
export function getProductUnitLabel(packaging?: string): string {
  const s = String(packaging || '').toLowerCase();
  if (/hũ|\bhu\b/.test(s)) return 'hũ';
  if (/gói|\bgoi\b/.test(s)) return 'gói';
  if (/túi|\btui\b/.test(s)) return 'túi';
  if (/chai/.test(s)) return 'chai';
  if (/hộp|\bhop\b/.test(s)) return 'hộp';
  if (/combo|\bset\b/.test(s)) return 'combo';
  return 'sản phẩm';
}
