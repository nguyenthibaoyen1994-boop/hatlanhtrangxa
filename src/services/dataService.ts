import {
  BRAND_IMAGES,
  createSeedBatches,
  createSeedMaterials,
  createSeedOrders,
  createSeedProducts,
  DEFAULT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  INITIAL_SEED_MAKERS,
} from '../data/seedData';
import {
  BatchMaterialUsage,
  Order,
  OrderItem,
  OrderSource,
  OrderStatus,
  Product,
  ProductionBatch,
  RawMaterial,
  SeedMaker,
} from '../types';
import { executeAtomicOrderInventoryTransaction } from '../utils/inventoryOrderEngine';
import { generateOrderUuid, toValidOrderUuid } from '../utils/viettelPost';

/**
 * Storage Service Layer (LocalStorage-backed, Supabase-ready)
 *
 * Tất cả các hàm truy xuất dữ liệu được tách biệt theo nghiệp vụ và trả về Promise
 * để sẵn sàng chuyển đổi sang Supabase (chỉ cần thay readTable/writeTable bằng
 * supabase.from('...').select/insert/update/delete).
 */

const STORAGE_KEYS = {
  products: 'hltx_products_v9',
  lockedCatalog: 'hltx_admin_locked_catalog_v1',
  orders: 'hltx_orders_v9',
  materials: 'hltx_materials_v9',
  batches: 'hltx_batches_v9',
  seedMakers: 'hltx_seed_makers_v1',
} as const;

interface LockedProductEntry {
  name: string;
  price: number;
  updatedAt: string;
}

type LockedCatalogMap = Record<string, LockedProductEntry>;

function readLockedCatalog(): LockedCatalogMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.lockedCatalog);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LockedCatalogMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLockedCatalog(map: LockedCatalogMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.lockedCatalog, JSON.stringify(map));
  } catch (err) {
    console.error('Lỗi lưu danh mục bảo lưu Admin:', err);
  }
}

function applyLockedAdminCatalog(products: Product[]): Product[] {
  const lockedMap = readLockedCatalog();
  return products.map((item) => {
    const locked = lockedMap[item.id];
    if (locked) {
      return {
        ...item,
        name: locked.name,
        price: Number(locked.price),
        priceSetByAdmin: true,
      };
    }
    return item;
  });
}

const EMBEDDED_KEO_LAC_TOKEN = '__HLTX_EMBEDDED_KEO_LAC__';
const EMBEDDED_BOT_NGU_COC_TOKEN = '__HLTX_EMBEDDED_BOT_NGU_COC__';

const STALE_LEGACY_KEYS = [
  'hl_trang_xa_official_logo_v2',
  'hl_trang_xa_banner_logo_v1',
  'hltx_brand_logo_v1',
  'hl_trang_xa_custom_logo_v1',
  'hltx_products_v1',
  'hltx_products_v2',
  'hltx_products_v3',
  'hltx_products_v4',
  'hltx_products_v5',
  'hltx_products_v6',
  'hltx_products_v7',
  'hltx_products_v8',
  'hltx_orders_v1',
  'hltx_orders_v2',
  'hltx_orders_v3',
  'hltx_orders_v4',
  'hltx_orders_v5',
  'hltx_orders_v6',
  'hltx_orders_v7',
  'hltx_orders_v8',
  'hltx_materials_v1',
  'hltx_materials_v2',
  'hltx_materials_v8',
  'hltx_batches_v1',
  'hltx_batches_v2',
  'hltx_batches_v8',
];

function freeStaleLocalStorageSpace(): void {
  try {
    STALE_LEGACY_KEYS.forEach((legacyKey) => {
      window.localStorage.removeItem(legacyKey);
    });
  } catch {
    // ignore storage errors
  }
}

function compactRowsForStorage<T>(key: string, rows: T[]): unknown[] {
  if (key !== STORAGE_KEYS.products) return rows;
  return (rows as unknown as Product[]).map((p) => {
    if (!p) return p;
    if (p.imageUrl === BRAND_IMAGES.keoLac) {
      return { ...p, imageUrl: EMBEDDED_KEO_LAC_TOKEN };
    }
    if (p.imageUrl === BRAND_IMAGES.botNguCoc) {
      return { ...p, imageUrl: EMBEDDED_BOT_NGU_COC_TOKEN };
    }
    return p;
  });
}

function hydrateRowsFromStorage<T>(key: string, rows: T[]): T[] {
  if (key !== STORAGE_KEYS.products) return rows;
  return (rows as unknown as Product[]).map((p) => {
    if (!p) return p;
    if (p.imageUrl === EMBEDDED_KEO_LAC_TOKEN) {
      return { ...p, imageUrl: BRAND_IMAGES.keoLac };
    }
    if (p.imageUrl === EMBEDDED_BOT_NGU_COC_TOKEN) {
      return { ...p, imageUrl: BRAND_IMAGES.botNguCoc };
    }
    return p;
  }) as unknown as T[];
}

function safeSetLocalStorage(key: string, serialized: string): void {
  try {
    window.localStorage.setItem(key, serialized);
  } catch {
    // QuotaExceededError: dọn các khóa ảnh/dữ liệu cũ không còn sử dụng rồi lưu lại
    freeStaleLocalStorageSpace();
    try {
      window.localStorage.setItem(key, serialized);
    } catch {
      // Giữ hoạt động ổn định trong bộ nhớ nếu dung lượng localStorage của trình duyệt đã đầy hoàn toàn
    }
  }
}

function readTable<T>(key: string, seedFactory: () => T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const seeded = seedFactory();
      safeSetLocalStorage(key, JSON.stringify(compactRowsForStorage(key, seeded)));
      return seeded;
    }
    const parsed = JSON.parse(raw) as T[];
    if (!Array.isArray(parsed)) {
      const seeded = seedFactory();
      safeSetLocalStorage(key, JSON.stringify(compactRowsForStorage(key, seeded)));
      return seeded;
    }
    return hydrateRowsFromStorage(key, parsed);
  } catch {
    return seedFactory();
  }
}

function writeTable<T>(key: string, rows: T[]): void {
  const compacted = compactRowsForStorage(key, rows);
  safeSetLocalStorage(key, JSON.stringify(compacted));
}

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount || 0)) + 'đ';
}

export function formatDateVN(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate.length === 10 ? isoOrDate + 'T00:00:00' : isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTimeVN(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function generateBatchCode(category?: string, dateStr?: string): string {
  const prefix =
    category === 'muoi-vung'
      ? 'MV'
      : category === 'keo-lac'
      ? 'KL'
      : category === 'bot-ngu-coc'
      ? 'NC'
      : category === 'sua-hat'
      ? 'SH'
      : 'CB';
  const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  const rand = String(Math.floor(10 + Math.random() * 89));
  return `TX-${prefix}-${dd}${mm}${yy}-${rand}`;
}

export function generateOrderCode(): string {
  const rand = String(Math.floor(2610 + Math.random() * 7380));
  return `DH-${rand}`;
}

// ==========================================
// 1. PRODUCT SERVICE (Supabase table: products)
// ==========================================
export const productService = {
  async list(): Promise<Product[]> {
    const rows = readTable<Product>(STORAGE_KEYS.products, createSeedProducts);
    const oldMuoiVungImg = '/src/assets/images/product_muoi_vung_1796195397252.jpg';
    const oldKeoLacImg = '/src/assets/images/product_keo_lac_1796195399045.jpg';
    const oldBotNguCocImg = '/src/assets/images/product_bot_ngu_coc_1796195398282.jpg';
    const OFFICIAL_MUOI_VUNG_NAME = 'Muối vừng truyền thống Tràng Xá';
    const OFFICIAL_MUOI_VUNG_INGREDIENTS =
      'Lạc đỏ Tràng Xá tuyển chọn, vừng vàng & vừng đen rang thơm thủ công, muối hạt tinh khiết rang giòn – giữ trọn vị bùi béo tự nhiên, không chất bảo quản.';
    const OFFICIAL_MUOI_VUNG_DESCRIPTION =
      'Rang thủ công từng mẻ nhỏ trên chảo gang lửa liu riu từ lạc đỏ Tràng Xá tuyển chọn, vừng vàng & vừng đen rang thơm cùng muối hạt tinh khiết rang giòn. Giữ trọn vị bùi béo tự nhiên, không chất bảo quản — hũ 500g tiện lợi cho cả gia đình ăn cùng cơm nóng, xôi sáng hay rau củ luộc.';

    const OFFICIAL_BOT_NGU_COC_NAME = 'Bột ngũ cốc dinh dưỡng Tràng Xá';
    const OFFICIAL_BOT_NGU_COC_INGREDIENTS =
      'Lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen, vừng vàng & vừng đen tuyển chọn – rang chín thủ công và nghiền mịn nguyên chất, thơm bùi tự nhiên, không đường, không chất bảo quản.';
    const OFFICIAL_BOT_NGU_COC_DESCRIPTION =
      'Tuyển chọn từ lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen cùng vừng vàng & vừng đen quê nhà, đãi sạch phơi nắng tự nhiên rồi rang chín thủ công riêng từng loại trước khi nghiền mịn nguyên chất. Thơm bùi tự nhiên, không đường, không chất bảo quản — giàu dinh dưỡng cho bữa sáng, mẹ bầu, học sinh và người lớn tuổi.';

    const OFFICIAL_KEO_LAC_NAME = 'Kẹo Lạc Giòn Tan Truyền Thống';
    const OFFICIAL_KEO_LAC_PACKAGING = 'Hũ nhựa nắp đỏ 500g';
    const OFFICIAL_KEO_LAC_PRICE = 60000;
    const KEO_LAC_PRICE_MIGRATION_KEY = 'hltx_keo_lac_60k_migrated_v1';

    let needsKeoLacOneTimeUpgrade = false;
    try {
      needsKeoLacOneTimeUpgrade =
        typeof window !== 'undefined' && !window.localStorage.getItem(KEO_LAC_PRICE_MIGRATION_KEY);
    } catch {
      needsKeoLacOneTimeUpgrade = false;
    }

    // Cập nhật khóa bảo lưu nếu trước đây đang lưu tên/giá cũ
    const lockedMap = readLockedCatalog();
    let lockedChanged = false;
    if (
      lockedMap['sp-1'] &&
      /muối\s*vừng\s*ngũ\s*cốc/i.test(lockedMap['sp-1'].name || '')
    ) {
      lockedMap['sp-1'] = {
        ...lockedMap['sp-1'],
        name: OFFICIAL_MUOI_VUNG_NAME,
        updatedAt: new Date().toISOString(),
      };
      lockedChanged = true;
    }
    if (lockedMap['sp-2']) {
      const hasOldKeoLacSuffix = /\((túi|hũ)\s*500g\)/i.test(lockedMap['sp-2'].name || '');
      const hasOldKeoLacPrice =
        needsKeoLacOneTimeUpgrade ||
        lockedMap['sp-2'].price === 70000 ||
        lockedMap['sp-2'].price === 85000;
      if (hasOldKeoLacSuffix || hasOldKeoLacPrice) {
        lockedMap['sp-2'] = {
          ...lockedMap['sp-2'],
          name: hasOldKeoLacSuffix || needsKeoLacOneTimeUpgrade ? OFFICIAL_KEO_LAC_NAME : lockedMap['sp-2'].name,
          price: hasOldKeoLacPrice ? OFFICIAL_KEO_LAC_PRICE : lockedMap['sp-2'].price,
          updatedAt: new Date().toISOString(),
        };
        lockedChanged = true;
      }
    }
    if (
      lockedMap['sp-3'] &&
      /12\s*loại\s*hạt/i.test(lockedMap['sp-3'].name || '')
    ) {
      lockedMap['sp-3'] = {
        ...lockedMap['sp-3'],
        name: OFFICIAL_BOT_NGU_COC_NAME,
        updatedAt: new Date().toISOString(),
      };
      lockedChanged = true;
    }
    if (lockedChanged) {
      writeLockedCatalog(lockedMap);
    }

    const migratedRows = rows.map((item) => {
      let updated = item;
      if (
        updated.imageUrl === oldMuoiVungImg ||
        (updated.id === 'sp-1' && updated.imageUrl && updated.imageUrl.includes('product_muoi_vung_'))
      ) {
        updated = { ...updated, imageUrl: BRAND_IMAGES.muoiVung };
      }
      if (updated.id === 'sp-1' || updated.category === 'muoi-vung') {
        const hasOldName = /muối\s*vừng\s*ngũ\s*cốc/i.test(updated.name || '');
        const hasWrongIngredients = /hạt\s*điều|óc\s*chó|hạnh\s*nhân|muối\s*hầm/i.test(
          updated.ingredients || ''
        );
        if (hasOldName || hasWrongIngredients) {
          updated = {
            ...updated,
            name: hasOldName ? OFFICIAL_MUOI_VUNG_NAME : updated.name,
            ingredients: OFFICIAL_MUOI_VUNG_INGREDIENTS,
            description: hasWrongIngredients ? OFFICIAL_MUOI_VUNG_DESCRIPTION : updated.description,
            recipe: [
              { materialId: 'nl-1', amountPerUnit: 0.28 },
              { materialId: 'nl-2', amountPerUnit: 0.14 },
              { materialId: 'nl-3', amountPerUnit: 0.06 },
              { materialId: 'nl-7', amountPerUnit: 1 },
            ],
          };
        }
      }
      if (
        updated.imageUrl === oldKeoLacImg ||
        (updated.id === 'sp-2' &&
          updated.imageUrl &&
          (updated.imageUrl.includes('product_keo_lac_') || updated.imageUrl.startsWith('blob:')))
      ) {
        updated = { ...updated, imageUrl: BRAND_IMAGES.keoLac };
      }
      if (updated.id === 'sp-2' || updated.category === 'keo-lac') {
        const hasOldPackaging = updated.packaging === 'Túi kraft zip 500g';
        const hasOldSuffix = /\((túi|hũ)\s*500g\)/i.test(updated.name || '');
        const hasOldPrice =
          needsKeoLacOneTimeUpgrade || updated.price === 70000 || updated.price === 85000;
        if (hasOldPackaging || hasOldSuffix || hasOldPrice) {
          updated = {
            ...updated,
            name: hasOldSuffix || needsKeoLacOneTimeUpgrade ? OFFICIAL_KEO_LAC_NAME : updated.name,
            packaging: hasOldPackaging || !updated.packaging ? OFFICIAL_KEO_LAC_PACKAGING : updated.packaging,
            price: hasOldPrice ? OFFICIAL_KEO_LAC_PRICE : updated.price,
          };
        }
      }
      if (
        updated.imageUrl === oldBotNguCocImg ||
        (updated.id === 'sp-3' &&
          updated.imageUrl &&
          (updated.imageUrl.includes('product_bot_ngu_coc_') || updated.imageUrl.startsWith('blob:')))
      ) {
        updated = { ...updated, imageUrl: BRAND_IMAGES.botNguCoc };
      }
      if (updated.id === 'sp-3' || updated.category === 'bot-ngu-coc') {
        const hasOldName = /12\s*loại\s*hạt/i.test(updated.name || '');
        const hasWrongIngredients = /hạt\s*chia|óc\s*chó|gạo\s*lứt\s*huyết\s*rồng/i.test(
          updated.ingredients || ''
        );
        if (hasOldName || hasWrongIngredients) {
          updated = {
            ...updated,
            name: hasOldName ? OFFICIAL_BOT_NGU_COC_NAME : updated.name,
            packaging: updated.packaging || 'Hũ 500g',
            ingredients: OFFICIAL_BOT_NGU_COC_INGREDIENTS,
            description: hasWrongIngredients ? OFFICIAL_BOT_NGU_COC_DESCRIPTION : updated.description,
            recipe: [
              { materialId: 'nl-4', amountPerUnit: 0.24 },
              { materialId: 'nl-1', amountPerUnit: 0.14 },
              { materialId: 'nl-2', amountPerUnit: 0.06 },
              { materialId: 'nl-3', amountPerUnit: 0.06 },
              { materialId: 'nl-7', amountPerUnit: 1 },
            ],
          };
        }
      }
      return updated;
    });
    const DISMISSED_PRODUCTS_KEY = 'hltx_dismissed_products_v1';
    let dismissedIds: string[] = [];
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(DISMISSED_PRODUCTS_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) dismissedIds = parsed;
    } catch {
      dismissedIds = [];
    }
    let finalRows = applyLockedAdminCatalog(migratedRows);
    const hasSuaHat = finalRows.some(
      (p) =>
        p.id === 'sp-5' ||
        p.category === 'sua-hat' ||
        /sữa\s*hạt|sua\s*hat/i.test(p.name || '')
    );
    if (!hasSuaHat && !dismissedIds.includes('sp-5')) {
      const defaultSuaHat = createSeedProducts().find((p) => p.id === 'sp-5');
      if (defaultSuaHat) {
        finalRows = [...finalRows, defaultSuaHat];
      }
    }
    finalRows = finalRows.map((p) => {
      if (
        (p.id === 'sp-5' || p.category === 'sua-hat') &&
        typeof p.usageGuide === 'string' &&
        /3\s*[–-]\s*4\s*ngày/i.test(p.usageGuide)
      ) {
        return {
          ...p,
          usageGuide:
            'Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: bảo quản chỉ 2 - 3 ngày trong ngăn mát tủ lạnh (2–5°C).',
        };
      }
      return p;
    });
    writeTable(STORAGE_KEYS.products, finalRows);
    if (needsKeoLacOneTimeUpgrade) {
      safeSetLocalStorage(KEO_LAC_PRICE_MIGRATION_KEY, '1');
    }
    return finalRows;
  },

  async create(payload: Omit<Product, 'id'>): Promise<Product[]> {
    const current = applyLockedAdminCatalog(
      readTable<Product>(STORAGE_KEYS.products, createSeedProducts)
    );
    const cleanName = payload.name.trim();
    const cleanPrice = Math.max(0, Number(payload.price) || 0);
    const newProduct: Product = {
      ...payload,
      id: `sp-${Date.now()}`,
      name: cleanName,
      price: cleanPrice,
      costPrice: Math.max(0, Number(payload.costPrice) || 0),
      stock: Math.max(0, Number(payload.stock) || 0),
      priceSetByAdmin: true,
    };

    const lockedMap = readLockedCatalog();
    lockedMap[newProduct.id] = {
      name: cleanName,
      price: cleanPrice,
      updatedAt: new Date().toISOString(),
    };
    writeLockedCatalog(lockedMap);

    const next = [newProduct, ...current];
    writeTable(STORAGE_KEYS.products, next);
    return next;
  },

  async update(id: string, patch: Partial<Product>): Promise<Product[]> {
    const current = applyLockedAdminCatalog(
      readTable<Product>(STORAGE_KEYS.products, createSeedProducts)
    );
    const lockedMap = readLockedCatalog();

    const next = current.map((p) => {
      if (p.id !== id) return p;
      const merged: Product = {
        ...p,
        ...patch,
        name: patch.name !== undefined ? patch.name.trim() : p.name,
        price: patch.price !== undefined ? Math.max(0, Number(patch.price) || 0) : p.price,
      };
      // Bảo lưu vĩnh viễn tên & giá bán mỗi khi Admin cập nhật tên hoặc giá
      if (patch.name !== undefined || patch.price !== undefined) {
        lockedMap[id] = {
          name: merged.name,
          price: merged.price,
          updatedAt: new Date().toISOString(),
        };
        merged.priceSetByAdmin = true;
      }
      return merged;
    });

    writeLockedCatalog(lockedMap);
    writeTable(STORAGE_KEYS.products, next);
    return next;
  },

  async remove(id: string): Promise<Product[]> {
    const current = applyLockedAdminCatalog(
      readTable<Product>(STORAGE_KEYS.products, createSeedProducts)
    );
    if (id === 'sp-5' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('hltx_dismissed_products_v1');
        const parsed = raw ? JSON.parse(raw) : [];
        const dismissed = Array.isArray(parsed) ? parsed : [];
        if (!dismissed.includes(id)) {
          safeSetLocalStorage('hltx_dismissed_products_v1', JSON.stringify([...dismissed, id]));
        }
      } catch {
        // ignore
      }
    }
    const next = current.filter((p) => p.id !== id);
    const lockedMap = readLockedCatalog();
    if (lockedMap[id]) {
      delete lockedMap[id];
      writeLockedCatalog(lockedMap);
    }
    writeTable(STORAGE_KEYS.products, next);
    return next;
  },

  syncFromCloud(remoteProducts: Product[]): Product[] {
    if (!Array.isArray(remoteProducts)) return [];
    let dismissedIds: string[] = [];
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem('hltx_dismissed_products_v1') : null;
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) dismissedIds = parsed;
    } catch {
      dismissedIds = [];
    }
    const hasSuaHat = remoteProducts.some(
      (p) =>
        p.id === 'sp-5' ||
        p.category === 'sua-hat' ||
        /sữa\s*hạt|sua\s*hat/i.test(p.name || '')
    );
    let merged = remoteProducts;
    if (!hasSuaHat && !dismissedIds.includes('sp-5')) {
      const defaultSuaHat = createSeedProducts().find((p) => p.id === 'sp-5');
      if (defaultSuaHat) {
        merged = [...remoteProducts, defaultSuaHat];
      }
    }
    merged = merged.map((p) => {
      if (
        (p.id === 'sp-5' || p.category === 'sua-hat') &&
        typeof p.usageGuide === 'string' &&
        /3\s*[–-]\s*4\s*ngày/i.test(p.usageGuide)
      ) {
        return {
          ...p,
          usageGuide:
            'Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: bảo quản chỉ 2 - 3 ngày trong ngăn mát tủ lạnh (2–5°C).',
        };
      }
      return p;
    });
    writeTable(STORAGE_KEYS.products, merged);
    return merged;
  },
};

// ==========================================
// 2. ORDER SERVICE (Supabase table: orders)
// ==========================================
export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  note?: string;
  source: OrderSource;
  items: OrderItem[];
  waiveShipping?: boolean;
  initialStatus?: OrderStatus;
}

export const orderService = {
  async list(): Promise<Order[]> {
    return readTable<Order>(STORAGE_KEYS.orders, createSeedOrders);
  },

  async create(
    input: CreateOrderInput
  ): Promise<{ order: Order; orders: Order[]; products: Product[] }> {
    const currentOrders = readTable<Order>(STORAGE_KEYS.orders, createSeedOrders);
    const currentProducts = applyLockedAdminCatalog(
      readTable<Product>(STORAGE_KEYS.products, createSeedProducts)
    );

    // Luôn lấy đúng tên & giá mới nhất đã được Admin bảo lưu cho từng sản phẩm
    const authoritativeItems: OrderItem[] = input.items.map((item) => {
      const liveProd = currentProducts.find((p) => p.id === item.productId);
      if (!liveProd) return item;
      return {
        ...item,
        productName: liveProd.name,
        packaging: liveProd.packaging,
        unitPrice: Number(liveProd.price),
        unitCost: Number(liveProd.costPrice),
      };
    });

    const subtotal = authoritativeItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const totalCost = authoritativeItems.reduce(
      (sum, item) => sum + item.unitCost * item.quantity,
      0
    );
    const shippingFee =
      input.waiveShipping || input.source === 'direct' || subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : DEFAULT_SHIPPING_FEE;
    const now = new Date().toISOString();

    const order: Order = {
      id: generateOrderUuid(),
      orderCode: generateOrderCode(),
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerAddress: input.customerAddress.trim(),
      note: (input.note || '').trim(),
      source: input.source,
      status: input.initialStatus || 'new',
      items: authoritativeItems,
      subtotal,
      totalCost,
      shippingFee,
      totalAmount: subtotal + shippingFee,
      createdAt: now,
      updatedAt: now,
    };

    // Giao dịch nguyên tử: sắp xếp theo productId, kiểm tra stock >= qty cho toàn bộ đơn trước khi lưu
    const tx = executeAtomicOrderInventoryTransaction(
      currentProducts,
      authoritativeItems.map((it) => ({
        productId: it.productId,
        productName: it.productName,
        quantity: it.quantity,
      })),
      order.status
    );
    if (!tx.success) {
      throw new Error(tx.message);
    }

    const nextOrders = [order, ...currentOrders];
    writeTable(STORAGE_KEYS.orders, nextOrders);
    writeTable(STORAGE_KEYS.products, tx.products);

    return { order, orders: nextOrders, products: tx.products };
  },

  async updateStatus(id: string, status: OrderStatus): Promise<Order[]> {
    const validId = toValidOrderUuid(id);
    const current = readTable<Order>(STORAGE_KEYS.orders, createSeedOrders);
    const now = new Date().toISOString();
    const next = current.map((o) =>
      o.id === id || toValidOrderUuid(o.id) === validId
        ? { ...o, status, updatedAt: now }
        : o
    );
    writeTable(STORAGE_KEYS.orders, next);
    return next;
  },

  async updateTracking(
    id: string,
    trackingCode: string,
    shippingCarrier = 'Viettel Post'
  ): Promise<Order[]> {
    const validId = toValidOrderUuid(id);
    const current = readTable<Order>(STORAGE_KEYS.orders, createSeedOrders);
    const now = new Date().toISOString();
    const cleanCode = trackingCode.trim();
    const next = current.map((o) =>
      o.id === id || toValidOrderUuid(o.id) === validId
        ? {
            ...o,
            trackingCode: cleanCode,
            shippingCarrier,
            status: 'shipping' as OrderStatus,
            updatedAt: now,
          }
        : o
    );
    writeTable(STORAGE_KEYS.orders, next);
    return next;
  },

  async remove(id: string): Promise<Order[]> {
    const validId = toValidOrderUuid(id);
    const current = readTable<Order>(STORAGE_KEYS.orders, createSeedOrders);
    const next = current.filter(
      (o) => o.id !== id && toValidOrderUuid(o.id) !== validId
    );
    writeTable(STORAGE_KEYS.orders, next);
    return next;
  },
};

// ==========================================
// 3. INVENTORY SERVICE (Supabase table: raw_materials)
// ==========================================
export const inventoryService = {
  async list(): Promise<RawMaterial[]> {
    return readTable<RawMaterial>(STORAGE_KEYS.materials, createSeedMaterials);
  },

  async adjustQuantity(id: string, delta: number): Promise<RawMaterial[]> {
    const current = readTable<RawMaterial>(STORAGE_KEYS.materials, createSeedMaterials);
    const now = new Date().toISOString();
    const next = current.map((m) =>
      m.id === id
        ? { ...m, quantity: Number(Math.max(0, m.quantity + delta).toFixed(2)), updatedAt: now }
        : m
    );
    writeTable(STORAGE_KEYS.materials, next);
    return next;
  },

  async restock(id: string, addedQuantity: number, newUnitCost?: number): Promise<RawMaterial[]> {
    const current = readTable<RawMaterial>(STORAGE_KEYS.materials, createSeedMaterials);
    const now = new Date().toISOString();
    const next = current.map((m) => {
      if (m.id !== id) return m;
      return {
        ...m,
        quantity: Number((m.quantity + addedQuantity).toFixed(2)),
        unitCost: newUnitCost && newUnitCost > 0 ? newUnitCost : m.unitCost,
        updatedAt: now,
      };
    });
    writeTable(STORAGE_KEYS.materials, next);
    return next;
  },

  async create(payload: Omit<RawMaterial, 'id' | 'updatedAt'>): Promise<RawMaterial[]> {
    const current = readTable<RawMaterial>(STORAGE_KEYS.materials, createSeedMaterials);
    const nextItem: RawMaterial = {
      ...payload,
      id: `nl-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    const next = [...current, nextItem];
    writeTable(STORAGE_KEYS.materials, next);
    return next;
  },
};

// ==========================================
// 4. PRODUCTION BATCH SERVICE (Supabase table: production_batches)
// ==========================================
export interface RecordBatchInput {
  productId: string;
  quantityProduced: number;
  roastedDate: string;
  shelfLifeMonths: number;
  originNote: string;
  roasterName: string;
  customUsages: Array<{ materialId: string; quantityUsed: number }>;
}

export const batchService = {
  async list(): Promise<ProductionBatch[]> {
    const rows = readTable<ProductionBatch>(STORAGE_KEYS.batches, createSeedBatches);
    const migrated = rows.map((b) => {
      let updated = b;
      if (updated.productId === 'sp-1' && /muối\s*vừng\s*ngũ\s*cốc/i.test(updated.productName || '')) {
        updated = {
          ...updated,
          productName: 'Muối vừng truyền thống Tràng Xá',
          originNote:
            'Trường THCS Tràng Xá - Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên · Lạc đỏ Tràng Xá tuyển chọn, vừng vàng & vừng đen rang thơm thủ công, muối hạt tinh khiết rang giòn.',
          materialsUsed: updated.materialsUsed.map((m) =>
            m.materialId === 'nl-5'
              ? {
                  materialId: 'nl-3',
                  materialName: 'Vừng đen quê',
                  unit: 'kg',
                  quantityUsed: 1.5,
                  unitCost: 85000,
                  lineCost: 127500,
                }
              : m
          ),
        };
      }
      if (
        updated.productId === 'sp-2' &&
        (updated.packaging === 'Túi kraft zip 500g' ||
          /\((túi|hũ)\s*500g\)/i.test(updated.productName || ''))
      ) {
        updated = {
          ...updated,
          packaging: 'Hũ nhựa nắp đỏ 500g',
          productName: 'Kẹo Lạc Giòn Tan Truyền Thống',
        };
      }
      if (updated.productId === 'sp-3' && /12\s*loại\s*hạt/i.test(updated.productName || '')) {
        updated = {
          ...updated,
          productName: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
          originNote:
            'Trường THCS Tràng Xá - Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên · Lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen, vừng vàng & vừng đen tuyển chọn rang chín thủ công.',
          materialsUsed: [
            { materialId: 'nl-4', materialName: 'Đậu đen xanh lòng & đậu xanh quê', unit: 'kg', quantityUsed: 4.3, unitCost: 48000, lineCost: 206400 },
            { materialId: 'nl-1', materialName: 'Lạc nhân đỏ Tràng Xá & hạt sen', unit: 'kg', quantityUsed: 2.5, unitCost: 58000, lineCost: 145000 },
            { materialId: 'nl-2', materialName: 'Vừng vàng đãi sạch', unit: 'kg', quantityUsed: 1.1, unitCost: 75000, lineCost: 82500 },
            { materialId: 'nl-3', materialName: 'Vừng đen quê', unit: 'kg', quantityUsed: 1.1, unitCost: 85000, lineCost: 93500 },
            { materialId: 'nl-7', materialName: 'Hũ PET 500g nắp đỏ + Tem QR', unit: 'bộ', quantityUsed: 18, unitCost: 5500, lineCost: 99000 },
          ],
        };
      }
      if (
        (updated.productId === 'sp-5' || /^TX-SH-/i.test(updated.batchCode || '')) &&
        updated.roastedDate &&
        updated.expiryDate
      ) {
        const startMs = Date.parse(updated.roastedDate + 'T00:00:00');
        const endMs = Date.parse(updated.expiryDate + 'T00:00:00');
        if (Number.isFinite(startMs) && Number.isFinite(endMs) && (endMs - startMs) / 86400000 > 3) {
          const d = new Date(startMs);
          d.setDate(d.getDate() + 3);
          updated = {
            ...updated,
            expiryDate: d.toISOString().slice(0, 10),
          };
        }
      }
      return updated;
    });
    writeTable(STORAGE_KEYS.batches, migrated);
    return migrated;
  },

  async recordProductionBatch(
    input: RecordBatchInput
  ): Promise<{
    batch: ProductionBatch;
    batches: ProductionBatch[];
    materials: RawMaterial[];
    products: Product[];
  }> {
    const products = applyLockedAdminCatalog(
      readTable<Product>(STORAGE_KEYS.products, createSeedProducts)
    );
    const materials = readTable<RawMaterial>(STORAGE_KEYS.materials, createSeedMaterials);
    const batches = readTable<ProductionBatch>(STORAGE_KEYS.batches, createSeedBatches);

    const targetProduct = products.find((p) => p.id === input.productId);
    if (!targetProduct) {
      throw new Error('Không tìm thấy sản phẩm để ghi nhận mẻ sản xuất.');
    }

    const materialMap = new Map(materials.map((m) => [m.id, m]));
    const usageDetails: BatchMaterialUsage[] = [];

    for (const item of input.customUsages) {
      if (item.quantityUsed <= 0) continue;
      const mat = materialMap.get(item.materialId);
      if (!mat) continue;
      if (mat.quantity < item.quantityUsed) {
        throw new Error(
          `Nguyên liệu "${mat.name}" chỉ còn ${mat.quantity} ${mat.unit}, không đủ cho mẻ này (cần ${item.quantityUsed} ${mat.unit}).`
        );
      }
      const lineCost = Math.round(item.quantityUsed * mat.unitCost);
      usageDetails.push({
        materialId: mat.id,
        materialName: mat.name,
        unit: mat.unit,
        quantityUsed: Number(item.quantityUsed.toFixed(2)),
        unitCost: mat.unitCost,
        lineCost,
      });
    }

    const totalMaterialCost = usageDetails.reduce((sum, u) => sum + u.lineCost, 0);
    const unitCost =
      input.quantityProduced > 0 ? Math.round(totalMaterialCost / input.quantityProduced) : 0;

    const expiryObj = new Date(input.roastedDate + 'T00:00:00');
    expiryObj.setMonth(expiryObj.getMonth() + input.shelfLifeMonths);
    const expiryDate = expiryObj.toISOString().slice(0, 10);

    const batchCode = generateBatchCode(targetProduct.category, input.roastedDate);
    const now = new Date().toISOString();

    const newBatch: ProductionBatch = {
      id: `batch-${Date.now()}`,
      batchCode,
      productId: targetProduct.id,
      productName: targetProduct.name,
      packaging: targetProduct.packaging,
      quantityProduced: input.quantityProduced,
      roastedDate: input.roastedDate,
      expiryDate,
      originNote: input.originNote.trim(),
      roasterName: input.roasterName.trim() || 'Bếp rang thủ công Hạt Lành — Xã Tràng Xá',
      materialsUsed: usageDetails,
      totalMaterialCost,
      unitCost,
      createdAt: now,
    };

    const usageById = new Map(usageDetails.map((u) => [u.materialId, u.quantityUsed]));
    const nextMaterials = materials.map((mat) => {
      const used = usageById.get(mat.id);
      if (!used) return mat;
      return {
        ...mat,
        quantity: Number(Math.max(0, mat.quantity - used).toFixed(2)),
        updatedAt: now,
      };
    });

    const nextProducts = products.map((prod) => {
      if (prod.id !== targetProduct.id) return prod;
      return {
        ...prod,
        stock: prod.stock + input.quantityProduced,
        inStock: true,
        latestBatchCode: batchCode,
        latestRoastDate: input.roastedDate,
      };
    });

    const nextBatches = [newBatch, ...batches];

    writeTable(STORAGE_KEYS.materials, nextMaterials);
    writeTable(STORAGE_KEYS.products, nextProducts);
    writeTable(STORAGE_KEYS.batches, nextBatches);

    return {
      batch: newBatch,
      batches: nextBatches,
      materials: nextMaterials,
      products: nextProducts,
    };
  },

  syncFromCloud(remoteBatches: ProductionBatch[]): ProductionBatch[] {
    if (!Array.isArray(remoteBatches)) return [];
    writeTable(STORAGE_KEYS.batches, remoteBatches);
    return remoteBatches;
  },
};

export const seedMakerService = {
  async list(): Promise<SeedMaker[]> {
    return readTable<SeedMaker>(STORAGE_KEYS.seedMakers, () => INITIAL_SEED_MAKERS);
  },

  async updatePhoto(makerId: string, photoUrl: string): Promise<SeedMaker[]> {
    const current = readTable<SeedMaker>(STORAGE_KEYS.seedMakers, () => INITIAL_SEED_MAKERS);
    const next = current.map((maker) =>
      maker.id === makerId ? { ...maker, photoUrl } : maker
    );
    try {
      window.localStorage.setItem(STORAGE_KEYS.seedMakers, JSON.stringify(next));
    } catch (err) {
      console.error('Dung lượng lưu trữ cục bộ đầy khi lưu ảnh người gieo hạt:', err);
    }
    return next;
  },
};

export const appStorageService = {
  async loadAll() {
    const [products, orders, materials, batches, seedMakers] = await Promise.all([
      productService.list(),
      orderService.list(),
      inventoryService.list(),
      batchService.list(),
      seedMakerService.list(),
    ]);
    return { products, orders, materials, batches, seedMakers };
  },

  async resetDemoData() {
    const products = applyLockedAdminCatalog(createSeedProducts());
    const orders = createSeedOrders();
    const materials = createSeedMaterials();
    const batches = createSeedBatches();
    writeTable(STORAGE_KEYS.products, products);
    writeTable(STORAGE_KEYS.orders, orders);
    writeTable(STORAGE_KEYS.materials, materials);
    writeTable(STORAGE_KEYS.batches, batches);
    return { products, orders, materials, batches };
  },
};
