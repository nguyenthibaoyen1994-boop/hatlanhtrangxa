import { Product, ProductionBatch } from '../types';

export const SUA_HAT_HSD_TEXT = '2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh)';
export const SUA_HAT_STORAGE_TEXT =
  'Bảo quản trong ngăn mát tủ lạnh (2–5°C), sử dụng tốt nhất trong 2 - 3 ngày, không để nhiệt độ phòng quá lâu.';
export const SUA_HAT_USAGE_TEXT =
  'Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: 2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh).';

export const KEO_LAC_INGREDIENTS_TEXT =
  'Lạc đỏ Tràng Xá, đường mía tự nhiên, không chất bảo quản.';
export const KEO_LAC_DESCRIPTION_TEXT =
  'Giòn rụm không dính răng, vị ngọt thanh tự nhiên từ đường mía hòa quyện cùng lạc đỏ Tràng Xá rang chín tới. Hũ 500g đầy ắp hạt lạc đỏ chắc mẩy, thơm bùi chuẩn vị thưởng trà Thái Nguyên, không chất bảo quản.';
export const KEO_LAC_ORIGIN_TEXT = 'Vùng lạc đỏ Tràng Xá, tỉnh Thái Nguyên.';
export const KEO_LAC_MFG_ISO = '2026-12-25';
export const KEO_LAC_EXPIRY_ISO = '2027-06-25';
export const KEO_LAC_MFG_VN = '25/12/2026';
export const KEO_LAC_HSD_TEXT = '25/06/2027 (6 tháng kể từ ngày sản xuất)';

export const MUOI_VUNG_PRICE = 50000;
export const MUOI_VUNG_INGREDIENTS_TEXT =
  'Lạc đỏ Tràng Xá, vừng đen, muối hạt, không chất bảo quản.';
export const MUOI_VUNG_DESCRIPTION_TEXT =
  'Rang thủ công từng mẻ nhỏ trên chảo gang lửa liu riu từ lạc đỏ Tràng Xá, vừng đen và muối hạt tinh khiết rang giòn. Giữ trọn vị bùi béo tự nhiên, không chất bảo quản — hũ 500g tiện lợi cho cả gia đình ăn cùng cơm nóng, xôi sáng hay rau củ luộc.';
export const MUOI_VUNG_USAGE_TEXT =
  'Dùng trực tiếp với cơm nóng, xôi, cháo hoặc trộn rau củ. Đậy kín nắp sau khi dùng, bảo quản nơi khô ráo thoáng mát. Hạn sử dụng: 6 tháng kể từ ngày sản xuất.';
export const MUOI_VUNG_MFG_ISO = '2026-12-24';
export const MUOI_VUNG_EXPIRY_ISO = '2027-06-24';
export const MUOI_VUNG_MFG_VN = '24/12/2026';
export const MUOI_VUNG_HSD_TEXT = '24/06/2027 (6 tháng kể từ ngày sản xuất)';

export interface ProductMatchable {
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

export function isSuaHatTarget(item?: ProductMatchable | null): boolean {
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

export function isKeoLacTarget(item?: ProductMatchable | null): boolean {
  if (!item) return false;
  const sku = String(item.sku || item.code || '').trim().toUpperCase();
  const batch = String(item.latestBatchCode || item.batchCode || '').trim().toUpperCase();
  const name = String(item.name || item.productName || '');
  // Không nhầm với Combo Quà Quê (chứa chữ "Kẹo lạc" trong ngoặc)
  if (
    item.category === 'combo' ||
    item.id === 'sp-4' ||
    item.productId === 'sp-4' ||
    /^TX-CB-/i.test(batch) ||
    /combo/i.test(name)
  ) {
    return false;
  }
  return (
    sku === 'HL-KL500' ||
    batch === 'TX-KL-011226' ||
    /^TX-KL-/i.test(batch) ||
    item.category === 'keo-lac' ||
    item.id === 'sp-2' ||
    item.productId === 'sp-2' ||
    /kẹo\s*lạc|keo\s*lac/i.test(name)
  );
}

export function isMuoiVungTarget(item?: ProductMatchable | null): boolean {
  if (!item) return false;
  const sku = String(item.sku || item.code || '').trim().toUpperCase();
  const batch = String(item.latestBatchCode || item.batchCode || '').trim().toUpperCase();
  const name = String(item.name || item.productName || '');
  // Không nhầm với Combo Quà Quê (chứa chữ "Muối vừng" trong ngoặc)
  if (
    item.category === 'combo' ||
    item.id === 'sp-4' ||
    item.productId === 'sp-4' ||
    /^TX-CB-/i.test(batch) ||
    /combo/i.test(name)
  ) {
    return false;
  }
  return (
    sku === 'HL-MV500' ||
    batch === 'TX-MV-021226' ||
    /^TX-MV-/i.test(batch) ||
    item.category === 'muoi-vung' ||
    item.id === 'sp-1' ||
    item.productId === 'sp-1' ||
    /muối\s*vừng|muoi\s*vung/i.test(name)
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
  if (!product) return product;

  if (isMuoiVungTarget(product)) {
    const hasOldDesc = /vừng\s*vàng|hạt\s*điều|óc\s*chó/i.test(product.description || '');
    const currentPrice = Number(product.price) || 0;
    const nextPrice =
      currentPrice === 95000 || currentPrice <= 0 ? MUOI_VUNG_PRICE : currentPrice;
    const nextMuoiVung: Product = {
      ...product,
      price: nextPrice,
      ingredients: MUOI_VUNG_INGREDIENTS_TEXT,
      description: hasOldDesc ? MUOI_VUNG_DESCRIPTION_TEXT : product.description,
      usageGuide: /6\s*tháng/i.test(product.usageGuide || '')
        ? product.usageGuide
        : MUOI_VUNG_USAGE_TEXT,
      latestRoastDate: MUOI_VUNG_MFG_ISO,
    };
    const rawRec = nextMuoiVung as unknown as Record<string, unknown>;
    if (typeof rawRec.expiryDate === 'string') {
      rawRec.expiryDate = MUOI_VUNG_HSD_TEXT;
    }
    if (typeof rawRec.hsd === 'string') {
      rawRec.hsd = MUOI_VUNG_HSD_TEXT;
    }
    return nextMuoiVung;
  }

  if (isKeoLacTarget(product)) {
    const hasOldDesc = /mạch\s*nha|vừng/i.test(product.description || '');
    const hasOldFarmer = /mạch\s*nha/i.test(product.farmerHousehold || '');
    const nextRoast =
      !product.latestRoastDate || product.latestRoastDate < KEO_LAC_MFG_ISO
        ? KEO_LAC_MFG_ISO
        : product.latestRoastDate;
    const nextKeoLac: Product = {
      ...product,
      ingredients: KEO_LAC_INGREDIENTS_TEXT,
      description: hasOldDesc ? KEO_LAC_DESCRIPTION_TEXT : product.description,
      farmerHousehold: hasOldFarmer || !product.farmerHousehold
        ? 'Vùng lạc đỏ Tràng Xá, tỉnh Thái Nguyên'
        : product.farmerHousehold,
      latestRoastDate: nextRoast,
    };
    const rawRec = nextKeoLac as unknown as Record<string, unknown>;
    if (typeof rawRec.expiryDate === 'string') {
      rawRec.expiryDate = KEO_LAC_HSD_TEXT;
    }
    if (typeof rawRec.hsd === 'string') {
      rawRec.hsd = KEO_LAC_HSD_TEXT;
    }
    return nextKeoLac;
  }

  if (!isSuaHatTarget(product)) return product;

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
      nextUsage = nextUsage.replace(/6\s*tháng[^.;,]*/gi, SUA_HAT_HSD_TEXT);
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
  if (!batch) return batch;

  if (isMuoiVungTarget(batch)) {
    const isSeedBatch =
      batch.id === 'batch-1' ||
      String(batch.batchCode || '').trim().toUpperCase() === 'TX-MV-021226';
    const nextRoast = isSeedBatch || !batch.roastedDate ? MUOI_VUNG_MFG_ISO : batch.roastedDate;
    const d = new Date(nextRoast + 'T00:00:00');
    d.setMonth(d.getMonth() + 6);
    const nextExpiry = Number.isNaN(d.getTime())
      ? MUOI_VUNG_EXPIRY_ISO
      : d.toISOString().slice(0, 10);
    const nextOrigin = /vừng\s*vàng/i.test(batch.originNote || '')
      ? 'Trường THCS Tràng Xá - Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên · Lạc đỏ Tràng Xá, vừng đen, muối hạt, không chất bảo quản.'
      : batch.originNote;
    return {
      ...batch,
      roastedDate: nextRoast,
      expiryDate: nextExpiry,
      originNote: nextOrigin,
    };
  }

  if (isKeoLacTarget(batch)) {
    const nextRoast =
      !batch.roastedDate || batch.roastedDate < KEO_LAC_MFG_ISO
        ? KEO_LAC_MFG_ISO
        : batch.roastedDate;
    const d = new Date(nextRoast + 'T00:00:00');
    d.setMonth(d.getMonth() + 6);
    const nextExpiry = Number.isNaN(d.getTime())
      ? KEO_LAC_EXPIRY_ISO
      : d.toISOString().slice(0, 10);
    const nextOrigin = /mạch\s*nha/i.test(batch.originNote || '')
      ? 'Trường THCS Tràng Xá - Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên · Lạc đỏ Tràng Xá và đường mía tự nhiên, nấu thủ công không chất bảo quản.'
      : batch.originNote;
    return {
      ...batch,
      roastedDate: nextRoast,
      expiryDate: nextExpiry,
      originNote: nextOrigin,
    };
  }

  if (!isSuaHatTarget(batch)) return batch;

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
