import { Product, ProductionBatch } from '../types';

export const SUA_HAT_HSD_TEXT = '2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh)';
export const SUA_HAT_STORAGE_TEXT =
  'Bảo quản trong ngăn mát tủ lạnh (2–5°C), sử dụng tốt nhất trong 2 - 3 ngày, không để nhiệt độ phòng quá lâu.';
export const SUA_HAT_USAGE_TEXT =
  'Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: 2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh).';

export interface NutMilkMatchable {
  id?: string;
  sku?: string;
  code?: string;
  category?: string;
  name?: string;
  productName?: string;
  productId?: string;
  latestBatchCode?: string;
  batchCode?: string;
}

export function isSuaHatTarget(item?: NutMilkMatchable | null): boolean {
  if (!item) return false;
  const sku = String(item.sku || item.code || '').trim().toUpperCase();
  const batch = String(item.latestBatchCode || item.batchCode || '').trim().toUpperCase();
  const name = String(item.name || item.productName || '');
  return (
    sku === 'HL-3221' ||
    batch === 'TX-SH-051226' ||
    /^TX-SH-/i.test(batch) ||
    item.category === 'sua-hat' ||
    item.id === 'sp-5' ||
    item.productId === 'sp-5' ||
    /sữa\s*hạt|sua\s*hat/i.test(name)
  );
}

export function cleanNutMilkText(text?: string): string {
  if (!text) return '';
  return text
    .replace(/,\s*,+/g, ', ')
    .replace(/\s+,/g, ',')
    .replace(/,\s{2,}/g, ', ')
    .trim();
}

export function normalizeSuaHatProduct(product: Product): Product {
  if (!product || !isSuaHatTarget(product)) return product;

  const cleanedIngredients = cleanNutMilkText(product.ingredients);
  const cleanedDescription = cleanNutMilkText(product.description);
  let nextUsage = cleanNutMilkText(product.usageGuide);

  if (
    !nextUsage ||
    /6\s*tháng/i.test(nextUsage) ||
    /3\s*[–-]\s*4\s*ngày/i.test(nextUsage) ||
    /2\s*[–-]\s*3\s*ngày\s+trong\s+ngăn\s+mát/i.test(nextUsage)
  ) {
    if (/6\s*tháng/i.test(nextUsage) && !/lắc đều/i.test(nextUsage)) {
      nextUsage = nextUsage.replace(
        /6\s*tháng[^.;,]*/gi,
        SUA_HAT_HSD_TEXT
      );
    } else {
      nextUsage = SUA_HAT_USAGE_TEXT;
    }
  }

  const nextProduct: Product = {
    ...product,
    ingredients: cleanedIngredients,
    description: cleanedDescription,
    usageGuide: nextUsage,
  };

  // Nếu dữ liệu cũ từ localStorage/Supabase có kèm trường expiryDate/hsd chứa "6 tháng" -> cập nhật đè
  const rawRecord = nextProduct as unknown as Record<string, unknown>;
  if (typeof rawRecord.expiryDate === 'string' && rawRecord.expiryDate !== SUA_HAT_HSD_TEXT) {
    rawRecord.expiryDate = SUA_HAT_HSD_TEXT;
  }
  if (typeof rawRecord.hsd === 'string' && rawRecord.hsd !== SUA_HAT_HSD_TEXT) {
    rawRecord.hsd = SUA_HAT_HSD_TEXT;
  }

  return nextProduct;
}

export function normalizeSuaHatBatch(batch: ProductionBatch): ProductionBatch {
  if (!batch || !isSuaHatTarget(batch)) return batch;

  const cleanedOrigin = cleanNutMilkText(batch.originNote);
  let nextExpiry = batch.expiryDate;

  if (batch.roastedDate && batch.expiryDate) {
    const startMs = Date.parse(batch.roastedDate + 'T00:00:00');
    const endMs = Date.parse(batch.expiryDate + 'T00:00:00');
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && (endMs - startMs) / 86400000 > 3) {
      const d = new Date(startMs);
      d.setDate(d.getDate() + 3);
      nextExpiry = d.toISOString().slice(0, 10);
    }
  }

  return {
    ...batch,
    originNote: cleanedOrigin,
    expiryDate: nextExpiry,
  };
}
