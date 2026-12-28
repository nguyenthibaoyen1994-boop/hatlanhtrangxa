import { OFFICIAL_BRAND_LOGO_DATA_URL } from '../data/brandLogoBase64';
import {
  BRAND_IMAGES,
  CONTACT_PHONE,
  SCHOOL_ORIGIN,
} from '../data/seedData';
import {
  DEFAULT_SUPABASE_ANON_KEY,
  DEFAULT_SUPABASE_URL,
  normalizeSupabaseProjectUrl,
} from '../services/supabaseClient';
import { Product, ProductionBatch } from '../types';

export interface StandaloneExportInput {
  products: Product[];
  batches: ProductionBatch[];
}

interface BakedDataPayload {
  exportedAt: string;
  contactPhone: string;
  schoolOrigin: string;
  brandLogo: string;
  roastingImage: string;
  pageBackgroundImage: string;
  products: Product[];
  batches: ProductionBatch[];
  seedStories: unknown[];
  seedStoryGifs?: Record<string, string>;
  startupJourney: unknown[];
  members: unknown[];
  evidences: unknown[];
  linkQrEvidences: unknown[];
  videos: unknown[];
  circularItems: unknown[];
  impactItems: unknown[];
  messages: unknown[];
  hatMapZones?: unknown[];
  productReviews?: unknown[];
  orders: unknown[];
  projectFinance?: {
    initialCapital: number;
    extraCost: number;
    capitalNote: string;
    updatedAt?: string;
  };
  supabaseConfig: {
    url: string;
    anonKey: string;
  };
}

function readJsonLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback) && Array.isArray(parsed)) {
      return (parsed.length > 0 ? parsed : fallback) as T;
    }
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

async function imageUrlToDataUrl(url: string, maxWidth = 900): Promise<string> {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  try {
    const response = await fetch(url);
    if (!response.ok) return url;
    const blob = await response.blob();
    const rawDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    return await new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
  } catch {
    return url;
  }
}

const DEFAULT_STANDALONE_MEMBERS = [
  {
    id: 'bao-yen',
    group: 'Giáo viên hướng dẫn',
    badge: 'Giáo viên hướng dẫn & Chuyển đổi số',
    name: 'Nguyễn Thị Bảo Yến',
    role: 'Giáo viên môn Toán – Trường THCS Tràng Xá (Phân hiệu Đông Bo)',
    classOrUnit: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, Thái Nguyên',
    quote:
      'Mỗi hạt lạc đỏ quê hương đều mang trong mình câu chuyện về sự bền bỉ. Công nghệ số sẽ giúp câu chuyện ấy vươn xa hơn.',
    tasks: [
      'Định hướng ý tưởng khởi nghiệp gắn với thế mạnh nông sản bản địa xã Tràng Xá.',
      'Trực tiếp hướng dẫn học sinh ứng dụng công nghệ số: xây dựng website thương mại điện tử, hệ thống truy xuất nguồn gốc QR (Hạt Passport), bản đồ vùng nguyên liệu (Hạt Map).',
      'Đồng hành cùng học sinh trong việc tính toán bài toán kinh tế, chi phí sản xuất và chiến lược truyền thông số.',
    ].join('\n'),
    photoUrl: '',
  },
  {
    id: 'tuong-vi',
    group: 'Chuyên gia cố vấn',
    badge: 'Cố vấn chiến lược & Kết nối cộng đồng',
    name: 'Lê Thị Tường Vi',
    role: 'Phó Hiệu trưởng – Trường THCS Tràng Xá',
    classOrUnit: 'Ban Giám hiệu Trường THCS Tràng Xá, Thái Nguyên',
    quote:
      'Khởi nghiệp học đường không chỉ tạo ra sản phẩm, mà còn gieo vào lòng các em tình yêu quê hương và tư duy làm chủ.',
    tasks: [
      'Cố vấn định hướng phát triển dự án, kết nối nguồn lực giữa nhà trường, phụ huynh và địa phương.',
      'Hỗ trợ kiểm định chất lượng, đảm bảo quy trình chế biến nông sản sạch, an toàn vệ sinh thực phẩm.',
      'Định hướng lan tỏa mô hình giáo dục STEM và khởi nghiệp sáng tạo tới học sinh toàn trường.',
    ].join('\n'),
    photoUrl: '',
  },
  {
    id: 'nhom-hoc-sinh',
    group: 'Nhóm dự án',
    badge: 'Đội ngũ sáng tạo & Chế biến trực tiếp',
    name: 'Nhóm Học Sinh Khởi Nghiệp Trẻ',
    role: 'Học sinh Trường THCS Tràng Xá – Phân hiệu Đông Bo',
    classOrUnit: 'Đội thi SV_STARTUP – Trường THCS Tràng Xá',
    quote:
      'Từ những hạt lạc đỏ trên nương rẫy Tràng Xá, chúng em tự tay rang, giã và gói ghém tâm huyết vào từng hộp quà.',
    tasks: [
      'Khảo sát vùng nguyên liệu lạc đỏ, vừng, đỗ xanh, đỗ đen tại các hộ nông dân xã Tràng Xá.',
      'Trực tiếp tham gia chế biến thử nghiệm và hoàn thiện 4 dòng sản phẩm: Muối vừng lạc đỏ, Kẹo lạc truyền thống, Bột ngũ cốc dinh dưỡng và Sữa hạt.',
      'Thiết kế bao bì, dán tem QR truy xuất và giới thiệu sản phẩm tại phiên chợ đêm Tràng Xá cùng các hội thi.',
    ].join('\n'),
    photoUrl: '',
  },
];

const DEFAULT_STANDALONE_LINK_QR = [
  {
    id: 'qr-1',
    badge: 'Video quy trình',
    title: 'Video quá trình làm các sản phẩm của dự án Hạt Lành Tràng Xá',
    description:
      'Quá trình tạo nên thương hiệu Hạt Lành Tràng Xá – Gieo Giá Trị Vàng',
    date: '2026-12-03',
    url: 'https://www.youtube.com/watch?v=wWI2mv77Azg',
    actionLabel: 'Xem video',
  },
];

const DEFAULT_STANDALONE_VIDEOS = [
  {
    id: 'vid-default-1',
    badge: 'Video quy trình',
    title: 'Video quá trình làm các sản phẩm của dự án Hạt Lành Tràng Xá',
    description:
      'Ghi lại quá trình tuyển hạt lạc đỏ, rang thủ công trên chảo gang, đóng hũ và dán tem QR Hạt Passport tại Trường THCS Tràng Xá – Phân hiệu Đông Bo.',
    date: '2026-12-03',
    url: 'https://www.youtube.com/watch?v=wWI2mv77Azg',
    thumbnail: '',
  },
];

const DEFAULT_STANDALONE_CIRCULAR = [
  {
    id: 'cir-1',
    title: 'Thu hồi',
    description:
      'Khuyến khích khách hàng đưa chai thủy tinh và bao bì quay lại hệ thống khi dự án triển khai thực tế.',
  },
  {
    id: 'cir-2',
    title: 'Tái sử dụng',
    description:
      'Ưu tiên giảm lãng phí, vệ sinh tiệt trùng đạt chuẩn và kéo dài vòng đời bao bì phù hợp.',
  },
  {
    id: 'cir-3',
    title: 'Tận dụng phụ phẩm',
    description:
      'Tận dụng vỏ lạc, bã đậu và phụ phẩm rang xay làm phân bón hữu cơ hoặc thức ăn chăn nuôi tại địa phương.',
  },
];

const DEFAULT_STANDALONE_IMPACT = [
  {
    id: 'imp-1',
    title: 'Kinh tế',
    description: 'Nâng giá trị nguyên liệu nông sản bản địa xã Tràng Xá.',
  },
  {
    id: 'imp-2',
    title: 'Xã hội',
    description:
      'Kết nối người trẻ với hộ nông dân sản xuất, trích quỹ hỗ trợ học sinh khó khăn.',
  },
  {
    id: 'imp-3',
    title: 'Văn hóa',
    description:
      'Kể câu chuyện nông sản sạch và nét đẹp quê hương Tràng Xá – Thái Nguyên.',
  },
  {
    id: 'imp-4',
    title: 'Môi trường',
    description:
      'Thu hồi, tái sử dụng chai lọ bao bì, giảm rác thải nhựa và lãng phí.',
  },
  {
    id: 'imp-5',
    title: 'Giáo dục',
    description:
      'Học sinh học khởi nghiệp, công nghệ số, nghiên cứu thị trường và kỹ năng quản lý dự án.',
  },
];

const DEFAULT_STANDALONE_MESSAGES = [
  {
    id: 'msg-seed-1',
    sender_name: 'Cô Lê Thị Tường Vi',
    sender_role: 'Ban Giám hiệu · Cố vấn dự án',
    phone: '',
    content:
      'Chúc dự án Hạt Lành Tràng Xá – Gieo Giá Trị Vàng của các em học sinh Phân hiệu Đông Bo luôn giữ vững ngọn lửa sáng tạo và lan tỏa hương vị nông sản sạch quê hương!',
    created_at: '2026-12-04T08:00:00.000Z',
  },
];

function escapeJsonForScriptTag(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function getStandaloneAppBabelSource(): string {
  return `
const { useState, useEffect, useMemo, useRef } = React;

// --- Icon helper sử dụng Lucide CDN (fallback an toàn nếu offline hoặc đổi phiên bản) ---
function Icon({ name, className = 'w-4 h-4' }) {
  const ref = useRef(null);
  useEffect(() => {
    try {
      if (!ref.current || !window.lucide || !window.lucide.icons) return;
      const def = window.lucide.icons[name];
      if (!def || typeof window.lucide.createElement !== 'function') return;
      const svgEl = window.lucide.createElement(def);
      if (!svgEl) return;
      svgEl.setAttribute('class', className);
      ref.current.innerHTML = '';
      ref.current.appendChild(svgEl);
    } catch (e) {
      // Bỏ qua lỗi icon để không bao giờ gây trắng trang
    }
  }, [name, className]);
  return <span ref={ref} className="inline-flex items-center justify-center shrink-0" aria-hidden="true" />;
}

function GoldStarIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className + ' text-amber-400 fill-amber-400 shrink-0'} aria-hidden="true">
      <path d="M12 2.25l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.14l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z" />
    </svg>
  );
}

function normalizeProductRatingStandalone(raw) {
  if (raw === undefined || raw === null || raw === '') return 5.0;
  const parsed = Number(String(raw).replace(',', '.').trim());
  if (!Number.isFinite(parsed)) return 5.0;
  const clamped = Math.min(5, Math.max(1, parsed));
  return Math.round(clamped * 10) / 10;
}

function formatProductRatingStandalone(raw) {
  return normalizeProductRatingStandalone(raw).toFixed(1);
}

function getProductSoldCountStandalone(p) {
  if (!p) return 0;
  const raw = p.soldCount !== undefined ? p.soldCount : p.sold_count;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed);
}

function getProductUnitLabelStandalone(packaging) {
  const s = String(packaging || '').toLowerCase();
  if (/hũ|\\bhu\\b/.test(s)) return 'hũ';
  if (/gói|\\bgoi\\b/.test(s)) return 'gói';
  if (/túi|\\btui\\b/.test(s)) return 'túi';
  if (/chai/.test(s)) return 'chai';
  if (/hộp|\\bhop\\b/.test(s)) return 'hộp';
  if (/combo|\\bset\\b/.test(s)) return 'combo';
  return 'sản phẩm';
}

function normalizeProductMatchKeyStandalone(v) {
  return String(v || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '');
}

function toOrderLifecycleStateStandalone(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (s === 'cancelled' || s === 'canceled' || s === 'đã hủy' || s === 'da huy' || s === 'hủy' || s === 'huy') {
    return 'CANCELLED';
  }
  if (s === 'completed' || s === 'delivered' || s === 'đã hoàn thành' || s === 'da hoan thanh' || s === 'đã giao / đã nhận' || s === 'hoàn thành' || s === 'hoan thanh') {
    return 'COMPLETED';
  }
  return 'PENDING';
}

function extractOrderLineItemsStandalone(orderObj) {
  if (!orderObj) return [];
  if (Array.isArray(orderObj.items) && orderObj.items.length > 0) {
    return orderObj.items
      .map((it) => ({
        productId: it.productId || it.id || '',
        productName: it.productName || it.name || '',
        quantity: Math.max(1, Math.round(Number(it.quantity !== undefined ? it.quantity : it.qty) || 1)),
      }))
      .filter((it) => it.quantity > 0);
  }
  const summary = String(orderObj.items_summary || '').trim();
  if (!summary) return [];
  return summary
    .split(/,\\s*(?![^()]*\\))|\\n|;/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((seg) => {
      const m = seg.match(/^(.+?)\\s*[x×*]\\s*(\\d+)\\s*$/i);
      return {
        productId: '',
        productName: (m ? m[1] : seg).trim(),
        quantity: m ? Math.max(1, parseInt(m[2], 10) || 1) : 1,
      };
    });
}

function findMatchingProductStandalone(productsList, lineItem) {
  if (lineItem && lineItem.productId) {
    const byId = productsList.find((p) => String(p.id) === String(lineItem.productId));
    if (byId) return byId;
  }
  const key = normalizeProductMatchKeyStandalone(lineItem && lineItem.productName);
  if (key) {
    return productsList.find((p) => normalizeProductMatchKeyStandalone(p.name) === key);
  }
  return null;
}

function validateCartAgainstStockStandalone(cartList, productsList) {
  if (!Array.isArray(cartList) || cartList.length === 0) {
    return { ok: false, message: 'Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt hàng.' };
  }
  const requestedById = {};
  for (let i = 0; i < cartList.length; i++) {
    const entry = cartList[i];
    const qty = Math.round(Number(entry && entry.qty) || 0);
    if (qty <= 0) {
      return { ok: false, message: 'Số lượng đặt mua mỗi sản phẩm phải lớn hơn 0.' };
    }
    const matched = findMatchingProductStandalone(productsList, {
      productId: entry && entry.product && entry.product.id,
      productName: entry && entry.product && entry.product.name,
    });
    if (!matched) continue;
    if (!requestedById[matched.id]) {
      requestedById[matched.id] = { qty: 0, label: matched.name, prod: matched };
    }
    requestedById[matched.id].qty += qty;
  }
  const ids = Object.keys(requestedById);
  for (let j = 0; j < ids.length; j++) {
    const req = requestedById[ids[j]];
    const avail = Math.max(0, Math.round(Number(req.prod.stock) || 0));
    if (avail <= 0 || req.prod.inStock === false) {
      return { ok: false, message: 'Sản phẩm "' + req.label + '" hiện tạm hết hàng trong kho. Vui lòng chọn món khác.' };
    }
    if (req.qty > avail) {
      return { ok: false, message: 'Sản phẩm "' + req.label + '" chỉ còn ' + avail + ' phần trong kho (bạn đang chọn ' + req.qty + '). Vui lòng giảm số lượng.' };
    }
  }
  return { ok: true };
}

function applyOrderStatusTransitionStandalone(productsList, lineItems, prevStatusRaw, nextStatusRaw) {
  const prevState = toOrderLifecycleStateStandalone(prevStatusRaw);
  const nextState = toOrderLifecycleStateStandalone(nextStatusRaw);
  if (prevState === nextState) return { products: productsList, changed: false };

  let stockDeltaSign = 0;
  let soldDeltaSign = 0;
  if (prevState === 'PENDING' && nextState === 'COMPLETED') {
    soldDeltaSign = 1;
  } else if (prevState === 'PENDING' && nextState === 'CANCELLED') {
    stockDeltaSign = 1;
  } else if (prevState === 'COMPLETED' && nextState === 'CANCELLED') {
    stockDeltaSign = 1;
    soldDeltaSign = -1;
  } else if (prevState === 'COMPLETED' && nextState === 'PENDING') {
    soldDeltaSign = -1;
  } else if (prevState === 'CANCELLED' && nextState === 'PENDING') {
    stockDeltaSign = -1;
  } else if (prevState === 'CANCELLED' && nextState === 'COMPLETED') {
    stockDeltaSign = -1;
    soldDeltaSign = 1;
  }

  if (stockDeltaSign === 0 && soldDeltaSign === 0) return { products: productsList, changed: false };

  const qtyById = {};
  (lineItems || []).forEach((it) => {
    const q = Math.max(0, Math.round(Number(it.quantity) || 0));
    if (q <= 0) return;
    const matched = findMatchingProductStandalone(productsList, it);
    if (!matched) return;
    qtyById[matched.id] = (qtyById[matched.id] || 0) + q;
  });

  let changed = false;
  const nextProducts = productsList.map((p) => {
    const qty = qtyById[p.id] || 0;
    if (qty <= 0) return p;
    changed = true;
    const curStock = Math.max(0, Math.round(Number(p.stock) || 0));
    const curSold = getProductSoldCountStandalone(p);
    const nextStock = Math.max(0, curStock + stockDeltaSign * qty);
    const nextSold = Math.max(0, curSold + soldDeltaSign * qty);
    return {
      ...p,
      stock: nextStock,
      inStock: nextStock > 0,
      soldCount: nextSold,
      sold_count: nextSold,
    };
  });
  return { products: nextProducts, changed };
}

function executeAtomicOrderInventoryStandalone(productsList, itemsList, orderStatusRaw) {
  if (!Array.isArray(itemsList) || itemsList.length === 0) {
    return { success: false, products: productsList, changed: false, message: 'Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt hàng.' };
  }
  const lifecycle = toOrderLifecycleStateStandalone(orderStatusRaw || 'PENDING');
  if (lifecycle === 'CANCELLED') {
    return { success: true, products: productsList, changed: false, message: 'Đơn hủy không trừ tồn kho.' };
  }

  // Sắp xếp productId tăng dần (chống Deadlock khi nhiều người mua đồng thời)
  const sortedItems = [...itemsList].sort((a, b) =>
    String((a && (a.productId || a.id || a.productName || a.name)) || '').localeCompare(
      String((b && (b.productId || b.id || b.productName || b.name)) || '')
    )
  );

  const aggregated = {};
  const aggOrder = [];
  for (let i = 0; i < sortedItems.length; i++) {
    const it = sortedItems[i];
    const qty = Math.round(Number(it && (it.quantity !== undefined ? it.quantity : it.qty)) || 0);
    if (qty <= 0) {
      return { success: false, products: productsList, changed: false, message: 'Số lượng đặt mua mỗi sản phẩm phải lớn hơn 0.' };
    }
    const matched = findMatchingProductStandalone(productsList, {
      productId: it && (it.productId || it.id),
      productName: it && (it.productName || it.name),
    });
    if (!matched) continue;
    if (!aggregated[matched.id]) {
      aggregated[matched.id] = { qty: 0, prod: matched };
      aggOrder.push(matched.id);
    }
    aggregated[matched.id].qty += qty;
  }

  // Kiểm tra nguyên tử (all-or-nothing): toàn bộ sản phẩm phải đạt stock >= qty
  for (let j = 0; j < aggOrder.length; j++) {
    const req = aggregated[aggOrder[j]];
    const avail = Math.max(0, Math.round(Number(req.prod.stock) || 0));
    if (req.prod.inStock === false || avail < req.qty) {
      return {
        success: false,
        products: productsList,
        changed: false,
        message: 'Sản phẩm "' + req.prod.name + '" không đủ số lượng tồn kho để bán! (Còn ' + avail + ', cần ' + req.qty + ')',
      };
    }
  }

  // Trừ tồn kho và cộng sold_count (nếu COMPLETED) trong 1 bước duy nhất
  const incrementSold = lifecycle === 'COMPLETED';
  let changed = false;
  const nextProducts = productsList.map((p) => {
    const req = aggregated[p.id];
    if (!req || req.qty <= 0) return p;
    changed = true;
    const curStock = Math.max(0, Math.round(Number(p.stock) || 0));
    const nextStock = Math.max(0, curStock - req.qty);
    const curSold = getProductSoldCountStandalone(p);
    const nextSold = incrementSold ? curSold + req.qty : curSold;
    return {
      ...p,
      stock: nextStock,
      inStock: nextStock > 0,
      soldCount: nextSold,
      sold_count: nextSold,
    };
  });

  return {
    success: true,
    products: nextProducts,
    changed,
    message: incrementSold ? 'Bán hàng thành công và đã cập nhật kho!' : 'Đặt hàng thành công và đã giữ hàng trong kho!',
  };
}

async function tryInvokeSupabaseAtomicOrderRpcStandalone(sbClient, payload) {
  if (!sbClient || !payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    return { ok: false, skipped: true };
  }
  try {
    const sorted = [...payload.items].sort((a, b) => String(a.productId).localeCompare(String(b.productId)));
    const { error } = await sbClient.rpc('process_successful_order', {
      p_items: sorted,
      p_status: payload.status || 'PENDING',
      p_order_uuid: payload.orderUuid || null,
      p_order_code: payload.orderCode || null,
      p_customer_name: payload.customerName || null,
      p_customer_phone: payload.customerPhone || null,
    });
    if (!error) return { ok: true };
    const msg = String(error.message || '');
    if (error.code === '42883' || error.code === 'PGRST202' || /does not exist|could not find the function/i.test(msg)) {
      return { ok: false, skipped: true };
    }
    return { ok: false, error: msg || 'Không đủ số lượng tồn kho trên máy chủ.' };
  } catch (err) {
    return { ok: false, skipped: true };
  }
}

const ORDER_INVENTORY_LEDGER_KEY_STANDALONE = 'hltx_order_inventory_ledger_v1';

function readOrderInventoryLedgerStandalone() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ORDER_INVENTORY_LEDGER_KEY_STANDALONE);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function recordOrderInventoryLedgerStandalone(orderKey, state) {
  const key = String(orderKey || '').trim();
  if (!key || typeof window === 'undefined') return;
  try {
    const ledger = readOrderInventoryLedgerStandalone();
    ledger[key] = { state, updatedAt: new Date().toISOString() };
    const entries = Object.entries(ledger);
    const trimmed = entries.length > 500
      ? Object.fromEntries(
          entries
            .sort((a, b) => String((b[1] && b[1].updatedAt) || '').localeCompare(String((a[1] && a[1].updatedAt) || '')))
            .slice(0, 500)
        )
      : ledger;
    localStorage.setItem(ORDER_INVENTORY_LEDGER_KEY_STANDALONE, JSON.stringify(trimmed));
  } catch (e) {}
}

function getAuthoritativeOrderInventoryStateStandalone(orderKey, fallbackStatusRaw) {
  const key = String(orderKey || '').trim();
  if (key) {
    const ledger = readOrderInventoryLedgerStandalone();
    const rec = ledger[key];
    if (rec && (rec.state === 'PENDING' || rec.state === 'COMPLETED' || rec.state === 'CANCELLED')) {
      return rec.state;
    }
  }
  return toOrderLifecycleStateStandalone(fallbackStatusRaw);
}

async function tryInvokeSupabaseCancelOrderRpcStandalone(sbClient, orderUuid) {
  if (!sbClient || !orderUuid) return { ok: false, skipped: true };
  try {
    const { data, error } = await sbClient.rpc('cancel_order_safely', {
      p_order_uuid: orderUuid,
      p_order_id: null,
    });
    if (!error) {
      if (data && data.alreadyCancelled) {
        return { ok: false, alreadyCancelled: true };
      }
      if (data && data.notFound) {
        return { ok: false, skipped: true };
      }
      return { ok: true };
    }
    const msg = String(error.message || '');
    if (error.code === '42883' || error.code === 'PGRST202' || /does not exist|could not find the function/i.test(msg)) {
      return { ok: false, skipped: true };
    }
    return { ok: false, error: msg || 'Không thể hủy đơn hàng trên máy chủ.' };
  } catch (err) {
    return { ok: false, skipped: true };
  }
}

function normalizeReviewRatingStandalone(raw) {
  const num = Math.round(Number(raw) || 5);
  return Math.min(5, Math.max(1, num));
}

function normalizeProductReviewStandalone(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const productId = String(raw.productId || raw.product_code || raw.product_id || '').trim();
  const customerName = String(raw.customerName || raw.customer_name || '').trim();
  if (!productId || !customerName) return null;
  const id = String(raw.id || raw.review_uuid || ('rev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7))).trim();
  const rating = normalizeReviewRatingStandalone(raw.rating);
  const purchasedQuantity = Math.max(1, Math.round(Number(raw.purchasedQuantity !== undefined ? raw.purchasedQuantity : (raw.purchased_quantity !== undefined ? raw.purchased_quantity : 1)) || 1));
  const comment = String(raw.comment || '').trim();
  const createdAt = String(raw.createdAt || raw.created_at || new Date().toISOString());
  const orderId = (raw.orderId || raw.order_uuid) ? String(raw.orderId || raw.order_uuid) : undefined;
  const orderCode = (raw.orderCode || raw.order_code) ? String(raw.orderCode || raw.order_code) : undefined;
  const customerPhone = (raw.customerPhone || raw.customer_phone) ? String(raw.customerPhone || raw.customer_phone) : undefined;
  const verifiedPurchase = raw.verifiedPurchase !== undefined ? Boolean(raw.verifiedPurchase) : (raw.verified_purchase !== undefined ? Boolean(raw.verified_purchase) : true);
  return { id, productId, orderId, orderCode, customerName, customerPhone, purchasedQuantity, rating, comment, createdAt, verifiedPurchase };
}

function mergeProductReviewsStandalone() {
  const byKey = {};
  for (let a = 0; a < arguments.length; a++) {
    const list = arguments[a];
    if (!Array.isArray(list)) continue;
    for (let i = 0; i < list.length; i++) {
      const item = normalizeProductReviewStandalone(list[i]);
      if (!item) continue;
      const dedupKey = item.orderId ? (item.orderId + '::' + item.productId) : item.id;
      const existing = byKey[dedupKey];
      const nextT = new Date(item.createdAt || 0).getTime() || 0;
      const prevT = existing ? (new Date(existing.createdAt || 0).getTime() || 0) : -1;
      if (!existing || nextT >= prevT) {
        byKey[dedupKey] = item;
      }
    }
  }
  return Object.values(byKey).sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0));
}

// Truy vấn 1: SELECT COUNT(*) AS total_reviews, ROUND(AVG(rating), 1) AS average_rating FROM product_reviews WHERE product_id = ?
function computeProductReviewSummaryStandalone(reviewsList, productId, fallbackRating) {
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const target = String(productId || '').trim();
  const matching = (Array.isArray(reviewsList) ? reviewsList : []).filter((r) => r && String(r.productId || '').trim() === target);
  let sum = 0;
  for (let i = 0; i < matching.length; i++) {
    const star = normalizeReviewRatingStandalone(matching[i].rating);
    breakdown[star] = (breakdown[star] || 0) + 1;
    sum += star;
  }
  const totalReviews = matching.length;
  const averageRating = totalReviews > 0 ? Math.round((sum / totalReviews) * 10) / 10 : normalizeProductRatingStandalone(fallbackRating);
  return { totalReviews, averageRating, hasReviews: totalReviews > 0, breakdown };
}

// Truy vấn 2: SELECT pr.rating, pr.comment, pr.created_at, u.full_name AS customer_name, oi.quantity AS purchased_quantity ... ORDER BY pr.created_at DESC
function getProductReviewsDetailStandalone(reviewsList, productId) {
  const target = String(productId || '').trim();
  return (Array.isArray(reviewsList) ? reviewsList : [])
    .filter((r) => r && String(r.productId || '').trim() === target)
    .sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0));
}

function findVerifiedOrderForProductStandalone(ordersList, productId, productName, phoneOrCode) {
  const rawQuery = String(phoneOrCode || '').trim();
  if (!rawQuery) return null;
  const cleanPhone = rawQuery.replace(/[\\s.\\-()+]+/g, '').trim();
  const upperCode = rawQuery.toUpperCase();
  const targetPid = String(productId || '').trim();
  const targetNormName = normalizeProductNameStandalone(productName);

  const candidates = (Array.isArray(ordersList) ? ordersList : [])
    .filter((o) => {
      if (!o || typeof o !== 'object') return false;
      if (toOrderLifecycleStateStandalone(o.status) === 'CANCELLED') return false;
      const ordPhone = String(o.customer_phone || o.customerPhone || o.phone || '').replace(/[\\s.\\-()+]+/g, '').trim();
      const ordCode = String(o.order_code || o.orderCode || '').trim().toUpperCase();
      const phoneMatch = cleanPhone.length >= 8 && ordPhone.length >= 8 && (ordPhone === cleanPhone || ordPhone.endsWith(cleanPhone) || cleanPhone.endsWith(ordPhone));
      const codeMatch = Boolean(ordCode && (ordCode === upperCode || ordCode.includes(upperCode)));
      return phoneMatch || codeMatch;
    })
    .sort((a, b) => (new Date(b.created_at || b.createdAt || 0).getTime() || 0) - (new Date(a.created_at || a.createdAt || 0).getTime() || 0));

  for (let i = 0; i < candidates.length; i++) {
    const ord = candidates[i];
    const lineItems = extractOrderLineItemsStandalone(ord);
    let qtySum = 0;
    for (let j = 0; j < lineItems.length; j++) {
      const it = lineItems[j];
      const itemPid = String(it.productId || '').trim();
      const itemNormName = normalizeProductNameStandalone(it.productName);
      const matched = (itemPid && itemPid === targetPid) || (itemNormName && targetNormName && (itemNormName === targetNormName || itemNormName.includes(targetNormName) || targetNormName.includes(itemNormName)));
      if (matched) qtySum += Math.max(1, Math.round(Number(it.quantity) || 1));
    }
    if (qtySum > 0) {
      return {
        orderId: String(ord.id || ''),
        orderCode: String(ord.order_code || ord.orderCode || String(ord.id || '').slice(-8).toUpperCase()),
        customerName: String(ord.customer_name || ord.customerName || 'Khách hàng Hạt Lành').trim(),
        customerPhone: String(ord.customer_phone || ord.customerPhone || ord.phone || '').trim(),
        purchasedQuantity: qtySum,
        status: String(ord.status || ''),
      };
    }
  }
  return null;
}

function formatReviewDateStandalone(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
}

async function fetchProductReviewsFromSupabaseStandalone(sbClient) {
  if (!sbClient) return [];
  try {
    const { data, error } = await sbClient
      .from('product_reviews')
      .select('id, review_uuid, product_code, order_uuid, order_code, customer_name, customer_phone, purchased_quantity, rating, comment, verified_purchase, created_at')
      .order('created_at', { ascending: false })
      .limit(400);
    if (error || !Array.isArray(data)) return [];
    return data.map((row) => normalizeProductReviewStandalone({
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
    })).filter(Boolean);
  } catch (e) {
    return [];
  }
}

async function submitProductReviewToSupabaseStandalone(sbClient, review) {
  if (!sbClient) return { ok: false, skipped: true };
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(review.orderId || ''));
    const { error } = await sbClient.rpc('submit_verified_product_review', {
      p_product_code: review.productId,
      p_customer_name: review.customerName,
      p_rating: normalizeReviewRatingStandalone(review.rating),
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
      return { ok: false, error: 'Đơn hàng này đã gửi đánh giá cho sản phẩm này rồi!' };
    }
    const { error: insErr } = await sbClient.from('product_reviews').insert([{
      product_code: review.productId,
      order_uuid: isUuid ? review.orderId : null,
      order_code: review.orderCode || null,
      customer_name: review.customerName,
      customer_phone: review.customerPhone || null,
      purchased_quantity: Math.max(1, Math.round(review.purchasedQuantity || 1)),
      rating: normalizeReviewRatingStandalone(review.rating),
      comment: review.comment,
      verified_purchase: review.verifiedPurchase,
    }]);
    if (!insErr) return { ok: true };
    if (insErr.code === '23505') return { ok: false, error: 'Đơn hàng này đã gửi đánh giá cho sản phẩm này rồi!' };
    return { ok: false, skipped: true };
  } catch (e) {
    return { ok: false, skipped: true };
  }
}

async function deleteProductReviewFromSupabaseStandalone(sbClient, reviewId) {
  if (!sbClient || !reviewId) return;
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(reviewId));
    if (isUuid) {
      await sbClient.from('product_reviews').delete().eq('review_uuid', reviewId);
    } else if (/^\\d+$/.test(String(reviewId))) {
      await sbClient.from('product_reviews').delete().eq('id', Number(reviewId));
    }
  } catch (e) {}
}

function buildOrderReviewActionUrlStandalone(orderCode, productId, customerPhone) {
  const qs = new URLSearchParams();
  if (orderCode) qs.set('reviewOrder', String(orderCode));
  if (productId) qs.set('reviewProduct', String(productId));
  if (customerPhone) qs.set('reviewPhone', String(customerPhone));
  const str = qs.toString();
  return str ? ('/?' + str) : '/';
}

async function triggerRealTimeReviewRequestStandalone(payload) {
  const actionUrl = buildOrderReviewActionUrlStandalone(payload.orderId, payload.productId, payload.customerPhone);
  const origin = (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) ? window.location.origin : '';
  const fallbackLink = origin ? (origin + actionUrl) : actionUrl;
  if (!origin) {
    return { ok: true, reviewLink: fallbackLink, pushSent: false, emailSent: false, channelsNotConfigured: true };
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
          full_name: payload.customerName || 'Quý khách',
          email: payload.customerEmail || undefined,
          fcm_token: payload.fcmToken || undefined,
        },
        orderId: payload.orderId,
        productNames: payload.productNames || 'Nông sản sạch Hạt Lành Tràng Xá',
        actionUrl,
        forceResend: Boolean(payload.forceResend),
      }),
    });
    if (!resp.ok) {
      return { ok: false, reviewLink: fallbackLink, pushSent: false, emailSent: false };
    }
    const data = await resp.json();
    const pushSent = Boolean(data && data.channels && data.channels.push && data.channels.push.sent);
    const emailSent = Boolean(data && data.channels && data.channels.email && data.channels.email.sent);
    return {
      ok: Boolean(data && data.ok),
      reviewLink: (data && data.reviewLink) ? data.reviewLink : fallbackLink,
      pushSent,
      emailSent,
      deduplicated: Boolean(data && data.deduplicated),
    };
  } catch (err) {
    return { ok: true, reviewLink: fallbackLink, pushSent: false, emailSent: false, channelsNotConfigured: true };
  }
}

const BAKED = (() => {
  try {
    const el = document.getElementById('hltx-baked-data');
    return el ? JSON.parse(el.textContent || '{}') : {};
  } catch (e) {
    return {};
  }
})();

const DEFAULT_SUPABASE_URL_EMBED = '${DEFAULT_SUPABASE_URL}';
const DEFAULT_SUPABASE_ANON_KEY_EMBED = '${DEFAULT_SUPABASE_ANON_KEY}';
const CLOUD_SAVED_TOAST = '✅ Đã lưu vĩnh viễn lên đám mây!';
const SITE_CONTENT_TABLE = 'site_content';
const SITE_CONTENT_ROW_ID = 'main_config';

function normalizeSupabaseUrlStandalone(rawUrl) {
  const cleaned = String(rawUrl || '').trim();
  if (!cleaned) return DEFAULT_SUPABASE_URL_EMBED;
  return cleaned
    .replace(/\\/rest\\/v1\\/?$/i, '')
    .replace(/\\/realtime\\/v1\\/?$/i, '')
    .replace(/\\/+$/, '');
}

const LS_KEYS = {
  PRODUCTS: 'hltx_standalone_products_v4',
  STORIES: 'hltx_seed_stories_v1',
  JOURNEY: 'hltx_startup_journey_v1',
  HOTLINE: 'hltx_hotline_v1',
  MEMBERS: 'hltx_seed_sower_members_v1',
  VIDEOS: 'hatlanh_videos_metadata_v1',
  EVIDENCES: 'hltx_admin_evidence_photos_v1',
  LINK_QR: 'hatlanh_link_qr_evidences_v1',
  CIRCULAR: 'hatlanh_circular_items_v1',
  IMPACT: 'hatlanh_impact_items_v1',
  MESSAGES: 'hltx_project_messages_v1',
  HAT_MAP_ZONES: 'hltx_hat_map_zones_v1',
  PRODUCT_REVIEWS: 'hltx_product_reviews_v1',
  ORDERS: 'hltx_orders_backup_v1',
  LOGO: 'hl_trang_xa_official_logo_v3',
  SUPABASE: 'hltx_supabase_sync_cfg_v1',
  ADMIN: 'hltx_standalone_admin_auth_v1',
};

const CATEGORY_LABELS = {
  all: 'Tất cả sản phẩm',
  'muoi-vung': 'Muối vừng',
  'keo-lac': 'Kẹo lạc',
  'bot-ngu-coc': 'Ngũ cốc',
  'sua-hat': 'Sữa hạt',
  combo: 'Combo quà',
};

const NAV_ITEMS = [
  ['dau-trang', 'Trang chủ'],
  ['gian-hang', 'Sản phẩm'],
  ['nguoi-gieo-hat', 'Người gieo hạt'],
  ['minh-chung-du-an', 'Minh chứng'],
  ['truy-xuat', 'Passport'],
  ['hat-map', 'Hạt Map'],
  ['hat-story', 'Hạt Story'],
  ['pitch-brand-hub', 'Pitch'],
];

const STORY_DOORS = [
  {
    target: 'gian-hang',
    badge: 'SẢN PHẨM 500G',
    title: 'Muối vừng, kẹo lạc & ngũ cốc',
    subtitle: 'Hương vị rang xay thủ công quy cách 500g từ hạt sạch Tràng Xá',
    icon: 'ShoppingBag',
  },
  {
    target: 'nguoi-gieo-hat',
    badge: 'NGƯỜI GIEO HẠT',
    title: 'Sản phẩm nối với con người',
    subtitle: 'Nhóm dự án, giáo viên hướng dẫn, chuyên gia & người làm nguyên liệu',
    icon: 'Users',
  },
  {
    target: 'hat-map',
    badge: 'VÙNG NGUYÊN LIỆU',
    title: 'Đất & người Tràng Xá',
    subtitle: 'Lạc đỏ, vừng vàng, đỗ quê từ vùng đất Thái Nguyên',
    icon: 'MapPin',
  },
  {
    target: 'su-tich-hat',
    badge: 'SỰ TÍCH CÁC HẠT',
    title: 'Câu chuyện sau mỗi hạt',
    subtitle: 'Sự tích, truyền kể dân gian và tâm huyết giữ nghề',
    icon: 'BookOpen',
  },
  {
    target: 'truy-xuat',
    badge: 'TRUY XUẤT QR',
    title: 'Hộ chiếu số từng mẻ',
    subtitle: 'Minh bạch mã mẻ, ngày rang và nguồn gốc nguyên liệu',
    icon: 'QrCode',
  },
  {
    target: 'tuan-hoan-tac-dong',
    badge: 'GIÁ TRỊ XANH',
    title: 'Khởi nghiệp bền vững',
    subtitle: '3 không, bao bì gọn nhẹ và lan tỏa giá trị địa phương',
    icon: 'Leaf',
  },
];

const SEED_STORIES = [
  {
    id: 'story-lac',
    seedName: 'Lạc Đỏ Quê Nhà',
    tag: 'Sự tích & Hồn cốt hạt đất',
    title: 'Câu chuyện củ lạc đỏ vùi mình trong đất ấm',
    legendOrigin:
      'Dân gian vẫn nhắc đến nét đặc biệt của cây lạc: sau khi hoa nở vàng tươi trên giàn lá xanh, cuống hoa lại khéo léo cúi gập xuống, chui sâu vào lòng đất tơi xốp để kết trái. Người xưa ví đức tính ấy như sự khiêm nhường, âm thầm vun đắp ngọt bùi cho đời.',
    meaning:
      'Trên triền đồi và bãi đất ven chân núi Tràng Xá, hạt lạc đỏ có lớp vỏ lụa tím hồng mỏng, nhân chắc và đậm vị. Khi rang chín tới rồi giã cùng vừng hoặc nấu kẹo mạch nha, hương lạc lan tỏa ấm áp như tình người vùng cao.',
    linkedCategory: 'muoi-vung',
    linkedCategoryLabel: 'Muối vừng',
  },
  {
    id: 'story-vung',
    seedName: 'Hạt Vừng (Mè Vàng & Mè Đen)',
    tag: 'Truyền thuyết hạt nhỏ sức lớn',
    title: 'Hạt vừng nhỏ bé và lời nhắc về sự chắt chiu',
    legendOrigin:
      'Trong kho tàng truyện kể dân gian, hạt vừng vốn nhỏ xíu, nằm gọn trong những quả nang mảnh mai nhưng lại chứa nguồn dầu thơm ngát. Người xưa dùng hình ảnh "hạt vừng" để nói về những điều tưởng nhỏ bé mà lại mở ra kho báu của sự kiên nhẫn và tỉ mỉ.',
    meaning:
      'Làm nên mẻ muối vừng ngon phải qua nhiều công đoạn: đãi sạch sạn cát, phơi nắng giòn rồi đảo đều tay trên lửa nhỏ cho hạt nổ lách tách, dậy mùi thơm thanh tao mà không bị cháy đắng.',
    linkedCategory: 'muoi-vung',
    linkedCategoryLabel: 'Muối vừng',
  },
  {
    id: 'story-do-den',
    seedName: 'Đỗ Đen Xanh Lòng',
    tag: 'Văn hóa ẩm thực & Sức khỏe',
    title: 'Hạt đỗ đen mang "lòng ngọc xanh" mát lành',
    legendOrigin:
      'Theo quan niệm dân gian, sắc đen bên ngoài tượng trưng cho sự vững chãi của đất mẹ, còn lõi xanh ngọc bích bên trong gợi lên sức sống tươi mát, thanh khiết. Từ bao đời, hạt đỗ đen xanh lòng hiện diện trong những thức quà giải nhiệt, bồi bổ cho gia đình.',
    meaning:
      'Khi rang chín, hạ thổ và phối trộn cùng các loại hạt ngũ cốc, đỗ đen xanh lòng tạo nên vị bùi sâu, thanh mát, góp phần làm phong phú thêm giá trị dinh dưỡng của từng thìa bột ngũ cốc.',
    linkedCategory: 'bot-ngu-coc',
    linkedCategoryLabel: 'Ngũ cốc',
  },
  {
    id: 'story-gao-nep',
    seedName: 'Gạo Lứt & Nếp Quê',
    tag: 'Hạt ngọc của đất trời',
    title: 'Hạt lúa nếp dẻo thơm và mạch nha ngọt lành',
    legendOrigin:
      'Hạt lúa từ ngàn đời là "hạt ngọc" nuôi lớn bao thế hệ. Khi hạt nếp cái hòa quyện cùng mầm lúa mạch lên men tự nhiên tạo thành giọt mạch nha vàng óng, trong trẻo, người làm kẹo lạc có thêm chất kết dính thanh dịu mà không cần đường hóa học.',
    meaning:
      'Sự kết hợp giữa hạt lạc giòn rụm, vừng thơm và mạch nha dẻo quánh gợi nhắc những phiên chợ quê, những món quà vặt tuổi thơ mộc mạc mà khó quên.',
    linkedCategory: 'keo-lac',
    linkedCategoryLabel: 'Kẹo lạc',
  },
  {
    id: 'story-hat-sen',
    seedName: 'Hạt Sen & Đỗ Tương',
    tag: 'Tinh hoa ngũ cốc',
    title: 'Hạt sen thanh tịnh và đỗ tương đậm đà',
    legendOrigin:
      'Nếu đỗ tương (đậu nành) mang vẻ mộc mạc, giàu đạm nuôi dưỡng sức bền bỉ thì hạt sen lại gắn với sự an yên, thanh nhã của đầm quê. Hai nguồn hạt tưởng khác biệt khi hòa quyện trong ngũ cốc lại bổ trợ nhau trọn vẹn.',
    meaning:
      'Mỗi hũ bột ngũ cốc Hạt Lành Tràng Xá là sự giao thoa của nhiều loại hạt quê, hướng tới bữa sáng nhanh gọn, lành mạnh cho người bận rộn, học sinh và người lớn tuổi.',
    linkedCategory: 'bot-ngu-coc',
    linkedCategoryLabel: 'Ngũ cốc',
  },
  {
    id: 'story-mac-ca',
    seedName: 'Hạt Mắc Ca Đồi Tràng Xá',
    tag: 'Nữ hoàng các loại hạt',
    title: 'Hạt mắc ca vỏ cứng ôm trọn nhân bơ ngọt lành',
    legendOrigin:
      'Được mệnh danh là "nữ hoàng của các loại hạt", cây mắc ca vươn tán xanh bền bỉ trên những triền đồi thoáng gió, chắt chiu nắng sương nhiều năm mới kết nên từng chùm quả tròn căng. Dưới lớp vỏ nâu cứng cáp như chiếc áo giáp tự nhiên là phần nhân trắng kem béo ngậy, biểu tượng cho thành quả ngọt lành dành cho sự kiên trì.',
    meaning:
      'Tại các vườn mắc ca sạch ở xóm Là Bo, xã Tràng Xá, tỉnh Thái Nguyên, quả mắc ca được thu hái khi chín già tự nhiên, phơi sấy cẩn thận rồi nứt vỏ vừa tầm. Nhân hạt giòn tan, thơm dịu vị bơ sữa tự nhiên — dùng ăn trực tiếp hay xay nấu sữa hạt mắc ca đều béo ngậy, giàu Omega và dưỡng chất tốt cho trí não, tim mạch mỗi ngày.',
    linkedCategory: 'sua-hat',
    linkedCategoryLabel: 'Sữa hạt',
  },
];

const MACADAMIA_DEFAULT_STORY = SEED_STORIES[SEED_STORIES.length - 1];
const LS_DISMISSED_STORIES_KEY = 'hltx_dismissed_seed_stories_v1';

function getDismissedDefaultStoriesStandalone() {
  try {
    const raw = localStorage.getItem(LS_DISMISSED_STORIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function ensureDefaultSeedStoriesStandalone(list) {
  const base = Array.isArray(list) && list.length > 0 ? list : SEED_STORIES;
  const dismissed = getDismissedDefaultStoriesStandalone();
  if (dismissed.includes(MACADAMIA_DEFAULT_STORY.id)) return base;
  const migrated = base.map((s) => {
    if (
      s &&
      s.id === MACADAMIA_DEFAULT_STORY.id &&
      s.linkedCategory === 'bot-ngu-coc' &&
      s.linkedCategoryLabel === 'Ngũ cốc'
    ) {
      return {
        ...s,
        meaning: MACADAMIA_DEFAULT_STORY.meaning,
        linkedCategory: MACADAMIA_DEFAULT_STORY.linkedCategory,
        linkedCategoryLabel: MACADAMIA_DEFAULT_STORY.linkedCategoryLabel,
      };
    }
    return s;
  });
  const hasMacadamia = migrated.some((s) => {
    const txt = String((s && s.id) || '') + ' ' + String((s && s.seedName) || '') + ' ' + String((s && s.title) || '');
    const low = txt.toLowerCase();
    return (
      (s && s.id === MACADAMIA_DEFAULT_STORY.id) ||
      low.includes('mắc ca') ||
      low.includes('mac ca') ||
      low.includes('macca') ||
      low.includes('macadamia')
    );
  });
  return hasMacadamia ? migrated : [...migrated, MACADAMIA_DEFAULT_STORY];
}

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Tuyển hạt đất đồi Tràng Xá',
    desc: 'Thu mua trực tiếp lạc nhân đỏ, vừng vàng và đậu bản địa từ các hộ nông dân xã Tràng Xá, tỉnh Thái Nguyên; loại bỏ toàn bộ hạt lép, hạt ẩm mốc bằng tay.',
  },
  {
    num: '02',
    title: 'Rửa sạch & Phơi nắng tự nhiên',
    desc: 'Hạt được đãi sạch bụi đất qua nước giếng trong, để ráo và phơi đều dưới nắng gió trung du để giữ trọn độ giòn bùi nguyên bản.',
  },
  {
    num: '03',
    title: 'Rang thủ công lửa nhỏ từng mẻ',
    desc: 'Rang từng loại hạt riêng biệt trên chảo gang dày, đảo đều tay đến khi chín vàng thấu nhân, tuyệt đối không dùng dầu công nghiệp hay hương liệu.',
  },
  {
    num: '04',
    title: 'Đóng hũ kín khí & Dán mã QR mẻ rang',
    desc: 'Thành phẩm để nguội tự nhiên, đóng hũ thủy tinh hoặc túi kraft zip hút ẩm ngay trong ngày và dán tem QR truy xuất ngày rang cụ thể.',
  },
];

const BRAND_SWATCHES = [
  { name: 'Xanh Lá Mạ Chủ Đạo', hex: '#16A34A', role: 'Màu nhận diện nổi trội · Sức sống mầm xanh Tràng Xá' },
  { name: 'Xanh Mầm Non Tươi Sáng', hex: '#22C55E', role: 'Hành động chính, lá mầm nảy chồi & viền nổi khối 6D' },
  { name: 'Nền Xanh Mạ Non', hex: '#ECFDF5', role: 'Bề mặt trang chủ nhẹ dịu, tươi mát & thoáng mắt' },
  { name: 'Sắc Xanh Rừng Sâu', hex: '#14532D', role: 'Chữ tiêu đề đậm độ tương phản cao, vững chãi' },
  { name: 'Vàng Giá Trị Nông Sản', hex: '#D97706', role: 'Điểm nhấn sắc lạc rang & mật mạch nha' },
];

const JOURNEY_STEPS = [
  { step: 1, title: 'Ý tưởng', description: 'Xác định giá trị nông sản bản địa Tràng Xá (lạc đỏ, vừng, các loại đỗ) có thể phát triển thành sản phẩm.' },
  { step: 2, title: 'Khảo sát vấn đề', description: 'Tìm hiểu khó khăn trong kể câu chuyện, truy xuất nguồn gốc và nâng cao giá trị nông sản địa phương.' },
  { step: 3, title: 'Khảo sát khách hàng', description: 'Tìm hiểu nhu cầu tiêu dùng sản phẩm sạch, dinh dưỡng và hành vi mua sắm thực tế.' },
  { step: 4, title: 'Nghiên cứu nguyên liệu', description: 'Tập trung vào đặc sản lạc đỏ Tràng Xá kết hợp vừng, hạt sen, đỗ xanh, đỗ đen giàu dinh dưỡng.' },
  { step: 5, title: 'Thử nghiệm', description: 'Chế biến thử các dòng sản phẩm (muối vừng, kẹo lạc, ngũ cốc, sữa hạt), ghi chép phản hồi và cải tiến công thức.' },
  { step: 6, title: 'Xây dựng thương hiệu', description: 'Phát triển định vị Local × Modern × Natural × Technology × Storytelling cho Hạt Lành Tràng Xá.' },
  { step: 7, title: 'Chuyển đổi số', description: 'Xây dựng Hạt Passport, Hạt Map, Hạt Story và hệ thống truy xuất nguồn gốc QR số.' },
  { step: 8, title: 'Thử nghiệm thị trường', description: 'Đưa sản phẩm tiếp cận người tiêu dùng, đo lường phản ứng thị trường và tối ưu hóa quy trình.' },
];

const DIAGRAM_PIN_SLOTS = [
  { cx: 135, cy: 118 },
  { cx: 285, cy: 86 },
  { cx: 215, cy: 185 },
  { cx: 92, cy: 182 },
  { cx: 332, cy: 162 },
  { cx: 205, cy: 74 },
  { cx: 78, cy: 82 },
  { cx: 338, cy: 108 },
];

const MAP_ZONES = [
  {
    id: 'dong-bo',
    code: 'VÙNG 01 • XÓM ĐÔNG BO',
    title: 'Vùng lạc đỏ & vừng vàng',
    address: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    mapInput: '21.682, 106.038',
    mapQuery: 'Trường THCS Tràng Xá, Thái Nguyên',
    mapUrl: '',
    lat: 21.682,
    lng: 106.038,
    coords: '21.682°N · 106.038°E',
    altitude: 'Đồi đất pha cát • 180m',
    harvest: 'Vụ Xuân (Tháng 5–6) & Vụ Thu (Tháng 10–11)',
    summary: 'Canh tác theo hướng an toàn tại Trường THCS Tràng Xá - Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên, cho hạt lạc đỏ chắc mẩy, giàu dầu bùi và vừng vàng thơm đậm.',
    products: 'Muối vừng truyền thống Tràng Xá, Kẹo Lạc Giòn Tan Truyền Thống',
    cx: 135,
    cy: 118,
  },
  {
    id: 'dau-que',
    code: 'VÙNG 02 • NƯƠNG ĐẬU TRÀNG XÁ',
    title: 'Vùng đậu quê & ngũ cốc',
    address: 'Xã Tràng Xá, tỉnh Thái Nguyên',
    mapInput: '21.694, 106.056',
    mapQuery: 'Xã Tràng Xá, tỉnh Thái Nguyên',
    mapUrl: '',
    lat: 21.694,
    lng: 106.056,
    coords: '21.694°N · 106.056°E',
    altitude: 'Triền đồi trung du • 215m',
    harvest: 'Thu hoạch luân canh quanh năm',
    summary: 'Đậu đen xanh lòng, đậu đỏ, đậu xanh và gạo lứt bản địa được tuyển chọn kỹ lưỡng trước khi rang hạ thổ và xay mịn từng mẻ nhỏ.',
    products: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
    cx: 285,
    cy: 86,
  },
  {
    id: 'xuong-rang',
    code: 'TRUNG TÂM • XƯỞNG BẾP HẠT LÀNH',
    title: 'Xưởng rang thủ công & đóng gói QR',
    address: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    mapInput: '21.675, 106.049',
    mapQuery: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    mapUrl: '',
    lat: 21.675,
    lng: 106.049,
    coords: '21.675°N · 106.049°E',
    altitude: 'Phân hiệu Đông Bo • Xã Tràng Xá',
    harvest: 'Rang mới hàng tuần theo đơn',
    summary: 'Kiểm soát nhiệt độ rang từng mẻ nhỏ trên chảo gang, đóng hũ/túi kín khí ngay trong ngày và dán mã Hạt Passport QR truy xuất minh bạch.',
    products: 'Toàn bộ dòng sản phẩm & Combo Quà Quê',
    cx: 215,
    cy: 185,
  },
];

function parseZoneLocationStandalone(rawInput, address, fallbackQuery) {
  const input = String(rawInput || '').trim();
  const safeAddr = String(address || '').trim() || 'Trường THCS Tràng Xá, Thái Nguyên';
  const isUrl = /^https?:\\/\\//i.test(input);
  let lat;
  let lng;
  const atMatch = input.match(/@(-?\\d+(?:\\.\\d+)?),(-?\\d+(?:\\.\\d+)?)/);
  const bangMatch = input.match(/!3d(-?\\d+(?:\\.\\d+)?)!4d(-?\\d+(?:\\.\\d+)?)/);
  const qCoordMatch = input.match(/[?&](?:q|query|ll)=(-?\\d+(?:\\.\\d+)?),(-?\\d+(?:\\.\\d+)?)/);
  const plainCoordMatch = !isUrl
    ? input.match(/(-?\\d+(?:\\.\\d+)?)\\s*°?\\s*[NSns]?\\s*[,;·•\\s]+\\s*(-?\\d+(?:\\.\\d+)?)\\s*°?\\s*[EWew]?/)
    : null;
  const coordHit = atMatch || bangMatch || qCoordMatch || plainCoordMatch;
  if (coordHit) {
    const pLat = parseFloat(coordHit[1]);
    const pLng = parseFloat(coordHit[2]);
    if (Number.isFinite(pLat) && Number.isFinite(pLng) && Math.abs(pLat) <= 90 && Math.abs(pLng) <= 180) {
      lat = pLat;
      lng = pLng;
    }
  }
  if (lat !== undefined && lng !== undefined) {
    const coords = Math.abs(lat).toFixed(3) + '°' + (lat >= 0 ? 'N' : 'S') + ' · ' + Math.abs(lng).toFixed(3) + '°' + (lng >= 0 ? 'E' : 'W');
    const coordStr = lat + ',' + lng;
    return {
      lat: lat,
      lng: lng,
      coords: coords,
      embedQuery: coordStr,
      externalUrl: isUrl ? input : ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(coordStr)),
    };
  }
  if (isUrl) {
    let extractedQuery = '';
    try {
      const parsed = new URL(input);
      const qParam = parsed.searchParams.get('q') || parsed.searchParams.get('query');
      if (qParam) {
        extractedQuery = qParam;
      } else {
        const placeMatch = parsed.pathname.match(/\\/place\\/([^/]+)/);
        if (placeMatch && placeMatch[1]) {
          extractedQuery = decodeURIComponent(placeMatch[1].replace(/\\+/g, ' '));
        }
      }
    } catch (e) {}
    return {
      coords: 'Vị trí Google Maps',
      embedQuery: extractedQuery || safeAddr,
      externalUrl: input,
    };
  }
  const query = input || fallbackQuery || safeAddr;
  return {
    coords: 'Xã Tràng Xá · Thái Nguyên',
    embedQuery: query,
    externalUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query),
  };
}

function buildZoneEmbedUrlStandalone(zone) {
  const rawInput = (zone && (zone.mapInput || zone.mapUrl)) || (zone && zone.lat !== undefined && zone.lng !== undefined ? (zone.lat + ', ' + zone.lng) : '');
  const loc = parseZoneLocationStandalone(rawInput, zone && zone.address, zone && zone.mapQuery);
  const isDefaultId = zone && (zone.id === 'dong-bo' || zone.id === 'dau-que' || zone.id === 'xuong-rang');
  const query = (zone && zone.mapInput && /^https?:\\/\\//i.test(String(zone.mapInput).trim()))
    ? loc.embedQuery
    : (zone && zone.mapInput && String(zone.mapInput).trim() && !isDefaultId)
      ? loc.embedQuery
      : ((zone && zone.mapQuery) || loc.embedQuery);
  return 'https://maps.google.com/maps?q=' + encodeURIComponent(query) + '&t=&z=14&ie=UTF8&iwloc=&output=embed';
}

function buildZoneDirectionsUrlStandalone(zone) {
  if (zone && zone.mapUrl && /^https?:\\/\\//i.test(String(zone.mapUrl).trim())) {
    return String(zone.mapUrl).trim();
  }
  if (zone && zone.mapInput && /^https?:\\/\\//i.test(String(zone.mapInput).trim())) {
    return String(zone.mapInput).trim();
  }
  const rawInput = (zone && zone.mapInput) || (zone && zone.lat !== undefined && zone.lng !== undefined ? (zone.lat + ', ' + zone.lng) : '');
  const loc = parseZoneLocationStandalone(rawInput, zone && zone.address, zone && zone.mapQuery);
  const query = (zone && zone.id === 'dong-bo' && zone.mapQuery)
    ? zone.mapQuery
    : (zone && zone.mapInput && String(zone.mapInput).trim())
      ? loc.embedQuery
      : ((zone && (zone.mapQuery || zone.address)) || 'Trường THCS Tràng Xá, Thái Nguyên');
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
}

function normalizeZonesStandalone(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return MAP_ZONES;
  const cleaned = raw
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const slot = DIAGRAM_PIN_SLOTS[idx % DIAGRAM_PIN_SLOTS.length];
      const address = String(item.address || '').trim() || 'Xã Tràng Xá, tỉnh Thái Nguyên';
      const mapInput = String(item.mapInput || item.mapUrl || '').trim();
      const loc = parseZoneLocationStandalone(mapInput, address, String(item.mapQuery || ''));
      return {
        id: String(item.id || ('zone-' + (idx + 1))),
        code: String(item.code || ('VÙNG ' + String(idx + 1).padStart(2, '0') + ' • TRÀNG XÁ')),
        title: String(item.title || 'Vùng nguyên liệu Hạt Lành'),
        address: address,
        mapInput: mapInput || (item.lat !== undefined && item.lng !== undefined ? (item.lat + ', ' + item.lng) : ''),
        mapQuery: String(item.mapQuery || loc.embedQuery),
        mapUrl: /^https?:\\/\\//i.test(mapInput) ? mapInput : String(item.mapUrl || ''),
        lat: typeof item.lat === 'number' ? item.lat : loc.lat,
        lng: typeof item.lng === 'number' ? item.lng : loc.lng,
        coords: String(item.coords || loc.coords),
        altitude: String(item.altitude || 'Đồi trung du • Tràng Xá'),
        harvest: String(item.harvest || 'Thu hoạch theo mùa vụ'),
        summary: String(item.summary || ''),
        products: String(item.products || ''),
        cx: typeof item.cx === 'number' ? item.cx : slot.cx,
        cy: typeof item.cy === 'number' ? item.cy : slot.cy,
      };
    });
  return cleaned.length > 0 ? cleaned : MAP_ZONES;
}

function formatQuickZoneLabelStandalone(zone, idx) {
  const code = String((zone && zone.code) || '').trim();
  if (!code) return 'Vùng ' + String(idx + 1).padStart(2, '0') + ' - ' + ((zone && zone.title) || '');
  const parts = code.split(/[·•|-]/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const toTitleCase = (txt) => txt.toLowerCase().replace(/(^|\\s)\\S/g, (ch) => ch.toUpperCase());
    return toTitleCase(parts[0]) + ' - ' + toTitleCase(parts.slice(1).join(' '));
  }
  return code;
}

function formatVND(n) {
  return new Intl.NumberFormat('vi-VN').format(Number(n) || 0) + '₫';
}

function formatDateVN(iso) {
  if (!iso) return '';
  const parts = String(iso).slice(0, 10).split('-');
  if (parts.length === 3) return parts[2] + '/' + parts[1] + '/' + parts[0];
  return iso;
}

function sanitizeExternalUrl(url) {
  const trimmed = String(url || '').trim();
  if (/^https?:\\/\\//i.test(trimmed)) return trimmed;
  return 'https://hatlanhtrangxa.vn';
}

function getQrImgUrl(data, size = 160) {
  return 'https://api.qrserver.com/v1/create-qr-code/?size=' + size + 'x' + size + '&margin=6&ecc=M&bgcolor=ffffff&color=0f5132&data=' + encodeURIComponent(data);
}

const DEFAULT_PRODUCTION_ADDRESS_TRACE =
  'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên';

const SAMPLE_TRACE_PRODUCTS = [
  {
    id: 'sp-1',
    code: 'HL-MV500',
    name: 'Muối vừng truyền thống Tràng Xá',
    batchCode: 'TX-MV-021226',
    mfgDate: '24/12/2026',
    expiryDate: '24/06/2027 (6 tháng kể từ ngày sản xuất)',
    price: 50000,
    weight: 'Hũ 500g',
    origin: 'Hộ trồng lạc & vừng sạch xóm Đông Bo – Tràng Xá, tỉnh Thái Nguyên.',
    productionAddress: DEFAULT_PRODUCTION_ADDRESS_TRACE,
    ingredients:
      'Lạc đỏ Tràng Xá, vừng đen, muối hạt, không chất bảo quản.',
    usage:
      'Dùng trực tiếp với cơm nóng, xôi, cháo hoặc trộn rau củ. Đậy kín nắp sau khi dùng, bảo quản nơi khô ráo thoáng mát. Hạn sử dụng: 6 tháng kể từ ngày sản xuất.',
    storage: 'Đậy kín nắp sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
    hotline: '0817822301',
  },
  {
    id: 'sp-2',
    code: 'HL-KL500',
    name: 'Kẹo Lạc Giòn Tan Truyền Thống',
    batchCode: 'TX-KL-011226',
    mfgDate: '25/12/2026',
    expiryDate: '25/06/2027 (6 tháng kể từ ngày sản xuất)',
    price: 60000,
    weight: 'Hũ nhựa nắp đỏ 500g',
    origin: 'Vùng lạc đỏ Tràng Xá, tỉnh Thái Nguyên.',
    productionAddress: DEFAULT_PRODUCTION_ADDRESS_TRACE,
    ingredients:
      'Lạc đỏ Tràng Xá, đường mía tự nhiên, không chất bảo quản.',
    usage:
      'Ngon nhất khi thưởng thức cùng trà xanh Thái Nguyên ấm nóng. Đậy kín nắp hũ sau mỗi lần mở để giữ trọn độ giòn. Hạn sử dụng: 6 tháng kể từ ngày sản xuất.',
    storage: 'Bảo quản nơi khô ráo, thoáng mát, tránh nơi ẩm ướt hoặc nắng chiếu trực tiếp để giữ độ giòn.',
    hotline: '0817822301',
  },
  {
    id: 'sp-3',
    code: 'HL-NC500',
    name: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
    batchCode: 'TX-NC-301126',
    mfgDate: '06/12/2026',
    expiryDate: '06/06/2027',
    price: 135000,
    weight: 'Hũ 500g',
    origin: 'Liên kết hộ canh tác đậu & ngũ cốc sạch Tràng Xá, tỉnh Thái Nguyên.',
    productionAddress: DEFAULT_PRODUCTION_ADDRESS_TRACE,
    ingredients:
      'Lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen, vừng vàng & vừng đen tuyển chọn – rang chín thủ công và nghiền mịn nguyên chất, thơm bùi tự nhiên, không đường, không chất bảo quản.',
    usage:
      'Pha 3 thìa bột (30g) với 200ml nước ấm 70–80°C, khuấy đều. Có thể thêm sữa tươi hoặc mật ong tùy khẩu vị.',
    storage: 'Đậy kín nắp sau khi dùng, để nơi khô thoáng; nên sử dụng trong vòng 30 ngày sau khi mở.',
    hotline: '0817822301',
  },
  {
    id: 'sp-4',
    code: 'HL-CB1000',
    name: 'Combo Quà Quê Hạt Lành (Muối vừng 500g + Kẹo lạc 500g)',
    batchCode: 'TX-CB-021226',
    mfgDate: '04/12/2026',
    expiryDate: '04/03/2027',
    price: 170000,
    weight: 'Hộp quà 1000g (2 x 500g)',
    origin: 'Tuyển chọn từ các mẻ rang đặc trưng xã Tràng Xá, tỉnh Thái Nguyên.',
    productionAddress: DEFAULT_PRODUCTION_ADDRESS_TRACE,
    ingredients:
      '1 Hũ Muối vừng truyền thống Tràng Xá 500g + 1 Hũ Kẹo Lạc Truyền Thống 500g kèm túi giấy quà tặng và thiệp nguồn gốc.',
    usage:
      'Mỗi sản phẩm trong combo có mã QR truy xuất mẻ rang riêng. Bảo quản nơi khô ráo, tránh nắng trực tiếp.',
    storage: 'Đậy kín nắp sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
    hotline: '0817822301',
  },
  {
    id: 'sp-5',
    code: 'HL-SH330',
    name: 'Sữa Hạt Mắc Ca & Hạt Quê Tràng Xá',
    batchCode: 'TX-SH-051226',
    mfgDate: '08/12/2026',
    expiryDate: '2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh)',
    price: 45000,
    weight: 'Chai thủy tinh 330ml',
    origin: 'Vườn mắc ca xóm Là Bo & hộ trồng hạt sạch xã Tràng Xá, tỉnh Thái Nguyên.',
    productionAddress: DEFAULT_PRODUCTION_ADDRESS_TRACE,
    ingredients:
      'Nhân hạt mắc ca sạch xóm Là Bo – Tràng Xá, lạc đỏ, hạt sen, đậu quê tuyển chọn, nước tinh khiết và đường phèn tự nhiên — không chất bảo quản.',
    usage:
      'Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: 2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh).',
    storage: 'Bảo quản trong ngăn mát tủ lạnh (2–5°C), sử dụng tốt nhất trong 2 - 3 ngày, không để nhiệt độ phòng quá lâu.',
    hotline: '0817822301',
  },
];

const QR_PUBLIC_URL_STORAGE_KEY_STANDALONE = 'hltx_qr_public_base_url_v1';

function isPrivatePreviewHostStandalone() {
  if (typeof window === 'undefined') return false;
  const host = String(window.location.hostname || '').trim().toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.indexOf('ais-dev-') === 0 ||
    host.indexOf('ais-pre-') === 0
  );
}

function getConfiguredQrBaseUrlStandalone(overrideUrl) {
  const extractOrigin = function(raw) {
    try {
      return new URL(raw).origin;
    } catch (e) {
      return String(raw || '').replace(/\\/+$/, '');
    }
  };
  const candidate = String(overrideUrl || '').trim();
  if (/^https?:\\/\\//i.test(candidate)) {
    return extractOrigin(candidate);
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = String(localStorage.getItem(QR_PUBLIC_URL_STORAGE_KEY_STANDALONE) || '').trim();
      if (/^https?:\\/\\//i.test(saved)) {
        return extractOrigin(saved);
      }
    } catch (e) {}
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return window.location.origin;
    }
  }
  return 'https://hatlanhtrangxa.vn';
}

function buildProductVerifyUrl(product, overrideUrl) {
  const origin = getConfiguredQrBaseUrlStandalone(overrideUrl);
  const code = (product && (product.code || product.batchCode)) || 'HL-MV500';
  const lot = (product && (product.lot || product.batchCode || product.code)) || code;
  return origin + '/truy-xuat?code=' + encodeURIComponent(code) + '&lot=' + encodeURIComponent(lot);
}

function buildBatchVerifyUrl(code, overrideUrl, lot) {
  const trimmed = String(code || '').trim();
  if (/^https?:\\/\\//i.test(trimmed)) return trimmed;
  const origin = getConfiguredQrBaseUrlStandalone(overrideUrl);
  const safeCode = trimmed || 'TX-MV-021226';
  const safeLot = String(lot || '').trim() || safeCode;
  return origin + '/truy-xuat?code=' + encodeURIComponent(safeCode) + '&lot=' + encodeURIComponent(safeLot);
}

function formatDirectProductQrTextStandalone(info) {
  return buildProductVerifyUrl(info || {});
}

function getEmbedVideoInfo(url) {
  if (!url) return null;
  const trimmed = url.trim();
  const yt = trimmed.match(/(?:youtube\\.com\\/(?:watch\\?v=|shorts\\/|embed\\/)|youtu\\.be\\/)([a-zA-Z0-9_-]{11})/);
  if (yt && yt[1]) return { type: 'iframe', src: 'https://www.youtube.com/embed/' + yt[1] + '?autoplay=1' };
  const drive = trimmed.match(/drive\\.google\\.com\\/file\\/d\\/([a-zA-Z0-9_-]+)/);
  if (drive && drive[1]) return { type: 'iframe', src: 'https://drive.google.com/file/d/' + drive[1] + '/preview' };
  if (/\\.(mp4|webm|ogg)(\\?.*)?$/i.test(trimmed)) return { type: 'video', src: trimmed };
  return null;
}

function readLocalOrBaked(lsKey, bakedFallback) {
  try {
    const raw = localStorage.getItem(lsKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      if (!Array.isArray(parsed) && parsed) return parsed;
    }
  } catch (e) {}
  return bakedFallback;
}

function compressFileToDataUrl(file, maxWidth = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(String(ev.target.result || '')); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(ev.target.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function copyTextSafe(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  return Promise.resolve();
}

function DefaultLogoSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" className="w-full h-full rounded-full block">
      <defs>
        <linearGradient id="hlLogoGoldStandalone" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="98" fill="url(#hlLogoGoldStandalone)" />
      <circle cx="100" cy="100" r="91" fill="#166534" />
      <circle cx="100" cy="100" r="85" fill="#FEFCE8" />
      <path d="M52 122 Q100 100 148 122 Q132 146 100 148 Q68 146 52 122 Z" fill="#15803D" />
      <ellipse cx="86" cy="116" rx="13" ry="8.5" transform="rotate(-18 86 116)" fill="#B91C1C" />
      <ellipse cx="114" cy="116" rx="13" ry="8.5" transform="rotate(18 114 116)" fill="#D97706" />
      <path d="M100 112 V72" stroke="#15803D" strokeWidth="5" strokeLinecap="round" />
      <path d="M100 88 C74 88, 60 70, 68 54 C85 52, 100 68, 100 88 Z" fill="#16A34A" />
      <path d="M100 80 C126 80, 140 62, 132 46 C115 44, 100 60, 100 80 Z" fill="#4ADE80" />
    </svg>
  );
}

function parseLines(text) {
  const lines = String(text || '').split(/\\n+/).map((s) => s.replace(/^[-•*]\\s*/, '').trim()).filter(Boolean);
  if (lines.length > 1) return lines;
  const single = lines[0] || '';
  if (!single) return [];
  return single.split(/(?<=[.!?])\\s+/).map((s) => s.trim()).filter(Boolean);
}

// --- ĐỒNG BỘ ĐƠN HÀNG ĐÁM MÂY TỰ ĐỘNG 100% (TEXTDB + NTFY + JSONBLOB + LOCALSTORAGE BACKUP + SUPABASE TÙY CHỌN) ---
const CLOUD_CHANNEL_ID = 'hltx_trangxa_orders_cloud_2026';
const CLOUD_CHANNEL_API = 'https://jsonblob.com/api/jsonBlob/019af8e2-7c41-7b90-8e3a-9f4d2c1b8a10';
const CLOUD_TEXTDB_API = 'https://textdb.dev/api/data/' + CLOUD_CHANNEL_ID;
const CLOUD_NTFY_API = 'https://ntfy.sh/' + CLOUD_CHANNEL_ID;
const LOCAL_ORDERS_KEY = 'hltx_orders_backup_v1';
const LEGACY_ORDERS_KEY = 'hltx_orders_v1';
const LOCAL_DELETED_KEY = 'hltx_orders_deleted_ids_v1';
const CLOUD_POLL_INTERVAL_MS = 5000;

const LOCAL_ORDER_MUTATIONS_KEY = 'hltx_admin_order_mutations_v1';

function canonicalizeRealtimeStatusStandalone(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (s === 'đang giao hàng' || s === 'shipping' || s === 'đang giao' || s.indexOf('giao hàng') >= 0) {
    return 'Đang giao hàng';
  }
  if (
    s === 'đã hoàn thành' ||
    s === 'đã giao / đã nhận' ||
    s === 'đã giao' ||
    s === 'delivered' ||
    s === 'completed' ||
    s === 'hoàn thành' ||
    s.indexOf('hoàn thành') >= 0 ||
    s.indexOf('đã nhận') >= 0
  ) {
    return 'Đã hoàn thành';
  }
  if (s === 'đã hủy' || s === 'cancelled' || s === 'canceled' || s === 'hủy đơn' || s.indexOf('hủy') >= 0) {
    return 'Đã hủy';
  }
  return 'Chờ xác nhận';
}

function getOrderTimeMsStandalone(iso) {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return isNaN(ms) ? 0 : ms;
}

const UUID_V4_RE_STANDALONE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateOrderUuidStandalone() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch (e) {}
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function toValidOrderUuidStandalone(rawId) {
  const s = String(rawId || '').trim();
  if (UUID_V4_RE_STANDALONE.test(s)) return s.toLowerCase();
  if (!s) return generateOrderUuidStandalone();
  let h1 = 0xdeadbeef ^ s.length;
  let h2 = 0x41c6ce57 ^ s.length;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ ch, 2246822519);
    h4 = Math.imul(h4 ^ ch, 3266489917);
  }
  const hex =
    ((h1 >>> 0).toString(16).padStart(8, '0')) +
    ((h2 >>> 0).toString(16).padStart(8, '0')) +
    ((h3 >>> 0).toString(16).padStart(8, '0')) +
    ((h4 >>> 0).toString(16).padStart(8, '0'));
  const variant = ((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, '0');
  return (
    hex.slice(0, 8) + '-' +
    hex.slice(8, 12) + '-4' +
    hex.slice(13, 16) + '-' +
    variant + hex.slice(18, 20) + '-' +
    hex.slice(20, 32)
  );
}

function readAdminOrderMutationsStandalone() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDER_MUTATIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writeAdminOrderMutationsStandalone(map) {
  try {
    localStorage.setItem(LOCAL_ORDER_MUTATIONS_KEY, JSON.stringify(map || {}));
  } catch (e) {}
}

function mergeMutationMapsStandalone() {
  const out = {};
  for (let i = 0; i < arguments.length; i++) {
    const m = arguments[i];
    if (!m || typeof m !== 'object') continue;
    Object.keys(m).forEach((rawKey) => {
      const entry = m[rawKey];
      if (!entry || typeof entry !== 'object') return;
      const key = toValidOrderUuidStandalone(entry.orderId || rawKey);
      const prev = out[key];
      const nextTime = getOrderTimeMsStandalone(entry.updated_at);
      const prevTime = prev ? getOrderTimeMsStandalone(prev.updated_at) : -1;
      if (!prev || nextTime >= prevTime) {
        out[key] = {
          ...(prev || {}),
          ...entry,
          orderId: key,
          status: canonicalizeRealtimeStatusStandalone(entry.status || (prev && prev.status)),
          tracking_code: entry.tracking_code !== undefined ? entry.tracking_code : ((prev && prev.tracking_code) || null),
          shipping_carrier: entry.shipping_carrier !== undefined ? entry.shipping_carrier : ((prev && prev.shipping_carrier) || null),
        };
      }
    });
  }
  return out;
}

function recordAdminOrderMutationStandalone(orderId, patch) {
  const validId = toValidOrderUuidStandalone(orderId);
  const current = readAdminOrderMutationsStandalone();
  const prev = current[validId];
  const merged = {
    orderId: validId,
    orderCode: (patch && patch.orderCode) || (prev && prev.orderCode),
    status: canonicalizeRealtimeStatusStandalone((patch && patch.status) || (prev && prev.status) || 'Chờ xác nhận'),
    tracking_code: patch && patch.tracking_code !== undefined ? patch.tracking_code : ((prev && prev.tracking_code) || null),
    shipping_carrier: patch && patch.shipping_carrier !== undefined ? patch.shipping_carrier : ((prev && prev.shipping_carrier) || null),
    deleted: patch && patch.deleted !== undefined ? Boolean(patch.deleted) : Boolean(prev && prev.deleted),
    updated_at: (patch && patch.updated_at) || new Date().toISOString(),
  };
  current[validId] = merged;
  writeAdminOrderMutationsStandalone(current);
  return merged;
}

function applyOrderMutationsStandalone(list, mutations) {
  const muts = mutations || readAdminOrderMutationsStandalone();
  const byCode = new Map();
  Object.keys(muts).forEach((k) => {
    const m = muts[k];
    if (m && m.orderCode) byCode.set(String(m.orderCode).trim().toUpperCase(), m);
  });
  return (list || [])
    .map((o) => {
      if (!o) return null;
      const validId = toValidOrderUuidStandalone(o.id || o.order_code || '');
      const byIdMut = muts[validId];
      const byCodeMut = o.order_code ? byCode.get(String(o.order_code).trim().toUpperCase()) : null;
      const mut =
        byIdMut && byCodeMut
          ? (getOrderTimeMsStandalone(byIdMut.updated_at) >= getOrderTimeMsStandalone(byCodeMut.updated_at) ? byIdMut : byCodeMut)
          : (byIdMut || byCodeMut);
      const canonicalCurrent = canonicalizeRealtimeStatusStandalone(o.status);
      if (!mut) return { ...o, id: validId, status: canonicalCurrent };
      if (mut.deleted) return null;
      const orderTime = getOrderTimeMsStandalone(o.updated_at || o.created_at);
      const mutTime = getOrderTimeMsStandalone(mut.updated_at);
      if (mutTime >= orderTime || canonicalCurrent === 'Chờ xác nhận') {
        return {
          ...o,
          id: validId,
          status: canonicalizeRealtimeStatusStandalone(mut.status),
          tracking_code: mut.tracking_code != null ? mut.tracking_code : (o.tracking_code || null),
          shipping_carrier: mut.shipping_carrier != null ? mut.shipping_carrier : (o.shipping_carrier || null),
          updated_at: mutTime >= orderTime ? mut.updated_at : o.updated_at,
        };
      }
      return {
        ...o,
        id: validId,
        status: canonicalCurrent,
        tracking_code: o.tracking_code || mut.tracking_code || null,
        shipping_carrier: o.shipping_carrier || mut.shipping_carrier || null,
      };
    })
    .filter(Boolean);
}

function readLocalOrdersBackupStandalone() {
  try {
    const primary = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || 'null');
    if (Array.isArray(primary) && primary.length > 0) return applyOrderMutationsStandalone(primary);
    const legacy = JSON.parse(localStorage.getItem(LEGACY_ORDERS_KEY) || 'null');
    if (Array.isArray(legacy) && legacy.length > 0) return applyOrderMutationsStandalone(legacy);
  } catch (e) {}
  return applyOrderMutationsStandalone(Array.isArray(BAKED.orders) ? BAKED.orders : []);
}

function readLocalDeletedIdsStandalone() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_DELETED_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch (e) {
    return [];
  }
}

function writeLocalOrdersBackupStandalone(list, deletedIds) {
  try {
    const serialized = JSON.stringify(list);
    localStorage.setItem(LOCAL_ORDERS_KEY, serialized);
    localStorage.setItem(LEGACY_ORDERS_KEY, serialized);
    if (Array.isArray(deletedIds)) {
      localStorage.setItem(LOCAL_DELETED_KEY, JSON.stringify(deletedIds.slice(-300)));
    }
  } catch (e) {}
}

function mergeStandaloneOrderLists(primaryList, secondaryList, deletedSet, mutations) {
  const muts = mutations || readAdminOrderMutationsStandalone();
  const byKey = new Map();
  const add = (arr) => {
    (arr || []).forEach((o) => {
      if (!o || (!o.id && !o.order_code)) return;
      const rawKey = String(o.id || o.order_code);
      const key = toValidOrderUuidStandalone(rawKey);
      if (deletedSet && (deletedSet.has(rawKey) || deletedSet.has(key) || (o.order_code && deletedSet.has(o.order_code)))) return;
      if (muts[key] && muts[key].deleted) return;
      const incomingStatus = canonicalizeRealtimeStatusStandalone(o.status);
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, { ...o, id: key, status: incomingStatus });
        return;
      }
      const existingStatus = canonicalizeRealtimeStatusStandalone(existing.status);
      const incomingTime = getOrderTimeMsStandalone(o.updated_at || o.created_at);
      const existingTime = getOrderTimeMsStandalone(existing.updated_at || existing.created_at);
      const preferIncoming =
        incomingTime > existingTime ||
        (incomingTime === existingTime && existingStatus === 'Chờ xác nhận' && incomingStatus !== 'Chờ xác nhận');
      byKey.set(key, {
        ...existing,
        ...o,
        id: key,
        order_code: existing.order_code || o.order_code,
        items: Array.isArray(existing.items) && existing.items.length > 0 ? existing.items : (o.items || []),
        status: preferIncoming ? incomingStatus : existingStatus,
        tracking_code: o.tracking_code || existing.tracking_code || null,
        shipping_carrier: o.shipping_carrier || existing.shipping_carrier || null,
        updated_at: preferIncoming ? (o.updated_at || o.created_at) : (existing.updated_at || existing.created_at),
      });
    });
  };
  add(primaryList);
  add(secondaryList);
  return applyOrderMutationsStandalone(Array.from(byKey.values()), muts).sort(
    (a, b) => getOrderTimeMsStandalone(b.created_at) - getOrderTimeMsStandalone(a.created_at)
  );
}

function playOrderChimeStandalone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.25);
    });
  } catch (e) {}
}

function publishNtfyOrderEventStandalone(payload) {
  return fetch(CLOUD_NTFY_API, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify({ channel: CLOUD_CHANNEL_ID, ...payload }),
  }).catch(() => null);
}

async function fetchRemoteOrderStatusesStandalone(supabase) {
  const localMuts = readAdminOrderMutationsStandalone();
  if (!supabase) return localMuts;
  try {
    const res = await supabase
      .from(SITE_CONTENT_TABLE)
      .select('content_data')
      .eq('id', SITE_CONTENT_ROW_ID)
      .maybeSingle();
    if (!res.error && res.data && res.data.content_data && res.data.content_data.orderStatuses) {
      const merged = mergeMutationMapsStandalone(localMuts, res.data.content_data.orderStatuses);
      writeAdminOrderMutationsStandalone(merged);
      return merged;
    }
  } catch (e) {}
  return localMuts;
}

async function upsertRemoteOrderStatusMutationStandalone(supabase, orderId, mutation) {
  if (!supabase) return false;
  try {
    const now = new Date().toISOString();
    const res = await supabase
      .from(SITE_CONTENT_TABLE)
      .select('content_data')
      .eq('id', SITE_CONTENT_ROW_ID)
      .maybeSingle();
    const existingContent = (!res.error && res.data && res.data.content_data && typeof res.data.content_data === 'object') ? res.data.content_data : {};
    const nextOrderStatuses = mergeMutationMapsStandalone(
      existingContent.orderStatuses || {},
      readAdminOrderMutationsStandalone(),
      { [orderId]: mutation }
    );
    const { error } = await supabase
      .from(SITE_CONTENT_TABLE)
      .upsert(
        {
          id: SITE_CONTENT_ROW_ID,
          content_data: { ...existingContent, orderStatuses: nextOrderStatuses, updatedAt: now },
          updated_at: now,
        },
        { onConflict: 'id' }
      );
    return !error;
  } catch (e) {
    return false;
  }
}

async function fetchCloudSnapshotStandalone(supabase) {
  const [textDb, ntfy, jsonBlob, remoteSiteStatuses] = await Promise.all([
    fetch(CLOUD_TEXTDB_API, { method: 'GET', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return { ok: false, orders: [], deletedIds: [] };
        const txt = (await res.text()).trim();
        if (!txt) return { ok: false, orders: [], deletedIds: [] };
        const parsed = JSON.parse(txt);
        return {
          ok: true,
          orders: Array.isArray(parsed) ? parsed : Array.isArray(parsed && parsed.orders) ? parsed.orders : [],
          deletedIds: Array.isArray(parsed && parsed.deletedIds) ? parsed.deletedIds.map(String) : [],
        };
      })
      .catch(() => ({ ok: false, orders: [], deletedIds: [] })),
    fetch(CLOUD_NTFY_API + '/json?poll=1&since=all', { method: 'GET', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return { ok: false, orders: [], mutations: {}, deletedIds: [] };
        const txt = await res.text();
        const found = [];
        const mutations = {};
        const deletedIds = [];
        txt.split('\\n').map((l) => l.trim()).filter(Boolean).forEach((line) => {
          try {
            const env = JSON.parse(line);
            if (env && env.event === 'message' && typeof env.message === 'string') {
              const p = JSON.parse(env.message);
              const fallbackIso = env.time ? new Date(Number(env.time) * 1000).toISOString() : new Date().toISOString();
              if (p && p.type === 'new_order' && p.order) {
                found.push(p.order);
              } else if (p && p.type === 'status_update' && p.orderId) {
                const vid = toValidOrderUuidStandalone(p.orderId);
                const updatedAt = String(p.updated_at || fallbackIso);
                const prev = mutations[vid];
                if (!prev || getOrderTimeMsStandalone(updatedAt) >= getOrderTimeMsStandalone(prev.updated_at)) {
                  mutations[vid] = {
                    ...(prev || {}),
                    orderId: vid,
                    orderCode: p.orderCode || (prev && prev.orderCode),
                    status: canonicalizeRealtimeStatusStandalone(p.status),
                    updated_at: updatedAt,
                  };
                }
              } else if (p && p.type === 'tracking_update' && p.orderId) {
                const vid = toValidOrderUuidStandalone(p.orderId);
                const updatedAt = String(p.updated_at || fallbackIso);
                const prev = mutations[vid];
                if (!prev || getOrderTimeMsStandalone(updatedAt) >= getOrderTimeMsStandalone(prev.updated_at)) {
                  mutations[vid] = {
                    ...(prev || {}),
                    orderId: vid,
                    orderCode: p.orderCode || (prev && prev.orderCode),
                    status: canonicalizeRealtimeStatusStandalone(p.status || 'Đang giao hàng'),
                    tracking_code: p.tracking_code || null,
                    shipping_carrier: p.shipping_carrier || VTP_CARRIER,
                    updated_at: updatedAt,
                  };
                }
              } else if (p && p.type === 'delete_order' && p.orderId) {
                const vid = toValidOrderUuidStandalone(p.orderId);
                deletedIds.push(String(p.orderId), vid);
                if (p.orderCode) deletedIds.push(String(p.orderCode));
                mutations[vid] = {
                  orderId: vid,
                  orderCode: p.orderCode,
                  status: 'Đã hủy',
                  deleted: true,
                  updated_at: String(p.updated_at || fallbackIso),
                };
              }
            }
          } catch (e) {}
        });
        return { ok: true, orders: found, mutations, deletedIds };
      })
      .catch(() => ({ ok: false, orders: [], mutations: {}, deletedIds: [] })),
    fetch(CLOUD_CHANNEL_API, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return { ok: false, orders: [] };
        const data = await res.json();
        return { ok: true, orders: Array.isArray(data && data.orders) ? data.orders : [] };
      })
      .catch(() => ({ ok: false, orders: [] })),
    fetchRemoteOrderStatusesStandalone(supabase),
  ]);

  const localOrders = readLocalOrdersBackupStandalone();
  const combinedMutations = mergeMutationMapsStandalone(
    ntfy.mutations,
    remoteSiteStatuses,
    readAdminOrderMutationsStandalone()
  );
  writeAdminOrderMutationsStandalone(combinedMutations);

  const deletedIds = Array.from(
    new Set([
      ...readLocalDeletedIdsStandalone(),
      ...textDb.deletedIds,
      ...ntfy.deletedIds,
      ...Object.keys(combinedMutations).filter((k) => combinedMutations[k] && combinedMutations[k].deleted),
    ])
  );
  const deletedSet = new Set(deletedIds);

  const primary = mergeStandaloneOrderLists(textDb.orders, jsonBlob.orders, deletedSet, combinedMutations);
  const withNtfy = mergeStandaloneOrderLists(primary, ntfy.orders, deletedSet, combinedMutations);
  const merged = mergeStandaloneOrderLists(withNtfy, localOrders, deletedSet, combinedMutations);
  writeLocalOrdersBackupStandalone(merged, deletedIds);
  return { orders: merged, deletedIds };
}

async function fetchCloudOrdersStandalone(supabase) {
  const snap = await fetchCloudSnapshotStandalone(supabase);
  return snap.orders;
}

async function saveCloudOrdersStandalone(updatedList, deletedIds) {
  const nextDeleted = Array.isArray(deletedIds) ? deletedIds : readLocalDeletedIdsStandalone();
  writeLocalOrdersBackupStandalone(updatedList, nextDeleted);
  const payload = JSON.stringify({
    channel: CLOUD_CHANNEL_ID,
    updatedAt: new Date().toISOString(),
    orders: updatedList,
    deletedIds: nextDeleted.slice(-300),
  });
  const [textDbOk, jsonBlobOk] = await Promise.all([
    fetch(CLOUD_TEXTDB_API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: payload,
    }).then((r) => r.ok).catch(() => false),
    fetch(CLOUD_CHANNEL_API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: payload,
    }).then((r) => r.ok).catch(() => false),
  ]);
  return textDbOk || jsonBlobOk;
}

async function submitRemoteCustomerOrderStandalone(newOrder, supabase) {
  const ntfyPush = publishNtfyOrderEventStandalone({ type: 'new_order', order: newOrder });
  const snap = await fetchCloudSnapshotStandalone(supabase);
  const deduped = snap.orders.filter(
    (o) => toValidOrderUuidStandalone(o.id) !== toValidOrderUuidStandalone(newOrder.id) && o.order_code !== newOrder.order_code
  );
  const nextOrders = [newOrder, ...deduped];
  await Promise.all([ntfyPush, saveCloudOrdersStandalone(nextOrders, snap.deletedIds)]);
  return nextOrders;
}

function formatOrderDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
}

const VTP_CREATE_URL = 'https://viettelpost.vn/tao-don-le';
const VTP_TRACK_URL = 'https://viettelpost.com.vn/tra-cuu-hanh-trinh-don/';
const VTP_HOTLINE = '19008095';
const VTP_CARRIER = 'Viettel Post';

function summarizeOrderItemsStandalone(order) {
  if (order && typeof order.items_summary === 'string' && order.items_summary.trim()) {
    return order.items_summary.trim();
  }
  const items = Array.isArray(order && order.items) ? order.items : [];
  if (items.length > 0) {
    return items.map((it) => it.name + ' × ' + (it.qty || 1)).join(', ');
  }
  return 'Sản phẩm nông sản sạch';
}

function formatViettelPostClipboardStandalone(order) {
  const cod = new Intl.NumberFormat('vi-VN').format(Math.round(Number(order && order.total_amount) || 0));
  return [
    'Người nhận: ' + String((order && order.customer_name) || '').trim() + ' - ' + String((order && order.customer_phone) || '').trim(),
    'Địa chỉ: ' + (String((order && order.customer_address) || '').trim() || 'Nhận tại quầy'),
    'Hàng hóa: ' + summarizeOrderItemsStandalone(order) + ' (Hạt Lành Tràng Xá)',
    'Thu hộ (COD): ' + cod + 'đ',
  ].join('\\n');
}

function formatShippingSlipStandalone(order, hotline) {
  const items = Array.isArray(order.items) ? order.items : [];
  const lines = items.map((it, idx) => (idx + 1) + '. ' + it.name + (it.packaging ? ' (' + it.packaging + ')' : '') + ' × ' + it.qty + ' = ' + formatVND(it.subtotal || (it.price * it.qty)));
  return [
    '📦 PHIẾU GỬI HÀNG — HẠT LÀNH TRÀNG XÁ',
    'Mã đơn: #' + order.order_code,
    'Thời gian đặt: ' + formatOrderDateTime(order.created_at),
    'Trạng thái: ' + canonicalizeRealtimeStatusStandalone(order.status),
    order.tracking_code ? '📮 Mã vận đơn (' + (order.shipping_carrier || VTP_CARRIER) + '): ' + order.tracking_code : null,
    '------------------------------',
    '👤 Khách hàng: ' + order.customer_name,
    '📞 SĐT: ' + order.customer_phone,
    '📍 Địa chỉ: ' + order.customer_address,
    order.customer_note ? '📝 Ghi chú: ' + order.customer_note : null,
    '------------------------------',
    '🛒 CHI TIẾT SẢN PHẨM:',
    lines.join('\\n'),
    '------------------------------',
    '💰 TỔNG THANH TOÁN (COD): ' + formatVND(order.total_amount),
    '☎️ Hotline Hạt Lành Tràng Xá: ' + (hotline || '0817822301'),
  ].filter(Boolean).join('\\n');
}

function exportOrdersCsvStandalone(orderList) {
  const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const headers = ['Mã đơn', 'Thời gian đặt', 'Trạng thái', 'Họ tên khách hàng', 'Số điện thoại', 'Địa chỉ giao hàng', 'Ghi chú', 'Chi tiết sản phẩm & Số lượng', 'Tổng tiền (VND)'];
  const rows = orderList.map((o) => {
    const items = Array.isArray(o.items) ? o.items : [];
    const detail = items.map((it) => it.name + (it.packaging ? ' (' + it.packaging + ')' : '') + ' x' + it.qty + ' (' + formatVND(it.subtotal || (it.price * it.qty)) + ')').join(' | ');
    return [o.order_code, formatOrderDateTime(o.created_at), canonicalizeRealtimeStatusStandalone(o.status), o.customer_name, o.customer_phone, o.customer_address, o.customer_note || '', detail, Number(o.total_amount) || 0].map(esc).join(',');
  });
  const csv = '\\uFEFF' + [headers.map(esc).join(','), ...rows].join('\\r\\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'don-hang-hat-lanh-trang-xa-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function useRealtimeOrders(supabase, enableAdminPolling) {
  const [orders, setOrders] = useState(() =>
    readLocalOrdersBackupStandalone().map((o) => ({
      ...o,
      id: toValidOrderUuidStandalone(o.id || o.order_code),
      status: canonicalizeRealtimeStatusStandalone(o.status),
    }))
  );
  const [newOrderAlert, setNewOrderAlert] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const knownIdsRef = useRef(
    new Set(readLocalOrdersBackupStandalone().map((o) => toValidOrderUuidStandalone(o.id || o.order_code)))
  );
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    writeLocalOrdersBackupStandalone(orders);
  }, [orders]);

  const fetchOrders = async (silent) => {
    if (!silent) setIsSyncing(true);
    try {
      let merged = await fetchCloudOrdersStandalone(supabase);
      if (supabase) {
        const ordersRes = await supabase.from('orders').select('*').order('created_at', { ascending: false });
        const supaOrders = !ordersRes.error && Array.isArray(ordersRes.data) ? ordersRes.data : [];

        const parseSummaryToItems = (summaryText) => {
          const raw = String(summaryText || '').trim();
          if (!raw) return [];
          return raw
            .split(/,\\s*(?![^()]*\\))|\\n|;/)
            .map((s) => s.trim())
            .filter(Boolean)
            .map((seg) => {
              const m = seg.match(/^(.+?)\\s*[x×*]\\s*(\\d+)\\s*$/i);
              return {
                id: '',
                name: (m ? m[1] : seg).trim(),
                qty: m ? Math.max(1, parseInt(m[2], 10) || 1) : 1,
                price: 0,
                subtotal: 0,
              };
            });
        };

        const byId = new Map();
        const mergeRow = (row) => {
          if (!row) return;
          const id = toValidOrderUuidStandalone(row.id || row.order_code || '');
          const incomingStatus = canonicalizeRealtimeStatusStandalone(row.status);
          const incomingItems =
            Array.isArray(row.items) && row.items.length > 0
              ? row.items
              : parseSummaryToItems(row.items_summary);
          const prev = byId.get(id);
          if (!prev) {
            byId.set(id, {
              ...row,
              id,
              order_code: row.order_code || ('DH-' + id.slice(0, 8).toUpperCase()),
              customer_note: row.customer_note != null ? row.customer_note : (row.note != null ? row.note : ''),
              items: incomingItems,
              items_summary: row.items_summary || '',
              status: incomingStatus,
              tracking_code: row.tracking_code || null,
              shipping_carrier: row.shipping_carrier || null,
              updated_at: row.updated_at || row.created_at || new Date().toISOString(),
            });
            return;
          }
          const prevStatus = canonicalizeRealtimeStatusStandalone(prev.status);
          const incomingTime = getOrderTimeMsStandalone(row.updated_at || row.created_at);
          const prevTime = getOrderTimeMsStandalone(prev.updated_at || prev.created_at);
          const preferIncoming =
            incomingTime > prevTime ||
            (incomingTime === prevTime && prevStatus === 'Chờ xác nhận' && incomingStatus !== 'Chờ xác nhận');
          byId.set(id, {
            ...prev,
            ...row,
            id,
            order_code: prev.order_code || row.order_code || ('DH-' + id.slice(0, 8).toUpperCase()),
            customer_note: row.customer_note != null ? row.customer_note : (row.note != null ? row.note : (prev.customer_note || '')),
            items:
              Array.isArray(row.items) && row.items.length > 0
                ? row.items
                : (Array.isArray(prev.items) && prev.items.length > 0 ? prev.items : incomingItems),
            items_summary: row.items_summary || prev.items_summary || '',
            status: preferIncoming ? incomingStatus : prevStatus,
            tracking_code: row.tracking_code || prev.tracking_code || null,
            shipping_carrier: row.shipping_carrier || prev.shipping_carrier || null,
            updated_at: preferIncoming ? (row.updated_at || row.created_at) : (prev.updated_at || prev.created_at),
          });
        };
        merged.forEach(mergeRow);
        supaOrders.forEach(mergeRow);
        merged = Array.from(byId.values()).sort(
          (a, b) => getOrderTimeMsStandalone(b.created_at) - getOrderTimeMsStandalone(a.created_at)
        );
      } else {
        merged = merged.map((o) => ({
          ...o,
          id: toValidOrderUuidStandalone(o.id || o.order_code),
          status: canonicalizeRealtimeStatusStandalone(o.status),
        }));
      }
      const protectedList = applyOrderMutationsStandalone(merged, readAdminOrderMutationsStandalone());
      if (hasHydratedRef.current && enableAdminPolling) {
        const incoming = protectedList.find((o) => {
          const key = toValidOrderUuidStandalone(o.id || o.order_code);
          return key && !knownIdsRef.current.has(key);
        });
        if (incoming) {
          setNewOrderAlert(incoming);
          playOrderChimeStandalone();
        }
      }
      knownIdsRef.current = new Set(protectedList.map((o) => toValidOrderUuidStandalone(o.id || o.order_code)).filter(Boolean));
      hasHydratedRef.current = true;
      setOrders(protectedList);
    } finally {
      if (!silent) setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchOrders(false);
    if (!enableAdminPolling) return undefined;
    const timer = window.setInterval(() => {
      fetchOrders(true);
    }, CLOUD_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [supabase, enableAdminPolling]);

  useEffect(() => {
    const onSiteOrderMuts = () => {
      setOrders((prev) => applyOrderMutationsStandalone(prev, readAdminOrderMutationsStandalone()));
    };
    window.addEventListener('hltx-standalone-order-mutations', onSiteOrderMuts);
    return () => window.removeEventListener('hltx-standalone-order-mutations', onSiteOrderMuts);
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    const channel = supabase
      .channel('hltx-orders-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const delId = payload.old && payload.old.id ? toValidOrderUuidStandalone(payload.old.id) : '';
          if (delId) setOrders((prev) => prev.filter((o) => toValidOrderUuidStandalone(o.id) !== delId));
          return;
        }
        const raw = payload.new;
        if (!raw || !raw.id) return;
        const incomingId = toValidOrderUuidStandalone(raw.id);
        const incoming = {
          ...raw,
          id: incomingId,
          order_code: raw.order_code || ('DH-' + incomingId.slice(0, 8).toUpperCase()),
          customer_note: raw.customer_note != null ? raw.customer_note : (raw.note || ''),
          items: Array.isArray(raw.items) ? raw.items : [],
          items_summary: raw.items_summary || '',
          status: canonicalizeRealtimeStatusStandalone(raw.status),
          tracking_code: raw.tracking_code || null,
          shipping_carrier: raw.shipping_carrier || null,
          updated_at: raw.updated_at || raw.created_at || new Date().toISOString(),
        };
        if (payload.eventType === 'INSERT') {
          const isNew = !knownIdsRef.current.has(incomingId);
          knownIdsRef.current.add(incomingId);
          setOrders((prev) => {
            const exists = prev.some((o) => toValidOrderUuidStandalone(o.id) === incomingId);
            const next = !exists
              ? [incoming, ...prev]
              : prev.map((o) =>
                  toValidOrderUuidStandalone(o.id) === incomingId
                    ? {
                        ...o,
                        status: canonicalizeRealtimeStatusStandalone(incoming.status || o.status),
                        tracking_code: incoming.tracking_code != null ? incoming.tracking_code : o.tracking_code,
                        shipping_carrier: incoming.shipping_carrier != null ? incoming.shipping_carrier : o.shipping_carrier,
                        updated_at: incoming.updated_at || o.updated_at,
                      }
                    : o
                );
            return applyOrderMutationsStandalone(next, readAdminOrderMutationsStandalone());
          });
          if (isNew && enableAdminPolling) {
            setNewOrderAlert(incoming);
            playOrderChimeStandalone();
          }
          return;
        }
        setOrders((prev) => {
          const exists = prev.some((o) => toValidOrderUuidStandalone(o.id) === incomingId);
          const next = !exists
            ? [incoming, ...prev]
            : prev.map((o) =>
                toValidOrderUuidStandalone(o.id) === incomingId
                  ? {
                      ...o,
                      status: canonicalizeRealtimeStatusStandalone(incoming.status || o.status),
                      tracking_code: incoming.tracking_code != null ? incoming.tracking_code : o.tracking_code,
                      shipping_carrier: incoming.shipping_carrier != null ? incoming.shipping_carrier : o.shipping_carrier,
                      updated_at: incoming.updated_at || o.updated_at,
                    }
                  : o
              );
          return applyOrderMutationsStandalone(next, readAdminOrderMutationsStandalone());
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [supabase, enableAdminPolling]);

  const submitOrder = async ({ customerName, customerPhone, customerEmail, customerAddress, customerNote, cartItems, totalAmount, orderUuid, orderCode: customOrderCode }) => {
    const orderCode = customOrderCode || ('DH-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-4));
    const items = cartItems.map((c) => ({
      id: c.product.id,
      name: c.product.name,
      packaging: c.product.packaging || '',
      price: Number(c.product.price) || 0,
      qty: Number(c.qty) || 1,
      subtotal: (Number(c.product.price) || 0) * (Number(c.qty) || 1),
    }));
    const itemsSummary = items.map((it) => it.name + ' x' + it.qty).join(', ');
    const now = new Date().toISOString();
    const validId = orderUuid ? toValidOrderUuidStandalone(orderUuid) : generateOrderUuidStandalone();
    const localRecord = {
      id: validId,
      order_code: orderCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      customer_email: (customerEmail || '').trim(),
      customer_address: customerAddress.trim(),
      customer_note: (customerNote || '').trim(),
      items,
      items_summary: itemsSummary,
      total_amount: totalAmount,
      status: 'Chờ xác nhận',
      tracking_code: null,
      shipping_carrier: null,
      created_at: now,
      updated_at: now,
    };
    knownIdsRef.current.add(validId);
    setOrders((prev) => [localRecord, ...prev]);

    const syncedList = await submitRemoteCustomerOrderStandalone(localRecord, supabase);
    const normalizedSynced = applyOrderMutationsStandalone(
      syncedList.map((o) => ({
        ...o,
        id: toValidOrderUuidStandalone(o.id || o.order_code),
        status: canonicalizeRealtimeStatusStandalone(o.status),
      })),
      readAdminOrderMutationsStandalone()
    );
    knownIdsRef.current = new Set(normalizedSynced.map((o) => o.id).filter(Boolean));
    setOrders(normalizedSynced);

    if (supabase) {
      await supabase.from('orders').upsert([{
        id: validId,
        customer_name: localRecord.customer_name,
        customer_phone: localRecord.customer_phone,
        customer_address: localRecord.customer_address,
        items_summary: itemsSummary,
        total_amount: localRecord.total_amount,
        note: localRecord.customer_note || null,
        status: 'pending',
        created_at: now,
        updated_at: now,
      }], { onConflict: 'id' });
    }
    return orderCode;
  };

  const changeStatus = async (id, status) => {
    const validId = toValidOrderUuidStandalone(id);
    const canonicalStatus = canonicalizeRealtimeStatusStandalone(status);
    const now = new Date().toISOString();
    const target = orders.find((o) => o.id === id || toValidOrderUuidStandalone(o.id) === validId);

    // 1. Khóa vĩnh viễn trạng thái mới trong localStorage
    const mutation = recordAdminOrderMutationStandalone(validId, {
      orderCode: target && target.order_code,
      status: canonicalStatus,
      tracking_code: target && target.tracking_code,
      shipping_carrier: target && target.shipping_carrier,
      deleted: false,
      updated_at: now,
    });

    setOrders((prev) =>
      prev.map((o) =>
        o.id === id || toValidOrderUuidStandalone(o.id) === validId
          ? { ...o, id: validId, status: canonicalStatus, updated_at: now }
          : o
      )
    );

    // 2. Phát sự kiện status_update lên ntfy.sh + lưu vĩnh viễn vào Supabase site_content (orderStatuses)
    await Promise.all([
      publishNtfyOrderEventStandalone({
        type: 'status_update',
        orderId: validId,
        orderCode: target && target.order_code,
        status: canonicalStatus,
        updated_at: now,
      }),
      upsertRemoteOrderStatusMutationStandalone(supabase, validId, mutation),
    ]);

    const snap = await fetchCloudSnapshotStandalone(supabase);
    const base = mergeStandaloneOrderLists(snap.orders, orders, new Set(snap.deletedIds), readAdminOrderMutationsStandalone());
    const updated = base.map((o) =>
      o.id === id || toValidOrderUuidStandalone(o.id) === validId
        ? { ...o, id: validId, status: canonicalStatus, updated_at: now }
        : { ...o, id: toValidOrderUuidStandalone(o.id || o.order_code) }
    );
    await saveCloudOrdersStandalone(updated, snap.deletedIds);
    setOrders(applyOrderMutationsStandalone(updated, readAdminOrderMutationsStandalone()));

    if (supabase) {
      const supaStatus =
        canonicalStatus === 'Đang giao hàng'
          ? 'shipping'
          : canonicalStatus === 'Đã hoàn thành'
            ? 'delivered'
            : canonicalStatus === 'Đã hủy'
              ? 'cancelled'
              : 'pending';
      const { data: updatedRows, error: updateErr } = await supabase
        .from('orders')
        .update({ status: supaStatus, updated_at: now })
        .eq('id', validId)
        .select('id');
      if (!updateErr && (!updatedRows || updatedRows.length === 0) && target) {
        await supabase.from('orders').upsert([{
          id: validId,
          customer_name: target.customer_name,
          customer_phone: target.customer_phone,
          customer_address: target.customer_address,
          items_summary: summarizeOrderItemsStandalone(target),
          total_amount: target.total_amount,
          note: target.customer_note || null,
          status: supaStatus,
          tracking_code: target.tracking_code || null,
          shipping_carrier: target.shipping_carrier || null,
          created_at: target.created_at || now,
          updated_at: now,
        }], { onConflict: 'id' });
      }
    }
  };

  const saveTrackingCode = async (id, trackingCode, shippingCarrier = VTP_CARRIER) => {
    const cleanCode = String(trackingCode || '').trim();
    if (!cleanCode) return false;
    const validId = toValidOrderUuidStandalone(id);
    const now = new Date().toISOString();
    const target = orders.find((o) => o.id === id || toValidOrderUuidStandalone(o.id) === validId);

    const mutation = recordAdminOrderMutationStandalone(validId, {
      orderCode: target && target.order_code,
      status: 'Đang giao hàng',
      tracking_code: cleanCode,
      shipping_carrier: shippingCarrier,
      deleted: false,
      updated_at: now,
    });

    setOrders((prev) =>
      prev.map((o) =>
        o.id === id || toValidOrderUuidStandalone(o.id) === validId
          ? { ...o, id: validId, tracking_code: cleanCode, shipping_carrier: shippingCarrier, status: 'Đang giao hàng', updated_at: now }
          : o
      )
    );

    await Promise.all([
      publishNtfyOrderEventStandalone({
        type: 'tracking_update',
        orderId: validId,
        orderCode: target && target.order_code,
        tracking_code: cleanCode,
        shipping_carrier: shippingCarrier,
        status: 'Đang giao hàng',
        updated_at: now,
      }),
      upsertRemoteOrderStatusMutationStandalone(supabase, validId, mutation),
    ]);

    const snap = await fetchCloudSnapshotStandalone(supabase);
    const base = mergeStandaloneOrderLists(snap.orders, orders, new Set(snap.deletedIds), readAdminOrderMutationsStandalone());
    const updated = base.map((o) =>
      o.id === id || toValidOrderUuidStandalone(o.id) === validId
        ? { ...o, id: validId, tracking_code: cleanCode, shipping_carrier: shippingCarrier, status: 'Đang giao hàng', updated_at: now }
        : { ...o, id: toValidOrderUuidStandalone(o.id || o.order_code) }
    );
    await saveCloudOrdersStandalone(updated, snap.deletedIds);
    setOrders(applyOrderMutationsStandalone(updated, readAdminOrderMutationsStandalone()));

    if (supabase) {
      const { data: updatedRows, error: updateErr } = await supabase
        .from('orders')
        .update({ tracking_code: cleanCode, shipping_carrier: shippingCarrier, status: 'shipping', updated_at: now })
        .eq('id', validId)
        .select('id');
      if (!updateErr && (!updatedRows || updatedRows.length === 0) && target) {
        await supabase.from('orders').upsert([{
          id: validId,
          customer_name: target.customer_name,
          customer_phone: target.customer_phone,
          customer_address: target.customer_address,
          items_summary: summarizeOrderItemsStandalone(target),
          total_amount: target.total_amount,
          note: target.customer_note || null,
          status: 'shipping',
          tracking_code: cleanCode,
          shipping_carrier: shippingCarrier,
          created_at: target.created_at || now,
          updated_at: now,
        }], { onConflict: 'id' });
      }
    }
    return true;
  };

  const removeOrder = async (id) => {
    const validId = toValidOrderUuidStandalone(id);
    const now = new Date().toISOString();
    const targetLocal = orders.find((o) => o.id === id || toValidOrderUuidStandalone(o.id) === validId);

    const mutation = recordAdminOrderMutationStandalone(validId, {
      orderCode: targetLocal && targetLocal.order_code,
      status: 'Đã hủy',
      deleted: true,
      updated_at: now,
    });

    setOrders((prev) => prev.filter((o) => o.id !== id && toValidOrderUuidStandalone(o.id) !== validId));

    await Promise.all([
      publishNtfyOrderEventStandalone({
        type: 'delete_order',
        orderId: validId,
        orderCode: targetLocal && targetLocal.order_code,
        updated_at: now,
      }),
      upsertRemoteOrderStatusMutationStandalone(supabase, validId, mutation),
    ]);

    const snap = await fetchCloudSnapshotStandalone(supabase);
    const target = snap.orders.find((o) => o.id === id || toValidOrderUuidStandalone(o.id) === validId) || targetLocal;
    const nextDeleted = Array.from(
      new Set([
        ...snap.deletedIds,
        id,
        validId,
        ...(target && target.order_code ? [target.order_code] : []),
      ])
    );
    const updated = mergeStandaloneOrderLists(snap.orders, orders, new Set(nextDeleted), readAdminOrderMutationsStandalone()).filter(
      (o) => o.id !== id && toValidOrderUuidStandalone(o.id) !== validId
    );
    await saveCloudOrdersStandalone(updated, nextDeleted);
    setOrders(updated);
    if (supabase) {
      await supabase.from('orders').delete().eq('id', validId);
    }
  };

  return { orders, isSyncing, newOrderAlert, setNewOrderAlert, fetchOrders, submitOrder, changeStatus, saveTrackingCode, removeOrder };
}

function normalizeVietnameseSeedKey(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function resolveSeedIllustrationTypeStandalone(seedName, tag) {
  const combined = normalizeVietnameseSeedKey(seedName) + ' ' + normalizeVietnameseSeedKey(tag || '');
  if (combined.includes('lac do') || combined.includes('cu lac') || combined.includes('dau phong') || /\\blac\\b/.test(combined)) {
    return 'peanut';
  }
  if (combined.includes('vung') || combined.includes('me vang') || combined.includes('me den') || /\\bme\\b/.test(combined)) {
    return 'sesame';
  }
  if (combined.includes('do den') || combined.includes('dau den') || combined.includes('xanh long')) {
    return 'black-bean';
  }
  if (combined.includes('gao lut') || combined.includes('nep que') || combined.includes('lua nep') || combined.includes('gao')) {
    return 'rice';
  }
  if (combined.includes('hat sen') || combined.includes('do tuong') || combined.includes('dau nanh') || combined.includes('sen')) {
    return 'lotus-soy';
  }
  if (combined.includes('mac ca') || combined.includes('macca') || combined.includes('macadamia')) {
    return 'macadamia';
  }
  return 'default';
}

function FarmerFigureStandalone({ x, y, scale = 1, shirtColor = '#3B6E5C', action = 'tend', flip = false }) {
  const sx = flip ? -scale : scale;
  return (
    <g transform={'translate(' + x + ', ' + y + ') scale(' + sx + ', ' + scale + ')'}>
      <ellipse cx="0" cy="24" rx="11" ry="3.2" fill="#14532D" opacity="0.22" />
      <path d="M-4 12 L-5 23 M3 12 L5 23" stroke="#3E2F26" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M-6 2 C-6 -2 6 -2 6 2 L8 13 C4 15 -4 15 -7 13 Z" fill={shirtColor} stroke="#1F2937" strokeWidth="0.6" strokeOpacity="0.35" />
      {action === 'water' ? (
        <g>
          <path d="M5 4 L12 8" stroke={shirtColor} strokeWidth="2.6" strokeLinecap="round" />
          <rect x="10" y="6" width="8" height="6" rx="1.5" fill="#2F855A" />
          <path d="M18 8 L23 5" stroke="#2F855A" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M24 6 L27 12 M25 6 L29 10 M23 7 L25 13" stroke="#E0F2FE" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
        </g>
      ) : action === 'basket' ? (
        <g>
          <path d="M-5 4 L-11 9 M5 4 L10 9" stroke={shirtColor} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M7 9 L19 9 L17 16 C15 17 11 17 9 16 Z" fill="#D98A36" stroke="#7C3E11" strokeWidth="0.8" />
          <ellipse cx="13" cy="9" rx="6" ry="2" fill="#FDE68A" />
        </g>
      ) : (
        <path d="M4 4 L11 11 M-4 4 L-9 10" stroke={shirtColor} strokeWidth="2.4" strokeLinecap="round" />
      )}
      <circle cx="0" cy="-2" r="3.4" fill="#E8B48A" />
      <path d="M-12 -3 L0 -12 L12 -3 Q0 -1 -12 -3 Z" fill="#F5D78E" stroke="#A16207" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M-7 -5 Q0 -3.5 7 -5" stroke="#CA8A04" strokeWidth="0.6" opacity="0.7" />
    </g>
  );
}

function TrangXaLandscapeBaseStandalone({ idPrefix, variant = 'hills' }) {
  return (
    <>
      <defs>
        <linearGradient id={idPrefix + '-sky'} x1="0" y1="0" x2="0" y2="118" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF7DC" />
          <stop offset="55%" stopColor="#FEF0C3" />
          <stop offset="100%" stopColor="#E6F7E2" />
        </linearGradient>
        <radialGradient id={idPrefix + '-sun'} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
          <stop offset="35%" stopColor="#FDE68A" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={idPrefix + '-mtn-far'} x1="0" y1="36" x2="0" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94C5A8" />
          <stop offset="100%" stopColor="#C8E6CE" />
        </linearGradient>
        <linearGradient id={idPrefix + '-mtn-mid'} x1="0" y1="54" x2="0" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5FA374" />
          <stop offset="100%" stopColor="#8CC78C" />
        </linearGradient>
        <linearGradient id={idPrefix + '-field'} x1="0" y1="92" x2="0" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={variant === 'rice' ? '#C7DF76' : '#8AD16E'} />
          <stop offset="52%" stopColor={variant === 'rice' ? '#9EC254' : '#56A954'} />
          <stop offset="100%" stopColor={variant === 'rice' ? '#5E8A36' : '#2E723C'} />
        </linearGradient>
        <linearGradient id={idPrefix + '-mist'} x1="0" y1="78" x2="0" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FFFDF5" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="400" height="200" fill={'url(#' + idPrefix + '-sky)'} />
      <circle cx="318" cy="34" r="56" fill={'url(#' + idPrefix + '-sun)'} />
      <circle cx="318" cy="34" r="15" fill="#FFFDF2" opacity="0.92" />
      <path d="M44 30 C52 20 68 20 76 28 C84 22 98 24 102 32 C108 33 110 40 102 41 L42 41 C36 40 36 32 44 30 Z" fill="#FFFFFF" opacity="0.68" />
      <path d="M178 24 C184 18 196 18 202 23 C209 20 220 22 222 29 L174 29 C171 27 173 24 178 24 Z" fill="#FFFFFF" opacity="0.55" />
      <path d="M138 35 Q141 32 144 35 Q147 32 150 35" stroke="#4D7C5F" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.55" />
      <path d="M156 28 Q158.5 26 161 28 Q163.5 26 166 28" stroke="#4D7C5F" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.45" />
      <path d="M0 92 Q48 48 106 66 Q162 34 226 62 Q284 40 342 64 Q374 52 400 66 L400 118 L0 118 Z" fill={'url(#' + idPrefix + '-mtn-far)'} opacity="0.72" />
      <path d="M0 100 Q64 68 134 86 Q204 62 276 84 Q340 66 400 84 L400 128 L0 128 Z" fill={'url(#' + idPrefix + '-mtn-mid)'} opacity="0.88" />
      <rect x="0" y="78" width="400" height="32" fill={'url(#' + idPrefix + '-mist)'} />
      <path d="M0 104 Q110 92 215 102 Q315 110 400 98 L400 200 L0 200 Z" fill={'url(#' + idPrefix + '-field)'} />
      {variant === 'pond' ? (
        <>
          <path d="M210 104 Q305 112 400 102 L400 162 Q305 154 205 138 Z" fill="#6BB65B" opacity="0.72" />
          <path d="M224 114 Q312 121 400 113 M228 126 Q315 134 400 126 M236 138 Q318 147 400 140" stroke="#A7E081" strokeWidth="1.4" opacity="0.55" fill="none" />
          <path d="M0 116 Q105 112 208 128 Q265 138 258 166 Q180 182 0 176 Z" fill="#62B6A5" opacity="0.78" />
          <path d="M12 128 Q105 124 196 138 Q232 146 218 162 Q130 170 12 164 Z" fill="#8FD5C3" opacity="0.58" />
          <path d="M44 138 H92 M118 148 H172 M62 158 H114" stroke="#FFFDF2" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
        </>
      ) : (
        <g fill="none" opacity="0.52">
          <path d="M0 114 Q120 104 240 115 Q325 122 400 112" stroke="#D9F99D" strokeWidth="1.6" />
          <path d="M0 128 Q130 118 260 130 Q335 137 400 128" stroke="#BEF264" strokeWidth="1.7" />
          <path d="M0 145 Q140 134 275 148 Q345 154 400 146" stroke={variant === 'rice' ? '#FDE68A' : '#86EFAC'} strokeWidth="1.8" />
          <path d="M180 100 L65 180 M210 102 L155 186 M245 104 L265 186 M280 104 L365 178" stroke="#1E5631" strokeWidth="1.1" opacity="0.28" />
        </g>
      )}
    </>
  );
}

const SEED_STORY_GIF_PATHS_STANDALONE = {
  peanut: '/assets/aistudio/Gemini_Generated_Gif__4__ada84b29.gif',
  sesame: '/assets/aistudio/Gemini_Generated_Gif__2__2ab7d407.gif',
  'black-bean': '/assets/aistudio/Gemini_Generated_Gif_1f020408.gif',
  rice: '/assets/aistudio/Gemini_Generated_Gif__6__89d953ea.gif',
};

const SEED_STORY_GIF_ALTS_STANDALONE = {
  peanut: 'Minh họa động Lạc Đỏ Quê Nhà trên cánh đồng Tràng Xá',
  sesame: 'Minh họa động Hạt Vừng (Mè Vàng & Mè Đen) trên nương đồi Tràng Xá',
  'black-bean': 'Minh họa động Đỗ Đen Xanh Lòng trên vườn đồi Tràng Xá',
  rice: 'Minh họa động Gạo Lứt & Nếp Quê trên cánh đồng lúa chín Tràng Xá',
};

function SeedStoryIllustration({ seedName, tag }) {
  const type = resolveSeedIllustrationTypeStandalone(seedName, tag);
  const localGifSrc = SEED_STORY_GIF_PATHS_STANDALONE[type] || '';
  const bakedGifSrc = (BAKED && BAKED.seedStoryGifs && BAKED.seedStoryGifs[type]) || '';
  const gifAlt = SEED_STORY_GIF_ALTS_STANDALONE[type] || ('Minh họa ' + (seedName || 'Hạt Lành Tràng Xá'));
  const isFileProtocol = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';

  const getInitialSourceMode = () => {
    if (isFileProtocol && bakedGifSrc) return 'baked';
    if (localGifSrc) return 'local';
    if (bakedGifSrc) return 'baked';
    return 'svg';
  };

  const [sourceMode, setSourceMode] = useState(getInitialSourceMode);

  useEffect(() => {
    setSourceMode(getInitialSourceMode());
  }, [type]);

  const activeMediaSrc =
    sourceMode === 'local' ? localGifSrc : sourceMode === 'baked' ? bakedGifSrc : '';

  const handleMediaError = () => {
    if (sourceMode === 'local' && bakedGifSrc) {
      setSourceMode('baked');
    } else {
      setSourceMode('svg');
    }
  };

  const showAnimatedMedia = Boolean(activeMediaSrc);

  return (
    <div
      className="relative w-full h-[192px] rounded-xl overflow-hidden bg-[#EAF7E6] ring-1 ring-inset ring-emerald-950/10 shadow-xs select-none"
      aria-hidden={showAnimatedMedia ? undefined : true}
    >
      <div className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-105">
        {showAnimatedMedia ? (
          <img
            src={activeMediaSrc}
            alt={gifAlt}
            loading="lazy"
            decoding="async"
            onError={handleMediaError}
            className="w-full h-full object-cover object-center block"
          />
        ) : (
          <>
        {type === 'peanut' && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
            <TrangXaLandscapeBaseStandalone idPrefix="hltx-st-p" variant="hills" />
            <defs>
              <linearGradient id="hltx-st-p-soil" x1="0" y1="146" x2="0" y2="200" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#B87A42" />
                <stop offset="55%" stopColor="#8C5324" />
                <stop offset="100%" stopColor="#5D3314" />
              </linearGradient>
              <linearGradient id="hltx-st-p-shell" x1="172" y1="128" x2="275" y2="180" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F8DCA4" />
                <stop offset="55%" stopColor="#E1A85B" />
                <stop offset="100%" stopColor="#B37430" />
              </linearGradient>
              <linearGradient id="hltx-st-p-red" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#DF6681" />
                <stop offset="55%" stopColor="#AD2D4F" />
                <stop offset="100%" stopColor="#721831" />
              </linearGradient>
              <linearGradient id="hltx-st-p-leaf" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4ADE80" />
                <stop offset="100%" stopColor="#15803D" />
              </linearGradient>
            </defs>
            <FarmerFigureStandalone x={98} y={108} scale={0.78} shirtColor="#2E6B53" action="tend" />
            <FarmerFigureStandalone x={218} y={104} scale={0.72} shirtColor="#7C5E44" action="water" />
            <FarmerFigureStandalone x={324} y={110} scale={0.82} shirtColor="#3B6C82" action="basket" flip />
            <path d="M0 156 Q96 140 208 152 Q310 162 400 148 L400 200 L0 200 Z" fill="url(#hltx-st-p-soil)" />
            <path d="M0 166 Q110 154 220 164 Q318 172 400 160" stroke="#D6A16B" strokeWidth="1.5" fill="none" opacity="0.45" />
            <g>
              <path d="M58 178 C54 150 48 134 38 118" stroke="#166534" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M62 178 C66 148 76 130 92 116" stroke="#15803D" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M56 176 C40 160 22 154 10 158" stroke="#166534" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <ellipse cx="26" cy="128" rx="16" ry="9" transform="rotate(-28 26 128)" fill="url(#hltx-st-p-leaf)" />
              <ellipse cx="48" cy="116" rx="16" ry="9" transform="rotate(24 48 116)" fill="#22C55E" />
              <ellipse cx="76" cy="124" rx="17" ry="9.5" transform="rotate(-22 76 124)" fill="url(#hltx-st-p-leaf)" />
              <ellipse cx="98" cy="136" rx="16" ry="9" transform="rotate(18 98 136)" fill="#16A34A" />
              <ellipse cx="38" cy="148" rx="18" ry="9.5" transform="rotate(-12 38 148)" fill="#15803D" />
              <ellipse cx="78" cy="152" rx="18" ry="9.5" transform="rotate(14 78 152)" fill="#22C55E" />
              <path d="M16 132 L36 124 M39 112 L58 120 M66 128 L87 120 M88 133 L108 139" stroke="#DCFCE7" strokeWidth="1" opacity="0.7" />
              <g transform="translate(60, 134)">
                <circle cx="0" cy="-4" r="4.2" fill="#FDE047" />
                <circle cx="-4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="0" cy="0" r="2" fill="#D97706" />
              </g>
              <g transform="translate(88, 114) scale(0.85)">
                <circle cx="0" cy="-4" r="4.2" fill="#FDE047" />
                <circle cx="-4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="0" cy="0" r="2" fill="#D97706" />
              </g>
            </g>
            <ellipse cx="226" cy="182" rx="54" ry="8.5" fill="#3B1D08" opacity="0.34" />
            <ellipse cx="322" cy="184" rx="46" ry="7.5" fill="#3B1D08" opacity="0.32" />
            <g transform="rotate(-10 222 158)">
              <path d="M174 158 C174 140 193 132 209 138 C217 141 224 143 232 138 C248 130 270 137 272 156 C274 174 255 186 238 180 C228 177 221 175 213 180 C195 188 174 177 174 158 Z" fill="url(#hltx-st-p-shell)" stroke="#854D1A" strokeWidth="1.8" />
              <path d="M185 145 Q208 153 224 148 Q245 143 262 150" stroke="#9A5D22" strokeWidth="1.2" opacity="0.58" fill="none" />
              <path d="M182 159 Q206 165 225 160 Q246 155 266 163" stroke="#9A5D22" strokeWidth="1.2" opacity="0.58" fill="none" />
              <path d="M188 172 Q208 176 225 171 Q245 168 260 173" stroke="#854D1A" strokeWidth="1.2" opacity="0.48" fill="none" />
              <path d="M198 137 Q194 159 200 180 M216 141 Q214 159 218 178 M238 138 Q236 158 240 179 M256 141 Q258 159 254 177" stroke="#9A5D22" strokeWidth="1.1" opacity="0.44" fill="none" />
              <path d="M188 142 C196 138 206 138 212 141 M236 139 C246 135 256 137 262 142" stroke="#FFF6E0" strokeWidth="2.4" strokeLinecap="round" opacity="0.72" fill="none" />
            </g>
            <g transform="rotate(14 300 170)">
              <ellipse cx="300" cy="170" rx="22" ry="14" fill="url(#hltx-st-p-red)" stroke="#5E1328" strokeWidth="1.4" />
              <path d="M286 165 C293 159 304 159 313 163" stroke="#FBCFE8" strokeWidth="2.6" strokeLinecap="round" opacity="0.72" fill="none" />
              <circle cx="280" cy="170" r="2.2" fill="#FDE68A" opacity="0.9" />
            </g>
            <g transform="rotate(-18 342 162)">
              <ellipse cx="342" cy="162" rx="20" ry="13" fill="url(#hltx-st-p-red)" stroke="#5E1328" strokeWidth="1.4" />
              <path d="M329 157 C336 152 346 152 353 156" stroke="#FCE7F3" strokeWidth="2.4" strokeLinecap="round" opacity="0.74" fill="none" />
              <circle cx="360" cy="162" r="2" fill="#FDE68A" opacity="0.9" />
            </g>
            <g transform="rotate(24 328 184)">
              <ellipse cx="328" cy="184" rx="16.5" ry="11" fill="url(#hltx-st-p-red)" stroke="#5E1328" strokeWidth="1.3" />
              <path d="M318 180 C324 176 332 176 338 179" stroke="#FBCFE8" strokeWidth="2" strokeLinecap="round" opacity="0.68" fill="none" />
            </g>
          </svg>
        )}

        {type === 'sesame' && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
            <TrangXaLandscapeBaseStandalone idPrefix="hltx-st-s" variant="hills" />
            <defs>
              <linearGradient id="hltx-st-s-pod" x1="250" y1="68" x2="310" y2="155" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A7F3D0" />
                <stop offset="48%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#14532D" />
              </linearGradient>
              <linearGradient id="hltx-st-s-inner" x1="268" y1="74" x2="294" y2="148" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEFCE8" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <linearGradient id="hltx-st-s-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#A16207" />
              </linearGradient>
            </defs>
            <FarmerFigureStandalone x={136} y={114} scale={0.8} shirtColor="#4A6B4E" action="tend" />
            <FarmerFigureStandalone x={210} y={108} scale={0.74} shirtColor="#8C5A3C" action="basket" flip />
            <g>
              <path d="M46 200 C48 152 54 114 60 72" stroke="#166534" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <path d="M52 146 C30 138 14 126 6 112 C28 114 44 126 52 142 Z" fill="#22C55E" />
              <path d="M55 124 C78 118 94 106 102 92 C82 96 66 106 56 120 Z" fill="#16A34A" />
              <rect x="44" y="96" width="10" height="22" rx="5" transform="rotate(-14 49 107)" fill="#4ADE80" stroke="#14532D" strokeWidth="1.1" />
              <rect x="57" y="84" width="10" height="22" rx="5" transform="rotate(14 62 95)" fill="#22C55E" stroke="#14532D" strokeWidth="1.1" />
              <rect x="42" y="128" width="11" height="24" rx="5.5" transform="rotate(-12 47 140)" fill="#16A34A" stroke="#14532D" strokeWidth="1.1" />
              <path d="M60 74 C52 66 54 56 62 56 C70 56 72 66 64 74 Z" fill="#FFFDF7" stroke="#F9A8D4" strokeWidth="1" />
              <circle cx="62" cy="65" r="2.2" fill="#F59E0B" />
            </g>
            <g>
              <path d="M320 200 C312 162 296 130 284 70" stroke="#15803D" strokeWidth="3.6" strokeLinecap="round" fill="none" />
              <path d="M300 148 C332 140 356 124 370 104 C340 108 314 122 302 142 Z" fill="#16A34A" />
              <path d="M308 140 Q334 124 362 108" stroke="#DCFCE7" strokeWidth="1.2" opacity="0.75" />
              <path d="M276 136 C248 128 228 114 218 98 C244 100 264 114 276 130 Z" fill="#22C55E" />
              <g transform="rotate(-12 284 108)">
                <path d="M284 62 C264 76 256 106 262 140 C268 149 276 152 284 152 C292 152 300 149 306 140 C312 106 304 76 284 62 Z" fill="url(#hltx-st-s-pod)" stroke="#14532D" strokeWidth="1.8" />
                <path d="M284 70 C273 86 270 112 274 140 C279 146 289 146 294 140 C298 112 295 86 284 70 Z" fill="url(#hltx-st-s-inner)" stroke="#A16207" strokeWidth="1.2" />
                <ellipse cx="280" cy="86" rx="4.2" ry="6.2" transform="rotate(-12 280 86)" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.7" />
                <ellipse cx="289" cy="89" rx="4" ry="6" transform="rotate(14 289 89)" fill="#1E293B" />
                <ellipse cx="279" cy="101" rx="4.2" ry="6.2" transform="rotate(-8 279 101)" fill="#1E293B" />
                <ellipse cx="289" cy="104" rx="4.2" ry="6.2" transform="rotate(12 289 104)" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.7" />
                <ellipse cx="279" cy="117" rx="4.2" ry="6.2" transform="rotate(-10 279 117)" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.7" />
                <ellipse cx="289" cy="120" rx="4.2" ry="6.2" transform="rotate(10 289 120)" fill="#1E293B" />
                <ellipse cx="280" cy="133" rx="4" ry="5.8" fill="#1E293B" />
                <ellipse cx="289" cy="134" rx="4" ry="5.8" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.7" />
              </g>
              <g>
                <ellipse cx="256" cy="158" rx="6.2" ry="3.8" transform="rotate(-24 256 158)" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                <ellipse cx="272" cy="168" rx="6" ry="3.7" transform="rotate(18 272 168)" fill="#1E293B" />
                <ellipse cx="272" cy="167" rx="2" ry="0.8" transform="rotate(18 272 167)" fill="#CBD5E1" opacity="0.7" />
                <ellipse cx="242" cy="176" rx="6.5" ry="4" transform="rotate(-12 242 176)" fill="#1E293B" />
                <ellipse cx="242" cy="175" rx="2.2" ry="0.9" transform="rotate(-12 242 175)" fill="#CBD5E1" opacity="0.7" />
                <ellipse cx="262" cy="184" rx="6.8" ry="4.2" transform="rotate(10 262 184)" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                <ellipse cx="286" cy="178" rx="6.5" ry="4" transform="rotate(-18 286 178)" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                <ellipse cx="302" cy="186" rx="6.2" ry="3.8" transform="rotate(14 302 186)" fill="#1E293B" />
                <ellipse cx="218" cy="185" rx="6.2" ry="3.8" transform="rotate(-8 218 185)" fill="url(#hltx-st-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                <circle cx="248" cy="144" r="2.2" fill="#FEF08A" opacity="0.9" />
                <circle cx="318" cy="162" r="2" fill="#FFFFFF" opacity="0.85" />
                <circle cx="232" cy="160" r="1.6" fill="#FEF9C3" opacity="0.85" />
              </g>
            </g>
          </svg>
        )}

        {type === 'black-bean' && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
            <TrangXaLandscapeBaseStandalone idPrefix="hltx-st-b" variant="hills" />
            <defs>
              <radialGradient id="hltx-st-b-dark" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="45%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#090D16" />
              </radialGradient>
              <radialGradient id="hltx-st-b-jade" cx="40%" cy="36%" r="65%">
                <stop offset="0%" stopColor="#A7F3D0" />
                <stop offset="55%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#059669" />
              </radialGradient>
              <linearGradient id="hltx-st-b-pod" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3B2F4A" />
                <stop offset="60%" stopColor="#1E1B2E" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>
            <FarmerFigureStandalone x={148} y={110} scale={0.76} shirtColor="#2B6B54" action="tend" />
            <FarmerFigureStandalone x={294} y={108} scale={0.78} shirtColor="#6E4E37" action="basket" flip />
            <g>
              <path d="M12 200 C24 156 50 120 96 102" stroke="#14532D" strokeWidth="3.6" strokeLinecap="round" fill="none" />
              <path d="M44 148 C22 132 16 112 30 98 C48 106 56 124 44 148 Z" fill="#22C55E" />
              <path d="M62 128 C48 104 54 84 74 82 C84 98 80 116 62 128 Z" fill="#16A34A" />
              <path d="M88 112 C96 88 116 78 130 90 C124 108 106 118 88 112 Z" fill="#4ADE80" />
              <path d="M36 164 C16 160 6 146 10 132 C28 136 38 148 36 164 Z" fill="#15803D" />
              <path d="M64 126 C58 148 64 172 78 186 C86 184 88 176 80 164 C72 150 70 138 72 126 Z" fill="url(#hltx-st-b-pod)" stroke="#090D16" strokeWidth="1" />
              <path d="M84 114 C86 138 98 162 114 174 C120 170 120 162 110 150 C98 138 92 126 92 114 Z" fill="url(#hltx-st-b-pod)" stroke="#090D16" strokeWidth="1" />
              <path d="M74 134 C72 152 80 170 94 182" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" fill="none" />
              <path d="M92 124 C95 142 104 156 114 166" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" fill="none" />
            </g>
            <path d="M168 184 C205 148 310 144 400 166 L400 200 L152 200 Z" fill="#1F6F3D" />
            <path d="M192 178 C240 160 322 158 396 174" stroke="#86EFAC" strokeWidth="1.4" opacity="0.45" fill="none" />
            <ellipse cx="272" cy="186" rx="74" ry="9" fill="#052E16" opacity="0.38" />
            <g transform="rotate(-18 216 170)">
              <ellipse cx="216" cy="170" rx="20" ry="13.5" fill="url(#hltx-st-b-dark)" />
              <path d="M205 164 C211 159 221 159 228 163" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="217" cy="179" rx="5" ry="1.9" fill="#F8FAFC" opacity="0.92" />
            </g>
            <g transform="rotate(20 332 172)">
              <ellipse cx="332" cy="172" rx="19" ry="13" fill="url(#hltx-st-b-dark)" />
              <path d="M322 166 C328 162 337 162 343 166" stroke="#94A3B8" strokeWidth="2.3" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="331" cy="180" rx="4.6" ry="1.7" fill="#F8FAFC" opacity="0.92" />
            </g>
            <g transform="rotate(-8 312 148)">
              <ellipse cx="312" cy="148" rx="16.5" ry="11.5" fill="url(#hltx-st-b-dark)" />
              <path d="M303 143 C309 139 317 139 322 142" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="312" cy="156" rx="4" ry="1.5" fill="#F8FAFC" opacity="0.92" />
            </g>
            <g transform="rotate(-6 272 166)">
              <ellipse cx="272" cy="166" rx="28" ry="20.5" fill="#0F172A" stroke="#064E3B" strokeWidth="1.5" />
              <ellipse cx="272" cy="166" rx="23.5" ry="16.5" fill="url(#hltx-st-b-jade)" />
              <path d="M252 166 Q272 163 292 166" stroke="#047857" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" fill="none" />
              <ellipse cx="265" cy="159" rx="9" ry="3.8" fill="#ECFDF5" opacity="0.6" />
              <ellipse cx="272" cy="184" rx="5.8" ry="2" fill="#FFFFFF" opacity="0.95" />
            </g>
          </svg>
        )}

        {type === 'rice' && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
            <TrangXaLandscapeBaseStandalone idPrefix="hltx-st-r" variant="rice" />
            <defs>
              <linearGradient id="hltx-st-r-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id="hltx-st-r-brown" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#C87246" />
                <stop offset="58%" stopColor="#9A4220" />
                <stop offset="100%" stopColor="#69260E" />
              </linearGradient>
              <linearGradient id="hltx-st-r-white" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="70%" stopColor="#FFFDF2" />
                <stop offset="100%" stopColor="#E4D7B7" />
              </linearGradient>
            </defs>
            <FarmerFigureStandalone x={122} y={108} scale={0.76} shirtColor="#5E6E46" action="tend" />
            <FarmerFigureStandalone x={224} y={104} scale={0.72} shirtColor="#8A5A36" action="basket" />
            <FarmerFigureStandalone x={316} y={110} scale={0.8} shirtColor="#376E59" action="tend" flip />
            <g>
              <path d="M18 200 C24 140 58 96 138 78" stroke="#B45309" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M36 200 C46 154 78 122 154 108" stroke="#CA8A04" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M8 188 C4 146 18 110 46 86 C26 116 20 148 24 188 Z" fill="#4D7C0F" opacity="0.82" />
              <ellipse cx="62" cy="112" rx="9" ry="4.6" transform="rotate(-48 62 112)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="78" cy="100" rx="9.2" ry="4.7" transform="rotate(-38 78 100)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="95" cy="90" rx="9.2" ry="4.7" transform="rotate(-26 95 90)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="114" cy="83" rx="9" ry="4.6" transform="rotate(-16 114 83)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="132" cy="80" rx="8.5" ry="4.4" transform="rotate(-6 132 80)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="82" cy="116" rx="9" ry="4.6" transform="rotate(-24 82 116)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="101" cy="106" rx="9" ry="4.6" transform="rotate(-14 101 106)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="120" cy="99" rx="8.8" ry="4.5" transform="rotate(-6 120 99)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="138" cy="96" rx="8.4" ry="4.3" transform="rotate(4 138 96)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="152" cy="108" rx="8.4" ry="4.3" transform="rotate(10 152 108)" fill="url(#hltx-st-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <path d="M140 78 L156 73 M146 95 L162 94 M160 108 L175 110" stroke="#F59E0B" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
            </g>
            <path d="M168 188 Q265 144 400 158 L400 200 L152 200 Z" fill="#C68E45" />
            <path d="M180 182 Q272 154 396 168" stroke="#FDE68A" strokeWidth="1.3" opacity="0.5" fill="none" />
            <ellipse cx="288" cy="182" rx="86" ry="12" fill="#78350F" opacity="0.28" />
            <g>
              <ellipse cx="222" cy="176" rx="15" ry="6.8" transform="rotate(-18 222 176)" fill="url(#hltx-st-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M213 173 Q222 170 231 172" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="262" cy="166" rx="15.5" ry="7" transform="rotate(14 262 166)" fill="url(#hltx-st-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M253 163 Q262 162 271 165" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="308" cy="178" rx="15" ry="6.8" transform="rotate(-14 308 178)" fill="url(#hltx-st-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M299 175 Q308 172 317 174" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="352" cy="168" rx="14.5" ry="6.6" transform="rotate(20 352 168)" fill="url(#hltx-st-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M343 165 Q352 164 360 167" stroke="#FDBA74" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="246" cy="184" rx="13" ry="8.4" transform="rotate(12 246 184)" fill="url(#hltx-st-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="242" cy="180" rx="5" ry="2" transform="rotate(12 242 180)" fill="#FFFFFF" />
              <ellipse cx="288" cy="164" rx="13.5" ry="8.6" transform="rotate(-12 288 164)" fill="url(#hltx-st-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="284" cy="160" rx="5.2" ry="2.1" transform="rotate(-12 284 160)" fill="#FFFFFF" />
              <ellipse cx="328" cy="162" rx="12.5" ry="8" transform="rotate(18 328 162)" fill="url(#hltx-st-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="324" cy="159" rx="4.6" ry="1.8" transform="rotate(18 324 159)" fill="#FFFFFF" />
              <ellipse cx="348" cy="185" rx="13" ry="8.4" transform="rotate(-8 348 185)" fill="url(#hltx-st-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="344" cy="181" rx="4.8" ry="1.9" transform="rotate(-8 344 181)" fill="#FFFFFF" />
            </g>
          </svg>
        )}

        {type === 'lotus-soy' && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
            <TrangXaLandscapeBaseStandalone idPrefix="hltx-st-l" variant="pond" />
            <defs>
              <linearGradient id="hltx-st-l-pod" x1="65" y1="108" x2="140" y2="178" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="55%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#14532D" />
              </linearGradient>
              <radialGradient id="hltx-st-l-seed" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="68%" stopColor="#FEF3C7" />
                <stop offset="100%" stopColor="#D6B46E" />
              </radialGradient>
              <radialGradient id="hltx-st-l-soy" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </radialGradient>
              <linearGradient id="hltx-st-l-soypod" x1="250" y1="130" x2="345" y2="172" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#BEF264" />
                <stop offset="60%" stopColor="#4ADE80" />
                <stop offset="100%" stopColor="#15803D" />
              </linearGradient>
            </defs>
            <FarmerFigureStandalone x={278} y={108} scale={0.76} shirtColor="#2F6F55" action="tend" />
            <FarmerFigureStandalone x={346} y={114} scale={0.8} shirtColor="#8A5A36" action="basket" flip />
            <ellipse cx="62" cy="166" rx="46" ry="15" fill="#16A34A" opacity="0.86" />
            <ellipse cx="62" cy="165" rx="40" ry="12" fill="#22C55E" opacity="0.65" />
            <path d="M62 165 L26 160 M62 165 L40 174 M62 165 L96 162 M62 165 L82 174" stroke="#86EFAC" strokeWidth="1" opacity="0.6" />
            <g transform="translate(52, 134)">
              <path d="M0 16 C-18 6 -24 -8 -12 -14 C-4 -10 0 2 0 16 Z" fill="#F9A8D4" />
              <path d="M0 16 C18 6 24 -8 12 -14 C4 -10 0 2 0 16 Z" fill="#F9A8D4" />
              <path d="M0 16 C-12 2 -12 -16 0 -22 C12 -16 12 2 0 16 Z" fill="#FBCFE8" />
              <path d="M0 14 C-6 2 -6 -10 0 -15 C6 -10 6 2 0 14 Z" fill="#FCE7F3" />
            </g>
            <path d="M126 164 C122 178 118 190 112 200" stroke="#14532D" strokeWidth="4.2" strokeLinecap="round" />
            <g transform="rotate(-10 128 134)">
              <path d="M88 122 C94 152 112 170 128 170 C144 170 162 152 168 122 Z" fill="url(#hltx-st-l-pod)" stroke="#14532D" strokeWidth="1.6" />
              <ellipse cx="128" cy="122" rx="40" ry="15" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
              <ellipse cx="128" cy="122" rx="34" ry="11.5" fill="#15803D" opacity="0.45" />
              <circle cx="108" cy="120" r="7.4" fill="url(#hltx-st-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="128" cy="116" r="7.8" fill="url(#hltx-st-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="148" cy="120" r="7.4" fill="url(#hltx-st-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="117" cy="127" r="7.2" fill="url(#hltx-st-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="139" cy="127" r="7.2" fill="url(#hltx-st-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
            </g>
            <path d="M188 192 Q285 152 400 166 L400 200 L176 200 Z" fill="#3D7A43" />
            <ellipse cx="292" cy="184" rx="76" ry="9" fill="#14532D" opacity="0.34" />
            <g transform="rotate(-14 274 156)">
              <path d="M236 156 C240 144 256 142 268 147 C278 142 294 142 304 148 C312 152 314 162 304 167 C292 172 278 170 268 166 C256 171 238 168 236 156 Z" fill="url(#hltx-st-l-soypod)" stroke="#166534" strokeWidth="1.5" />
              <circle cx="255" cy="157" r="7.5" fill="#86EFAC" opacity="0.45" />
              <circle cx="278" cy="156" r="7.5" fill="#86EFAC" opacity="0.45" />
              <circle cx="298" cy="157" r="6.8" fill="#86EFAC" opacity="0.45" />
            </g>
            <g>
              <circle cx="212" cy="182" r="11.5" fill="url(#hltx-st-l-seed)" stroke="#9A7B3A" strokeWidth="1.1" />
              <circle cx="208" cy="178" r="3.4" fill="#FFFFFF" opacity="0.85" />
              <circle cx="236" cy="186" r="10.5" fill="url(#hltx-st-l-seed)" stroke="#9A7B3A" strokeWidth="1.1" />
              <circle cx="233" cy="182" r="3" fill="#FFFFFF" opacity="0.85" />
              <circle cx="282" cy="178" r="14" fill="url(#hltx-st-l-soy)" stroke="#92400E" strokeWidth="1.2" />
              <ellipse cx="277" cy="173" rx="4.5" ry="2.4" transform="rotate(-24 277 173)" fill="#FFFBEB" opacity="0.78" />
              <ellipse cx="288" cy="184" rx="3.2" ry="1.3" transform="rotate(-26 288 184)" fill="#78350F" opacity="0.65" />
              <circle cx="316" cy="174" r="13.5" fill="url(#hltx-st-l-soy)" stroke="#92400E" strokeWidth="1.2" />
              <ellipse cx="311" cy="169" rx="4.2" ry="2.2" transform="rotate(-24 311 169)" fill="#FFFBEB" opacity="0.78" />
              <circle cx="344" cy="183" r="12.5" fill="url(#hltx-st-l-soy)" stroke="#92400E" strokeWidth="1.2" />
              <ellipse cx="340" cy="179" rx="3.8" ry="2" transform="rotate(-20 340 179)" fill="#FFFBEB" opacity="0.78" />
            </g>
          </svg>
        )}

        {type === 'macadamia' && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
            <TrangXaLandscapeBaseStandalone idPrefix="hltx-st-m" variant="hills" />
            <defs>
              <radialGradient id="hltx-st-m-husk" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="52%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#14532D" />
              </radialGradient>
              <radialGradient id="hltx-st-m-shell" cx="34%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#C47D44" />
                <stop offset="48%" stopColor="#7C3F19" />
                <stop offset="100%" stopColor="#3B1A08" />
              </radialGradient>
              <radialGradient id="hltx-st-m-kernel" cx="34%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="58%" stopColor="#FEF3C7" />
                <stop offset="100%" stopColor="#D6B16A" />
              </radialGradient>
              <linearGradient id="hltx-st-m-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4ADE80" />
                <stop offset="58%" stopColor="#16A34A" />
                <stop offset="100%" stopColor="#14532D" />
              </linearGradient>
            </defs>
            <FarmerFigureStandalone x={126} y={112} scale={0.78} shirtColor="#2F6F55" action="basket" />
            <FarmerFigureStandalone x={212} y={108} scale={0.73} shirtColor="#8A5A36" action="tend" flip />
            <path d="M-6 142 C46 122 96 112 148 124" stroke="#5C3A21" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <g>
              <path d="M22 132 C8 106 16 78 38 72 C48 96 42 122 22 132 Z" fill="url(#hltx-st-m-leaf)" stroke="#14532D" strokeWidth="1" />
              <path d="M22 132 L34 80" stroke="#86EFAC" strokeWidth="1" opacity="0.7" />
              <path d="M62 124 C56 96 74 74 96 76 C98 100 84 120 62 124 Z" fill="url(#hltx-st-m-leaf)" stroke="#14532D" strokeWidth="1" />
              <path d="M62 124 L89 82" stroke="#86EFAC" strokeWidth="1" opacity="0.7" />
              <path d="M104 120 C112 96 134 88 152 98 C142 118 122 126 104 120 Z" fill="#22C55E" stroke="#14532D" strokeWidth="1" />
              <path d="M46 132 C24 144 12 162 20 176 C44 170 58 152 46 132 Z" fill="#15803D" stroke="#14532D" strokeWidth="1" />
            </g>
            <g transform="translate(88, 146)">
              <circle cx="0" cy="0" r="22" fill="url(#hltx-st-m-husk)" stroke="#14532D" strokeWidth="1.5" />
              <path d="M-4 -20 C8 -8 10 8 -2 20 C12 16 20 8 20 -2 C20 -12 10 -20 -4 -20 Z" fill="#14532D" opacity="0.28" />
              <ellipse cx="4" cy="1" rx="13" ry="15" fill="url(#hltx-st-m-shell)" stroke="#3B1A08" strokeWidth="1.2" />
              <ellipse cx="0" cy="-5" rx="4.2" ry="2.2" transform="rotate(-24 0 -5)" fill="#FDE68A" opacity="0.45" />
            </g>
            <path d="M136 196 Q268 148 400 166 L400 200 L120 200 Z" fill="#2F6A3B" />
            <ellipse cx="268" cy="186" rx="108" ry="11" fill="#14532D" opacity="0.34" />
            <g>
              <circle cx="192" cy="172" r="21" fill="url(#hltx-st-m-shell)" stroke="#3B1A08" strokeWidth="1.5" />
              <path d="M174 167 Q192 178 211 169" stroke="#291105" strokeWidth="1.6" fill="none" opacity="0.72" />
              <ellipse cx="185" cy="162" rx="6.2" ry="3.2" transform="rotate(-26 185 162)" fill="#FDE68A" opacity="0.42" />
              <circle cx="204" cy="180" r="3" fill="#4A210B" opacity="0.7" />
            </g>
            <g>
              <path d="M236 154 C244 136 274 134 286 152 C292 166 284 184 264 188 C244 190 230 174 236 154 Z" fill="url(#hltx-st-m-shell)" stroke="#3B1A08" strokeWidth="1.6" />
              <ellipse cx="264" cy="164" rx="19" ry="18" fill="#A16236" />
              <circle cx="266" cy="165" r="16.5" fill="url(#hltx-st-m-kernel)" stroke="#B8914B" strokeWidth="1.2" />
              <path d="M254 162 Q266 170 278 160" stroke="#D6B16A" strokeWidth="1.1" fill="none" opacity="0.75" />
              <ellipse cx="260" cy="157" rx="5.2" ry="2.8" transform="rotate(-22 260 157)" fill="#FFFFFF" opacity="0.88" />
              <path d="M234 176 C244 190 268 194 284 184 C272 196 246 196 234 176 Z" fill="#59280E" stroke="#3B1A08" strokeWidth="1.2" />
            </g>
            <g>
              <circle cx="326" cy="164" r="19" fill="url(#hltx-st-m-shell)" stroke="#3B1A08" strokeWidth="1.5" />
              <path d="M309 162 Q326 171 344 161" stroke="#291105" strokeWidth="1.6" fill="none" opacity="0.72" />
              <ellipse cx="320" cy="155" rx="5.5" ry="2.8" transform="rotate(-24 320 155)" fill="#FDE68A" opacity="0.4" />
              <circle cx="308" cy="183" r="12.5" fill="url(#hltx-st-m-kernel)" stroke="#B8914B" strokeWidth="1.1" />
              <ellipse cx="304" cy="178" rx="4" ry="2.2" transform="rotate(-24 304 178)" fill="#FFFFFF" opacity="0.88" />
              <circle cx="356" cy="181" r="11" fill="url(#hltx-st-m-kernel)" stroke="#B8914B" strokeWidth="1.1" />
              <ellipse cx="352" cy="177" rx="3.4" ry="1.8" transform="rotate(-22 352 177)" fill="#FFFFFF" opacity="0.86" />
            </g>
          </svg>
        )}

        {type === 'default' && (
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
            <TrangXaLandscapeBaseStandalone idPrefix="hltx-st-d" variant="hills" />
            <defs>
              <linearGradient id="hltx-st-d-basket" x1="215" y1="138" x2="345" y2="194" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F6C36F" />
                <stop offset="55%" stopColor="#D68632" />
                <stop offset="100%" stopColor="#8F4C14" />
              </linearGradient>
              <linearGradient id="hltx-st-d-sprout" x1="255" y1="84" x2="310" y2="136" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4ADE80" />
                <stop offset="100%" stopColor="#15803D" />
              </linearGradient>
            </defs>
            <FarmerFigureStandalone x={82} y={114} scale={0.82} shirtColor="#2E6B53" action="basket" />
            <FarmerFigureStandalone x={166} y={108} scale={0.75} shirtColor="#7E563A" action="water" />
            <FarmerFigureStandalone x={252} y={106} scale={0.72} shirtColor="#3B6C82" action="tend" flip />
            <path d="M0 156 Q44 138 88 158 L88 200 L0 200 Z" fill="#1F6F3D" />
            <path d="M18 168 C24 142 46 130 62 138 C54 156 36 168 18 168 Z" fill="#4ADE80" />
            <path d="M46 174 C58 152 80 144 96 154 C84 170 64 178 46 174 Z" fill="#22C55E" />
            <ellipse cx="282" cy="192" rx="74" ry="8.5" fill="#14532D" opacity="0.34" />
            <g>
              <path d="M282 142 C282 124 282 112 282 102" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M282 114 C264 96 244 96 238 108 C250 120 268 122 282 114 Z" fill="url(#hltx-st-d-sprout)" />
              <path d="M282 108 C298 86 320 84 326 98 C314 112 296 116 282 108 Z" fill="#22C55E" />
            </g>
            <g>
              <ellipse cx="242" cy="144" rx="13" ry="9" fill="#B43557" stroke="#6E1830" strokeWidth="1" />
              <ellipse cx="262" cy="139" rx="12" ry="8.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
              <ellipse cx="284" cy="141" rx="13" ry="9" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
              <ellipse cx="284" cy="141" rx="7" ry="4.5" fill="#34D399" />
              <ellipse cx="306" cy="139" rx="12" ry="8.5" fill="#FEF3C7" stroke="#B48A3E" strokeWidth="1" />
              <ellipse cx="324" cy="144" rx="12.5" ry="8.5" fill="#A15532" stroke="#6E2A12" strokeWidth="1" />
            </g>
            <path d="M222 146 L342 146 L328 184 C324 191 314 193 282 193 C250 193 240 191 236 184 Z" fill="url(#hltx-st-d-basket)" stroke="#7C3E11" strokeWidth="1.8" />
            <rect x="218" y="141" width="128" height="9" rx="4.5" fill="#E8A950" stroke="#7C3E11" strokeWidth="1.5" />
            <path d="M230 161 H334 M236 175 H328" stroke="#7C3E11" strokeWidth="1.2" opacity="0.52" />
            <path d="M252 150 L256 190 M282 150 L282 192 M312 150 L308 190" stroke="#7C3E11" strokeWidth="1.2" opacity="0.46" />
          </svg>
        )}
          </>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-emerald-950/15 to-transparent" />
    </div>
  );
}

function App() {
  const params = new URLSearchParams(window.location.search);
  const urlHasEdit = params.get('edit') === '1' || params.get('admin') === '1';

  const [isAdmin, setIsAdmin] = useState(() => {
    if (urlHasEdit) return true;
    try { return localStorage.getItem(LS_KEYS.ADMIN) === '1'; } catch (e) { return false; }
  });
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginUser, setLoginUser] = useState('Hạt Lành Tràng Xá');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  const getDismissedDefaultProductsStandalone = () => {
    try {
      const raw = localStorage.getItem('hltx_dismissed_products_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  };

  const SUA_HAT_HSD_TEXT_STANDALONE = '2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh)';
  const SUA_HAT_STORAGE_TEXT_STANDALONE = 'Bảo quản trong ngăn mát tủ lạnh (2–5°C), sử dụng tốt nhất trong 2 - 3 ngày, không để nhiệt độ phòng quá lâu.';
  const SUA_HAT_USAGE_TEXT_STANDALONE = 'Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: 2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh).';
  const KEO_LAC_INGREDIENTS_STANDALONE = 'Lạc đỏ Tràng Xá, đường mía tự nhiên, không chất bảo quản.';
  const KEO_LAC_DESC_STANDALONE = 'Giòn rụm không dính răng, vị ngọt thanh tự nhiên từ đường mía hòa quyện cùng lạc đỏ Tràng Xá rang chín tới. Hũ 500g đầy ắp hạt lạc đỏ chắc mẩy, thơm bùi chuẩn vị thưởng trà Thái Nguyên, không chất bảo quản.';
  const KEO_LAC_MFG_ISO_STANDALONE = '2026-12-25';
  const KEO_LAC_MFG_VN_STANDALONE = '25/12/2026';
  const KEO_LAC_HSD_TEXT_STANDALONE = '25/06/2027 (6 tháng kể từ ngày sản xuất)';

  const MUOI_VUNG_PRICE_STANDALONE = 50000;
  const MUOI_VUNG_INGREDIENTS_STANDALONE = 'Lạc đỏ Tràng Xá, vừng đen, muối hạt, không chất bảo quản.';
  const MUOI_VUNG_DESC_STANDALONE = 'Rang thủ công từng mẻ nhỏ trên chảo gang lửa liu riu từ lạc đỏ Tràng Xá, vừng đen và muối hạt tinh khiết rang giòn. Giữ trọn vị bùi béo tự nhiên, không chất bảo quản — hũ 500g tiện lợi cho cả gia đình ăn cùng cơm nóng, xôi sáng hay rau củ luộc.';
  const MUOI_VUNG_USAGE_STANDALONE = 'Dùng trực tiếp với cơm nóng, xôi, cháo hoặc trộn rau củ. Đậy kín nắp sau khi dùng, bảo quản nơi khô ráo thoáng mát. Hạn sử dụng: 6 tháng kể từ ngày sản xuất.';
  const MUOI_VUNG_MFG_ISO_STANDALONE = '2026-12-24';
  const MUOI_VUNG_MFG_VN_STANDALONE = '24/12/2026';
  const MUOI_VUNG_HSD_TEXT_STANDALONE = '24/06/2027 (6 tháng kể từ ngày sản xuất)';

  const isSuaHatTargetStandalone = (item) => {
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
  };

  const isKeoLacTargetStandalone = (item) => {
    if (!item) return false;
    const sku = String(item.sku || item.code || '').trim().toUpperCase();
    const batch = String(item.latestBatchCode || item.batchCode || '').trim().toUpperCase();
    const name = String(item.name || item.productName || '');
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
  };

  const isMuoiVungTargetStandalone = (item) => {
    if (!item) return false;
    const sku = String(item.sku || item.code || '').trim().toUpperCase();
    const batch = String(item.latestBatchCode || item.batchCode || '').trim().toUpperCase();
    const name = String(item.name || item.productName || '');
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
  };

  const cleanNutMilkTextStandalone = (text) => {
    if (!text) return '';
    return String(text)
      .replace(/,\s*,+/g, ', ')
      .replace(/\s+,/g, ',')
      .replace(/,\s{2,}/g, ', ')
      .trim();
  };

  const normalizeSuaHatProductStandalone = (p) => {
    if (!p) return p;
    if (isMuoiVungTargetStandalone(p)) {
      const hasOldDesc = /vừng\s*vàng|hạt\s*điều|óc\s*chó/i.test(p.description || '');
      const curPrice = Number(p.price) || 0;
      const nextPrice = (curPrice === 95000 || curPrice <= 0) ? MUOI_VUNG_PRICE_STANDALONE : curPrice;
      const nextMV = Object.assign({}, p, {
        price: nextPrice,
        ingredients: MUOI_VUNG_INGREDIENTS_STANDALONE,
        description: hasOldDesc ? MUOI_VUNG_DESC_STANDALONE : p.description,
        usageGuide: /6\s*tháng/i.test(p.usageGuide || '') ? p.usageGuide : MUOI_VUNG_USAGE_STANDALONE,
        latestRoastDate: MUOI_VUNG_MFG_ISO_STANDALONE,
      });
      if (typeof nextMV.expiryDate === 'string') nextMV.expiryDate = MUOI_VUNG_HSD_TEXT_STANDALONE;
      if (typeof nextMV.hsd === 'string') nextMV.hsd = MUOI_VUNG_HSD_TEXT_STANDALONE;
      return nextMV;
    }
    if (isKeoLacTargetStandalone(p)) {
      const hasOldDesc = /mạch\s*nha|vừng/i.test(p.description || '');
      const hasOldFarmer = /mạch\s*nha/i.test(p.farmerHousehold || '');
      const nextRoast = (!p.latestRoastDate || p.latestRoastDate < KEO_LAC_MFG_ISO_STANDALONE)
        ? KEO_LAC_MFG_ISO_STANDALONE
        : p.latestRoastDate;
      const nextKL = Object.assign({}, p, {
        ingredients: KEO_LAC_INGREDIENTS_STANDALONE,
        description: hasOldDesc ? KEO_LAC_DESC_STANDALONE : p.description,
        farmerHousehold: (hasOldFarmer || !p.farmerHousehold) ? 'Vùng lạc đỏ Tràng Xá, tỉnh Thái Nguyên' : p.farmerHousehold,
        latestRoastDate: nextRoast,
      });
      if (typeof nextKL.expiryDate === 'string') nextKL.expiryDate = KEO_LAC_HSD_TEXT_STANDALONE;
      if (typeof nextKL.hsd === 'string') nextKL.hsd = KEO_LAC_HSD_TEXT_STANDALONE;
      return nextKL;
    }
    if (!isSuaHatTargetStandalone(p)) return p;
    const cleanedIngredients = cleanNutMilkTextStandalone(p.ingredients);
    const cleanedDescription = cleanNutMilkTextStandalone(p.description);
    let nextUsage = cleanNutMilkTextStandalone(p.usageGuide);
    if (
      !nextUsage ||
      /6\s*tháng/i.test(nextUsage) ||
      /3\s*[–-]\s*4\s*ngày/i.test(nextUsage) ||
      /2\s*[–-]\s*3\s*ngày\s+trong\s+ngăn\s+mát/i.test(nextUsage)
    ) {
      if (/6\s*tháng/i.test(nextUsage) && !/lắc đều/i.test(nextUsage)) {
        nextUsage = nextUsage.replace(/6\s*tháng[^.;,]*/gi, SUA_HAT_HSD_TEXT_STANDALONE);
      } else {
        nextUsage = SUA_HAT_USAGE_TEXT_STANDALONE;
      }
    }
    const next = Object.assign({}, p, {
      ingredients: cleanedIngredients,
      description: cleanedDescription,
      usageGuide: nextUsage,
    });
    if (typeof next.expiryDate === 'string' && next.expiryDate !== SUA_HAT_HSD_TEXT_STANDALONE) {
      next.expiryDate = SUA_HAT_HSD_TEXT_STANDALONE;
    }
    if (typeof next.hsd === 'string' && next.hsd !== SUA_HAT_HSD_TEXT_STANDALONE) {
      next.hsd = SUA_HAT_HSD_TEXT_STANDALONE;
    }
    return next;
  };

  const ensureDefaultSuaHatProductStandalone = (list) => {
    const base = Array.isArray(list) ? list : [];
    const upgradeUsage = (arr) => arr.map((p) => normalizeSuaHatProductStandalone(p));
    const dismissed = getDismissedDefaultProductsStandalone();
    if (dismissed.includes('sp-5')) return upgradeUsage(base);
    const hasSuaHat = base.some((p) => {
      if (!p) return false;
      const nm = normalizeVietnameseSeedKey(p.name || '');
      return p.id === 'sp-5' || p.category === 'sua-hat' || nm.includes('sua hat');
    });
    if (hasSuaHat) return upgradeUsage(base);
    const bakedList = Array.isArray(BAKED.products) ? BAKED.products : [];
    const bakedSuaHat = bakedList.find((x) => x && (x.id === 'sp-5' || x.category === 'sua-hat'));
    return upgradeUsage(bakedSuaHat ? [...base, bakedSuaHat] : base);
  };

  const [products, setProducts] = useState(() => ensureDefaultSuaHatProductStandalone(readLocalOrBaked(LS_KEYS.PRODUCTS, BAKED.products || [])));
  const [seedStories, setSeedStories] = useState(() => ensureDefaultSeedStoriesStandalone(readLocalOrBaked(LS_KEYS.STORIES, (Array.isArray(BAKED.seedStories) && BAKED.seedStories.length > 0 ? BAKED.seedStories : SEED_STORIES))));
  const [startupJourney, setStartupJourney] = useState(() => readLocalOrBaked(LS_KEYS.JOURNEY, (Array.isArray(BAKED.startupJourney) && BAKED.startupJourney.length > 0 ? BAKED.startupJourney : JOURNEY_STEPS)));
  const [hotline, setHotline] = useState(() => {
    try { return localStorage.getItem(LS_KEYS.HOTLINE) || BAKED.contactPhone || '0817822301'; } catch (e) { return BAKED.contactPhone || '0817822301'; }
  });
  const [members, setMembers] = useState(() => readLocalOrBaked(LS_KEYS.MEMBERS, BAKED.members || []));
  const [videos, setVideos] = useState(() => readLocalOrBaked(LS_KEYS.VIDEOS, BAKED.videos || []));
  const [evidences, setEvidences] = useState(() => readLocalOrBaked(LS_KEYS.EVIDENCES, BAKED.evidences || []));
  const [linkQrEvidences, setLinkQrEvidences] = useState(() => readLocalOrBaked(LS_KEYS.LINK_QR, BAKED.linkQrEvidences || []));
  const [circularItems, setCircularItems] = useState(() => readLocalOrBaked(LS_KEYS.CIRCULAR, BAKED.circularItems || []));
  const [impactItems, setImpactItems] = useState(() => readLocalOrBaked(LS_KEYS.IMPACT, BAKED.impactItems || []));
  const [messages, setMessages] = useState(() => readLocalOrBaked(LS_KEYS.MESSAGES, BAKED.messages || []));
  const [productReviews, setProductReviews] = useState(() => mergeProductReviewsStandalone(readLocalOrBaked(LS_KEYS.PRODUCT_REVIEWS, []), BAKED.productReviews || []));
  const [brandLogo, setBrandLogo] = useState(() => {
    try { return localStorage.getItem(LS_KEYS.LOGO) || BAKED.brandLogo || ''; } catch (e) { return BAKED.brandLogo || ''; }
  });
  const liveTraceProducts = useMemo(() => {
    const activeProds = (products || []).filter((p) => p && p.isActive !== false);
    if (activeProds.length === 0) return SAMPLE_TRACE_PRODUCTS;
    const batchList = (BAKED && Array.isArray(BAKED.batches)) ? BAKED.batches : [];
    return activeProds.map((p) => {
      const code = p.latestBatchCode || p.sku || p.id;
      const matchedBatch = batchList.find(
        (b) =>
          String(b.batchCode || '').toUpperCase() === String(code).toUpperCase() ||
          b.productId === p.id
      );
      const targetInfo = {
        id: p.id,
        sku: p.sku,
        category: p.category,
        name: p.name,
        latestBatchCode: code,
        batchCode: matchedBatch && matchedBatch.batchCode,
      };
      const isSuaHat = isSuaHatTargetStandalone(targetInfo);
      const isKeoLac = isKeoLacTargetStandalone(targetInfo);
      const isMuoiVung = isMuoiVungTargetStandalone(targetInfo);
      const rawRoastDate = (matchedBatch && matchedBatch.roastedDate) || p.latestRoastDate;
      const rawPrice = Number(p.price) || 0;
      const effectivePrice = (isMuoiVung && (rawPrice === 95000 || rawPrice <= 0)) ? MUOI_VUNG_PRICE_STANDALONE : rawPrice;
      return {
        id: p.id,
        code: p.sku || code,
        name: p.name,
        batchCode: (matchedBatch && matchedBatch.batchCode) || code,
        mfgDate: isMuoiVung
          ? MUOI_VUNG_MFG_VN_STANDALONE
          : (isKeoLac && (!rawRoastDate || rawRoastDate < KEO_LAC_MFG_ISO_STANDALONE))
            ? KEO_LAC_MFG_VN_STANDALONE
            : formatDateVN(rawRoastDate),
        expiryDate: isSuaHat
          ? SUA_HAT_HSD_TEXT_STANDALONE
          : isKeoLac
            ? KEO_LAC_HSD_TEXT_STANDALONE
            : isMuoiVung
              ? MUOI_VUNG_HSD_TEXT_STANDALONE
              : matchedBatch && matchedBatch.expiryDate
                ? formatDateVN(matchedBatch.expiryDate)
                : '6 tháng kể từ ngày sản xuất',
        price: effectivePrice,
        weight: p.packaging || (matchedBatch && matchedBatch.packaging) || '',
        origin:
          p.farmerHousehold ||
          (matchedBatch && matchedBatch.originNote) ||
          'Vùng nguyên liệu nông sản sạch xã Tràng Xá, tỉnh Thái Nguyên.',
        productionAddress: DEFAULT_PRODUCTION_ADDRESS_TRACE,
        ingredients: isMuoiVung
          ? MUOI_VUNG_INGREDIENTS_STANDALONE
          : isKeoLac
            ? KEO_LAC_INGREDIENTS_STANDALONE
            : isSuaHat
              ? cleanNutMilkTextStandalone(p.ingredients) ||
                'Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.'
              : p.ingredients ||
                'Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.',
        usage:
          p.usageGuide ||
          p.description ||
          'Dùng trực tiếp hoặc chế biến theo hướng dẫn trên bao bì sản phẩm Hạt Lành Tràng Xá.',
        storage: isSuaHat
          ? SUA_HAT_STORAGE_TEXT_STANDALONE
          : 'Đậy kín sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
        hotline: hotline || (BAKED && BAKED.contactPhone) || '0817822301',
        image: p.imageUrl || (Array.isArray(p.images) && p.images[0]) || p.image || '',
      };
    });
  }, [products, hotline]);

  const [isTracePageRoute, setIsTracePageRoute] = useState(() => {
    if (typeof window === 'undefined') return false;
    return /\\/truy-xuat\\/?$/i.test(window.location.pathname);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => {
      setIsTracePageRoute(/\\/truy-xuat\\/?$/i.test(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const [selectedTraceProduct, setSelectedTraceProduct] = useState(() => liveTraceProducts[0] || SAMPLE_TRACE_PRODUCTS[0]);
  const [qrTraceModalOpen, setQrTraceModalOpen] = useState(false);
  const [publicQrBaseUrl, setPublicQrBaseUrl] = useState(() => {
    try { return localStorage.getItem(QR_PUBLIC_URL_STORAGE_KEY_STANDALONE) || ''; } catch (e) { return ''; }
  });
  const isPreviewEnvStandalone = isPrivatePreviewHostStandalone();
  const [qrMode, setQrMode] = useState('link');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const scannedCode = String(
        params.get('code') || params.get('qr') || params.get('lot') || params.get('batch') || ''
      ).trim();
      const scannedBatch = String(params.get('lot') || params.get('batch') || '').trim();
      if (!scannedCode) return;
      const target = scannedCode.toLowerCase();
      const batchTarget = scannedBatch.toLowerCase();
      setBatchCode(scannedBatch || scannedCode);

      const liveMatch = liveTraceProducts.find(
        (item) =>
          String(item.code || '').toLowerCase() === target ||
          String(item.batchCode || '').toLowerCase() === target ||
          (batchTarget && String(item.batchCode || '').toLowerCase() === batchTarget) ||
          String(item.id || '').toLowerCase() === target
      );
      if (liveMatch) {
        setSelectedTraceProduct(
          scannedBatch ? Object.assign({}, liveMatch, { batchCode: scannedBatch }) : liveMatch
        );
        if (!isTracePageRoute) setQrTraceModalOpen(true);
        return;
      }

      const sampleMatch = SAMPLE_TRACE_PRODUCTS.find(
        (item) =>
          item.code.toLowerCase() === target ||
          item.batchCode.toLowerCase() === target ||
          (batchTarget && item.batchCode.toLowerCase() === batchTarget) ||
          item.id.toLowerCase() === target
      );
      if (sampleMatch) {
        setSelectedTraceProduct(
          scannedBatch ? Object.assign({}, sampleMatch, { batchCode: scannedBatch }) : sampleMatch
        );
        if (!isTracePageRoute) setQrTraceModalOpen(true);
        return;
      }

      const batchList = (BAKED && Array.isArray(BAKED.batches)) ? BAKED.batches : [];
      const batchMatch = batchList.find(
        (b) => String(b.batchCode || '').toLowerCase() === target || (batchTarget && String(b.batchCode || '').toLowerCase() === batchTarget)
      );
      if (batchMatch) {
        const prodMatch = (products || []).find((p) => p.id === batchMatch.productId);
        const resolvedName = (prodMatch && prodMatch.name) || batchMatch.productName || 'Sản phẩm Hạt Lành Tràng Xá';
        const resolvedBatch = scannedBatch || batchMatch.batchCode || scannedCode;
        const batchTarget = {
          id: prodMatch && prodMatch.id,
          productId: batchMatch.productId,
          sku: prodMatch && prodMatch.sku,
          category: prodMatch && prodMatch.category,
          name: resolvedName,
          batchCode: resolvedBatch,
        };
        const isSuaHatBatch = isSuaHatTargetStandalone(batchTarget);
        const isKeoLacBatch = isKeoLacTargetStandalone(batchTarget);
        const isMuoiVungBatch = isMuoiVungTargetStandalone(batchTarget);
        const rawBatchRoast = batchMatch.roastedDate || (prodMatch && prodMatch.latestRoastDate);
        const rawBatchPrice = (prodMatch && Number(prodMatch.price)) || 0;
        const effectiveBatchPrice = (isMuoiVungBatch && (rawBatchPrice === 95000 || rawBatchPrice <= 0)) ? MUOI_VUNG_PRICE_STANDALONE : rawBatchPrice;
        setSelectedTraceProduct({
          id: (prodMatch && prodMatch.id) || batchMatch.id || resolvedBatch,
          code: (prodMatch && prodMatch.sku) || resolvedBatch,
          name: resolvedName,
          batchCode: resolvedBatch,
          mfgDate: isMuoiVungBatch
            ? MUOI_VUNG_MFG_VN_STANDALONE
            : (isKeoLacBatch && (!rawBatchRoast || rawBatchRoast < KEO_LAC_MFG_ISO_STANDALONE))
              ? KEO_LAC_MFG_VN_STANDALONE
              : formatDateVN(rawBatchRoast),
          expiryDate: isSuaHatBatch
            ? SUA_HAT_HSD_TEXT_STANDALONE
            : isKeoLacBatch
              ? KEO_LAC_HSD_TEXT_STANDALONE
              : isMuoiVungBatch
                ? MUOI_VUNG_HSD_TEXT_STANDALONE
                : batchMatch.expiryDate
                  ? formatDateVN(batchMatch.expiryDate)
                  : '6 tháng kể từ ngày rang',
          price: effectiveBatchPrice,
          weight: (prodMatch && prodMatch.packaging) || batchMatch.packaging || '',
          origin:
            (prodMatch && prodMatch.farmerHousehold) ||
            batchMatch.originNote ||
            'Hộ sản xuất & vùng hạt sạch Tràng Xá, tỉnh Thái Nguyên.',
          productionAddress: DEFAULT_PRODUCTION_ADDRESS_TRACE,
          ingredients: isMuoiVungBatch
            ? MUOI_VUNG_INGREDIENTS_STANDALONE
            : isKeoLacBatch
              ? KEO_LAC_INGREDIENTS_STANDALONE
              : isSuaHatBatch
                ? cleanNutMilkTextStandalone(prodMatch && prodMatch.ingredients) ||
                  'Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.'
                : (prodMatch && prodMatch.ingredients) ||
                  'Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.',
          usage:
            (prodMatch && (prodMatch.usageGuide || prodMatch.description)) ||
            'Dùng trực tiếp hoặc chế biến theo hướng dẫn trên bao bì sản phẩm Hạt Lành Tràng Xá.',
          storage: isSuaHatBatch
            ? SUA_HAT_STORAGE_TEXT_STANDALONE
            : 'Đậy kín sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
          hotline: hotline || (BAKED && BAKED.contactPhone) || '0817822301',
        });
        setQrTraceModalOpen(true);
      }
    } catch (e) {}
  }, [liveTraceProducts]);
  const readInitialFinanceStandalone = () => {
    const bakedFin = (BAKED && BAKED.projectFinance && typeof BAKED.projectFinance === 'object') ? BAKED.projectFinance : null;
    try {
      const raw = localStorage.getItem('hltx_finance_settings_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            initialCapital: Math.max(0, Number(parsed.initialCapital) || 0),
            extraCost: Math.max(0, Number(parsed.extraCost) || 0),
            capitalNote: typeof parsed.capitalNote === 'string' ? parsed.capitalNote : '',
          };
        }
      }
      const legacy = localStorage.getItem('hltx_initial_capital_v1');
      if (legacy !== null && legacy !== '') {
        const num = Number(legacy);
        if (Number.isFinite(num) && num >= 0) {
          return {
            initialCapital: Math.round(num),
            extraCost: Math.max(0, Number(bakedFin && bakedFin.extraCost) || 0),
            capitalNote: (bakedFin && typeof bakedFin.capitalNote === 'string') ? bakedFin.capitalNote : '',
          };
        }
      }
    } catch (e) {}
    return {
      initialCapital: Math.max(0, Number((bakedFin && bakedFin.initialCapital) || BAKED.initialCapital) || 0),
      extraCost: Math.max(0, Number(bakedFin && bakedFin.extraCost) || 0),
      capitalNote: (bakedFin && typeof bakedFin.capitalNote === 'string') ? bakedFin.capitalNote : '',
    };
  };
  const initFin = useMemo(() => readInitialFinanceStandalone(), []);
  const [initialCapital, setInitialCapital] = useState(initFin.initialCapital);
  const [extraCost, setExtraCost] = useState(initFin.extraCost);
  const [capitalNote, setCapitalNote] = useState(initFin.capitalNote);
  const [capitalInput, setCapitalInput] = useState(initFin.initialCapital > 0 ? String(initFin.initialCapital) : '');
  const [extraCostInput, setExtraCostInput] = useState(initFin.extraCost > 0 ? String(initFin.extraCost) : '');
  const [capitalNoteInput, setCapitalNoteInput] = useState(initFin.capitalNote || '');
  const [savingCapital, setSavingCapital] = useState(false);
  const [syncingPricing, setSyncingPricing] = useState(false);
  const [quickDrafts, setQuickDrafts] = useState({});
  const [savingQuickProductId, setSavingQuickProductId] = useState('');
  const [savedQuickProductId, setSavedQuickProductId] = useState('');
  const [hideZeroSold, setHideZeroSold] = useState(false);
  const [completedOnly, setCompletedOnly] = useState(false);
  const [visitCount, setVisitCount] = useState(null);
  const [supabaseConfig, setSupabaseConfig] = useState(() => {
    const saved = readLocalOrBaked(
      LS_KEYS.SUPABASE,
      BAKED.supabaseConfig || { url: DEFAULT_SUPABASE_URL_EMBED, anonKey: DEFAULT_SUPABASE_ANON_KEY_EMBED }
    );
    return {
      url: normalizeSupabaseUrlStandalone((saved && saved.url) || DEFAULT_SUPABASE_URL_EMBED),
      anonKey: ((saved && saved.anonKey) || '').trim() || DEFAULT_SUPABASE_ANON_KEY_EMBED,
    };
  });

  const supabaseClient = useMemo(() => {
    const cleanUrl = normalizeSupabaseUrlStandalone(supabaseConfig.url);
    const cleanKey = String(supabaseConfig.anonKey || '').trim() || DEFAULT_SUPABASE_ANON_KEY_EMBED;
    if (!cleanUrl || !cleanKey || !window.supabase || !window.supabase.createClient) return null;
    try {
      return window.supabase.createClient(cleanUrl, cleanKey);
    } catch (e) {
      return null;
    }
  }, [supabaseConfig.url, supabaseConfig.anonKey]);

  const {
    orders,
    isSyncing: isSyncingOrders,
    newOrderAlert,
    setNewOrderAlert,
    fetchOrders,
    submitOrder,
    changeStatus,
    saveTrackingCode,
    removeOrder,
  } = useRealtimeOrders(supabaseClient, isAdmin);

  const [ordersModalOpen, setOrdersModalOpen] = useState(false);
  const [orderLookupOpen, setOrderLookupOpen] = useState(false);
  const [lookupQuery, setLookupQuery] = useState(() => {
    try { return localStorage.getItem('hatlanh_customer_phone') || localStorage.getItem('hlt_customer_phone') || ''; } catch (e) { return ''; }
  });
  const [lookupSearched, setLookupSearched] = useState(false);
  const [customerNotice, setCustomerNotice] = useState(null);
  const customerOrderSnapRef = useRef({});
  const inFlightOrderTransitionsRef = useRef(new Set());
  const [ordersFilter, setOrdersFilter] = useState('Tất cả');
  const [copiedOrderId, setCopiedOrderId] = useState('');
  const [trackingDrafts, setTrackingDrafts] = useState({});
  const [savingTrackingId, setSavingTrackingId] = useState('');
  const [copiedTrackingId, setCopiedTrackingId] = useState('');
  const [trackFilter, setTrackFilter] = useState('all');
  const [trackPhone, setTrackPhone] = useState(() => {
    try { return localStorage.getItem('hatlanh_customer_phone') || localStorage.getItem('hlt_customer_phone') || ''; } catch (e) { return ''; }
  });
  const [trackSearched, setTrackSearched] = useState(() => {
    try { return Boolean((localStorage.getItem('hatlanh_customer_phone') || localStorage.getItem('hlt_customer_phone') || '').trim()); } catch (e) { return false; }
  });
  const [updatingTrackId, setUpdatingTrackId] = useState('');

  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [catFilter, setCatFilter] = useState('all');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [showAddMoreInCheckout, setShowAddMoreInCheckout] = useState(false);
  const [confirmedOrderSlip, setConfirmedOrderSlip] = useState(null);
  const [orderFormError, setOrderFormError] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderForm, setOrderForm] = useState({ name: '', phone: '', email: '', address: '', note: '' });
  const [activeProduct, setActiveProduct] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRatingInput, setReviewRatingInput] = useState(5);
  const [reviewLookupInput, setReviewLookupInput] = useState('');
  const [reviewManualName, setReviewManualName] = useState('');
  const [reviewManualQty, setReviewManualQty] = useState(1);
  const [reviewCommentInput, setReviewCommentInput] = useState('');
  const [reviewFormError, setReviewFormError] = useState('');
  const [reviewFormSuccess, setReviewFormSuccess] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const reviewDeepLinkHandledRef = useRef(false);
  const pendingDeepLinkRef = useRef(null);
  const [editProductModal, setEditProductModal] = useState(null);

  useEffect(() => {
    const pendingLink = pendingDeepLinkRef.current;
    if (pendingLink) {
      pendingDeepLinkRef.current = null;
      setShowReviewForm(true);
      setReviewLookupInput(pendingLink.lookup || '');
    } else {
      setShowReviewForm(false);
      try {
        const savedPh = localStorage.getItem('hatlanh_customer_phone') || localStorage.getItem('hlt_customer_phone') || '';
        setReviewLookupInput(savedPh);
      } catch (e) {
        setReviewLookupInput('');
      }
    }
    setReviewRatingInput(5);
    setReviewManualName('');
    setReviewManualQty(1);
    setReviewCommentInput('');
    setReviewFormError('');
    setReviewFormSuccess('');
  }, [activeProduct && activeProduct.id]);

  // Mở trực tiếp hộp thoại đánh giá khi khách bấm nút từ Email / Push Notification (?reviewOrder=...&reviewProduct=...)
  useEffect(() => {
    if (reviewDeepLinkHandledRef.current || !Array.isArray(products) || products.length === 0) return;
    try {
      const qs = new URLSearchParams(window.location.search || '');
      const reviewOrder = (qs.get('reviewOrder') || '').trim();
      const reviewProduct = (qs.get('reviewProduct') || '').trim();
      const reviewPhone = (qs.get('reviewPhone') || '').trim();
      if (!reviewOrder && !reviewProduct) return;
      reviewDeepLinkHandledRef.current = true;
      const hit = (reviewProduct && products.find((p) => p.id === reviewProduct || String(p.name || '').toLowerCase().includes(reviewProduct.toLowerCase()))) || products[0];
      if (hit) {
        pendingDeepLinkRef.current = { lookup: reviewPhone || reviewOrder };
        setActiveProduct(hit);
        if (window.history && typeof window.history.replaceState === 'function') {
          const clean = new URL(window.location.href);
          clean.searchParams.delete('reviewOrder');
          clean.searchParams.delete('reviewProduct');
          clean.searchParams.delete('reviewPhone');
          window.history.replaceState({}, '', clean.pathname + clean.search + clean.hash);
        }
      }
    } catch (e) {}
  }, [products]);

  const [memberGroup, setMemberGroup] = useState('Tất cả');
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [editMemberModal, setEditMemberModal] = useState(null);

  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [evidenceUploadModal, setEvidenceUploadModal] = useState(null);

  const [copiedQrId, setCopiedQrId] = useState('');
  const [editLinkQrModal, setEditLinkQrModal] = useState(null);

  const [playingVideo, setPlayingVideo] = useState(null);
  const [editVideoModal, setEditVideoModal] = useState(null);

  const [selectedSeedStory, setSelectedSeedStory] = useState('Tất cả');
  const [editStoryModal, setEditStoryModal] = useState(null);
  const [editJourneyModal, setEditJourneyModal] = useState(null);

  const [rawMaterialZones, setRawMaterialZones] = useState(() =>
    normalizeZonesStandalone(
      readLocalOrBaked(
        LS_KEYS.HAT_MAP_ZONES,
        Array.isArray(BAKED.hatMapZones) && BAKED.hatMapZones.length > 0 ? BAKED.hatMapZones : MAP_ZONES
      )
    )
  );
  const [selectedZoneId, setSelectedZoneId] = useState(() => {
    const init = normalizeZonesStandalone(
      readLocalOrBaked(
        LS_KEYS.HAT_MAP_ZONES,
        Array.isArray(BAKED.hatMapZones) && BAKED.hatMapZones.length > 0 ? BAKED.hatMapZones : MAP_ZONES
      )
    );
    return (init[0] && init[0].id) || MAP_ZONES[0].id;
  });
  const [mapMode, setMapMode] = useState('live');
  const [editZoneModal, setEditZoneModal] = useState(null);
  const [confirmDeleteZoneId, setConfirmDeleteZoneId] = useState('');
  const [savingZone, setSavingZone] = useState(false);
  const [batchCode, setBatchCode] = useState((BAKED.batches && BAKED.batches[0] && BAKED.batches[0].batchCode) || 'TX-MV-021226');

  const [copiedHex, setCopiedHex] = useState('');
  const [editImpactModal, setEditImpactModal] = useState(null);

  const [msgForm, setMsgForm] = useState({ sender_name: '', sender_role: 'Khách hàng yêu nông sản sạch', phone: '', content: '' });
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [mobileTab, setMobileTab] = useState('home');
  const [mobileSearchQuery, setMobileSearchQuery] = useState('');
  const [mobileExploreSubTab, setMobileExploreSubTab] = useState('map');
  const [mobileJourneySubTab, setMobileJourneySubTab] = useState('evidence');
  const [activeStoryDetail, setActiveStoryDetail] = useState(null);
  const [activeStepDetail, setActiveStepDetail] = useState(null);

  // Danh sách các tab chính của dự án Hạt Lành Tràng Xá (vuốt ngang mượt, không xuống dòng)
  const PROJECT_TABS = [
    { id: 'products', label: 'Sản phẩm', targetId: 'gian-hang' },
    { id: 'hat-map', label: 'Hạt Map', targetId: 'hat-map' },
    { id: 'qr-passport', label: 'Hộ chiếu QR', targetId: 'truy-xuat' },
    { id: 'hat-story', label: 'Hạt Story', targetId: 'hat-story' },
    { id: 'evidence', label: 'Minh chứng', targetId: 'minh-chung-du-an' },
    { id: 'makers', label: 'Người gieo hạt', targetId: 'nguoi-gieo-hat' },
  ];
  const [activeTab, setActiveTab] = useState('products');

  const switchMobileTab = (tabId) => {
    setMobileTab(tabId);
    if (tabId === 'products') setActiveTab('products');
    else if (tabId === 'explore') {
      if (mobileExploreSubTab === 'map') setActiveTab('hat-map');
      else if (mobileExploreSubTab === 'story') setActiveTab('hat-story');
      else if (mobileExploreSubTab === 'passport') setActiveTab('qr-passport');
    } else if (tabId === 'journey') {
      if (mobileJourneySubTab === 'evidence') setActiveTab('evidence');
      else if (mobileJourneySubTab === 'members') setActiveTab('makers');
    }
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) {}
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 3800);
  };

  useEffect(() => { try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(products)); } catch (e) {} }, [products]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.STORIES, JSON.stringify(seedStories)); } catch (e) {} }, [seedStories]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.JOURNEY, JSON.stringify(startupJourney)); } catch (e) {} }, [startupJourney]);
  useEffect(() => { try { if (hotline) localStorage.setItem(LS_KEYS.HOTLINE, hotline); } catch (e) {} }, [hotline]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.MEMBERS, JSON.stringify(members)); } catch (e) {} }, [members]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.VIDEOS, JSON.stringify(videos)); } catch (e) {} }, [videos]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.EVIDENCES, JSON.stringify(evidences)); } catch (e) {} }, [evidences]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.LINK_QR, JSON.stringify(linkQrEvidences)); } catch (e) {} }, [linkQrEvidences]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.CIRCULAR, JSON.stringify(circularItems)); } catch (e) {} }, [circularItems]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.IMPACT, JSON.stringify(impactItems)); } catch (e) {} }, [impactItems]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.MESSAGES, JSON.stringify(messages)); } catch (e) {} }, [messages]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.HAT_MAP_ZONES, JSON.stringify(rawMaterialZones)); } catch (e) {} }, [rawMaterialZones]);
  useEffect(() => { try { if (brandLogo) localStorage.setItem(LS_KEYS.LOGO, brandLogo); } catch (e) {} }, [brandLogo]);
  useEffect(() => { try { localStorage.setItem(LS_KEYS.SUPABASE, JSON.stringify(supabaseConfig)); } catch (e) {} }, [supabaseConfig]);

  // Hỗ trợ giải mã token ảnh gốc nếu bản ghi cloud đang dùng token tiết kiệm dung lượng
  const hydrateRemoteProducts = (list) => {
    if (!Array.isArray(list)) return [];
    const bakedList = Array.isArray(BAKED.products) ? BAKED.products : [];
    const bakedKeoLac = bakedList.find((x) => x.id === 'sp-2' || x.category === 'keo-lac');
    const bakedNguCoc = bakedList.find((x) => x.id === 'sp-3' || x.category === 'bot-ngu-coc');
    const bakedSuaHat = bakedList.find((x) => x.id === 'sp-5' || x.category === 'sua-hat');
    return list.map((p) => {
      if (p && p.imageUrl === '__HLTX_EMBEDDED_KEO_LAC__' && bakedKeoLac && bakedKeoLac.imageUrl) {
        return { ...p, imageUrl: bakedKeoLac.imageUrl };
      }
      if (p && p.imageUrl === '__HLTX_EMBEDDED_BOT_NGU_COC__' && bakedNguCoc && bakedNguCoc.imageUrl) {
        return { ...p, imageUrl: bakedNguCoc.imageUrl };
      }
      if (p && p.imageUrl === '__HLTX_EMBEDDED_SUA_HAT__' && bakedSuaHat && bakedSuaHat.imageUrl) {
        return { ...p, imageUrl: bakedSuaHat.imageUrl };
      }
      return p;
    });
  };

  const applySiteContentFromCloud = (content) => {
    if (!content || typeof content !== 'object') return;
    if (Array.isArray(content.products) && content.products.length > 0) {
      setProducts(ensureDefaultSuaHatProductStandalone(hydrateRemoteProducts(content.products)));
    }
    if (Array.isArray(content.seedStories) && content.seedStories.length > 0) {
      setSeedStories(ensureDefaultSeedStoriesStandalone(content.seedStories));
    }
    if (Array.isArray(content.seedSowerMembers) && content.seedSowerMembers.length > 0) {
      setMembers(content.seedSowerMembers);
    }
    if (Array.isArray(content.evidencePhotos)) {
      setEvidences(content.evidencePhotos);
    }
    if (Array.isArray(content.startupJourney) && content.startupJourney.length > 0) {
      setStartupJourney(content.startupJourney);
    }
    if (Array.isArray(content.linkQrItems) && content.linkQrItems.length > 0) {
      setLinkQrEvidences(content.linkQrItems);
    }
    if (Array.isArray(content.videos) && content.videos.length > 0) {
      setVideos(content.videos);
    }
    if (Array.isArray(content.circularItems) && content.circularItems.length > 0) {
      setCircularItems(content.circularItems);
    }
    if (Array.isArray(content.impactItems) && content.impactItems.length > 0) {
      setImpactItems(content.impactItems);
    }
    if (Array.isArray(content.projectMessages) && content.projectMessages.length > 0) {
      setMessages(content.projectMessages);
    }
    if (Array.isArray(content.hat_map_zones) && content.hat_map_zones.length > 0) {
      const normalizedZones = normalizeZonesStandalone(content.hat_map_zones);
      setRawMaterialZones(normalizedZones);
      setSelectedZoneId((prev) => (normalizedZones.some((z) => z.id === prev) ? prev : normalizedZones[0].id));
    }
    if (Array.isArray(content.productReviews)) {
      setProductReviews((prev) => {
        const merged = mergeProductReviewsStandalone(prev, content.productReviews);
        try { localStorage.setItem(LS_KEYS.PRODUCT_REVIEWS, JSON.stringify(merged)); } catch (e) {}
        return merged;
      });
    }
    if (typeof content.hotline === 'string' && content.hotline.trim()) {
      setHotline(content.hotline.trim());
    }
    if (content.projectFinance && typeof content.projectFinance === 'object') {
      const pf = content.projectFinance;
      const cap = Math.max(0, Math.round(Number(pf.initialCapital) || 0));
      const ext = Math.max(0, Math.round(Number(pf.extraCost) || 0));
      const note = typeof pf.capitalNote === 'string' ? pf.capitalNote : '';
      setInitialCapital(cap);
      setExtraCost(ext);
      setCapitalNote(note);
      setCapitalInput(cap > 0 ? String(cap) : '');
      setExtraCostInput(ext > 0 ? String(ext) : '');
      setCapitalNoteInput(note);
      try {
        localStorage.setItem('hltx_initial_capital_v1', String(cap));
        localStorage.setItem('hltx_finance_settings_v1', JSON.stringify({ initialCapital: cap, extraCost: ext, capitalNote: note, updatedAt: pf.updatedAt || new Date().toISOString() }));
      } catch (e) {}
    }
    if (content.orderStatuses && typeof content.orderStatuses === 'object') {
      const mergedMuts = mergeMutationMapsStandalone(
        readAdminOrderMutationsStandalone(),
        content.orderStatuses
      );
      writeAdminOrderMutationsStandalone(mergedMuts);
      window.dispatchEvent(new CustomEvent('hltx-standalone-order-mutations'));
    }
  };

  // Lưu vĩnh viễn toàn bộ nội dung lên bảng Supabase site_content (id = 'main_config')
  const persistSiteContentToCloud = async (overrides, showSuccessToast = true) => {
    if (!supabaseClient) return false;
    const now = new Date().toISOString();
    let existingOrderStatuses = readAdminOrderMutationsStandalone();
    try {
      const existingRes = await supabaseClient
        .from(SITE_CONTENT_TABLE)
        .select('content_data')
        .eq('id', SITE_CONTENT_ROW_ID)
        .maybeSingle();
      if (!existingRes.error && existingRes.data && existingRes.data.content_data && existingRes.data.content_data.orderStatuses) {
        existingOrderStatuses = mergeMutationMapsStandalone(
          existingRes.data.content_data.orderStatuses,
          existingOrderStatuses
        );
      }
    } catch (e) {}
    const nextFinance = (overrides && overrides.projectFinance) ? overrides.projectFinance : {
      initialCapital,
      extraCost,
      capitalNote,
      updatedAt: now,
    };
    const payload = {
      hotline: (overrides && overrides.hotline !== undefined) ? overrides.hotline : hotline,
      products: (overrides && overrides.products !== undefined) ? overrides.products : products,
      batches: BAKED.batches || [],
      seedStories: (overrides && overrides.seedStories !== undefined) ? overrides.seedStories : seedStories,
      seedSowerMembers: (overrides && overrides.seedSowerMembers !== undefined) ? overrides.seedSowerMembers : members,
      evidencePhotos: (overrides && overrides.evidencePhotos !== undefined) ? overrides.evidencePhotos : evidences,
      startupJourney: (overrides && overrides.startupJourney !== undefined) ? overrides.startupJourney : startupJourney,
      linkQrItems: (overrides && overrides.linkQrItems !== undefined) ? overrides.linkQrItems : linkQrEvidences,
      videos: (overrides && overrides.videos !== undefined) ? overrides.videos : videos,
      circularItems: (overrides && overrides.circularItems !== undefined) ? overrides.circularItems : circularItems,
      impactItems: (overrides && overrides.impactItems !== undefined) ? overrides.impactItems : impactItems,
      projectMessages: (overrides && overrides.projectMessages !== undefined) ? overrides.projectMessages : messages,
      hat_map_zones: (overrides && overrides.hat_map_zones !== undefined) ? overrides.hat_map_zones : rawMaterialZones,
      productReviews: (overrides && overrides.productReviews !== undefined) ? overrides.productReviews : productReviews,
      projectFinance: nextFinance,
      initialCapital: nextFinance.initialCapital,
      orderStatuses: existingOrderStatuses,
      updatedAt: now,
    };
    try {
      const { error } = await supabaseClient
        .from(SITE_CONTENT_TABLE)
        .upsert(
          { id: SITE_CONTENT_ROW_ID, content_data: payload, updated_at: now },
          { onConflict: 'id' }
        );
      if (!error) {
        if (showSuccessToast) showToast(CLOUD_SAVED_TOAST);
        return true;
      }
      if (showSuccessToast) showToast('Đã lưu cục bộ — kiểm tra quyền bảng site_content trên Supabase.');
      return false;
    } catch (err) {
      if (showSuccessToast) showToast('Đã lưu cục bộ — chưa kết nối được đám mây.');
      return false;
    }
  };

  const syncProductPricingToSupabase = async (productList) => {
    const list = Array.isArray(productList) ? productList : products;
    if (!supabaseClient || list.length === 0) return false;
    try {
      const nowIso = new Date().toISOString();
      const rows = list.map((p) => ({
        product_id: String(p.id),
        product_name: String(p.name || ''),
        sell_price: Math.max(0, Number(p.price) || 0),
        cost_price: Math.max(0, Number(p.costPrice) || 0),
        stock_qty: Math.max(0, Math.round(Number(p.stock) || 0)),
        sold_count: getProductSoldCountStandalone(p),
        updated_at: nowIso,
      }));
      const { error } = await supabaseClient
        .from('product_pricing')
        .upsert(rows, { onConflict: 'product_id' });
      if (!error) return true;
      const fallbackRows = rows.map((r) => ({
        product_id: r.product_id,
        product_name: r.product_name,
        sell_price: r.sell_price,
        cost_price: r.cost_price,
        stock_qty: r.stock_qty,
        updated_at: r.updated_at,
      }));
      const { error: fbErr } = await supabaseClient
        .from('product_pricing')
        .upsert(fallbackRows, { onConflict: 'product_id' });
      return !fbErr;
    } catch (err) {
      return false;
    }
  };

  const applyPricingRowsToProducts = (rows) => {
    if (!Array.isArray(rows) || rows.length === 0) return;
    const byId = {};
    rows.forEach((r) => {
      if (r && r.product_id) byId[String(r.product_id)] = r;
    });
    setProducts((prev) => {
      const next = prev.map((p) => {
        const matched = byId[String(p.id)];
        if (!matched) return p;
        const safeStock = Math.max(0, Math.round(Number(matched.stock_qty) || 0));
        const safeSold =
          matched.sold_count !== undefined
            ? Math.max(0, Math.round(Number(matched.sold_count) || 0))
            : getProductSoldCountStandalone(p);
        return {
          ...p,
          name: matched.product_name || p.name,
          price: Math.max(0, Number(matched.sell_price) || 0),
          costPrice: Math.max(0, Number(matched.cost_price) || 0),
          stock: safeStock,
          inStock: safeStock > 0,
          soldCount: safeSold,
          sold_count: safeSold,
          priceSetByAdmin: true,
        };
      });
      try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(next)); } catch (e) {}
      return next;
    });
  };

  useEffect(() => {
    setQuickDrafts((prev) => {
      const next = {};
      products.forEach((p) => {
        next[p.id] = {
          price: String(Math.max(0, Number(p.price) || 0)),
          costPrice: String(Math.max(0, Number(p.costPrice) || 0)),
          stock: String(Math.max(0, Math.round(Number(p.stock) || 0))),
          rating: formatProductRatingStandalone(p.rating),
          soldCount: String(getProductSoldCountStandalone(p)),
        };
      });
      return next;
    });
  }, [products]);

  const handleSaveInitialCapital = async (e) => {
    e.preventDefault();
    if (!isAdmin || savingCapital) return;
    const cleanInitial = Math.max(0, Math.round(Number(String(capitalInput || '').replace(/[^\\d]/g, '')) || 0));
    const cleanExtra = Math.max(0, Math.round(Number(String(extraCostInput || '').replace(/[^\\d]/g, '')) || 0));
    const cleanNote = String(capitalNoteInput || '').trim();
    const nowIso = new Date().toISOString();
    const nextFinance = {
      initialCapital: cleanInitial,
      extraCost: cleanExtra,
      capitalNote: cleanNote,
      updatedAt: nowIso,
    };
    setSavingCapital(true);
    setInitialCapital(cleanInitial);
    setExtraCost(cleanExtra);
    setCapitalNote(cleanNote);
    setCapitalInput(cleanInitial > 0 ? String(cleanInitial) : '');
    setExtraCostInput(cleanExtra > 0 ? String(cleanExtra) : '');
    setCapitalNoteInput(cleanNote);
    try {
      localStorage.setItem('hltx_initial_capital_v1', String(cleanInitial));
      localStorage.setItem('hltx_finance_settings_v1', JSON.stringify(nextFinance));
    } catch (err) {}
    let cloudTableOk = false;
    if (supabaseClient) {
      try {
        const { error } = await supabaseClient
          .from('project_finance')
          .upsert({ id: 'main', initial_capital: cleanInitial, updated_at: nowIso }, { onConflict: 'id' });
        cloudTableOk = !error;
      } catch (err) {}
    }
    const siteOk = await persistSiteContentToCloud({ projectFinance: nextFinance, initialCapital: cleanInitial }, false);
    setSavingCapital(false);
    const totalCap = cleanInitial + cleanExtra;
    showToast(
      (cloudTableOk || siteOk)
        ? '✅ Đã lưu thiết lập vốn (' + totalCap.toLocaleString('vi-VN') + ' đ) lên Supabase & bộ nhớ máy!'
        : 'Đã lưu cục bộ (' + totalCap.toLocaleString('vi-VN') + ' đ) — kiểm tra kết nối Supabase.'
    );
  };

  const handleQuickSaveProduct = async (productId) => {
    if (!isAdmin || savingQuickProductId) return;
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const draft = quickDrafts[productId] || {
      price: String(target.price || 0),
      costPrice: String(target.costPrice || 0),
      stock: String(target.stock || 0),
      rating: formatProductRatingStandalone(target.rating),
      soldCount: String(getProductSoldCountStandalone(target)),
    };
    const nextPrice = Math.max(0, Math.round(Number(String(draft.price || '').replace(/[^\\d]/g, '')) || 0));
    const nextCost = Math.max(0, Math.round(Number(String(draft.costPrice || '').replace(/[^\\d]/g, '')) || 0));
    const nextStock = Math.max(0, Math.round(Number(String(draft.stock || '').replace(/[^\\d]/g, '')) || 0));
    const nextRating = normalizeProductRatingStandalone(draft.rating);
    const nextSold = Math.max(0, Math.round(Number(String(draft.soldCount || '').replace(/[^\\d]/g, '')) || 0));
    const updatedProduct = {
      ...target,
      price: nextPrice,
      costPrice: nextCost,
      stock: nextStock,
      rating: nextRating,
      soldCount: nextSold,
      sold_count: nextSold,
      inStock: nextStock > 0,
      priceSetByAdmin: true,
    };
    setSavingQuickProductId(productId);
    const nextProducts = products.map((p) => (p.id === productId ? updatedProduct : p));
    setProducts(nextProducts);
    try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(nextProducts)); } catch (err) {}
    const pricingOk = await syncProductPricingToSupabase([updatedProduct]);
    const siteOk = await persistSiteContentToCloud({ products: nextProducts }, false);
    setSavingQuickProductId('');
    setSavedQuickProductId(productId);
    setTimeout(() => setSavedQuickProductId((curr) => (curr === productId ? '' : curr)), 2400);
    showToast(
      (pricingOk || siteOk)
        ? '✅ Đã lưu "' + updatedProduct.name + '" (' + nextPrice.toLocaleString('vi-VN') + ' đ · ★' + nextRating.toFixed(1) + ' · Đã bán ' + nextSold + ') lên Supabase!'
        : 'Đã lưu cục bộ "' + updatedProduct.name + '" — chưa đồng bộ được Supabase.'
    );
  };

  const handleSyncPricingTable = async () => {
    if (!isAdmin || syncingPricing) return;
    setSyncingPricing(true);
    const pricingOk = await syncProductPricingToSupabase(products);
    const siteOk = await persistSiteContentToCloud({ products }, false);
    setSyncingPricing(false);
    showToast(
      pricingOk
        ? '✅ Đã đồng bộ bảng giá & tồn kho lên product_pricing (Supabase)!'
        : siteOk
          ? '✅ Đã lưu bảng giá lên đám mây (site_content).'
          : 'Chưa kết nối được Supabase.'
    );
  };

  // Tải & lắng nghe Realtime bảng site_content + project_finance + product_pricing ngay khi mở web
  useEffect(() => {
    if (!supabaseClient) return undefined;
    let active = true;

    (async () => {
      try {
        const { data, error } = await supabaseClient
          .from(SITE_CONTENT_TABLE)
          .select('id, content_data, updated_at')
          .eq('id', SITE_CONTENT_ROW_ID)
          .maybeSingle();

        if (!active) return;

        const hasRemoteContent =
          !error &&
          data &&
          data.content_data &&
          typeof data.content_data === 'object' &&
          !Array.isArray(data.content_data) &&
          Object.keys(data.content_data).length > 0;

        if (hasRemoteContent) {
          applySiteContentFromCloud(data.content_data);
          if (data.content_data.initialCapital !== undefined) {
            const cap = Math.max(0, Number(data.content_data.initialCapital) || 0);
            setInitialCapital(cap);
            setCapitalInput(cap > 0 ? String(cap) : '');
          }
        } else {
          await persistSiteContentToCloud({}, false);
        }
      } catch (err) {}

      // Tải vốn đầu tư ban đầu từ public.project_finance (id = 'main')
      try {
        const { data: finRow, error: finErr } = await supabaseClient
          .from('project_finance')
          .select('id, initial_capital, updated_at')
          .eq('id', 'main')
          .maybeSingle();
        if (active && !finErr && finRow) {
          const cap = Math.max(0, Number(finRow.initial_capital) || 0);
          setInitialCapital(cap);
          setCapitalInput(cap > 0 ? String(cap) : '');
          try { localStorage.setItem('hltx_initial_capital_v1', String(cap)); } catch (e) {}
        }
      } catch (err) {}

      // Tải giá bán / giá vốn / tồn kho từ public.product_pricing
      try {
        const { data: pricingRows, error: pricingErr } = await supabaseClient
          .from('product_pricing')
          .select('product_id, product_name, sell_price, cost_price, stock_qty, updated_at');
        if (active && !pricingErr && Array.isArray(pricingRows)) {
          if (pricingRows.length > 0) {
            applyPricingRowsToProducts(pricingRows);
          } else {
            await syncProductPricingToSupabase(products);
          }
        }
      } catch (err) {}

      // Tải đánh giá sản phẩm từ public.product_reviews (nếu bảng đã được tạo trên Supabase)
      try {
        const remoteReviews = await fetchProductReviewsFromSupabaseStandalone(supabaseClient);
        if (active && Array.isArray(remoteReviews) && remoteReviews.length > 0) {
          setProductReviews((prev) => {
            const merged = mergeProductReviewsStandalone(prev, remoteReviews);
            try { localStorage.setItem(LS_KEYS.PRODUCT_REVIEWS, JSON.stringify(merged)); } catch (e) {}
            return merged;
          });
        }
      } catch (err) {}
    })();

    const channel = supabaseClient
      .channel('hltx-site-content-realtime-standalone')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: SITE_CONTENT_TABLE, filter: 'id=eq.' + SITE_CONTENT_ROW_ID },
        (payload) => {
          if (!active) return;
          const nextRow = payload && payload.new;
          if (nextRow && nextRow.content_data && Object.keys(nextRow.content_data).length > 0) {
            applySiteContentFromCloud(nextRow.content_data);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'project_finance', filter: 'id=eq.main' },
        (payload) => {
          if (!active) return;
          const nextRow = payload && payload.new;
          if (nextRow && nextRow.initial_capital !== undefined) {
            const cap = Math.max(0, Number(nextRow.initial_capital) || 0);
            setInitialCapital(cap);
            setCapitalInput(cap > 0 ? String(cap) : '');
            try { localStorage.setItem('hltx_initial_capital_v1', String(cap)); } catch (e) {}
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'product_pricing' },
        async () => {
          if (!active) return;
          try {
            const { data: pricingRows, error } = await supabaseClient
              .from('product_pricing')
              .select('product_id, product_name, sell_price, cost_price, stock_qty, updated_at');
            if (active && !error && Array.isArray(pricingRows) && pricingRows.length > 0) {
              applyPricingRowsToProducts(pricingRows);
            }
          } catch (err) {}
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabaseClient.removeChannel(channel);
    };
  }, [supabaseClient]);

  // Bộ đếm tổng lượt truy cập thật toàn cầu lưu vĩnh viễn trên Supabase (site_content: visitor_counter)
  useEffect(() => {
    let active = true;
    const VISITOR_ROW_ID = 'visitor_counter';
    const SESSION_KEY = 'hlt_session_counted_v2';
    const CACHE_KEY = 'hlt_global_visit_cache_v2';
    const MAX_RETRIES = 6;

    const extractTotal = (contentData) => {
      const rawCount = Number((contentData && (contentData.count !== undefined ? contentData.count : contentData.totalVisits)) || 0);
      const rawOffset = Number((contentData && contentData.baseOffset) || 0);
      const count = Number.isFinite(rawCount) && rawCount > 0 ? Math.floor(rawCount) : 0;
      const baseOffset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;
      return { count, baseOffset, total: count + baseOffset };
    };

    const readCached = () => {
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        const parsed = raw ? parseInt(raw, 10) : NaN;
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
      } catch (e) {
        return null;
      }
    };

    const saveCached = (val) => {
      if (!Number.isFinite(val) || val <= 0) return;
      try { localStorage.setItem(CACHE_KEY, String(Math.floor(val))); } catch (e) {}
    };

    const cachedInitial = readCached();
    if (cachedInitial !== null && active) {
      setVisitCount(cachedInitial);
    }

    const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const syncGlobalVisits = async () => {
      const cleanUrl = normalizeSupabaseUrlStandalone((supabaseConfig && supabaseConfig.url) || DEFAULT_SUPABASE_URL_EMBED);
      const cleanKey = String((supabaseConfig && supabaseConfig.anonKey) || '').trim() || DEFAULT_SUPABASE_ANON_KEY_EMBED;
      if (!cleanUrl || !cleanKey) throw new Error('Missing Supabase config');

      let hasCounted = false;
      try { hasCounted = sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) {}

      const restBase = cleanUrl + '/rest/v1/site_content';
      const headers = {
        apikey: cleanKey,
        Authorization: 'Bearer ' + cleanKey,
        'Content-Type': 'application/json',
      };

      for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
        const readRes = await fetch(
          restBase + '?id=eq.' + VISITOR_ROW_ID + '&select=id,content_data,updated_at',
          { headers, cache: 'no-store' }
        );
        if (!readRes.ok) throw new Error('HTTP ' + readRes.status);
        const rows = await readRes.json();
        const row = Array.isArray(rows) ? rows[0] : null;

        if (!row) {
          const nowIso = new Date().toISOString();
          const createRes = await fetch(restBase, {
            method: 'POST',
            headers: Object.assign({}, headers, {
              Prefer: 'resolution=ignore-duplicates,return=representation',
            }),
            body: JSON.stringify({
              id: VISITOR_ROW_ID,
              content_data: {
                count: 1,
                baseOffset: 0,
                totalVisits: 1,
                lastVisitedAt: nowIso,
                updatedAt: nowIso,
              },
              updated_at: nowIso,
            }),
          });
          if (createRes.ok) {
            const created = await createRes.json();
            if (Array.isArray(created) && created.length > 0) {
              try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
              saveCached(1);
              return 1;
            }
          }
          await waitMs(50 + Math.floor(Math.random() * 90));
          continue;
        }

        const parsed = extractTotal(row.content_data);
        if (hasCounted) {
          const clean = Math.max(1, parsed.total);
          saveCached(clean);
          return clean;
        }

        const nextCount = parsed.count + 1;
        const nextTotal = nextCount + parsed.baseOffset;
        const prevUpdatedAt = row.updated_at || '';
        let nextIso = new Date().toISOString();
        if (nextIso === prevUpdatedAt) {
          nextIso = new Date(Date.now() + 1).toISOString();
        }

        const nextContent = Object.assign({}, row.content_data || {}, {
          count: nextCount,
          baseOffset: parsed.baseOffset,
          totalVisits: nextTotal,
          lastVisitedAt: nextIso,
          updatedAt: nextIso,
        });

        const patchUrl = prevUpdatedAt
          ? restBase + '?id=eq.' + VISITOR_ROW_ID + '&updated_at=eq.' + encodeURIComponent(prevUpdatedAt)
          : restBase + '?id=eq.' + VISITOR_ROW_ID;

        const patchRes = await fetch(patchUrl, {
          method: 'PATCH',
          headers: Object.assign({}, headers, { Prefer: 'return=representation' }),
          body: JSON.stringify({
            content_data: nextContent,
            updated_at: nextIso,
          }),
        });
        if (!patchRes.ok) throw new Error('PATCH HTTP ' + patchRes.status);

        const updatedRows = await patchRes.json();
        if (Array.isArray(updatedRows) && updatedRows.length > 0) {
          try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
          saveCached(nextTotal);
          return nextTotal;
        }

        await waitMs(45 + Math.floor(Math.random() * 95));
      }

      const finalRead = await fetch(
        restBase + '?id=eq.' + VISITOR_ROW_ID + '&select=id,content_data,updated_at',
        { headers, cache: 'no-store' }
      );
      if (finalRead.ok) {
        const finalRows = await finalRead.json();
        if (Array.isArray(finalRows) && finalRows[0]) {
          const finalTotal = Math.max(1, extractTotal(finalRows[0].content_data).total);
          saveCached(finalTotal);
          return finalTotal;
        }
      }
      throw new Error('Visitor sync retries exhausted');
    };

    if (!window.__HLTX_VISIT_SYNC_PROMISE__) {
      window.__HLTX_VISIT_SYNC_PROMISE__ = syncGlobalVisits();
    }

    window.__HLTX_VISIT_SYNC_PROMISE__
      .then((total) => {
        if (active) setVisitCount(total);
      })
      .catch(() => {
        const fallback = readCached();
        if (active) setVisitCount(fallback !== null ? fallback : 1);
      });

    let rtChannel = null;
    if (supabaseClient && typeof supabaseClient.channel === 'function') {
      rtChannel = supabaseClient
        .channel('hltx-standalone-visitor-counter')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'site_content', filter: 'id=eq.' + VISITOR_ROW_ID },
          (payload) => {
            const nextRow = payload && payload.new;
            if (!nextRow || !active) return;
            const total = extractTotal(nextRow.content_data).total;
            if (total > 0) {
              saveCached(total);
              setVisitCount((prev) => (prev === null || total > prev ? total : prev));
            }
          }
        )
        .subscribe();
    }

    return () => {
      active = false;
      if (rtChannel && supabaseClient && typeof supabaseClient.removeChannel === 'function') {
        supabaseClient.removeChannel(rtChannel);
      }
    };
  }, [supabaseClient, supabaseConfig]);

  const scrollTo = (id) => {
    if (id === 'gian-hang') setActiveTab('products');
    else if (id === 'hat-map') setActiveTab('hat-map');
    else if (id === 'hat-story' || id === 'su-tich-hat') setActiveTab('hat-story');
    else if (id === 'truy-xuat') setActiveTab('qr-passport');
    else if (id === 'minh-chung-du-an' || id === 'link-qr-minh-chung') setActiveTab('evidence');
    else if (id === 'nguoi-gieo-hat') setActiveTab('makers');

    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      if (id === 'dau-trang') {
        setMobileTab('home');
      } else if (id === 'gian-hang') {
        setMobileTab('products');
      } else if (id === 'hat-map') {
        setMobileExploreSubTab('map');
        setMobileTab('explore');
      } else if (id === 'hat-story' || id === 'su-tich-hat' || id === 'pitch-brand-hub' || id === 'brand-hub-card' || id === 'tuan-hoan-tac-dong') {
        setMobileExploreSubTab('story');
        setMobileTab('explore');
      } else if (id === 'truy-xuat') {
        setMobileExploreSubTab('passport');
        setMobileTab('explore');
      } else if (id === 'minh-chung-du-an' || id === 'link-qr-minh-chung') {
        setMobileJourneySubTab('evidence');
        setMobileTab('journey');
      } else if (id === 'hanh-trinh-khoi-nghiep') {
        setMobileJourneySubTab('steps');
        setMobileTab('journey');
      } else if (id === 'hat-video') {
        setMobileJourneySubTab('videos');
        setMobileTab('journey');
      } else if (id === 'nguoi-gieo-hat') {
        setMobileJourneySubTab('members');
        setMobileTab('journey');
      } else if (id === 'loi-nhan-du-an') {
        setMobileTab('products');
      } else if (id === 'theo-doi-don-hang') {
        setMobileTab('account');
      }
      if (id === 'dau-trang') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 40);
      return;
    }
    if (id === 'dau-trang') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectProjectTab = (tabId) => {
    setActiveTab(tabId);
    const matched = PROJECT_TABS.find((t) => t.id === tabId);
    if (matched) {
      scrollTo(matched.targetId);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onScroll = () => {
      if (window.innerWidth < 768) return;
      const offset = 180;
      let current = 'products';
      for (let i = 0; i < PROJECT_TABS.length; i += 1) {
        const el = document.getElementById(PROJECT_TABS[i].targetId);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= offset) {
            current = PROJECT_TABS[i].id;
          }
        }
      }
      setActiveTab((prev) => (prev === current ? prev : current));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // --- XUẤT FILE index.html HOÀN CHỈNH (LƯU CỨNG TOÀN BỘ THAY ĐỔI) ---
  const handleDownloadLatestHtml = () => {
    const updatedBaked = {
      ...BAKED,
      exportedAt: new Date().toISOString(),
      contactPhone: hotline,
      brandLogo,
      products,
      seedStories,
      seedStoryGifs: (BAKED && BAKED.seedStoryGifs) || {},
      startupJourney,
      members,
      videos,
      evidences,
      linkQrEvidences,
      circularItems,
      impactItems,
      messages,
      orders,
      projectFinance: {
        initialCapital,
        extraCost,
        capitalNote,
        updatedAt: new Date().toISOString(),
      },
      supabaseConfig,
    };
    const safeJson = JSON.stringify(updatedBaked)
      .replace(/</g, '\\\\u003c')
      .replace(/>/g, '\\\\u003e')
      .replace(/&/g, '\\\\u0026');

    const headClone = document.head.cloneNode(true);
    headClone.querySelectorAll('style').forEach((st) => {
      if (!st.id || st.id !== 'hltx-core-style') st.remove();
    });
    headClone.querySelectorAll('script').forEach((sc) => {
      const sSrc = sc.getAttribute('src') || '';
      const sTxt = sc.textContent || '';
      if (sSrc.includes('@vite') || sSrc.includes('@react-refresh') || sTxt.includes('@react-refresh')) {
        sc.remove();
      }
    });
    const sourceEl = document.getElementById('hltx-app-source');
    const appSource = sourceEl ? sourceEl.textContent : '';
    const isBabelSource = sourceEl && sourceEl.getAttribute('type') === 'text/babel';
    const appScriptAttrs = isBabelSource
      ? 'id="hltx-app-source" type="text/babel" data-presets="react"'
      : 'id="hltx-app-source" type="text/javascript"';

    const htmlDoc =
      '<!doctype html>\\n<html lang="vi">\\n<head>\\n' +
      headClone.innerHTML +
      '\\n</head>\\n<body class="bg-[#ECFDF5] text-[#14532D] antialiased">\\n' +
      '  <div id="root"><div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;color:#14532D;padding:24px;text-align:center;"><div><div style="font-size:20px;font-weight:800;">HẠT LÀNH TRÀNG XÁ</div><div style="font-size:13px;opacity:0.75;margin-top:6px;">Đang khởi tạo gian hàng...</div></div></div></div>\\n' +
      '  <script id="hltx-baked-data" type="application/json">' + safeJson + '</scr' + 'ipt>\\n' +
      '  <script ' + appScriptAttrs + '>' + appSource + '</scr' + 'ipt>\\n' +
      '</body>\\n</html>';

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Đã xuất file index.html hoàn chỉnh đầy đủ tất cả các phần!');
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const u = (loginUser || 'Hạt Lành Tràng Xá').trim().toLowerCase();
    const validUsers = ['hạt lành tràng xá', 'hat lanh trang xa', 'admin', 'baoyen'];
    if (validUsers.includes(u) && loginPass.trim().toLowerCase() === 'giatrivang') {
      setIsAdmin(true);
      try { localStorage.setItem(LS_KEYS.ADMIN, '1'); } catch (err) {}
      setLoginOpen(false);
      setLoginError('');
      setLoginPass('');
      showToast('Đã đăng nhập chế độ Quản trị viên (Admin)!');
    } else {
      setLoginError('Mật khẩu chưa chính xác. Vui lòng nhập: giatrivang');
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    try { localStorage.removeItem(LS_KEYS.ADMIN); } catch (err) {}
    const url = new URL(window.location.href);
    url.searchParams.delete('edit');
    url.searchParams.delete('admin');
    window.history.replaceState({}, '', url.toString());
    showToast('Đã thoát chế độ Quản trị viên.');
  };

  const handleQuickOrder = (prod) => {
    const liveProd = products.find((p) => p.id === prod.id) || prod;
    const avail = Math.max(0, Math.round(Number(liveProd.stock) || 0));
    if (liveProd.inStock === false || avail <= 0) {
      showToast('Sản phẩm "' + liveProd.name + '" hiện tạm hết hàng trong kho.');
      return;
    }
    setCart([{ product: liveProd, qty: 1 }]);
    setConfirmedOrderSlip(null);
    setOrderFormError('');
    setShowAddMoreInCheckout(false);
    setCartOpen(true);
  };

  const handleAddExtraProduct = (prod) => {
    const liveProd = products.find((p) => p.id === prod.id) || prod;
    const avail = Math.max(0, Math.round(Number(liveProd.stock) || 0));
    if (liveProd.inStock === false || avail <= 0) {
      showToast('Sản phẩm "' + liveProd.name + '" hiện tạm hết hàng trong kho.');
      return;
    }
    setCart((prev) => {
      const ex = prev.find((i) => i.product.id === liveProd.id);
      if (ex) {
        if (ex.qty >= avail) {
          showToast('"' + liveProd.name + '" chỉ còn tối đa ' + avail + ' phần trong kho.');
          return prev;
        }
        return prev.map((i) => (i.product.id === liveProd.id ? { ...i, product: liveProd, qty: Math.min(avail, i.qty + 1) } : i));
      }
      return [...prev, { product: liveProd, qty: 1 }];
    });
  };

  const handleCloseCheckoutModal = () => {
    setCartOpen(false);
    setConfirmedOrderSlip(null);
    setOrderFormError('');
    setShowAddMoreInCheckout(false);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setOrderFormError('');
    if (cart.length === 0) {
      setOrderFormError('Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt hàng.');
      setShowAddMoreInCheckout(true);
      return;
    }
    const stockCheck = validateCartAgainstStockStandalone(cart, products);
    if (!stockCheck.ok) {
      setOrderFormError(stockCheck.message);
      return;
    }
    if (!orderForm.name.trim()) {
      setOrderFormError('Vui lòng nhập họ và tên người nhận.');
      return;
    }
    const cleanPhone = orderForm.phone.replace(/[\\s.-]+/g, '');
    if (!/^0\\d{8,10}$/.test(cleanPhone)) {
      setOrderFormError('Vui lòng nhập số điện thoại hợp lệ (bắt đầu bằng số 0, gồm 9–11 số).');
      return;
    }
    if (orderForm.address.trim().length < 6) {
      setOrderFormError('Vui lòng nhập địa chỉ nhận hàng cụ thể.');
      return;
    }
    setOrderSubmitting(true);
    const rollbackProducts = products;
    try {
      // 1. Lấy tồn kho mới nhất từ Supabase trước khi chốt đơn để chống xung đột nhiều người mua cùng lúc
      let latestProducts = products;
      if (supabaseClient) {
        try {
          const { data: livePricing, error: pricingErr } = await supabaseClient
            .from('product_pricing')
            .select('product_id, product_name, sell_price, cost_price, stock_qty, sold_count');
          if (!pricingErr && Array.isArray(livePricing) && livePricing.length > 0) {
            const byId = {};
            livePricing.forEach((r) => { if (r && r.product_id) byId[String(r.product_id)] = r; });
            latestProducts = products.map((p) => {
              const m = byId[String(p.id)];
              if (!m) return p;
              const safeStock = Math.max(0, Math.round(Number(m.stock_qty) || 0));
              const safeSold = m.sold_count !== undefined ? Math.max(0, Math.round(Number(m.sold_count) || 0)) : getProductSoldCountStandalone(p);
              return { ...p, stock: safeStock, inStock: safeStock > 0, soldCount: safeSold, sold_count: safeSold };
            });
            setProducts(latestProducts);
          }
        } catch (syncErr) {}
      }

      const snapItems = cart.map((c) => ({
        id: c.product.id,
        name: c.product.name,
        packaging: c.product.packaging || '',
        price: Number(c.product.price) || 0,
        qty: c.qty,
      }));
      const snapSubtotal = snapItems.reduce((s, i) => s + i.price * i.qty, 0);
      const snapShipping = snapSubtotal >= 250000 ? 0 : 25000;
      const snapTotal = snapSubtotal + snapShipping;

      // 2. Chạy giao dịch nguyên tử đa sản phẩm (sắp xếp theo productId, toàn bộ đạt stock >= qty mới cho qua)
      const tx = executeAtomicOrderInventoryStandalone(
        latestProducts,
        snapItems.map((it) => ({ productId: it.id, productName: it.name, quantity: it.qty })),
        'PENDING'
      );
      if (!tx.success) {
        setOrderFormError(tx.message);
        return;
      }

      const orderUuid = generateOrderUuidStandalone();
      const plannedOrderCode = 'DH-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-4);

      // 3. Nếu Supabase đã cài RPC process_successful_order -> chạy ACID transaction ở tầng DB trước
      const rpcRes = await tryInvokeSupabaseAtomicOrderRpcStandalone(supabaseClient, {
        items: snapItems.map((it) => ({ productId: String(it.id), quantity: it.qty })),
        status: 'PENDING',
        orderUuid,
        orderCode: plannedOrderCode,
        customerName: orderForm.name.trim(),
        customerPhone: orderForm.phone.trim(),
      });
      if (!rpcRes.ok && !rpcRes.skipped && rpcRes.error) {
        throw new Error(rpcRes.error);
      }

      const code = await submitOrder({
        customerName: orderForm.name.trim(),
        customerPhone: orderForm.phone.trim(),
        customerEmail: (orderForm.email || '').trim(),
        customerAddress: orderForm.address.trim(),
        customerNote: orderForm.note.trim(),
        cartItems: cart,
        totalAmount: snapTotal,
        orderUuid,
        orderCode: plannedOrderCode,
      });

      recordOrderInventoryLedgerStandalone(orderUuid, 'PENDING');
      setProducts(tx.products);
      try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(tx.products)); } catch (err) {}
      await Promise.all([
        persistSiteContentToCloud({ products: tx.products }, false),
        syncProductPricingToSupabase(tx.products),
      ]);

      setConfirmedOrderSlip({
        orderCode: code,
        createdAt: new Date().toISOString(),
        customerName: orderForm.name.trim(),
        customerPhone: orderForm.phone.trim(),
        customerAddress: orderForm.address.trim(),
        note: orderForm.note.trim(),
        items: snapItems,
        subtotal: snapSubtotal,
        shippingFee: snapShipping,
        totalAmount: snapTotal,
      });
      setCart([]);
      try {
        const cleanPh = orderForm.phone.trim();
        localStorage.setItem('hlt_customer_phone', cleanPh);
        localStorage.setItem('hatlanh_customer_phone', cleanPh);
        const prevCodes = JSON.parse(localStorage.getItem('hatlanh_customer_orders') || '[]');
        const nextCodes = Array.from(new Set([code, ...(Array.isArray(prevCodes) ? prevCodes : [])])).slice(0, 30);
        localStorage.setItem('hatlanh_customer_orders', JSON.stringify(nextCodes));
      } catch (err) {}
      setTrackPhone(orderForm.phone.trim());
      setLookupQuery(orderForm.phone.trim());
      setTrackSearched(true);
      setOrderForm({ name: '', phone: '', email: '', address: '', note: '' });
      setShowAddMoreInCheckout(false);
      showToast('Đặt hàng thành công! Mã đơn #' + code + ' — Đã giữ hàng trong kho & gửi tới shop.');
    } catch (err) {
      // ROLLBACK tồn kho về trạng thái trước giao dịch nếu có lỗi
      setProducts(rollbackProducts);
      try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(rollbackProducts)); } catch (rbErr) {}
      setOrderFormError((err && err.message) ? err.message : ('Không thể gửi đơn lúc này. Vui lòng thử lại hoặc gọi ' + (BAKED.contactPhone || '0817822301')));
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleCopyOrderSlip = async (order) => {
    const text = formatShippingSlipStandalone(order, phoneDisplay);
    await copyTextSafe(text);
    setCopiedOrderId(order.id);
    showToast('Đã copy phiếu gửi hàng #' + order.order_code + ' — dán gửi Zalo/Shipper ngay!');
    setTimeout(() => setCopiedOrderId((curr) => (curr === order.id ? '' : curr)), 2400);
  };

  const handlePushViettelPostStandalone = async (order) => {
    const text = formatViettelPostClipboardStandalone(order);
    await copyTextSafe(text);
    showToast('Đã copy thông tin đơn hàng! Đang mở trang tạo đơn Viettel Post...');
  };

  const handleSaveTrackingStandalone = async (order) => {
    const code = String((trackingDrafts[order.id] != null ? trackingDrafts[order.id] : order.tracking_code) || '').trim();
    if (!code) {
      showToast('Vui lòng nhập mã vận đơn Viettel Post trước khi lưu.');
      return;
    }
    setSavingTrackingId(order.id);
    try {
      await saveTrackingCode(order.id, code, VTP_CARRIER);
      setTrackingDrafts((prev) => ({ ...prev, [order.id]: code }));
      showToast('🚚 Đã lưu mã VTP "' + code + '" & báo cho khách hàng #' + order.order_code);
    } finally {
      setSavingTrackingId('');
    }
  };

  // Lắng nghe thay đổi trạng thái/mã vận đơn Realtime cho khách hàng
  useEffect(() => {
    const normalizePhLocal = (p) => String(p || '').replace(/[\\s.-]+/g, '').trim();
    const mapStLabel = (raw) => {
      const s = String(raw || '').toLowerCase().trim();
      if (s === 'đang giao hàng' || s === 'shipping') return 'Đang giao hàng';
      if (s === 'đã hoàn thành' || s === 'đã giao / đã nhận' || s === 'delivered' || s === 'completed') return 'Đã hoàn thành';
      if (s === 'đã hủy' || s === 'cancelled') return 'Đã hủy';
      return 'Chờ xác nhận';
    };
    const isMine = (ord) => {
      let savedPh = '';
      let savedCodes = [];
      try {
        savedPh = normalizePhLocal(localStorage.getItem('hatlanh_customer_phone') || localStorage.getItem('hlt_customer_phone') || '');
        const parsed = JSON.parse(localStorage.getItem('hatlanh_customer_orders') || '[]');
        if (Array.isArray(parsed)) savedCodes = parsed.map((c) => String(c).toUpperCase());
      } catch (err) {}
      const ordPh = normalizePhLocal(ord.customer_phone || ord.phone || '');
      const ordCode = String(ord.order_code || ord.id || '').toUpperCase();
      return (savedPh && ordPh && (ordPh === savedPh || ordPh.includes(savedPh) || savedPh.includes(ordPh))) || savedCodes.includes(ordCode);
    };

    const prevMap = customerOrderSnapRef.current;
    const isInitial = Object.keys(prevMap).length === 0;
    orders.forEach((o) => {
      if (!o || !o.id) return;
      const stLbl = mapStLabel(o.status);
      const trk = String(o.tracking_code || '').trim();
      const prev = prevMap[o.id];
      if (!isInitial && prev && isMine(o) && (prev.status !== stLbl || prev.tracking !== trk)) {
        setCustomerNotice({
          orderCode: o.order_code || String(o.id).slice(-8).toUpperCase(),
          statusLabel: stLbl,
          trackingCode: trk || '',
        });
      }
      prevMap[o.id] = { status: stLbl, tracking: trk };
    });
  }, [orders]);

  const handleCopyCustomerTrackingStandalone = async (orderId, code) => {
    await copyTextSafe(code);
    setCopiedTrackingId(orderId);
    showToast('Đã copy mã vận đơn ' + code + '!');
    setTimeout(() => setCopiedTrackingId((curr) => (curr === orderId ? '' : curr)), 2200);
  };

  // Cập nhật trạng thái đơn hàng & đồng bộ tồn kho (stock >= 0) + lượt bán thực tế (sold_count >= 0) an toàn, chống cộng kho/trừ bán 2 lần
  const handleChangeOrderStatusAndSyncSold = async (orderObj, nextRtStatus) => {
    if (!orderObj || !orderObj.id) return { skippedDuplicate: false, changed: false };
    const validId = toValidOrderUuidStandalone(orderObj.id || orderObj.order_code);
    const nextCanon = canonicalizeRealtimeStatusStandalone(nextRtStatus);
    const nextLifecycle = toOrderLifecycleStateStandalone(nextCanon);

    // Khóa theo từng đơn hàng chống bấm đúp / chạy song song
    if (inFlightOrderTransitionsRef.current.has(validId)) {
      return { skippedDuplicate: true, changed: false, nextLifecycle };
    }

    const authoritativePrev = getAuthoritativeOrderInventoryStateStandalone(validId, orderObj.status);
    if (authoritativePrev === nextLifecycle) {
      // Trạng thái tồn kho đã được áp dụng trước đó -> chỉ đảm bảo nhãn đơn khớp mà tuyệt đối không cộng kho/trừ bán thêm lần nữa
      if (canonicalizeRealtimeStatusStandalone(orderObj.status) !== nextCanon) {
        await changeStatus(orderObj.id, nextCanon);
      }
      return { skippedDuplicate: true, changed: false, nextLifecycle };
    }

    inFlightOrderTransitionsRef.current.add(validId);
    const rollbackProducts = products;
    try {
      // Nếu là thao tác HỦY ĐƠN: ưu tiên chạy hàm SQL nguyên tử cancel_order_safely để chặn hoàn kho 2 lần ở tầng DB
      if (nextLifecycle === 'CANCELLED') {
        const rpcCancel = await tryInvokeSupabaseCancelOrderRpcStandalone(supabaseClient, validId);
        if (rpcCancel.alreadyCancelled) {
          recordOrderInventoryLedgerStandalone(validId, 'CANCELLED');
          if (canonicalizeRealtimeStatusStandalone(orderObj.status) !== nextCanon) {
            await changeStatus(orderObj.id, nextCanon);
          }
          return { skippedDuplicate: true, changed: false, nextLifecycle };
        }
        if (!rpcCancel.ok && !rpcCancel.skipped && rpcCancel.error) {
          throw new Error(rpcCancel.error);
        }
      }

      const lineItems = extractOrderLineItemsStandalone(orderObj);
      const { products: nextProducts, changed } = applyOrderStatusTransitionStandalone(
        products,
        lineItems,
        authoritativePrev,
        nextLifecycle
      );

      await changeStatus(orderObj.id, nextCanon);
      recordOrderInventoryLedgerStandalone(validId, nextLifecycle);

      if (changed) {
        setProducts(nextProducts);
        try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(nextProducts)); } catch (err) {}
        await Promise.all([
          persistSiteContentToCloud({ products: nextProducts }, false),
          syncProductPricingToSupabase(nextProducts),
        ]);
      }

      // Khi đơn chuyển sang "Đã hoàn thành" -> tự động gửi thông báo mời đánh giá (Push + Email nếu có)
      if (nextLifecycle === 'COMPLETED') {
        void dispatchReviewInviteForOrderStandalone(orderObj, false);
      }

      return { skippedDuplicate: false, changed, nextLifecycle };
    } catch (err) {
      // ROLLBACK tồn kho và sổ đối chiếu về trạng thái trước giao dịch nếu có lỗi
      setProducts(rollbackProducts);
      recordOrderInventoryLedgerStandalone(validId, authoritativePrev);
      try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(rollbackProducts)); } catch (rbErr) {}
      showToast((err && err.message) ? err.message : 'Không thể cập nhật trạng thái đơn lúc này — tồn kho đã được giữ nguyên.');
      return { skippedDuplicate: false, changed: false, error: true };
    } finally {
      inFlightOrderTransitionsRef.current.delete(validId);
    }
  };

  const dispatchReviewInviteForOrderStandalone = async (orderObj, copyLinkFallback) => {
    if (!orderObj) return;
    const lineItems = extractOrderLineItemsStandalone(orderObj);
    const productNames = lineItems.map((i) => i.productName).filter(Boolean).join(', ') || String(orderObj.items_summary || 'Nông sản sạch Hạt Lành Tràng Xá');
    const firstProductId = (lineItems[0] && lineItems[0].productId) || (products[0] && products[0].id) || '';
    const noteText = String(orderObj.customer_note || orderObj.note || '');
    const emailMatch = noteText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/i);
    const customerEmail = String(orderObj.customer_email || orderObj.email || (emailMatch ? emailMatch[0] : '')).trim();
    const fcmToken = String(orderObj.fcm_token || orderObj.fcmToken || '').trim();
    const orderCode = String(orderObj.order_code || orderObj.id || '');
    const customerName = String(orderObj.customer_name || 'Quý khách');
    const customerPhone = String(orderObj.customer_phone || '');

    if (!customerEmail && !fcmToken && !copyLinkFallback) return;

    const res = await triggerRealTimeReviewRequestStandalone({
      orderId: orderCode,
      customerName,
      customerEmail: customerEmail || undefined,
      fcmToken: fcmToken || undefined,
      customerPhone: customerPhone || undefined,
      productId: firstProductId,
      productNames,
      forceResend: Boolean(copyLinkFallback),
    });

    if (res.pushSent || res.emailSent) {
      const via = [res.pushSent ? 'Push' : '', res.emailSent ? 'Email' : ''].filter(Boolean).join(' & ');
      if (copyLinkFallback) await copyTextSafe(res.reviewLink);
      showToast('📩 Đã gửi mời đánh giá đơn #' + orderCode + ' qua ' + via + (copyLinkFallback ? ' & copy link!' : '!'));
    } else if (copyLinkFallback) {
      await copyTextSafe(res.reviewLink);
      showToast('⭐ Đã copy link mời đánh giá đơn #' + orderCode + ' — dán gửi Zalo/SMS cho khách ngay!');
    }
  };

  // Xóa đơn hàng: chỉ hoàn lại tồn kho nếu sổ đối chiếu xác nhận đơn vẫn đang ở trạng thái PENDING (tuyệt đối không cộng lại nếu đã CANCELLED)
  const handleDeleteOrderAndRestoreStock = async (orderObj) => {
    if (!orderObj || !orderObj.id) return;
    const validId = toValidOrderUuidStandalone(orderObj.id || orderObj.order_code);
    if (inFlightOrderTransitionsRef.current.has(validId)) return;
    inFlightOrderTransitionsRef.current.add(validId);
    try {
      const authoritativePrev = getAuthoritativeOrderInventoryStateStandalone(validId, orderObj.status);
      if (authoritativePrev === 'PENDING') {
        const rpcCancel = await tryInvokeSupabaseCancelOrderRpcStandalone(supabaseClient, validId);
        if (!rpcCancel.alreadyCancelled) {
          const lineItems = extractOrderLineItemsStandalone(orderObj);
          const { products: nextProducts, changed } = applyOrderStatusTransitionStandalone(
            products,
            lineItems,
            'PENDING',
            'CANCELLED'
          );
          recordOrderInventoryLedgerStandalone(validId, 'CANCELLED');
          if (changed) {
            setProducts(nextProducts);
            try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(nextProducts)); } catch (err) {}
            await Promise.all([
              persistSiteContentToCloud({ products: nextProducts }, false),
              syncProductPricingToSupabase(nextProducts),
            ]);
          }
        } else {
          recordOrderInventoryLedgerStandalone(validId, 'CANCELLED');
        }
      }
      await removeOrder(orderObj.id);
      showToast('Đã xóa đơn #' + (orderObj.order_code || '') + ' & đồng bộ tồn kho.');
    } finally {
      inFlightOrderTransitionsRef.current.delete(validId);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!editProductModal) return;
    const { isNew, ...item } = editProductModal;
    item.price = Math.max(0, Number(item.price) || 0);
    item.costPrice = Math.max(0, Number(item.costPrice) || 0);
    item.stock = Math.max(0, Math.round(Number(item.stock) || 0));
    item.rating = normalizeProductRatingStandalone(item.rating);
    const cleanSold = Math.max(0, Math.round(Number(item.soldCount !== undefined ? item.soldCount : item.sold_count) || 0));
    item.soldCount = cleanSold;
    item.sold_count = cleanSold;
    const next = isNew ? [...products, item] : products.map((p) => (p.id === item.id ? item : p));
    setProducts(next);
    setEditProductModal(null);
    await Promise.all([
      persistSiteContentToCloud({ products: next }, true),
      syncProductPricingToSupabase(next),
    ]);
  };

  const handleSubmitProductReviewStandalone = async (e) => {
    e.preventDefault();
    if (!activeProduct) return;
    setReviewFormError('');
    setReviewFormSuccess('');
    const cleanComment = reviewCommentInput.trim();
    if (cleanComment.length < 4) {
      setReviewFormError('Vui lòng nhập nhận xét tối thiểu 4 ký tự.');
      return;
    }

    const verifiedMatch = reviewLookupInput.trim()
      ? findVerifiedOrderForProductStandalone(orders, activeProduct.id, activeProduct.name, reviewLookupInput)
      : null;

    let customerName = '';
    let purchasedQuantity = 1;
    let orderId = undefined;
    let orderCode = undefined;
    let customerPhone = undefined;

    if (verifiedMatch) {
      customerName = verifiedMatch.customerName;
      purchasedQuantity = verifiedMatch.purchasedQuantity;
      orderId = verifiedMatch.orderId || undefined;
      orderCode = verifiedMatch.orderCode || undefined;
      customerPhone = verifiedMatch.customerPhone || undefined;

      const dup = productReviews.some((r) => orderId && r.orderId === orderId && r.productId === activeProduct.id);
      if (dup) {
        setReviewFormError('Đơn hàng #' + orderCode + ' đã gửi đánh giá cho sản phẩm này rồi.');
        return;
      }
    } else if (isAdmin) {
      customerName = reviewManualName.trim();
      purchasedQuantity = Math.max(1, Math.round(Number(reviewManualQty) || 1));
      if (!customerName) {
        setReviewFormError('Admin vui lòng nhập tên khách hàng mua trực tiếp hoặc nhập SĐT/mã đơn để khớp tự động.');
        return;
      }
    } else {
      setReviewFormError('Chưa tìm thấy đơn hàng đã mua sản phẩm này theo SĐT / Mã đơn vừa nhập.');
      return;
    }

    setReviewSubmitting(true);
    try {
      const newReview = {
        id: 'rev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        productId: activeProduct.id,
        orderId,
        orderCode,
        customerName,
        customerPhone,
        purchasedQuantity,
        rating: normalizeReviewRatingStandalone(reviewRatingInput),
        comment: cleanComment,
        createdAt: new Date().toISOString(),
        verifiedPurchase: true,
      };
      const sbRes = await submitProductReviewToSupabaseStandalone(supabaseClient, newReview);
      if (!sbRes.ok && !sbRes.skipped && sbRes.error) {
        setReviewFormError(sbRes.error);
        return;
      }
      const nextReviews = mergeProductReviewsStandalone([newReview], productReviews);
      setProductReviews(nextReviews);
      try { localStorage.setItem(LS_KEYS.PRODUCT_REVIEWS, JSON.stringify(nextReviews)); } catch (err) {}

      const newSummary = computeProductReviewSummaryStandalone(nextReviews, activeProduct.id);
      const nextProducts = products.map((p) => (p.id === activeProduct.id ? { ...p, rating: newSummary.averageRating } : p));
      setProducts(nextProducts);
      setActiveProduct((curr) => (curr && curr.id === activeProduct.id ? { ...curr, rating: newSummary.averageRating } : curr));
      try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(nextProducts)); } catch (err) {}

      await persistSiteContentToCloud({ productReviews: nextReviews, products: nextProducts }, false);
      setReviewCommentInput('');
      setReviewManualName('');
      setReviewManualQty(1);
      setReviewRatingInput(5);
      setShowReviewForm(false);
      setReviewFormSuccess('Cảm ơn bạn đã gửi đánh giá! Điểm sao sản phẩm đã được cập nhật.');
      showToast('⭐ Cảm ơn bạn đã đánh giá! Điểm sao sản phẩm đã được đồng bộ.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteProductReviewStandalone = async (reviewId) => {
    if (!isAdmin) return;
    const target = productReviews.find((r) => r.id === reviewId);
    const nextReviews = productReviews.filter((r) => r.id !== reviewId);
    setProductReviews(nextReviews);
    try { localStorage.setItem(LS_KEYS.PRODUCT_REVIEWS, JSON.stringify(nextReviews)); } catch (err) {}

    let nextProducts = products;
    if (target) {
      const recalc = computeProductReviewSummaryStandalone(nextReviews, target.productId, 5.0);
      nextProducts = products.map((p) => (p.id === target.productId ? { ...p, rating: recalc.averageRating } : p));
      setProducts(nextProducts);
      setActiveProduct((curr) => (curr && curr.id === target.productId ? { ...curr, rating: recalc.averageRating } : curr));
      try { localStorage.setItem(LS_KEYS.PRODUCTS, JSON.stringify(nextProducts)); } catch (err) {}
    }

    await Promise.all([
      deleteProductReviewFromSupabaseStandalone(supabaseClient, reviewId),
      persistSiteContentToCloud({ productReviews: nextReviews, products: nextProducts }, false),
    ]);
    showToast('Đã xóa đánh giá & cập nhật lại điểm sao trung bình.');
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    if (!editMemberModal) return;
    const { isNew, ...item } = editMemberModal;
    const next = isNew ? [...members, item] : members.map((m) => (m.id === item.id ? item : m));
    setMembers(next);
    setEditMemberModal(null);
    await persistSiteContentToCloud({ seedSowerMembers: next }, true);
  };

  const handleSaveEvidencePhotos = async (e) => {
    e.preventDefault();
    if (!evidenceUploadModal) return;
    const baseTitle = (evidenceUploadModal.title || '').trim() || 'Minh chứng thực tế Hạt Lành Tràng Xá';
    const cleanNote = (evidenceUploadModal.note || '').trim();
    const cleanDate = evidenceUploadModal.date || new Date().toLocaleDateString('vi-VN');
    if (evidenceUploadModal.editingId) {
      const next = evidences.map((item) =>
        item.id === evidenceUploadModal.editingId
          ? {
              ...item,
              title: baseTitle,
              note: cleanNote,
              date: cleanDate,
              imageUrl: (evidenceUploadModal.previews && evidenceUploadModal.previews[0]) || item.imageUrl,
            }
          : item
      );
      setEvidences(next);
      setEvidenceUploadModal(null);
      await persistSiteContentToCloud({ evidencePhotos: next }, true);
      return;
    }
    if (!evidenceUploadModal.previews || evidenceUploadModal.previews.length === 0) return;
    const newItems = evidenceUploadModal.previews.map((imgUrl, idx) => ({
      id: 'ev-' + Date.now() + '-' + idx,
      title: evidenceUploadModal.previews.length > 1 ? baseTitle + ' (' + (idx + 1) + ')' : baseTitle,
      note: cleanNote,
      date: cleanDate,
      imageUrl: imgUrl,
    }));
    const next = [...newItems, ...evidences];
    setEvidences(next);
    setEvidenceUploadModal(null);
    await persistSiteContentToCloud({ evidencePhotos: next }, true);
  };

  const handleSaveLinkQr = async (e) => {
    e.preventDefault();
    if (!editLinkQrModal || !editLinkQrModal.title.trim() || !editLinkQrModal.url.trim()) return;
    const { isNew, ...item } = editLinkQrModal;
    item.url = sanitizeExternalUrl(item.url);
    const next = isNew ? [...linkQrEvidences, item] : linkQrEvidences.map((x) => (x.id === item.id ? item : x));
    setLinkQrEvidences(next);
    setEditLinkQrModal(null);
    await persistSiteContentToCloud({ linkQrItems: next }, true);
  };

  const resolveVideoThumbnailStandalone = (vid) => {
    if (!vid) return '';
    const direct = String(vid.thumbnail_url || vid.thumbnailUrl || vid.thumbnail || '').trim();
    if (direct) return direct;
    const rawUrl = String(vid.url || vid.videoUrl || '').trim();
    if (!rawUrl) return '';
    const ytMatch = rawUrl.match(/(?:youtube\\.com\\/(?:watch\\?v=|shorts\\/|embed\\/)|youtu\\.be\\/)([a-zA-Z0-9_-]{11})/);
    if (ytMatch && ytMatch[1]) {
      return 'https://i.ytimg.com/vi/' + ytMatch[1] + '/hqdefault.jpg';
    }
    const driveMatch = rawUrl.match(/drive\\.google\\.com\\/file\\/d\\/([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return 'https://drive.google.com/thumbnail?id=' + driveMatch[1] + '&sz=w800';
    }
    return '';
  };

  const handleSaveVideo = async (e) => {
    e.preventDefault();
    if (!editVideoModal) return;
    const { isNew, ...item } = editVideoModal;
    const cleanUrl = String(item.url || item.videoUrl || '').trim();
    const resolvedThumb =
      String(item.thumbnail_url || item.thumbnailUrl || item.thumbnail || '').trim() ||
      resolveVideoThumbnailStandalone({ url: cleanUrl });
    const record = {
      ...item,
      url: cleanUrl,
      videoUrl: cleanUrl,
      thumbnail: resolvedThumb,
      thumbnailUrl: resolvedThumb,
      thumbnail_url: resolvedThumb,
      caption: item.description || item.caption || '',
      description: item.description || item.caption || '',
    };
    const next = isNew ? [record, ...videos] : videos.map((v) => (v.id === record.id ? record : v));
    setVideos(next);
    setEditVideoModal(null);
    await persistSiteContentToCloud({ videos: next }, true);
  };

  const handleSaveStory = async (e) => {
    e.preventDefault();
    if (!editStoryModal || !editStoryModal.seedName.trim() || !editStoryModal.title.trim()) return;
    const { isNew, ...item } = editStoryModal;
    const catLabelMap = { 'muoi-vung': 'Muối vừng', 'keo-lac': 'Kẹo lạc', 'bot-ngu-coc': 'Ngũ cốc', 'sua-hat': 'Sữa hạt', combo: 'Combo' };
    const record = {
      ...item,
      id: item.id || ('story-' + Date.now()),
      linkedCategoryLabel: catLabelMap[item.linkedCategory] || 'Muối vừng',
    };
    const next = isNew ? [...seedStories, record] : seedStories.map((s) => (s.id === record.id ? record : s));
    setSeedStories(next);
    setEditStoryModal(null);
    await persistSiteContentToCloud({ seedStories: next }, true);
  };

  const handleSaveJourneyStep = async (e) => {
    e.preventDefault();
    if (!editJourneyModal || !editJourneyModal.title.trim()) return;
    const { isNew, stepIndex, title, description } = editJourneyModal;
    const rawNext = isNew
      ? [...startupJourney, { step: startupJourney.length + 1, title: title.trim(), description: description.trim() }]
      : startupJourney.map((st, idx) => (idx === stepIndex ? { ...st, title: title.trim(), description: description.trim() } : st));
    const next = rawNext.map((st, idx) => ({ ...st, step: idx + 1 }));
    setStartupJourney(next);
    setEditJourneyModal(null);
    await persistSiteContentToCloud({ startupJourney: next }, true);
  };

  const handleSaveImpactItem = async (e) => {
    e.preventDefault();
    if (!editImpactModal || !editImpactModal.title.trim() || !editImpactModal.description.trim()) return;
    const { section, isNew, id, title, description } = editImpactModal;
    const payload = { id: id || (section + '-' + Date.now()), title: title.trim(), description: description.trim() };
    setEditImpactModal(null);
    if (section === 'circular') {
      const next = isNew ? [...circularItems, payload] : circularItems.map((x) => (x.id === payload.id ? payload : x));
      setCircularItems(next);
      await persistSiteContentToCloud({ circularItems: next }, true);
    } else {
      const next = isNew ? [...impactItems, payload] : impactItems.map((x) => (x.id === payload.id ? payload : x));
      setImpactItems(next);
      await persistSiteContentToCloud({ impactItems: next }, true);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!msgForm.sender_name.trim() || !msgForm.content.trim()) return;
    const newMsg = {
      id: 'msg-' + Date.now(),
      sender_name: msgForm.sender_name.trim(),
      sender_role: msgForm.sender_role.trim() || 'Khách hàng yêu nông sản sạch',
      phone: msgForm.phone.trim(),
      content: msgForm.content.trim(),
      created_at: new Date().toISOString(),
    };
    const next = [newMsg, ...messages];
    setMessages(next);
    setMsgForm({ sender_name: '', sender_role: 'Khách hàng yêu nông sản sạch', phone: '', content: '' });
    await persistSiteContentToCloud({ projectMessages: next }, false);
    showToast('Cảm ơn bạn đã gửi lời nhắn đồng hành cùng Hạt Lành Tràng Xá!');
  };

  const handleDeleteMessage = async (id) => {
    const next = messages.filter((m) => m.id !== id);
    setMessages(next);
    await persistSiteContentToCloud({ projectMessages: next }, true);
  };

  const activeProductsAll = useMemo(() => products.filter((p) => p.isActive !== false), [products]);
  const visibleProducts = useMemo(() => {
    const q = normalizeVietnameseSeedKey(mobileSearchQuery);
    return activeProductsAll.filter((p) => {
      let catOk = catFilter === 'all' || p.category === catFilter;
      if (!catOk && catFilter === 'sua-hat') {
        const nm = normalizeVietnameseSeedKey((p.name || '') + ' ' + (p.description || ''));
        catOk = nm.includes('sua hat') || nm.includes('sua');
      }
      if (!catOk) return false;
      if (!q) return true;
      const hay = normalizeVietnameseSeedKey((p.name || '') + ' ' + (p.packaging || '') + ' ' + (p.ingredients || '') + ' ' + (p.description || ''));
      return hay.includes(q);
    });
  }, [activeProductsAll, catFilter, mobileSearchQuery]);

  const filteredMembers = useMemo(
    () => (memberGroup === 'Tất cả' ? members : members.filter((m) => m.group === memberGroup)),
    [members, memberGroup]
  );

  const filteredStories = useMemo(
    () => (selectedSeedStory === 'Tất cả' ? seedStories : seedStories.filter((s) => s.seedName === selectedSeedStory)),
    [selectedSeedStory, seedStories]
  );

  const activeZone = rawMaterialZones.find((z) => z.id === selectedZoneId) || rawMaterialZones[0] || MAP_ZONES[0];
  const hubZone = rawMaterialZones[rawMaterialZones.length - 1] || activeZone;

  const openAddZoneModal = () => {
    const nextNum = String(rawMaterialZones.length + 1).padStart(2, '0');
    setEditZoneModal({
      isNew: true,
      id: 'zone-' + Date.now(),
      code: 'VÙNG ' + nextNum + ' • XÓM LÀ BO',
      title: '',
      address: 'Xã Tràng Xá, tỉnh Thái Nguyên',
      mapInput: '',
      summary: '',
      altitude: 'Đồi đất pha cát • 180m',
      harvest: 'Thu hoạch theo mùa vụ',
      products: '',
    });
  };

  const openEditZoneModal = (zone) => {
    setEditZoneModal({
      isNew: false,
      id: zone.id,
      code: zone.code || '',
      title: zone.title || '',
      address: zone.address || '',
      mapInput: zone.mapInput || zone.mapUrl || (zone.lat !== undefined && zone.lng !== undefined ? (zone.lat + ', ' + zone.lng) : ''),
      summary: zone.summary || '',
      altitude: zone.altitude || '',
      harvest: zone.harvest || '',
      products: zone.products || '',
    });
  };

  const handleSaveZoneStandalone = async (e) => {
    e.preventDefault();
    if (!editZoneModal || !editZoneModal.title.trim() || !editZoneModal.address.trim()) return;
    setSavingZone(true);
    const loc = parseZoneLocationStandalone(editZoneModal.mapInput, editZoneModal.address);
    const existingIdx = rawMaterialZones.findIndex((z) => z.id === editZoneModal.id);
    const slotIdx = existingIdx >= 0 ? existingIdx : rawMaterialZones.length;
    const slot = DIAGRAM_PIN_SLOTS[slotIdx % DIAGRAM_PIN_SLOTS.length];
    const existingZone = existingIdx >= 0 ? rawMaterialZones[existingIdx] : null;
    const cleanInput = String(editZoneModal.mapInput || '').trim();
    const cleanZone = {
      id: editZoneModal.id,
      code: editZoneModal.code.trim() || ('VÙNG ' + String(slotIdx + 1).padStart(2, '0') + ' • TRÀNG XÁ'),
      title: editZoneModal.title.trim(),
      address: editZoneModal.address.trim(),
      mapInput: cleanInput,
      mapQuery: loc.embedQuery,
      mapUrl: /^https?:\\/\\//i.test(cleanInput) ? cleanInput : '',
      lat: loc.lat,
      lng: loc.lng,
      coords: loc.coords,
      altitude: editZoneModal.altitude.trim() || 'Đồi trung du • Tràng Xá',
      harvest: editZoneModal.harvest.trim() || 'Thu hoạch theo mùa vụ',
      summary: editZoneModal.summary.trim() || ('Canh tác theo hướng an toàn tại ' + editZoneModal.address.trim() + '.'),
      products: editZoneModal.products.trim() || 'Sản phẩm Hạt Lành Tràng Xá',
      cx: existingZone ? existingZone.cx : slot.cx,
      cy: existingZone ? existingZone.cy : slot.cy,
    };
    const nextZones = editZoneModal.isNew
      ? [...rawMaterialZones, cleanZone]
      : rawMaterialZones.map((z) => (z.id === cleanZone.id ? cleanZone : z));
    setRawMaterialZones(nextZones);
    setSelectedZoneId(cleanZone.id);
    setMapMode('live');
    setEditZoneModal(null);
    try { localStorage.setItem(LS_KEYS.HAT_MAP_ZONES, JSON.stringify(nextZones)); } catch (err) {}
    const ok = await persistSiteContentToCloud({ hat_map_zones: nextZones }, false);
    setSavingZone(false);
    showToast(ok ? 'Đã lưu vùng nguyên liệu thành công!' : 'Đã lưu vùng nguyên liệu thành công! (lưu cục bộ)');
  };

  const handleConfirmDeleteZoneStandalone = async (zoneId) => {
    if (rawMaterialZones.length <= 1) {
      showToast('Cần giữ lại ít nhất 1 vùng nguyên liệu trên Hạt Map.');
      setConfirmDeleteZoneId('');
      return;
    }
    const nextZones = rawMaterialZones.filter((z) => z.id !== zoneId);
    setRawMaterialZones(nextZones);
    setConfirmDeleteZoneId('');
    setSelectedZoneId(nextZones[0].id);
    try { localStorage.setItem(LS_KEYS.HAT_MAP_ZONES, JSON.stringify(nextZones)); } catch (err) {}
    await persistSiteContentToCloud({ hat_map_zones: nextZones }, false);
    showToast('Đã xóa vùng nguyên liệu khỏi Hạt Map!');
  };

  const activePassport = useMemo(() => {
    const q = batchCode.trim().toUpperCase();
    const list = BAKED.batches || [];
    const matchedBatch = q
      ? list.find((b) => (b.batchCode || '').toUpperCase() === q) ||
        list.find((b) => (b.batchCode || '').toUpperCase().includes(q) || (b.productName || '').toUpperCase().includes(q))
      : list[0];
    const matchedProd = q
      ? products.find((p) => (p.latestBatchCode || '').toUpperCase() === q) ||
        products.find((p) => (p.latestBatchCode || '').toUpperCase().includes(q) || (p.name || '').toUpperCase().includes(q))
      : products[0];

    if (matchedBatch) {
      const linked = products.find((p) => p.id === matchedBatch.productId);
      return {
        batchCode: matchedBatch.batchCode,
        productName: (linked && linked.name) || matchedBatch.productName,
        packaging: (linked && linked.packaging) || matchedBatch.packaging,
        price: (linked && Number(linked.price)) || 0,
        roastedDate: matchedBatch.roastedDate,
        expiryDate: matchedBatch.expiryDate,
        quantityProduced: matchedBatch.quantityProduced,
        originNote: matchedBatch.originNote,
        roasterName: matchedBatch.roasterName || 'Xưởng rang thủ công Hạt Lành Tràng Xá',
        farmerHousehold: (linked && linked.farmerHousehold) || BAKED.schoolOrigin,
        ingredients: (linked && linked.ingredients) || '',
        materialsUsed: matchedBatch.materialsUsed || [],
      };
    }
    if (matchedProd) {
      return {
        batchCode: matchedProd.latestBatchCode || 'TX-HL-2026',
        productName: matchedProd.name,
        packaging: matchedProd.packaging,
        price: Number(matchedProd.price) || 0,
        roastedDate: matchedProd.latestRoastDate,
        expiryDate: '',
        quantityProduced: matchedProd.stock,
        originNote: BAKED.schoolOrigin,
        roasterName: 'Xưởng rang thủ công Hạt Lành Tràng Xá',
        farmerHousehold: matchedProd.farmerHousehold || 'Hộ sản xuất & vùng hạt sạch Tràng Xá',
        ingredients: matchedProd.ingredients || '',
        materialsUsed: [],
      };
    }
    return null;
  }, [batchCode, products]);

  const FREE_SHIP_THRESHOLD = 150000;
  const DEFAULT_SHIP_FEE = 20000;
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.qty * (Number(i.product.price) || 0), 0);
  const cartShippingFee = cart.length === 0 || cartSubtotal >= FREE_SHIP_THRESHOLD ? 0 : DEFAULT_SHIP_FEE;
  const cartTotalAmount = cartSubtotal + cartShippingFee;
  const remainingForFreeShip = Math.max(0, FREE_SHIP_THRESHOLD - cartSubtotal);
  const phoneDisplay = hotline || BAKED.contactPhone || '0817822301';
  const schoolOriginDisplay = BAKED.schoolOrigin || 'Trường THCS Tràng Xá - Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên';
  const pendingOrdersCount = orders.filter((o) => !o.status || o.status === 'Chờ xác nhận').length;

  const renderAdminFinanceDashboard = (idPrefix) => {
    const fmtVndSpace = (amount) => {
      const rounded = Math.round(Number(amount) || 0);
      return rounded.toLocaleString('vi-VN') + ' đ';
    };
    const isCancelledStatus = (raw) => {
      const norm = String(raw || '').trim().toLowerCase();
      return norm === 'cancelled' || norm === 'canceled' || norm === 'đã hủy' || norm === 'da huy' || norm === 'hủy' || norm === 'huy';
    };
    const isCompletedStatus = (raw) => {
      const norm = String(raw || '').trim().toLowerCase();
      return norm === 'completed' || norm === 'delivered' || norm === 'đã hoàn thành' || norm === 'da hoan thanh' || norm === 'hoàn thành' || norm === 'hoan thanh';
    };
    const normalizeBasic = (txt) => String(txt || '').trim().toLowerCase().replace(/\\s+/g, ' ');
    const normalizeAscii = (txt) =>
      String(txt || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\\u0300-\\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]/g, '');
    const parseSummaryFallback = (summaryText) => {
      const raw = String(summaryText || '').trim();
      if (!raw) return [];
      return raw
        .split(/,\\s*(?![^()]*\\))|\\n|;/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((seg) => {
          const m = seg.match(/^(.+?)\\s*[x×*]\\s*(\\d+)\\s*$/i);
          return {
            id: '',
            name: (m ? m[1] : seg).trim(),
            qty: m ? Math.max(1, parseInt(m[2], 10) || 1) : 1,
            price: 0,
          };
        });
    };

    const allOrdersList = Array.isArray(orders) ? orders : [];
    const nonCancelledOrders = allOrdersList.filter((o) => !isCancelledStatus(o && o.status));
    const cancelledCount = allOrdersList.length - nonCancelledOrders.length;
    const validOrders = completedOnly
      ? nonCancelledOrders.filter((o) => isCompletedStatus(o && o.status))
      : nonCancelledOrders;

    const productById = {};
    const productByBasic = {};
    const productByAscii = {};
    products.forEach((p) => {
      productById[String(p.id).trim().toLowerCase()] = p;
      if (p.sku) productById[String(p.sku).trim().toLowerCase()] = p;
      productByBasic[normalizeBasic(p.name)] = p;
      productByAscii[normalizeAscii(p.name)] = p;
    });

    const matchProduct = (itemId, itemName) => {
      const cid = String(itemId || '').trim().toLowerCase();
      if (cid && productById[cid]) return productById[cid];
      const basic = normalizeBasic(itemName);
      if (basic && productByBasic[basic]) return productByBasic[basic];
      const ascii = normalizeAscii(itemName);
      if (ascii && productByAscii[ascii]) return productByAscii[ascii];
      if (ascii && ascii.length >= 6) {
        return products.find((p) => {
          const pa = normalizeAscii(p.name);
          return pa.includes(ascii) || ascii.includes(pa);
        });
      }
      return null;
    };

    const rowMap = {};
    products.forEach((p) => {
      rowMap[String(p.id)] = {
        key: String(p.id),
        productId: String(p.id),
        name: p.name,
        sellPrice: Math.max(0, Number(p.price) || 0),
        costPrice: Math.max(0, Number(p.costPrice) || 0),
        soldQty: 0,
        revenue: 0,
        cogs: 0,
        profit: 0,
      };
    });

    validOrders.forEach((order) => {
      const items =
        Array.isArray(order && order.items) && order.items.length > 0
          ? order.items
          : parseSummaryFallback(order && order.items_summary);
      items.forEach((it) => {
        const qty = Math.max(0, Number(it.qty !== undefined ? it.qty : it.quantity) || 0);
        if (qty <= 0) return;
        const matched = matchProduct(it.id || it.productId, it.name || it.productName);
        if (matched) {
          rowMap[String(matched.id)].soldQty += qty;
          return;
        }
        const rowKey = 'other::' + (normalizeAscii(it.name || it.productName) || 'sanpham');
        const unitSell = Math.max(0, Number(it.price !== undefined ? it.price : it.unitPrice) || 0);
        if (!rowMap[rowKey]) {
          rowMap[rowKey] = {
            key: rowKey,
            productId: '',
            name: it.name || it.productName || 'Sản phẩm khác',
            sellPrice: unitSell,
            costPrice: 0,
            soldQty: 0,
            revenue: 0,
            cogs: 0,
            profit: 0,
          };
        }
        rowMap[rowKey].soldQty += qty;
      });
    });

    let totalSoldQty = 0;
    let actualRevenue = 0;
    let totalCogs = 0;
    let grossProfit = 0;

    const allProductRows = Object.values(rowMap).map((row) => {
      const revenue = row.sellPrice * row.soldQty;
      const cogs = row.costPrice * row.soldQty;
      const profit = revenue - cogs;
      totalSoldQty += row.soldQty;
      actualRevenue += revenue;
      totalCogs += cogs;
      grossProfit += profit;
      return Object.assign({}, row, { revenue, cogs, profit });
    });

    const zeroSoldCount = allProductRows.filter((r) => r.soldQty === 0).length;
    const productRows = hideZeroSold ? allProductRows.filter((r) => r.soldQty > 0) : allProductRows;
    const tableRevenueTotal = actualRevenue;
    const tableProfitTotal = grossProfit;
    const totalCapital = Math.max(0, initialCapital) + Math.max(0, extraCost);
    const grossMargin = actualRevenue > 0 ? ((grossProfit / actualRevenue) * 100).toFixed(1) : '0.0';
    const netVsCapital = actualRevenue - totalCapital;
    const capitalRecoveryPct = totalCapital > 0 ? ((actualRevenue / totalCapital) * 100).toFixed(1) : null;
    const mobileKpiCost = totalCapital > 0 ? totalCapital : totalCogs;
    const mobileKpiProfit = totalCapital > 0 ? netVsCapital : grossProfit;
    const scrollToQuickEdit = (prodId) => {
      if (!prodId) return;
      const el = document.getElementById(idPrefix + '-quick-prod-' + prodId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    return (
      <div className="mb-6 flex flex-col gap-4 sm:gap-5">
        {/* KHỐI 1: THIẾT LẬP TIỀN VỐN BAN ĐẦU (SV_STARTUP) */}
        <div className="order-2 md:order-1 bg-white/95 backdrop-blur-sm rounded-2xl border border-emerald-200/90 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                🏦 Thiết lập nguồn vốn dự án SV_STARTUP
              </span>
              <h3 className="text-base sm:text-lg font-bold text-[#14532D] mt-0.5">
                Tiền vốn ban đầu &amp; Chi phí đầu tư
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSyncPricingTable}
              disabled={syncingPricing}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{syncingPricing ? '⏳ Đang đồng bộ...' : '⚡ Đồng bộ bảng giá lên Supabase'}</span>
            </button>
          </div>

          <form onSubmit={handleSaveInitialCapital} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3 space-y-1">
              <label htmlFor={idPrefix + '-capital'} className="block text-xs font-semibold text-stone-700">
                Tiền vốn ban đầu (VNĐ)
              </label>
              <input
                id={idPrefix + '-capital'}
                type="number"
                min={0}
                step={10000}
                value={capitalInput}
                onChange={(e) => setCapitalInput(e.target.value)}
                placeholder="VD: 5000000"
                className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-[#FFFDF7] font-mono text-sm font-bold text-[#14532D]"
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <label htmlFor={idPrefix + '-extra-cost'} className="block text-xs font-semibold text-stone-700">
                Chi phí phát sinh / nhập thêm (VNĐ)
              </label>
              <input
                id={idPrefix + '-extra-cost'}
                type="number"
                min={0}
                step={10000}
                value={extraCostInput}
                onChange={(e) => setExtraCostInput(e.target.value)}
                placeholder="VD: 500000"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white font-mono text-sm font-semibold text-stone-800"
              />
            </div>
            <div className="md:col-span-4 space-y-1">
              <label htmlFor={idPrefix + '-capital-note'} className="block text-xs font-semibold text-stone-700">
                Ghi chú nguồn vốn (nguyên liệu, hũ, tem nhãn...)
              </label>
              <input
                id={idPrefix + '-capital-note'}
                type="text"
                value={capitalNoteInput}
                onChange={(e) => setCapitalNoteInput(e.target.value)}
                placeholder="VD: Vốn mua lạc đỏ, vừng, hũ nhựa & tem nhãn đợt 1"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm text-stone-800"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={savingCapital}
                className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {savingCapital ? 'Đang lưu...' : '💾 Lưu thiết lập vốn'}
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 text-xs text-stone-600">
            <div>
              Tổng vốn đầu tư hiện tại:{' '}
              <strong className="font-mono text-[#14532D]">{fmtVndSpace(totalCapital)}</strong>
              {extraCost > 0 && (
                <span className="text-stone-500">
                  {' (Vốn ban đầu ' + fmtVndSpace(initialCapital) + ' + Phát sinh ' + fmtVndSpace(extraCost) + ')'}
                </span>
              )}
            </div>
            {capitalNote && (
              <span className="text-stone-500 italic">Ghi chú: {capitalNote}</span>
            )}
          </div>
        </div>

        {/* KHỐI 2: BÁO CÁO BÁN RA – VỐN – LÃI CHẶT CHẼ (LOẠI TRỪ ĐƠN ĐÃ HỦY) */}
        <div className="order-1 md:order-2 bg-white/95 backdrop-blur-sm rounded-2xl border border-stone-200 p-3.5 sm:p-5 shadow-xs space-y-3.5 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                📊 Báo cáo tài chính minh bạch · SV_STARTUP
              </span>
              <h3 className="text-base sm:text-lg font-bold text-stone-900 mt-0.5">
                Thống kê Doanh thu – Vốn – Lãi/Lỗ
              </h3>
            </div>
            <span className="text-xs text-stone-600 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 w-fit">
              Đơn hợp lệ: <strong className="font-mono text-emerald-700">{validOrders.length}</strong>
              {' · Đã bán: '}
              <strong className="font-mono text-stone-900">{totalSoldQty.toLocaleString('vi-VN')}</strong>
              {cancelledCount > 0 && (
                <span className="text-stone-500">{' · Loại ' + cancelledCount + ' đơn hủy'}</span>
              )}
            </span>
          </div>

          {/* 3 THẺ KPI TỔNG HỢP NỔI BẬT CHO MOBILE (grid-cols-3 gap-2) */}
          <div className="grid grid-cols-3 gap-2 md:hidden">
            <div className="rounded-xl border border-teal-300 bg-teal-50/95 p-2.5 flex flex-col justify-between min-w-0">
              <span className="text-[10px] font-bold text-teal-900 leading-tight">
                Tổng doanh thu
              </span>
              <div className="font-mono text-[13px] font-black text-teal-800 mt-1 break-words leading-tight tabular-nums">
                {fmtVndSpace(actualRevenue)}
              </div>
              <span className="text-[9.5px] text-teal-700/90 mt-1 truncate">
                {totalSoldQty.toLocaleString('vi-VN')} sp đã bán
              </span>
            </div>

            <div className="rounded-xl border border-amber-300 bg-amber-50/95 p-2.5 flex flex-col justify-between min-w-0">
              <span className="text-[10px] font-bold text-amber-900 leading-tight">
                Tổng vốn &amp; Chi phí
              </span>
              <div className="font-mono text-[13px] font-black text-amber-800 mt-1 break-words leading-tight tabular-nums">
                {fmtVndSpace(mobileKpiCost)}
              </div>
              <span className="text-[9.5px] text-amber-800/80 mt-1 truncate">
                {totalCapital > 0 ? 'Vốn ĐT + phát sinh' : 'Giá vốn (COGS)'}
              </span>
            </div>

            <div
              className={
                'rounded-xl border p-2.5 flex flex-col justify-between min-w-0 ' +
                (mobileKpiProfit < 0
                  ? 'border-rose-300 bg-rose-50/95'
                  : 'border-[#15803D]/60 bg-[#DCFCE7]/95')
              }
            >
              <span
                className={
                  'text-[10px] font-bold leading-tight ' +
                  (mobileKpiProfit < 0 ? 'text-rose-900' : 'text-[#14532D]')
                }
              >
                Lợi nhuận (Lãi/Lỗ)
              </span>
              <div
                className={
                  'font-mono text-[13px] font-black mt-1 break-words leading-tight tabular-nums ' +
                  (mobileKpiProfit < 0 ? 'text-rose-700' : 'text-[#14532D]')
                }
              >
                {(mobileKpiProfit > 0 ? '+' : '') + fmtVndSpace(mobileKpiProfit)}
              </div>
              <span
                className={
                  'text-[9.5px] font-semibold mt-1 truncate ' +
                  (mobileKpiProfit < 0 ? 'text-rose-700' : 'text-[#15803D]')
                }
              >
                {mobileKpiProfit < 0
                  ? 'Đang lỗ / chưa hoàn vốn'
                  : totalCapital > 0
                    ? 'Lãi vượt vốn (' + capitalRecoveryPct + '%)'
                    : 'Lãi gộp ' + grossMargin + '%'}
              </span>
            </div>
          </div>

          {/* 6 THẺ KPI CHI TIẾT TRÊN DESKTOP (>= 768px — GIỮ NGUYÊN 100%) */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="bg-stone-50/90 p-3.5 rounded-2xl border border-stone-200">
              <div className="text-xs text-stone-500 font-medium">Tổng số lượng đã bán ra</div>
              <div className="text-xl sm:text-2xl font-mono font-bold text-stone-900 mt-1">
                {totalSoldQty.toLocaleString('vi-VN')}{' '}
                <span className="text-xs font-sans font-normal text-stone-500">hũ / gói</span>
              </div>
              <div className="text-[11px] text-stone-500 mt-1">
                Từ {validOrders.length} đơn hàng hợp lệ (không tính đơn hủy)
              </div>
            </div>

            <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200">
              <div className="text-xs text-emerald-800 font-medium">Doanh thu bán ra thực tế</div>
              <div className="text-xl sm:text-2xl font-mono font-bold text-emerald-800 mt-1">
                {fmtVndSpace(actualRevenue)}
              </div>
              <div className="text-[11px] text-emerald-700/80 mt-1">
                Tổng tiền bán ra của các đơn hợp lệ
              </div>
            </div>

            <div className="bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200">
              <div className="text-xs text-amber-900 font-medium">Giá vốn hàng bán (COGS)</div>
              <div className="text-xl sm:text-2xl font-mono font-bold text-amber-800 mt-1">
                {fmtVndSpace(totalCogs)}
              </div>
              <div className="text-[11px] text-amber-800/80 mt-1">
                Tính theo giá vốn/đơn vị × SL đã bán ra
              </div>
            </div>

            <div className="bg-stone-50/90 p-3.5 rounded-2xl border border-stone-200">
              <div className="text-xs text-stone-600 font-medium">Tổng vốn đầu tư dự án</div>
              <div className="text-xl sm:text-2xl font-mono font-bold text-stone-900 mt-1">
                {fmtVndSpace(totalCapital)}
              </div>
              <div className="text-[11px] text-stone-500 mt-1">
                Vốn ban đầu ({fmtVndSpace(initialCapital)}) + Phát sinh ({fmtVndSpace(extraCost)})
              </div>
            </div>

            <div className="bg-emerald-50/90 p-3.5 rounded-2xl border border-emerald-300">
              <div className="text-xs text-emerald-900 font-semibold">
                Lãi gộp trên đơn bán ra ({grossMargin}%)
              </div>
              <div className={'text-xl sm:text-2xl font-mono font-bold mt-1 ' + (grossProfit >= 0 ? 'text-emerald-800' : 'text-rose-700')}>
                {(grossProfit > 0 ? '+' : '') + fmtVndSpace(grossProfit)}
              </div>
              <div className="text-[11px] text-emerald-800/80 mt-1">
                = Doanh thu thực tế − Giá vốn hàng bán (COGS)
              </div>
            </div>

            <div className={'p-3.5 rounded-2xl border ' + (netVsCapital >= 0 ? 'bg-teal-50/90 border-teal-300' : 'bg-amber-50/80 border-amber-300')}>
              <div className={'text-xs font-semibold ' + (netVsCapital >= 0 ? 'text-teal-900' : 'text-amber-900')}>
                Thu hồi vốn so với Tổng vốn đầu tư
              </div>
              <div className={'text-xl sm:text-2xl font-mono font-bold mt-1 ' + (netVsCapital >= 0 ? 'text-teal-800' : 'text-amber-800')}>
                {(netVsCapital > 0 ? '+' : '') + fmtVndSpace(netVsCapital)}
              </div>
              <div className={'text-[11px] mt-1 ' + (netVsCapital >= 0 ? 'text-teal-800' : 'text-amber-800')}>
                {totalCapital === 0
                  ? 'Chưa nhập tiền vốn ban đầu ở ô phía trên'
                  : netVsCapital >= 0
                    ? 'Đã thu hồi ' + capitalRecoveryPct + '% · Vượt vốn ' + fmtVndSpace(netVsCapital)
                    : 'Đã thu hồi ' + capitalRecoveryPct + '% · Còn thiếu ' + fmtVndSpace(Math.abs(netVsCapital)) + ' để hòa vốn'}
              </div>
            </div>
          </div>

          {/* Bảng chi tiết 7 cột từng sản phẩm với cột tên cố định trái trên Mobile */}
          <div className="rounded-2xl border border-stone-200 overflow-hidden">
            <div className="px-3.5 sm:px-4 py-2.5 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-stone-700 block">
                  Bảng phân tích Doanh thu – Giá vốn – Lãi theo từng mặt hàng
                </span>
                <span className="md:hidden text-[10.5px] text-emerald-700 font-semibold">
                  ← Vuốt ngang bảng để xem đủ cột · Bấm tên SP để sửa nhanh →
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-stone-700 font-medium">
                  <input
                    type="checkbox"
                    checked={completedOnly}
                    onChange={(e) => setCompletedOnly(e.target.checked)}
                    className="rounded border-stone-300 text-emerald-600 cursor-pointer"
                  />
                  <span>Chỉ đơn đã hoàn thành</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-stone-700 font-medium">
                  <input
                    type="checkbox"
                    checked={hideZeroSold}
                    onChange={(e) => setHideZeroSold(e.target.checked)}
                    className="rounded border-stone-300 text-emerald-600 cursor-pointer"
                  />
                  <span>
                    Ẩn SP chưa bán (0 đ){zeroSoldCount > 0 ? ' (' + zeroSoldCount + ')' : ''}
                  </span>
                </label>
              </div>
            </div>
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse min-w-[680px] text-xs md:text-sm">
                <thead>
                  <tr className="bg-stone-50 text-stone-600 border-b border-stone-200">
                    <th className="p-2.5 sm:p-3 font-semibold sticky left-0 z-10 bg-stone-50 min-w-[148px] max-w-[175px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] md:static md:max-w-none md:shadow-none">
                      Tên sản phẩm
                    </th>
                    <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Giá bán</th>
                    <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Giá vốn</th>
                    <th className="p-2.5 sm:p-3 font-semibold text-center whitespace-nowrap">Đã bán</th>
                    <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Doanh thu</th>
                    <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Giá vốn đã bán</th>
                    <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Lãi mặt hàng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {productRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-stone-500 text-xs">
                        Chưa có mặt hàng nào phát sinh số lượng bán ra theo bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    productRows.map((row) => (
                      <tr key={row.key} className="hover:bg-stone-50/70">
                        <td className="p-2.5 sm:p-3 font-medium text-stone-900 sticky left-0 z-10 bg-white min-w-[148px] max-w-[175px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] md:static md:max-w-none md:shadow-none">
                          {row.productId ? (
                            <button
                              type="button"
                              onClick={() => scrollToQuickEdit(row.productId)}
                              className="text-left font-semibold text-[#14532D] hover:text-[#16A34A] cursor-pointer leading-snug"
                              title="Bấm để sửa nhanh giá bán, giá vốn & số lượng"
                            >
                              {row.name}
                            </button>
                          ) : (
                            <span>{row.name}</span>
                          )}
                        </td>
                        <td className="p-2.5 sm:p-3 text-right font-mono text-emerald-700 font-medium whitespace-nowrap">{fmtVndSpace(row.sellPrice)}</td>
                        <td className="p-2.5 sm:p-3 text-right font-mono text-stone-600 whitespace-nowrap">{fmtVndSpace(row.costPrice)}</td>
                        <td className="p-2.5 sm:p-3 text-center font-mono font-bold text-stone-900 whitespace-nowrap">{row.soldQty.toLocaleString('vi-VN')}</td>
                        <td className="p-2.5 sm:p-3 text-right font-mono font-semibold text-stone-900 whitespace-nowrap">{fmtVndSpace(row.revenue)}</td>
                        <td className="p-2.5 sm:p-3 text-right font-mono text-amber-800 whitespace-nowrap">{fmtVndSpace(row.cogs)}</td>
                        <td className={'p-2.5 sm:p-3 text-right font-mono font-bold whitespace-nowrap ' + (row.profit > 0 ? 'text-emerald-700' : row.profit < 0 ? 'text-rose-700' : 'text-stone-500')}>
                          {(row.profit > 0 ? '+' : '') + fmtVndSpace(row.profit)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-emerald-50 font-bold text-stone-900 border-t-2 border-emerald-200">
                    <td className="p-2.5 sm:p-3 uppercase text-[11px] sm:text-xs sticky left-0 z-10 bg-emerald-50 min-w-[148px] max-w-[175px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] md:static md:max-w-none md:shadow-none">
                      {'Tổng cộng ' + (completedOnly ? '(hoàn thành)' : '(đơn hợp lệ)')}
                    </td>
                    <td className="p-2.5 sm:p-3" colSpan={2} />
                    <td className="p-2.5 sm:p-3 text-center font-mono whitespace-nowrap">{totalSoldQty.toLocaleString('vi-VN')}</td>
                    <td className="p-2.5 sm:p-3 text-right font-mono text-emerald-900 whitespace-nowrap">{fmtVndSpace(tableRevenueTotal)}</td>
                    <td className="p-2.5 sm:p-3 text-right font-mono text-amber-900 whitespace-nowrap">{fmtVndSpace(totalCogs)}</td>
                    <td className={'p-2.5 sm:p-3 text-right font-mono whitespace-nowrap ' + (tableProfitTotal >= 0 ? 'text-emerald-800' : 'text-rose-700')}>
                      {(tableProfitTotal > 0 ? '+' : '') + fmtVndSpace(tableProfitTotal)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* KHỐI 3: CHỈNH SỬA NHANH TRỰC TIẾP TRÊN TỪNG SẢN PHẨM */}
        <div className="order-3 bg-white/95 backdrop-blur-sm rounded-2xl border border-emerald-200/90 p-4 sm:p-5 shadow-xs space-y-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              ✏️ Chỉnh sửa nhanh giá bán, giá vốn &amp; tồn kho
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#14532D] mt-0.5">
              Cập nhật trực tiếp từng sản phẩm Hạt Lành Tràng Xá
            </h3>
          </div>

          <div className="space-y-2.5">
            {products.map((item) => {
              const draft = quickDrafts[item.id] || {
                price: String(item.price || 0),
                costPrice: String(item.costPrice || 0),
                stock: String(item.stock || 0),
                rating: formatProductRatingStandalone(item.rating),
                soldCount: String(getProductSoldCountStandalone(item)),
              };
              const pNum = Math.max(0, Number(String(draft.price || '').replace(/[^\\d]/g, '')) || 0);
              const cNum = Math.max(0, Number(String(draft.costPrice || '').replace(/[^\\d]/g, '')) || 0);
              const sNum = Math.max(0, Math.round(Number(String(draft.stock || '').replace(/[^\\d]/g, '')) || 0));
              const rNum = normalizeProductRatingStandalone(draft.rating);
              const soldNum = Math.max(0, Math.round(Number(String(draft.soldCount || '').replace(/[^\\d]/g, '')) || 0));
              const unitProfit = pNum - cNum;
              const isDirty =
                pNum !== Math.max(0, Number(item.price) || 0) ||
                cNum !== Math.max(0, Number(item.costPrice) || 0) ||
                sNum !== Math.max(0, Math.round(Number(item.stock) || 0)) ||
                rNum !== normalizeProductRatingStandalone(item.rating) ||
                soldNum !== getProductSoldCountStandalone(item);
              const isSavingThis = savingQuickProductId === item.id;
              const isSavedThis = savedQuickProductId === item.id;

              return (
                <div
                  key={item.id}
                  id={idPrefix + '-quick-prod-' + item.id}
                  className={'rounded-xl border p-3 transition-colors ' + (isDirty ? 'border-emerald-400 bg-emerald-50/40' : 'border-stone-200 bg-stone-50/50')}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end">
                    <div className="lg:col-span-3 min-w-0">
                      <div className="font-bold text-sm text-stone-900 truncate">{item.name}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                        <span>{item.packaging || '500g'}</span>
                        <span>·</span>
                        <span className={'font-mono font-semibold ' + (unitProfit >= 0 ? 'text-emerald-700' : 'text-rose-700')}>
                          Lãi/ĐV: {(unitProfit > 0 ? '+' : '') + fmtVndSpace(unitProfit)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 lg:col-span-7">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Giá bán (VNĐ)</label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={draft.price}
                          onChange={(e) =>
                            setQuickDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, price: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-xs sm:text-sm font-bold text-emerald-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Giá vốn / ĐV</label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={draft.costPrice}
                          onChange={(e) =>
                            setQuickDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, costPrice: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-xs sm:text-sm font-semibold text-amber-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tồn kho</label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={draft.stock}
                          onChange={(e) =>
                            setQuickDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, stock: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-xs sm:text-sm font-bold text-stone-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-800 mb-1">★ Sao (1–5)</label>
                        <input
                          type="number"
                          min={1}
                          max={5}
                          step={0.1}
                          value={draft.rating}
                          onChange={(e) =>
                            setQuickDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, rating: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50/40 font-mono text-xs sm:text-sm font-bold text-amber-700"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[11px] font-semibold text-emerald-800 mb-1">Đã bán</label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={draft.soldCount}
                          onChange={(e) =>
                            setQuickDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, soldCount: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50/40 font-mono text-xs sm:text-sm font-bold text-emerald-900"
                        />
                      </div>
                    </div>

                    <div className="lg:col-span-2">
                      <button
                        type="button"
                        onClick={() => handleQuickSaveProduct(item.id)}
                        disabled={isSavingThis}
                        className={'w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ' + (isSavedThis ? 'bg-teal-600 text-white' : isDirty ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300')}
                      >
                        {isSavingThis ? 'Đang lưu...' : isSavedThis ? '✓ Đã lưu' : '💾 Lưu thay đổi'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  if (isTracePageRoute) {
    const traceParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams('');
    const traceCodeParam = String(traceParams.get('code') || traceParams.get('qr') || traceParams.get('lot') || traceParams.get('batch') || '').trim();
    const traceLotParam = String(traceParams.get('lot') || traceParams.get('batch') || '').trim();
    const targetCode = traceCodeParam.toLowerCase();
    const targetLot = traceLotParam.toLowerCase();
    const traceProd =
      liveTraceProducts.find(
        (item) =>
          (targetCode && (String(item.code || '').toLowerCase() === targetCode || String(item.batchCode || '').toLowerCase() === targetCode || String(item.id || '').toLowerCase() === targetCode)) ||
          (targetLot && String(item.batchCode || '').toLowerCase() === targetLot)
      ) ||
      selectedTraceProduct ||
      liveTraceProducts[0] ||
      SAMPLE_TRACE_PRODUCTS[0];
    const displayLot = traceLotParam || traceProd.batchCode || '';
    const resolvedTracePrice =
      isMuoiVungTargetStandalone(traceProd) && (Number(traceProd.price) === 95000 || Number(traceProd.price) <= 0)
        ? MUOI_VUNG_PRICE_STANDALONE
        : Number(traceProd.price);
    const displayPrice =
      resolvedTracePrice > 0
        ? resolvedTracePrice.toLocaleString('vi-VN') + 'đ' + (traceProd.weight ? ' / ' + traceProd.weight : '')
        : traceProd.weight || 'Liên hệ';

    return (
      <main className="min-h-screen bg-[#122618] text-stone-100 p-4 flex justify-center items-start sm:items-center font-sans">
        <div className="w-full max-w-md bg-[#1a3322] border border-white/10 rounded-2xl overflow-hidden shadow-2xl h-fit my-2">
          {traceProd.image ? (
            <img
              src={traceProd.image}
              alt={traceProd.name}
              className="w-full h-56 object-cover bg-black/20"
            />
          ) : (
            <div className="w-full h-44 bg-gradient-to-br from-emerald-900 to-[#122618] flex flex-col items-center justify-center px-6 text-center border-b border-white/10">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-300">Hạt Lành Tràng Xá</span>
              <p className="mt-1 text-base font-bold text-white">{traceProd.name}</p>
            </div>
          )}

          <div className="p-5 space-y-3">
            <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/25">
              Xác thực truy xuất nguồn gốc
            </span>

            <h1 className="text-xl font-bold text-white leading-snug">{traceProd.name}</h1>

            <div className="text-sm text-stone-300 space-y-1">
              <p>
                <strong className="text-white">Mã SP:</strong> {traceProd.code} •{' '}
                <strong className="text-white">Lô:</strong> {displayLot}
              </p>
              <p>
                <strong className="text-white">Giá bán:</strong>{' '}
                <span className="text-amber-400 font-semibold">{displayPrice}</span> •{' '}
                <strong className="text-white">HSD:</strong>{' '}
                {isSuaHatTargetStandalone(traceProd)
                  ? SUA_HAT_HSD_TEXT_STANDALONE
                  : isKeoLacTargetStandalone(traceProd)
                    ? KEO_LAC_HSD_TEXT_STANDALONE
                    : isMuoiVungTargetStandalone(traceProd)
                      ? MUOI_VUNG_HSD_TEXT_STANDALONE
                      : traceProd.expiryDate}
              </p>
              {(traceProd.mfgDate || isKeoLacTargetStandalone(traceProd) || isMuoiVungTargetStandalone(traceProd)) && (
                <p className="text-xs text-stone-400">
                  Ngày sản xuất / rang:{' '}
                  {isMuoiVungTargetStandalone(traceProd)
                    ? MUOI_VUNG_MFG_VN_STANDALONE
                    : isKeoLacTargetStandalone(traceProd)
                      ? KEO_LAC_MFG_VN_STANDALONE
                      : traceProd.mfgDate}
                </p>
              )}
            </div>

            <hr className="border-white/10" />

            <div className="text-sm text-stone-200 space-y-2 leading-relaxed">
              <p><strong className="text-white">Nguồn gốc:</strong> {traceProd.origin}</p>
              <p>
                <strong className="text-white">Thành phần:</strong>{' '}
                {isMuoiVungTargetStandalone(traceProd)
                  ? MUOI_VUNG_INGREDIENTS_STANDALONE
                  : isKeoLacTargetStandalone(traceProd)
                    ? KEO_LAC_INGREDIENTS_STANDALONE
                    : isSuaHatTargetStandalone(traceProd)
                      ? cleanNutMilkTextStandalone(traceProd.ingredients)
                      : traceProd.ingredients}
              </p>
              <p><strong className="text-white">Cách dùng:</strong> {traceProd.usage}</p>
              <p>
                <strong className="text-white">Đơn vị sản xuất:</strong> Hạt Lành Tràng Xá – Gieo Giá Trị Vàng ({traceProd.productionAddress || DEFAULT_PRODUCTION_ADDRESS_TRACE})
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  try { window.history.pushState({}, '', '/'); } catch (e) {}
                  setIsTracePageRoute(false);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition cursor-pointer"
              >
                ← Xem toàn bộ gian hàng Hạt Lành Tràng Xá
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div id="dau-trang" className="relative min-h-screen text-[#14532D] font-sans overflow-x-clip">
      {/* Lớp ảnh nền phong cảnh sống động nhẹ nhàng toàn trang */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-50 hl-bg-drift"
          style={
            BAKED.pageBackgroundImage
              ? { backgroundImage: 'url("' + BAKED.pageBackgroundImage + '")' }
              : undefined
          }
        />
        {BAKED.pageBackgroundImage && (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-45 hl-bg-farmers-sway"
              style={{
                backgroundImage: 'url("' + BAKED.pageBackgroundImage + '")',
                WebkitMaskImage:
                  'radial-gradient(ellipse 28% 24% at 75% 49%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse 28% 24% at 75% 49%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
              }}
            />
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-45 hl-bg-terrace-breeze"
              style={{
                backgroundImage: 'url("' + BAKED.pageBackgroundImage + '")',
                WebkitMaskImage:
                  'radial-gradient(ellipse 32% 24% at 28% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse 32% 24% at 28% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
              }}
            />
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 hl-bg-foliage-sway"
              style={{
                backgroundImage: 'url("' + BAKED.pageBackgroundImage + '")',
                WebkitMaskImage:
                  'radial-gradient(ellipse 46% 24% at 80% 82%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 58%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse 46% 24% at 80% 82%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 58%, transparent 100%)',
              }}
            />
          </>
        )}
        <div
          className="absolute -top-24 -left-24 w-[65vw] h-[55vh] rounded-full hl-bg-sunray"
          style={{
            background:
              'radial-gradient(circle at 25% 25%, rgba(254, 249, 195, 0.55) 0%, rgba(253, 230, 138, 0.22) 40%, transparent 72%)',
          }}
        />
        <div
          className="absolute top-[4%] -left-[12%] w-[62vw] h-[22vh] rounded-full blur-2xl hl-bg-cloud-1"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255,255,255,0.52) 0%, rgba(236,253,245,0.2) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute top-[11%] right-[-10%] w-[58vw] h-[20vh] rounded-full blur-2xl hl-bg-cloud-2"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255,253,247,0.46) 0%, rgba(220,252,231,0.18) 55%, transparent 78%)',
          }}
        />
        <svg className="absolute top-[13%] left-0 w-7 h-4 text-[#1E3A24]/45 hl-bg-bird-1" viewBox="0 0 36 16" fill="none">
          <path className="hl-bg-wing" d="M2 11 C7 3, 13 3, 18 9 C23 3, 29 3, 34 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <svg className="absolute top-[17%] left-0 w-5 h-3 text-[#1E3A24]/35 hl-bg-bird-2" viewBox="0 0 36 16" fill="none">
          <path className="hl-bg-wing" d="M2 11 C7 3, 13 3, 18 9 C23 3, 29 3, 34 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animationDelay: '0.35s' }} />
        </svg>
        <svg className="absolute top-[9%] left-0 w-6 h-3.5 text-[#1E3A24]/30 hl-bg-bird-3" viewBox="0 0 36 16" fill="none">
          <path className="hl-bg-wing" d="M2 11 C7 3, 13 3, 18 9 C23 3, 29 3, 34 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animationDelay: '0.65s' }} />
        </svg>
        {[
          { left: '14%', top: '42%', size: 7, color: 'rgba(250, 204, 21, 0.55)', delay: '0s', dur: '13s', leaf: false },
          { left: '29%', top: '58%', size: 9, color: 'rgba(34, 197, 94, 0.42)', delay: '2.5s', dur: '15s', leaf: true },
          { left: '54%', top: '46%', size: 6, color: 'rgba(253, 224, 71, 0.52)', delay: '5s', dur: '14s', leaf: false },
          { left: '72%', top: '52%', size: 9, color: 'rgba(22, 163, 74, 0.42)', delay: '1.5s', dur: '16s', leaf: true },
          { left: '84%', top: '40%', size: 7, color: 'rgba(250, 204, 21, 0.48)', delay: '6.5s', dur: '12.5s', leaf: false },
          { left: '42%', top: '70%', size: 8, color: 'rgba(74, 222, 128, 0.4)', delay: '4s', dur: '15.5s', leaf: true },
        ].map((mote, idx) => (
          <span
            key={idx}
            className="absolute hl-bg-mote"
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size + 'px',
              height: (mote.leaf ? Math.round(mote.size * 0.62) : mote.size) + 'px',
              borderRadius: mote.leaf ? '70% 10% 70% 10%' : '9999px',
              backgroundColor: mote.color,
              boxShadow: mote.leaf ? 'none' : '0 0 8px rgba(254, 240, 138, 0.65)',
              animationDelay: mote.delay,
              animationDuration: mote.dur,
            }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-lime-50/30 via-white/25 to-emerald-50/35" />
      </div>

      <div className="relative z-10 pb-24 md:pb-0">
      {/* KHỐI STICKY: MOBILE COMPACT BAR (< 768px) + DESKTOP HEADER (>= 768px) */}
      <div className="sticky top-0 z-40">
        {/* DESKTOP ADMIN BAR & HEADER (>= 768px) — PRESERVED */}
        <div className="hidden md:block">
        {isAdmin && (
          <div className="bg-[#14532D] text-white border-b-2 border-[#D4A853] px-3 sm:px-6 py-2.5 shadow-md">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                <span className="px-2.5 py-0.5 rounded-full bg-[#FEF08A] text-[#14532D] text-[11px] font-black uppercase">
                  CHẾ ĐỘ QUẢN TRỊ (ADMIN)
                </span>
                <span className="hidden md:inline text-emerald-100 text-xs">
                  Mọi thay đổi tự động lưu vĩnh viễn lên Supabase &amp; đồng bộ Realtime toàn quốc.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrdersModalOpen(true)}
                  className="relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-400 text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  {pendingOrdersCount > 0 && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-85" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                    </span>
                  )}
                  <span>📦 Quản lý Đơn hàng ({pendingOrdersCount})</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Icon name="LogOut" className="w-3.5 h-3.5" />
                  <span>Thoát</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HEADER ĐIỀU HƯỚNG ĐẦY ĐỦ 10 MỤC + NÚT XUẤT FILE HTML */}
        <header className="bg-[#F0FDF4]/95 backdrop-blur-md border-b border-emerald-300/80 shadow-sm">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => scrollTo('dau-trang')}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden bg-white p-[2.5px] flex items-center justify-center border border-amber-400/90 shadow-xs shrink-0">
                {brandLogo ? <img src={brandLogo} alt="Logo Hạt Lành Tràng Xá" className="w-full h-full object-contain block" /> : 'HL'}
              </span>
              <span>
                <span className="block font-display text-sm sm:text-base font-bold text-[#14532D] leading-tight">
                  HẠT LÀNH TRÀNG XÁ
                </span>
                <span className="block text-[10px] font-bold uppercase text-[#16A34A]">
                  GIEO GIÁ TRỊ VÀNG · SĐT: {phoneDisplay}
                </span>
              </span>
            </button>

            <nav className="hidden xl:flex items-center gap-0.5">
              {NAV_ITEMS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                  className="px-2 py-1.5 rounded-lg text-[11.5px] font-bold text-[#14532D] hover:bg-emerald-200/70 cursor-pointer whitespace-nowrap"
                >
                  {label}
                </button>
              ))}
            </nav>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => { setOrderLookupOpen(true); if (lookupQuery.trim()) { setLookupSearched(true); fetchOrders(false); } }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-extrabold bg-white hover:bg-[#DCFCE7] text-[#14532D] border border-emerald-400 cursor-pointer whitespace-nowrap"
                title="Tra cứu hành trình đơn hàng & mã vận đơn Viettel Post"
              >
                <span>🔍 Tra cứu đơn</span>
              </button>
              <button
                type="button"
                onClick={() => { setConfirmedOrderSlip(null); setOrderFormError(''); setShowAddMoreInCheckout(cart.length === 0); setCartOpen(true); }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#22C55E] hover:bg-[#16A34A] text-white cursor-pointer whitespace-nowrap"
              >
                <Icon name="ShoppingBag" className="w-3.5 h-3.5" />
                <span>Đặt nhanh{cartCount > 0 ? ' (' + cartCount + ')' : ''}</span>
              </button>
              {/* Chỉ hiển thị nút Tải HTML và Supabase khi là Admin hoặc có ?edit=1 */}
              {(isAdmin || new URLSearchParams(window.location.search).get('edit') === '1') && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSupabaseModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs sm:text-sm font-medium hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
                    title="Cấu hình Supabase"
                  >
                    <span>⚡ Supabase</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadLatestHtml}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs sm:text-sm font-medium hover:bg-amber-700 cursor-pointer whitespace-nowrap"
                    title="Tải file HTML"
                  >
                    <span>📥 Tải HTML</span>
                  </button>
                </div>
              )}
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="px-3 py-2 rounded-lg text-xs font-bold bg-white text-[#14532D] border border-emerald-400 hover:bg-[#DCFCE7] cursor-pointer whitespace-nowrap"
                >
                  Đăng nhập Admin
                </button>
              )}
            </div>
          </div>

        </header>
        </div>

        {/* THANH TAB VUỐT NGANG DỰ ÁN HẠT LÀNH TRÀNG XÁ (ẨN TRÊN ĐIỆN THOẠI) */}
        <div className="hidden md:block sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-100">
          <div className="max-w-7xl mx-auto flex flex-nowrap items-center md:justify-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar px-3 py-2.5 snap-x">
            {PROJECT_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectProjectTab(tab.id)}
                  className={
                    'snap-start shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer ' +
                    (isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-emerald-50 active:scale-95')
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-0 md:pt-4 pb-14 space-y-5 sm:space-y-10">
        {/* SECTION 1: BANNER 6D ĐỒI NÚI HẠT LÀNH TRÀNG XÁ — LUÔN GIỮ CỐ ĐỊNH TRÊN ĐẦU */}
        <section
          aria-label="Trang bìa đồi núi Hạt Lành Tràng Xá"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
            setParallax({ x: nx, y: ny });
          }}
          onMouseLeave={() => setParallax({ x: 0, y: 0 })}
          className="flex relative overflow-hidden -mx-3 sm:mx-0 rounded-b-[22px] sm:rounded-[28px] border-b-2 sm:border-2 border-[#16A34A]/60 shadow-lg sm:shadow-xl flex-col justify-between gap-1 sm:gap-2.5 px-3 pt-2 pb-2 sm:p-5 md:p-6 select-none"
          style={{ background: 'linear-gradient(180deg, #86EFAC 0%, #4ADE80 34%, #22C55E 68%, #15803D 100%)' }}
        >
          {/* NỀN ĐỒI NÚI ĐA TẦNG 6D + HẠT MỜ ĐÁNG YÊU */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div
              style={{ transform: 'translate3d(' + (parallax.x * -6) + 'px,' + (parallax.y * -4) + 'px,0)' }}
              className="absolute -top-16 right-8 w-64 h-64 rounded-full bg-emerald-200/45 blur-2xl transition-transform duration-200"
            />
            <svg
              viewBox="0 0 1440 520"
              preserveAspectRatio="none"
              style={{ transform: 'translate3d(' + (parallax.x * -10) + 'px,' + (parallax.y * -6) + 'px,0)' }}
              className="absolute inset-x-0 bottom-10 w-full h-[76%] transition-transform duration-200"
            >
              <path d="M0,250 Q210,110 430,220 T880,185 T1220,145 L1440,210 L1440,520 L0,520 Z" fill="#16A34A" opacity="0.45" />
            </svg>
            <svg
              viewBox="0 0 1440 520"
              preserveAspectRatio="none"
              style={{ transform: 'translate3d(' + (parallax.x * -16) + 'px,' + (parallax.y * -10) + 'px,0)' }}
              className="absolute inset-x-0 bottom-4 w-full h-[64%] transition-transform duration-200"
            >
              <path d="M0,290 Q280,165 560,275 T1120,210 Q1290,180 1440,250 L1440,520 L0,520 Z" fill="#15803D" opacity="0.65" />
            </svg>
            <svg
              viewBox="0 0 1440 520"
              preserveAspectRatio="none"
              style={{ transform: 'translate3d(' + (parallax.x * -24) + 'px,' + (parallax.y * -14) + 'px,0)' }}
              className="absolute inset-x-0 bottom-0 w-full h-[52%] transition-transform duration-200"
            >
              <defs>
                <linearGradient id="hill6DGradStandalone" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#15803D" />
                  <stop offset="55%" stopColor="#166534" />
                  <stop offset="100%" stopColor="#14532D" />
                </linearGradient>
              </defs>
              <path d="M0,260 C240,180 420,310 720,220 C1010,135 1230,255 1440,195 L1440,520 L0,520 Z" fill="url(#hill6DGradStandalone)" />
              <path d="M0,315 C260,245 470,355 760,275 C1030,200 1250,295 1440,255" fill="none" stroke="#86EFAC" strokeWidth="3" opacity="0.6" />
              <path d="M0,375 C310,320 520,415 840,340 C1100,280 1280,350 1440,325" fill="none" stroke="#BEF264" strokeWidth="2.5" opacity="0.45" />
            </svg>

            {/* Các loại hạt mờ mờ đáng yêu di chuyển nhẹ nhàng trên nền bìa */}
            <svg viewBox="0 0 48 48" className="hl-seed-float-1 absolute top-2 left-3 w-7 h-7 sm:w-9 sm:h-9 opacity-30">
              <ellipse cx="24" cy="25" rx="13" ry="15" fill="#F59E0B" />
              <ellipse cx="20" cy="20" rx="4" ry="6" fill="#FDE68A" opacity="0.65" />
              <circle cx="20" cy="25" r="1.7" fill="#78350F" />
              <circle cx="28" cy="25" r="1.7" fill="#78350F" />
              <path d="M21.5 29 Q24 31.5 26.5 29" fill="none" stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <svg viewBox="0 0 54 44" className="hl-seed-float-2 absolute top-3 right-3 sm:right-6 w-8 h-7 sm:w-10 sm:h-8 opacity-30">
              <path d="M16 10 C8 10 5 18 9 25 C6 31 11 38 19 36 C24 35 28 31 32 32 C39 34 47 29 45 20 C43 12 35 10 29 14 C25 16 21 10 16 10 Z" fill="#D97706" />
              <circle cx="20" cy="22" r="1.6" fill="#451A03" />
              <circle cx="27" cy="21" r="1.6" fill="#451A03" />
              <path d="M21 25.5 Q24 27.5 26.5 25" fill="none" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <svg viewBox="0 0 48 48" className="hl-seed-bob absolute bottom-3 left-4 sm:left-10 w-7 h-7 sm:w-9 sm:h-9 opacity-30">
              <path d="M24 14 C24 8 18 5 14 8 C16 12 20 14 24 14 Z" fill="#BBF7D0" />
              <path d="M24 14 C24 8 30 5 34 8 C32 12 28 14 24 14 Z" fill="#86EFAC" />
              <ellipse cx="24" cy="29" rx="12" ry="11" fill="#4ADE80" stroke="#166534" strokeWidth="1.5" />
              <circle cx="20" cy="28" r="1.5" fill="#14532D" />
              <circle cx="28" cy="28" r="1.5" fill="#14532D" />
              <path d="M21.5 32 Q24 34 26.5 32" fill="none" stroke="#14532D" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <svg viewBox="0 0 44 44" className="hl-seed-sway absolute bottom-4 right-5 sm:right-12 w-6 h-6 sm:w-8 sm:h-8 opacity-30">
              <path d="M22 6 C30 16 34 24 30 33 C26 39 18 39 14 33 C10 24 14 16 22 6 Z" fill="#FDE047" />
              <circle cx="19" cy="25" r="1.4" fill="#713F12" />
              <circle cx="25" cy="25" r="1.4" fill="#713F12" />
              <path d="M20 29 Q22 31 24 29" fill="none" stroke="#713F12" strokeWidth="1.4" strokeLinecap="round" />
            </svg>

            <div className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full bg-[#22C55E]/40 blur-xl" />
            <div className="absolute -bottom-10 right-6 w-44 h-44 rounded-full bg-[#4ADE80]/35 blur-xl" />
          </div>

          <div className="relative z-10 text-center space-y-1 sm:space-y-2 w-full">
            <div className="relative overflow-hidden w-full sm:w-auto inline-flex items-center justify-center px-3 sm:px-6 py-2 sm:py-3 rounded-2xl sm:rounded-[22px] bg-gradient-to-br from-[#DCFCE7]/95 via-[#EBFDF2]/95 to-[#BBF7D0]/95 backdrop-blur-md border-[1.5px] border-[#16A34A]/75 shadow-lg max-w-full">
              {/* Hạt mờ đáng yêu trôi nhẹ nhàng bên trong khung chữ */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <svg viewBox="0 0 54 44" className="hl-seed-float-1 absolute top-0.5 right-2 sm:right-3 w-7 h-6 sm:w-8 sm:h-7 opacity-[0.26]">
                  <path d="M16 10 C8 10 5 18 9 25 C6 31 11 38 19 36 C24 35 28 31 32 32 C39 34 47 29 45 20 C43 12 35 10 29 14 C25 16 21 10 16 10 Z" fill="#D97706" />
                  <circle cx="20" cy="22" r="1.7" fill="#451A03" />
                  <circle cx="27" cy="21" r="1.7" fill="#451A03" />
                  <circle cx="17.5" cy="24.5" r="1.6" fill="#FB7185" opacity="0.7" />
                  <circle cx="29.5" cy="23.5" r="1.6" fill="#FB7185" opacity="0.7" />
                  <path d="M21 25.5 Q24 27.5 26.5 25" fill="none" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <svg viewBox="0 0 48 48" className="hl-seed-float-2 absolute bottom-0.5 right-10 sm:right-14 w-6 h-6 sm:w-7 sm:h-7 opacity-[0.26]">
                  <path d="M24 14 C24 8 18 5 14 8 C16 12 20 14 24 14 Z" fill="#16A34A" />
                  <path d="M24 14 C24 8 30 5 34 8 C32 12 28 14 24 14 Z" fill="#22C55E" />
                  <ellipse cx="24" cy="29" rx="12" ry="11" fill="#4ADE80" />
                  <circle cx="20" cy="28" r="1.5" fill="#14532D" />
                  <circle cx="28" cy="28" r="1.5" fill="#14532D" />
                  <path d="M21.5 32 Q24 34 26.5 32" fill="none" stroke="#14532D" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <svg viewBox="0 0 44 44" className="hl-seed-bob absolute bottom-0.5 left-1.5 w-5 h-5 sm:w-6 sm:h-6 opacity-[0.26]">
                  <path d="M22 6 C30 16 34 24 30 33 C26 39 18 39 14 33 C10 24 14 16 22 6 Z" fill="#F59E0B" />
                  <circle cx="19" cy="25" r="1.4" fill="#78350F" />
                  <circle cx="25" cy="25" r="1.4" fill="#78350F" />
                  <path d="M20 29 Q22 31 24 29" fill="none" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <svg viewBox="0 0 44 44" className="hl-seed-sway absolute top-0.5 left-[54%] w-5 h-5 sm:w-6 sm:h-6 opacity-[0.22]">
                  <ellipse cx="22" cy="23" rx="13" ry="10.5" fill="#14532D" />
                  <ellipse cx="18" cy="19" rx="3.5" ry="2" fill="#86EFAC" opacity="0.55" />
                  <circle cx="18.5" cy="23" r="1.3" fill="#ECFDF5" />
                  <circle cx="25.5" cy="23" r="1.3" fill="#ECFDF5" />
                  <path d="M20 26.5 Q22 28.2 24 26.5" fill="none" stroke="#ECFDF5" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </div>

              <div className="relative z-10 flex items-center justify-center gap-2.5 sm:gap-4 max-w-full">
                <label className="group relative w-[48px] h-[48px] sm:w-[74px] sm:h-[74px] rounded-full overflow-hidden bg-white p-[3px] sm:p-[5px] border-2 border-[#F59E0B]/80 shadow-[0_4px_14px_rgba(20,83,45,0.22)] shrink-0 cursor-pointer flex items-center justify-center" title="Logo chính thức Hạt Lành Tràng Xá (bấm nếu muốn đổi ảnh)">
                  {brandLogo ? (
                    <img src={brandLogo} alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng" className="w-full h-full object-contain block" />
                  ) : (
                    <DefaultLogoSvg />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files && e.target.files[0];
                      if (!f) return;
                      const url = await compressFileToDataUrl(f, 512, 0.9);
                      setBrandLogo(url);
                      showToast('Đã cập nhật Logo Hạt Lành Tràng Xá!');
                    }}
                  />
                </label>
                <div className="flex flex-col items-start text-left min-w-0">
                  <h1 className="font-display text-[22px] sm:text-4xl md:text-5xl font-black tracking-tight text-[#14532D] leading-tight sm:leading-none sm:whitespace-nowrap" style={{ textShadow: '0 2px 0 rgba(22, 163, 74, 0.2)' }}>
                    Hạt Lành Tràng Xá
                  </h1>
                  <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs md:text-sm font-bold tracking-normal sm:tracking-wide text-[#166534] leading-snug">
                    <span className="block sm:inline">Trường THCS Tràng Xá – Phân hiệu Đông Bo</span>
                    <span className="hidden sm:inline text-[#D97706] mx-1.5">•</span>
                    <span className="block sm:inline text-[#B45309] whitespace-nowrap">Dự án khởi nghiệp 2026</span>
                  </p>
                </div>
              </div>
            </div>
            <div className="w-full flex justify-center">
              <p className="inline-block text-[11px] sm:text-xs font-extrabold tracking-wide sm:tracking-widest uppercase text-[#ECFDF5] bg-[#14532D]/85 px-3.5 sm:px-4 py-1.5 sm:py-1 rounded-2xl sm:rounded-full border border-[#86EFAC]/55 leading-snug text-center shadow-sm">
                <span className="block sm:inline">TỪ HẠT TRÀNG XÁ – GIEO GIÁ TRỊ VÀNG</span>
                <span className="hidden sm:inline mx-1.5">•</span>
                <span className="block sm:inline whitespace-nowrap">SĐT: {phoneDisplay}</span>
              </p>
            </div>
          </div>

          <div className={(mobileTab === 'home' ? 'flex ' : 'hidden ') + 'md:flex justify-start relative z-10 w-full pt-0.5'}>
            <button
              type="button"
              onClick={() => {
                setOrderLookupOpen(true);
                setLookupSearched(true);
                fetchOrders(false);
              }}
              className="w-auto inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#14532D] font-extrabold text-xs px-3 sm:px-3.5 py-1.5 rounded-full shadow-sm border border-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon name="Package" className="w-3.5 h-3.5" />
              <span>Tra cứu đơn hàng</span>
              <Icon name="ArrowRight" className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* THANH CHUYỂN NHANH TRONG TAB 3: KHÁM PHÁ (CHỈ HIỆN TRÊN MOBILE) */}
        <div className={(mobileTab === 'explore' && mobileExploreSubTab !== 'map' ? 'block ' : 'hidden ') + 'md:hidden'}>
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-2.5 border border-emerald-200 shadow-xs space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A] px-1">
              Khám phá tương tác
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x">
              {[
                ['passport', 'Hộ chiếu QR', 'qr-passport'],
                ['story', 'Hạt Story', 'hat-story'],
              ].map(([subId, label, tabKey]) => {
                const isActive = mobileExploreSubTab === subId;
                return (
                  <button
                    key={subId}
                    type="button"
                    onClick={() => { setMobileExploreSubTab(subId); setActiveTab(tabKey); }}
                    className={
                      'snap-start shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-bold transition-all cursor-pointer whitespace-nowrap ' +
                      (isActive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-emerald-50 active:scale-95')
                    }
                  >
                    {subId === 'passport' ? (
                      <svg viewBox="0 0 20 20" className="w-[17px] h-[17px] shrink-0" aria-hidden="true">
                        <rect
                          x="1"
                          y="1"
                          width="18"
                          height="18"
                          rx="3.5"
                          fill="#FFFFFF"
                          stroke={isActive ? 'none' : '#A7F3D0'}
                          strokeWidth="1"
                        />
                        <rect x="3.5" y="3.5" width="5" height="5" rx="0.8" fill="none" stroke="#065F46" strokeWidth="1.3" />
                        <rect x="5.2" y="5.2" width="1.6" height="1.6" fill="#065F46" />
                        <rect x="11.5" y="3.5" width="5" height="5" rx="0.8" fill="none" stroke="#065F46" strokeWidth="1.3" />
                        <rect x="13.2" y="5.2" width="1.6" height="1.6" fill="#065F46" />
                        <rect x="3.5" y="11.5" width="5" height="5" rx="0.8" fill="none" stroke="#065F46" strokeWidth="1.3" />
                        <rect x="5.2" y="13.2" width="1.6" height="1.6" fill="#065F46" />
                        <rect x="11" y="11" width="1.8" height="1.8" fill="#065F46" />
                        <rect x="14.5" y="11" width="2.2" height="1.8" fill="#065F46" />
                        <rect x="12.8" y="13" width="1.8" height="1.8" fill="#065F46" />
                        <rect x="11" y="15" width="2.2" height="1.8" fill="#065F46" />
                        <rect x="14.8" y="14.8" width="2" height="2" fill="#065F46" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
                        {isActive && <circle cx="10" cy="10" r="9.2" fill="#FFFFFF" fillOpacity="0.92" />}
                        <circle cx="10" cy="10.2" r="7.4" fill="#8B4513" stroke="#5C2808" strokeWidth="0.9" />
                        <path d="M4.2 13.8 A7.4 7.4 0 0 0 16.8 7.5 A7.2 7.2 0 0 1 4.2 13.8 Z" fill="#5C2808" opacity="0.55" />
                        <ellipse cx="7.4" cy="7.1" rx="2.5" ry="1.4" transform="rotate(-32 7.4 7.1)" fill="#D28E54" opacity="0.72" />
                        <circle cx="6.5" cy="6.4" r="0.75" fill="#FDE68A" opacity="0.7" />
                        <path
                          d="M12.2 6.8 C14.4 8.2 15.1 11.4 13.4 14.3 C12.4 13.4 12.1 10.6 12.2 6.8 Z"
                          fill="#FEF3C7"
                          stroke="#5C2808"
                          strokeWidth="0.75"
                          strokeLinejoin="round"
                        />
                        <circle cx="10.2" cy="3.5" r="1.05" fill="#5C2808" />
                      </svg>
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* THANH CHUYỂN NHANH TRONG TAB 4: HÀNH TRÌNH (CHỈ HIỆN TRÊN MOBILE) */}
        <div className={(mobileTab === 'journey' ? 'block ' : 'hidden ') + 'md:hidden'}>
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-2.5 border border-emerald-200 shadow-xs space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A] px-1">
              Hành trình &amp; Minh chứng
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                ['evidence', 'Minh chứng'],
                ['videos', 'Hạt Video'],
                ['steps', 'Hành trình 8 bước'],
                ['members', 'Người gieo hạt'],
              ].map(([subId, label]) => (
                <button
                  key={subId}
                  type="button"
                  onClick={() => setMobileJourneySubTab(subId)}
                  className={
                    'px-2.5 py-2 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ' +
                    (mobileJourneySubTab === subId
                      ? 'bg-[#16A34A] text-white shadow-xs'
                      : 'bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]')
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KHỐI TÀI CHÍNH ADMIN + LIÊN HỆ NHANH TRONG TAB 5: ĐƠN & LH (CHỈ HIỆN TRÊN MOBILE) */}
        <div className={(mobileTab === 'account' ? 'block ' : 'hidden ') + 'md:hidden space-y-4'}>
          {isAdmin && renderAdminFinanceDashboard('hltx-mobile-account')}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 border border-emerald-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#16A34A]">
                  Kết nối trực tiếp Hạt Lành Tràng Xá
                </p>
                <a href={'tel:' + phoneDisplay} className="font-mono text-lg font-black text-[#14532D]">
                  {phoneDisplay}
                </a>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={'tel:' + phoneDisplay}
                  className="px-3 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold shadow-xs"
                >
                  Gọi ngay
                </a>
                <a
                  href="https://www.facebook.com/share/1R2xTq4BQM/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Facebook Hạt Lành Tràng Xá"
                  aria-label="Facebook Hạt Lành Tràng Xá"
                  className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                </a>
                <a
                  href={'https://zalo.me/' + String(phoneDisplay || '0817822301').replace(/[^0-9]/g, '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={'Chat Zalo: ' + phoneDisplay}
                  aria-label={'Chat Zalo: ' + phoneDisplay}
                  className="w-9 h-9 rounded-full bg-[#0068FF] text-white flex items-center justify-center shadow-xs font-bold text-[11px] tracking-tighter"
                >
                  Zalo
                </a>
              </div>
            </div>

            {isAdmin && (
              <div className="pt-2.5 border-t border-emerald-100 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrdersModalOpen(true)}
                  className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14532D] text-white text-xs font-extrabold cursor-pointer"
                >
                  📦 Quản lý Đơn ({pendingOrdersCount})
                </button>
                <button
                  type="button"
                  onClick={() => setSupabaseModalOpen(true)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  ⚡ Supabase
                </button>
                <button
                  type="button"
                  onClick={handleDownloadLatestHtml}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer"
                >
                  📥 HTML
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Thoát
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 4: GIAN HÀNG SẢN PHẨM */}
        <section id="gian-hang" className={(mobileTab === 'home' || mobileTab === 'products' ? 'block ' : 'hidden ') + 'md:block space-y-6 scroll-mt-32'}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="hidden md:block">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A]">
                Gian hàng nông sản sạch · Quy cách 500g
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14532D] mt-1">
                Gian Hàng Hạt Lành Tràng Xá
              </h2>
              <p className="text-sm text-[#15803D] mt-0.5">
                Đặt hàng trực tiếp trên web hoặc gọi SĐT liên hệ{' '}
                <a href={'tel:' + phoneDisplay} className="font-mono font-extrabold text-[#14532D] hover:underline">
                  {phoneDisplay}
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-nowrap items-center gap-1 p-1 bg-white/90 backdrop-blur-sm rounded-xl border border-emerald-300/80 overflow-x-auto whitespace-nowrap no-scrollbar max-w-full">
                {['all', 'muoi-vung', 'keo-lac', 'bot-ngu-coc', 'sua-hat', 'combo'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCatFilter(c)}
                    className={'px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ' + (catFilter === c ? 'bg-[#16A34A] text-white' : 'text-[#14532D] hover:bg-[#DCFCE7]')}
                  >
                    {CATEGORY_LABELS[c]}
                  </button>
                ))}
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setEditProductModal({
                      isNew: true,
                      id: 'sp-' + Date.now(),
                      sku: 'HL-' + String(Date.now()).slice(-4),
                      name: 'Sữa Hạt Lạc Đỏ & Đậu Quê (Chai 500ml)',
                      category: 'sua-hat',
                      packaging: 'Chai 500ml',
                      ingredients: 'Lạc đỏ Tràng Xá, đậu nành, hạt sen, vừng vàng, đường phèn tự nhiên.',
                      description: 'Sữa hạt nấu thủ công từ hạt quê sạch Tràng Xá, thơm béo tự nhiên, không chất bảo quản.',
                      usageGuide: SUA_HAT_USAGE_TEXT_STANDALONE,
                      price: 45000,
                      costPrice: 22000,
                      stock: 20,
                      rating: 5.0,
                      soldCount: 0,
                      sold_count: 0,
                      inStock: true,
                      isActive: true,
                      imageUrl: (products[0] && products[0].imageUrl) || '',
                      latestBatchCode: 'TX-SH-051226',
                      latestRoastDate: new Date().toISOString().slice(0, 10),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                >
                  <Icon name="Plus" className="w-3.5 h-3.5" />
                  <span>Thêm sản phẩm</span>
                </button>
              )}
            </div>
          </div>

          {/* KHỐI QUẢN TRỊ VỐN, THỐNG KÊ BÁN RA - VỐN - LÃI & SỬA NHANH GIÁ SẢN PHẨM (ADMIN / ?edit=1) */}
          {isAdmin && renderAdminFinanceDashboard('hltx-standalone')}

          {/* Khu vực lướt ngang các sản phẩm Hạt Lành Tràng Xá (Mobile < 768px) */}
          <div className="md:hidden py-2 -mx-3 sm:-mx-6">
            <div className="flex items-center justify-between px-4 sm:px-6 mb-2">
              <h3 className="text-base font-bold text-emerald-900">
                Đặc sản Hạt Lành Tràng Xá
              </h3>
              <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                Vuốt sang ngang ({visibleProducts.length}) →
              </span>
            </div>

            {visibleProducts.length === 0 ? (
              <div className="mx-4 sm:mx-6 py-10 text-center rounded-2xl bg-white/90 border border-emerald-200 text-sm text-[#15803D]">
                Hiện chưa có sản phẩm nào phù hợp.
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-6 pb-3 snap-x snap-mandatory">
                {visibleProducts.map((p) => {
                  const isAvailable = Math.max(0, Number(p.stock) || 0) > 0 && p.inStock !== false;
                  const soldCount = getProductSoldCountStandalone(p);
                  const revSum = computeProductReviewSummaryStandalone(productReviews, p.id, p.rating);
                  return (
                    <article
                      key={p.id}
                      className="snap-center shrink-0 w-[260px] sm:w-[280px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* Ảnh sản phẩm */}
                        <div
                          onClick={() => setActiveProduct(p)}
                          className="relative h-40 w-full bg-amber-50 overflow-hidden cursor-pointer"
                        >
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-full h-full object-cover object-center"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-emerald-700 font-bold">
                              Hạt Lành Tràng Xá
                            </div>
                          )}
                          <span className="absolute top-2 right-2 bg-amber-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full shadow">
                            Đã bán {soldCount.toLocaleString('vi-VN')}
                          </span>
                        </div>

                        {/* Thông tin sản phẩm */}
                        <div className="p-3.5">
                          <h3
                            onClick={() => setActiveProduct(p)}
                            className="font-bold text-gray-800 text-[15px] leading-snug line-clamp-2 min-h-[42px] cursor-pointer hover:text-emerald-700"
                          >
                            {p.name}
                          </h3>

                          {/* Đánh giá 5 sao */}
                          <button
                            type="button"
                            onClick={() => setActiveProduct(p)}
                            className="flex items-center gap-1 mt-1.5 text-[13px] text-amber-500 cursor-pointer"
                            aria-label={'Đánh giá ' + revSum.averageRating.toFixed(1) + ' trên 5 sao'}
                          >
                            <span aria-hidden="true">★★★★★</span>
                            <span className="text-gray-500 text-xs tabular-nums">({revSum.averageRating.toFixed(1)})</span>
                          </button>

                          {/* Giá bán */}
                          <div className="mt-2 flex items-baseline justify-between gap-2">
                            <span className="text-[17px] font-extrabold text-emerald-700 font-mono tabular-nums">
                              {Number(p.price || 0).toLocaleString('vi-VN')}đ
                            </span>
                            <span className={'text-xs font-semibold ' + (isAvailable ? 'text-emerald-700' : 'text-amber-700')}>
                              {isAvailable ? ('Còn ' + Math.max(0, Math.round(Number(p.stock) || 0))) : 'Tạm hết'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Nút bấm đặt hàng lớn chuẩn Mobile */}
                      <div className="p-3 pt-0 space-y-1.5">
                        <button
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => handleQuickOrder(p)}
                          className={'w-full py-2.5 text-sm font-bold rounded-xl transition cursor-pointer ' + (isAvailable ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white' : 'bg-emerald-100 text-emerald-700 cursor-not-allowed')}
                        >
                          {isAvailable ? 'Đặt mua ngay' : 'Tạm hết mẻ'}
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setEditProductModal({ ...p, rating: normalizeProductRatingStandalone(p.rating), soldCount: getProductSoldCountStandalone(p), isNew: false })}
                            className="w-full py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold cursor-pointer"
                          >
                            Sửa SP (Admin)
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Xếp toàn bộ sản phẩm trên 1 hàng ngang trên máy tính (>= 768px) */}
          <div
            className="hidden md:grid gap-4 lg:gap-5 overflow-x-auto pb-2"
            style={{
              gridTemplateColumns: 'repeat(' + Math.max(visibleProducts.length, 4) + ', minmax(200px, 1fr))',
            }}
          >
            {visibleProducts.map((p) => (
              <article key={p.id} className="bg-white/90 backdrop-blur-sm rounded-2xl border border-emerald-300/80 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md hover:border-[#16A34A] transition-all">
                <div>
                  <div onClick={() => setActiveProduct(p)} className="aspect-[4/3] bg-[#F7F4EA] overflow-hidden cursor-pointer relative">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-emerald-700 font-bold">Hạt Lành Tràng Xá</div>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (p.id === 'sp-5') {
                            try {
                              const d = getDismissedDefaultProductsStandalone();
                              if (!d.includes('sp-5')) localStorage.setItem('hltx_dismissed_products_v1', JSON.stringify([...d, 'sp-5']));
                            } catch (err) {}
                          }
                          const next = products.filter((item) => item.id !== p.id);
                          setProducts(next);
                          if (supabaseClient) {
                            try { await supabaseClient.from('product_pricing').delete().eq('product_id', String(p.id)); } catch (err) {}
                          }
                          await persistSiteContentToCloud({ products: next }, true);
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-white/95 text-rose-700 shadow-sm cursor-pointer"
                        title="Xóa sản phẩm"
                      >
                        <Icon name="Trash2" className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#526355]">
                      <span className="truncate">{CATEGORY_LABELS[p.category] || p.category} · {p.packaging}</span>
                      {p.latestBatchCode && (
                        <button
                          type="button"
                          onClick={() => { setBatchCode(p.latestBatchCode); scrollTo('truy-xuat'); }}
                          className="inline-flex items-center gap-1 font-mono font-semibold text-[#2B5938] hover:text-[#D97706] shrink-0 cursor-pointer"
                        >
                          <Icon name="QrCode" className="w-3.5 h-3.5" />
                          <span>Passport</span>
                        </button>
                      )}
                    </div>
                    <h3 onClick={() => setActiveProduct(p)} className="font-display text-lg font-bold text-[#1E3A24] leading-snug cursor-pointer hover:text-[#16A34A]">
                      {p.name}
                    </h3>
                    <p className="text-xs text-[#4B5B4D] bg-[#F8FAF4] rounded-xl p-2.5 line-clamp-3">
                      <strong>Thành phần:</strong> {p.ingredients}
                    </p>
                    {p.latestBatchCode && (
                      <p className="text-[11px] text-[#526355] font-mono">
                        Mẻ <strong className="text-[#1E3A24]">{p.latestBatchCode}</strong> · {formatDateVN(p.latestRoastDate)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-4 pb-4 pt-3 border-t border-emerald-900/10 space-y-2.5">
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-lg font-extrabold text-[#16A34A]">{formatVND(p.price)}</span>
                      <span className={'text-xs font-semibold ' + (Math.max(0, Number(p.stock) || 0) > 0 && p.inStock !== false ? 'text-[#15803D]' : 'text-[#B45309]')}>
                        {Math.max(0, Number(p.stock) || 0) > 0 && p.inStock !== false ? ('Còn ' + Math.max(0, Math.round(Number(p.stock) || 0)) + ' phần') : 'Tạm hết mẻ'}
                      </span>
                    </div>
                    {(() => {
                      const revSum = computeProductReviewSummaryStandalone(productReviews, p.id, p.rating);
                      return (
                        <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs">
                          <button
                            type="button"
                            onClick={() => setActiveProduct(p)}
                            className="inline-flex items-center gap-0.5 text-[#F2A31B] hover:underline cursor-pointer"
                            aria-label={'Đánh giá ' + revSum.averageRating.toFixed(1) + ' trên 5 sao'}
                          >
                            <GoldStarIcon className="w-3.5 h-3.5" />
                            <span className="font-bold tabular-nums text-[#B45309]">{revSum.averageRating.toFixed(1)}</span>
                            {revSum.hasReviews && (
                              <span className="text-[11px] font-medium text-[#526355] ml-0.5">({revSum.totalReviews})</span>
                            )}
                          </button>
                          <span className="text-stone-300" aria-hidden="true">•</span>
                          <span className="text-[#526355] font-medium">
                            Đã bán <strong className="font-mono font-bold text-[#1E3A24]">{getProductSoldCountStandalone(p).toLocaleString('vi-VN')}</strong> {getProductUnitLabelStandalone(p.packaging)}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={Math.max(0, Number(p.stock) || 0) <= 0 || p.inStock === false}
                      onClick={() => handleQuickOrder(p)}
                      className={'flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors ' + (Math.max(0, Number(p.stock) || 0) > 0 && p.inStock !== false ? 'bg-[#16A34A] hover:bg-[#15803D] text-white cursor-pointer' : 'bg-[#DCFCE7] text-[#15803D] cursor-not-allowed')}
                    >
                      {Math.max(0, Number(p.stock) || 0) > 0 && p.inStock !== false ? 'Đặt mua ngay' : 'Tạm hết'}
                    </button>
                    <button type="button" onClick={() => setActiveProduct(p)} className="px-3 py-2.5 rounded-xl border border-emerald-300 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7] cursor-pointer">
                      Chi tiết
                    </button>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setEditProductModal({ ...p, rating: normalizeProductRatingStandalone(p.rating), soldCount: getProductSoldCountStandalone(p), isNew: false })}
                      className="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold cursor-pointer"
                    >
                      Sửa tên / Giá / Đánh giá / Ảnh (Admin)
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 3: MỘT CHẠM · NHIỀU CÂU CHUYỆN */}
        <section className={(mobileTab === 'home' ? 'block ' : 'hidden ') + 'md:block rounded-3xl bg-[#F0FDF4] border border-emerald-300/80 p-6 sm:p-10 space-y-8'}>
          <div className="space-y-2.5 max-w-4xl">
            <p className="text-[11px] sm:text-xs font-extrabold tracking-widest uppercase text-[#16A34A]">
              MỘT CHẠM · NHIỀU CÂU CHUYỆN
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#14532D] tracking-tight leading-tight">
              Mở một ô cửa, gặp một câu chuyện.
            </h2>
            <p className="text-sm sm:text-lg text-[#15803D] leading-relaxed">
              Khám phá sản phẩm, vùng nguyên liệu, con người, truy xuất và những giá trị xanh trong một hệ sinh thái số duy nhất.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {STORY_DOORS.map((door) => (
              <button
                key={door.badge}
                type="button"
                onClick={() => scrollTo(door.target)}
                className="group text-left bg-white/95 hover:bg-white rounded-2xl p-5 border border-emerald-300/80 hover:border-[#16A34A] transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                    <Icon name={door.icon} className="w-5 h-5" />
                  </span>
                  <span className="font-mono text-[10px] font-bold tracking-widest uppercase text-[#16A34A]">
                    {door.badge}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#14532D] flex items-center justify-between gap-2">
                    <span>{door.title}</span>
                    <Icon name="ArrowUpRight" className="w-4 h-4 text-[#16A34A]" />
                  </h3>
                  <p className="text-xs sm:text-sm text-[#1E2E20]/80 mt-1 leading-relaxed">{door.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION 4B: QUẢN LÝ TRẠNG THÁI (ADMIN) */}
        {isAdmin && (
        <section id="theo-doi-don-hang" className={(mobileTab === 'account' ? 'block ' : 'hidden ') + 'md:block space-y-6 scroll-mt-24'}>
          {(() => {
            const mapSt = (raw) => {
              const s = String(raw || '').toLowerCase().trim();
              if (s === 'đang giao hàng' || s === 'shipping') return 'shipping';
              if (s === 'đã hoàn thành' || s === 'đã giao / đã nhận' || s === 'delivered' || s === 'completed') return 'delivered';
              if (s === 'đã hủy' || s === 'cancelled') return 'cancelled';
              return 'pending';
            };
            const ST_CFG = {
              pending: { label: '⏳ Chờ xác nhận', rt: 'Chờ xác nhận', step: 1, msg: 'Hạt Lành Tràng Xá đã nhận đơn và đang chuẩn bị hàng thủ công cho bạn.', badge: 'bg-amber-100 text-amber-800 border-amber-300', active: 'bg-amber-500 text-white border-amber-500' },
              shipping: { label: '🚚 Đang giao hàng', rt: 'Đang giao hàng', step: 2, msg: 'Đơn hàng đã đóng gói xong và đang trên đường giao đến bạn!', badge: 'bg-blue-100 text-blue-800 border-blue-300', active: 'bg-blue-600 text-white border-blue-600' },
              delivered: { label: '✅ Đã giao / Đã nhận', rt: 'Đã hoàn thành', step: 3, msg: 'Giao hàng thành công! Cảm ơn bạn đã đồng hành cùng Hạt Lành Tràng Xá.', badge: 'bg-lime-100 text-lime-800 border-lime-300', active: 'bg-lime-600 text-white border-lime-600' },
              cancelled: { label: '❌ Đã hủy', rt: 'Đã hủy', step: 0, msg: 'Đơn hàng đã hủy. Vui lòng gọi ' + phoneDisplay + ' nếu bạn cần hỗ trợ thêm.', badge: 'bg-rose-100 text-rose-800 border-rose-300', active: 'bg-rose-600 text-white border-rose-600' },
            };
            const adminList = trackFilter === 'all' ? orders : orders.filter((o) => mapSt(o.status) === trackFilter);
            const summarize = (o) => Array.isArray(o.items) && o.items.length > 0 ? o.items.map((i) => i.name + ' × ' + i.qty).join(', ') : 'Sản phẩm Hạt Lành Tràng Xá';
            return (
              <div className="space-y-6">
                  <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-5 md:p-6 shadow-md border-2 border-lime-400">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div>
                        <h2 className="text-xl md:text-2xl font-extrabold text-lime-800">📦 Quản Lý &amp; Cập Nhật Giao Hàng (Admin)</h2>
                        <p className="text-xs text-gray-500">Bấm chọn trạng thái thực tế để đồng bộ ngay sang màn hình khách hàng</p>
                      </div>
                      <button type="button" onClick={() => fetchOrders(false)} className="px-4 py-2 bg-lime-600 hover:bg-lime-700 text-white text-sm font-bold rounded-xl cursor-pointer">
                        🔄 Làm mới ({orders.length})
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-5">
                      {[['all', 'Tất cả'], ['pending', '⏳ Chờ xác nhận'], ['shipping', '🚚 Đang giao hàng'], ['delivered', '✅ Đã giao / Đã nhận'], ['cancelled', '❌ Đã hủy']].map(([id, name]) => (
                        <button key={id} type="button" onClick={() => setTrackFilter(id)} className={'px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ' + (trackFilter === id ? 'bg-lime-700 text-white border-lime-700' : 'bg-lime-50 text-lime-800 border-lime-200')}>
                          {name}
                        </button>
                      ))}
                    </div>
                    {adminList.length === 0 ? (
                      <p className="text-sm text-gray-500 bg-gray-50 p-4 rounded-2xl text-center">Chưa có đơn hàng nào trong mục này.</p>
                    ) : (
                      <div className="space-y-4">
                        {adminList.map((o) => {
                          const stKey = mapSt(o.status);
                          const info = ST_CFG[stKey];
                          return (
                            <div key={o.id} className="p-4 rounded-2xl border border-lime-200 bg-gradient-to-r from-lime-50/50 to-amber-50/40 space-y-3">
                              <div className="flex flex-wrap justify-between items-start gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-extrabold text-lime-800 bg-white px-2 py-0.5 rounded-lg border border-lime-200">#{o.order_code}</span>
                                    <span className="font-extrabold text-gray-900">{o.customer_name}</span>
                                    <a href={'tel:' + o.customer_phone} className="text-sm font-bold text-lime-700 underline">📞 {o.customer_phone}</a>
                                  </div>
                                  <p className="text-xs text-gray-500">🕒 Đặt lúc: {new Date(o.created_at).toLocaleString('vi-VN')}</p>
                                  <p className="text-sm text-gray-700 mt-1">📍 {o.customer_address || 'Nhận tại quầy'}</p>
                                  {o.customer_note && <p className="text-xs text-amber-800 italic mt-0.5">📝 Ghi chú: {o.customer_note}</p>}
                                </div>
                                <span className={'px-3 py-1 rounded-full text-xs font-extrabold border ' + info.badge}>{info.label}</span>
                              </div>
                              <div className="bg-white p-3 rounded-xl border border-gray-100 flex flex-wrap justify-between items-center gap-2 text-sm">
                                <span className="font-medium text-gray-800">{summarize(o)}</span>
                                <span className="font-mono font-extrabold text-rose-600 text-base">{formatVND(o.total_amount)}</span>
                              </div>
                              <div className="bg-orange-50/90 border border-orange-200 rounded-xl p-3 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <a
                                      href={VTP_CREATE_URL}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => handlePushViettelPostStandalone(o)}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#DC2626] hover:from-[#C2410C] hover:to-[#B91C1C] text-white text-xs font-extrabold shadow-sm cursor-pointer"
                                    >
                                      📮 Đẩy đơn sang Viettel Post
                                    </a>
                                    <a
                                      href={'tel:' + VTP_HOTLINE}
                                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-orange-100 text-orange-800 border border-orange-300 text-xs font-bold"
                                    >
                                      📞 Tổng đài VTP: {VTP_HOTLINE}
                                    </a>
                                  </div>
                                  {o.tracking_code && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-300 text-orange-900 font-mono text-xs font-extrabold">
                                      🚚 {o.shipping_carrier || VTP_CARRIER}: {o.tracking_code}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                  <input
                                    type="text"
                                    value={trackingDrafts[o.id] != null ? trackingDrafts[o.id] : (o.tracking_code || '')}
                                    onChange={(e) => setTrackingDrafts((prev) => ({ ...prev, [o.id]: e.target.value }))}
                                    placeholder="Nhập Mã vận đơn Viettel Post (VD: VTP123456789)..."
                                    className="flex-1 px-3 py-2 rounded-xl border border-orange-300 bg-white text-xs sm:text-sm font-mono font-semibold text-gray-900"
                                  />
                                  <button
                                    type="button"
                                    disabled={savingTrackingId === o.id}
                                    onClick={() => handleSaveTrackingStandalone(o)}
                                    className="px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#052E16] text-[#FEF08A] text-xs font-extrabold cursor-pointer disabled:opacity-60 shrink-0"
                                  >
                                    {savingTrackingId === o.id ? 'Đang lưu...' : '💾 Lưu mã vận đơn'}
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <span className="text-xs font-bold text-gray-600">Đổi trạng thái:</span>
                                {[['pending', '⏳ Chờ xác nhận'], ['shipping', '🚚 Đang giao hàng'], ['delivered', '✅ Đã giao / Đã nhận'], ['cancelled', '❌ Hủy đơn']].map(([k, lbl]) => (
                                  <button
                                    key={k}
                                    type="button"
                                    disabled={updatingTrackId === o.id}
                                    onClick={async () => {
                                      setUpdatingTrackId(o.id);
                                      const res = await handleChangeOrderStatusAndSyncSold(o, ST_CFG[k].rt);
                                      setUpdatingTrackId('');
                                      if (res && res.skippedDuplicate) {
                                        showToast('Đơn #' + (o.order_code || '') + ' đã ở trạng thái "' + ST_CFG[k].label + '" — bỏ qua để chống cộng kho 2 lần.');
                                      } else if (!res || !res.error) {
                                        showToast('Đã cập nhật trạng thái sang "' + ST_CFG[k].label + '"');
                                      }
                                    }}
                                    className={'px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ' + (stKey === k ? ST_CFG[k].active : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50')}
                                  >
                                    {lbl}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
              </div>
            );
          })()}
        </section>
        )}

        {/* SECTION 5: NHỮNG NGƯỜI GIEO HẠT */}
        <section id="nguoi-gieo-hat" className={(mobileTab === 'journey' && mobileJourneySubTab === 'members' ? 'block ' : 'hidden ') + 'md:block bg-[#FDFBF5]/90 backdrop-blur-sm rounded-3xl p-5 sm:p-8 border border-[#EAE5D9] space-y-6 scroll-mt-32'}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#1E5631]">ĐỘI NGŨ ĐỒNG HÀNH · {members.length} THÀNH VIÊN</p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#1A3321] mt-1">Những Người Gieo Hạt</h2>
            </div>
            <div className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar max-w-full pb-1 md:pb-0">
              {['Tất cả', 'Nhóm dự án', 'Giáo viên hướng dẫn', 'Chuyên gia cố vấn', 'Người làm ra nguyên liệu'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setMemberGroup(g)}
                  className={'px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ' + (memberGroup === g ? 'bg-[#1E5631] text-white' : 'bg-white text-[#1A3321] border border-[#EAE5D9]')}
                >
                  {g}
                </button>
              ))}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setEditMemberModal({
                      isNew: true,
                      id: 'mem-' + Date.now(),
                      group: 'Nhóm dự án',
                      badge: 'Thành viên dự án',
                      name: '',
                      role: '',
                      classOrUnit: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, Thái Nguyên',
                      quote: '',
                      tasks: '',
                      photoUrl: '',
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#D4A853] text-[#1A3321] text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + Thêm thành viên
                </button>
              )}
            </div>
          </div>

          {/* Khu vực Người gieo hạt - Lướt ngang (Mobile & Tablet) */}
          <div className="lg:hidden py-1 -mx-5 sm:-mx-8">
            <div className="flex items-center justify-between px-4 sm:px-8 mb-2">
              <h3 className="text-base font-bold text-emerald-900">
                Người gieo hạt
              </h3>
              <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                Vuốt sang ngang ({filteredMembers.length}) →
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-8 pb-3 snap-x snap-mandatory">
              {filteredMembers.map((person, index) => (
                <article
                  key={person.id || index}
                  onClick={() => setSelectedPerson(person)}
                  className="snap-center shrink-0 w-[210px] sm:w-[230px] bg-white rounded-2xl border border-amber-100 shadow-sm p-3.5 flex flex-col items-center text-center cursor-pointer relative hover:border-emerald-300 transition-colors"
                >
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        const next = members.filter((m) => m.id !== person.id);
                        setMembers(next);
                        await persistSiteContentToCloud({ seedSowerMembers: next }, true);
                      }}
                      className="absolute top-2 right-2 p-1 rounded-full bg-white/95 text-rose-700 shadow-2xs cursor-pointer"
                      title="Xóa thành viên"
                    >
                      <Icon name="Trash2" className="w-3 h-3" />
                    </button>
                  )}
                  {person.photoUrl ? (
                    <img
                      src={person.photoUrl}
                      alt={person.name}
                      className="w-16 h-16 rounded-full object-cover object-top border-2 border-emerald-500 mb-2.5 shadow-sm"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-500 mb-2.5 shadow-sm flex items-center justify-center">
                      <Icon name="Users" className="w-7 h-7 text-emerald-700" />
                    </div>
                  )}
                  <h3 className="font-bold text-gray-800 text-sm line-clamp-1">
                    {person.name}
                  </h3>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full mt-1 max-w-full truncate">
                    {person.badge || person.group || person.role}
                  </span>
                  <p className="text-xs text-gray-600 mt-2 line-clamp-2 leading-relaxed">
                    {person.quote || person.role}
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditMemberModal({ ...person, isNew: false });
                      }}
                      className="mt-2.5 w-full py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                    >
                      Sửa hồ sơ (Admin)
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>

          {/* Lưới 3 cột đầy đủ trên Desktop (>= 1024px) */}
          <div className="hidden lg:grid lg:grid-cols-3 gap-6">
            {filteredMembers.map((person) => (
              <div
                key={person.id}
                onClick={() => setSelectedPerson(person)}
                className="bg-white border border-[#EAE5D9] rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:border-[#D4A853] transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="w-full h-64 bg-[#F5F2EB] overflow-hidden relative flex items-center justify-center">
                    {person.photoUrl ? (
                      <img src={person.photoUrl} alt={person.name} className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="text-center text-[#1E5631]/70 px-4">
                        <Icon name="Users" className="w-10 h-10 mx-auto mb-1" />
                        <p className="text-xs font-bold">{person.name}</p>
                      </div>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          const next = members.filter((m) => m.id !== person.id);
                          setMembers(next);
                          await persistSiteContentToCloud({ seedSowerMembers: next }, true);
                        }}
                        className="absolute top-3 right-3 p-1.5 rounded-full bg-white/95 text-rose-700 shadow-sm cursor-pointer"
                      >
                        <Icon name="Trash2" className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="p-5">
                    <span className="inline-block px-3 py-1 rounded-full bg-[#FAF5E6] text-[#9A6B16] text-xs font-bold mb-2">
                      {person.badge || person.group}
                    </span>
                    <h3 className="font-display text-lg font-extrabold text-[#1A3321]">{person.name}</h3>
                    <p className="text-sm text-[#4A5550] mt-1 line-clamp-2">{person.role}</p>
                    <p className="text-xs font-bold text-[#1E5631] mt-4">Nhấp để xem hồ sơ chi tiết →</p>
                  </div>
                </div>
                {isAdmin && (
                  <div onClick={(e) => e.stopPropagation()} className="px-5 pb-5 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setEditMemberModal({ ...person, isNew: false })} className="py-2 rounded-xl bg-[#1E5631] text-white text-xs font-bold cursor-pointer">
                      Sửa hồ sơ
                    </button>
                    <label className="py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#1A3321] text-xs font-bold text-center cursor-pointer">
                      Thay ảnh
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files && e.target.files[0];
                          if (!f) return;
                          const dataUrl = await compressFileToDataUrl(f, 800, 0.75);
                          const next = members.map((m) => (m.id === person.id ? { ...m, photoUrl: dataUrl } : m));
                          setMembers(next);
                          await persistSiteContentToCloud({ seedSowerMembers: next }, true);
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 6: MINH CHỨNG DỰ ÁN (ẢNH THỰC TẾ) */}
        <section id="minh-chung-du-an" className={(mobileTab === 'journey' && mobileJourneySubTab === 'evidence' ? 'block ' : 'hidden ') + 'md:block bg-white/90 backdrop-blur-sm rounded-3xl p-4 sm:p-8 border-2 border-emerald-400/60 shadow-sm space-y-4 sm:space-y-6 scroll-mt-32'}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 border-b border-emerald-100 pb-3 sm:pb-4">
            <div>
              <p className="text-[11px] font-black tracking-widest uppercase text-[#16A34A]">
                MINH CHỨNG DỰ ÁN (<span className="font-mono">{evidences.length}</span> ẢNH)
              </p>
              <h2 className="compact-heading font-display text-[15px] sm:text-lg md:text-xl font-black text-[#14532D] mt-1 leading-snug">
                MỘT LỜI NÓI KHÔNG BẰNG MỘT LẦN TRẢI NGHIỆM TUYỆT VỜI
              </h2>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setEvidenceUploadModal({ title: '', note: '', date: new Date().toLocaleDateString('vi-VN'), previews: [] })}
                className="inline-flex items-center gap-2 bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-2xl shadow-md shrink-0 cursor-pointer"
              >
                <Icon name="ImagePlus" className="w-4 h-4" />
                <span>Tải ảnh minh chứng lên</span>
              </button>
            )}
          </div>

          {evidences.length === 0 ? (
            <div className="text-center py-10 bg-[#F0FDF4] rounded-2xl border border-dashed border-emerald-300 px-4">
              <Icon name="Camera" className="w-9 h-9 text-[#16A34A] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#14532D]">Chưa có ảnh minh chứng nào được tải lên.</p>
              {isAdmin && <p className="text-xs text-[#16A34A] mt-1">Bấm nút &ldquo;Tải ảnh minh chứng lên&rdquo; ở góc trên để đẩy ảnh thực tế.</p>}
            </div>
          ) : (
            <>
              {/* Khu vực Minh chứng thực tế - Lướt ngang (Mobile & Tablet) */}
              <div className="lg:hidden py-1 -mx-4 sm:-mx-8">
                <div className="flex items-center justify-end px-4 sm:px-8 mb-2">
                  <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                    Vuốt sang ngang ({evidences.length}) →
                  </span>
                </div>

                <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-8 pb-3 snap-x snap-mandatory">
                  {evidences.map((item, index) => (
                    <article
                      key={item.id || index}
                      className="snap-center shrink-0 w-[260px] sm:w-[280px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col"
                    >
                      <div className="relative h-40 w-full bg-emerald-50 overflow-hidden">
                        <img
                          src={item.imageUrl || item.image}
                          alt={item.title}
                          onClick={() => setLightboxPhoto(item)}
                          className="w-full h-full object-cover cursor-zoom-in"
                        />
                        <span className="absolute top-2 left-2 bg-emerald-600/90 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                          {item.tag || 'Minh chứng thực tế'}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={async () => {
                              const next = evidences.filter((p) => p.id !== item.id);
                              setEvidences(next);
                              await persistSiteContentToCloud({ evidencePhotos: next }, true);
                            }}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/95 hover:bg-rose-100 text-rose-700 shadow-sm cursor-pointer"
                            title="Xóa ảnh"
                          >
                            <Icon name="Trash2" className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="p-3 flex-1 flex flex-col justify-between">
                        <div>
                          <h3
                            onClick={() => setLightboxPhoto(item)}
                            className="font-bold text-gray-800 text-sm line-clamp-2 cursor-pointer hover:text-emerald-700"
                          >
                            {item.title}
                          </h3>
                          {(item.note || item.description) && (
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                              {item.note || item.description}
                            </p>
                          )}
                        </div>
                        {item.date && (
                          <span className="text-[11px] text-emerald-700 font-medium mt-2 block">
                            📍 {item.location || 'Tràng Xá'} • {item.date}
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              {/* Lưới 3 cột đầy đủ trên Desktop (>= 1024px) */}
              <div className="hidden lg:grid lg:grid-cols-3 gap-5">
                {evidences.map((item) => (
                  <article key={item.id} className="group bg-[#F0FDF4] rounded-3xl border border-emerald-300/80 overflow-hidden shadow-sm hover:shadow-md hover:border-[#16A34A] transition-all">
                    <div className="relative h-56 bg-[#DCFCE7] overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        onClick={() => setLightboxPhoto(item)}
                        className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-300"
                      />
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(item)}
                        className="absolute bottom-2.5 right-2.5 p-2 rounded-xl bg-black/55 hover:bg-black/75 text-white cursor-pointer"
                        title="Phóng to"
                      >
                        <Icon name="ZoomIn" className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            const next = evidences.filter((p) => p.id !== item.id);
                            setEvidences(next);
                            await persistSiteContentToCloud({ evidencePhotos: next }, true);
                          }}
                          className="absolute top-2.5 right-2.5 p-2 rounded-xl bg-white/95 hover:bg-rose-100 text-rose-700 shadow-sm cursor-pointer"
                          title="Xóa ảnh"
                        >
                          <Icon name="Trash2" className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="p-4 space-y-1">
                      <p className="font-mono text-[11px] font-bold text-[#16A34A]">{item.date}</p>
                      <h3 className="font-display font-extrabold text-sm sm:text-base text-[#14532D] leading-snug">{item.title}</h3>
                      {item.note && <p className="text-xs text-[#1E2E20] leading-relaxed">{item.note}</p>}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        {/* SECTION 8: THƯ VIỆN VIDEO DỰ ÁN (HẠT VIDEO) */}
        <section id="hat-video" className={(mobileTab === 'journey' && mobileJourneySubTab === 'videos' ? 'block ' : 'hidden ') + 'md:block bg-white rounded-3xl p-5 sm:p-8 border border-[#EAE5D9] space-y-6 scroll-mt-24'}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#16A34A]">HẠT VIDEO · THƯ VIỆN QUÁ TRÌNH THỰC TẾ</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14532D] mt-1">
                Nhìn thấy quá trình, không chỉ đọc mô tả.
              </h2>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  setEditVideoModal({
                    isNew: true,
                    id: 'vid-' + Date.now(),
                    badge: 'Video quy trình',
                    title: '',
                    description: '',
                    date: new Date().toISOString().slice(0, 10),
                    url: '',
                    thumbnail: '',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold cursor-pointer w-fit"
              >
                <Icon name="Plus" className="w-4 h-4" />
                <span>Thêm Video</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((vid) => {
              const thumbSrc = resolveVideoThumbnailStandalone(vid);
              const descText = vid.description || vid.caption || '';
              return (
                <div key={vid.id} className="bg-white rounded-2xl border border-emerald-100 overflow-hidden shadow-sm flex flex-col">
                  {/* 1. KHUNG ẢNH ĐẠI DIỆN VIDEO */}
                  <div
                    onClick={() => setPlayingVideo(vid)}
                    className="relative h-56 w-full bg-[#165B33] overflow-hidden group cursor-pointer"
                  >
                    {thumbSrc && (
                      <img
                        src={thumbSrc}
                        alt={vid.title || 'Video dự án'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/25 flex flex-col items-center justify-center">
                      <span className="absolute top-3 left-3 bg-white/95 text-[#165B33] text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                        {vid.badge || 'Video dự án'}
                      </span>
                      <div className="w-12 h-12 rounded-full border-2 border-[#EAB308] flex items-center justify-center bg-black/25 group-hover:scale-110 transition-transform">
                        <svg className="w-5 h-5 text-[#EAB308] fill-current ml-0.5" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                      <span className="text-white text-sm font-medium mt-2 drop-shadow">
                        Bấm để phát video
                      </span>
                    </div>
                  </div>

                  {/* 2. TIÊU ĐỀ & CÁC NÚT ĐIỀU KHIỂN BÊN DƯỚI */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div className="mb-4">
                      <h3 className="text-lg font-bold text-[#165B33] leading-snug">
                        {vid.title}
                      </h3>
                      {descText && <p className="text-xs text-[#4B5B4D] mt-1.5 leading-relaxed">{descText}</p>}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPlayingVideo(vid)}
                        className="bg-[#169C46] hover:bg-[#128039] text-white font-semibold text-sm px-5 py-2 rounded-xl transition-colors cursor-pointer"
                      >
                        Xem video
                      </button>

                      {isAdmin && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setEditVideoModal({
                                ...vid,
                                url: vid.url || vid.videoUrl || '',
                                description: descText,
                                thumbnail: vid.thumbnail_url || vid.thumbnailUrl || vid.thumbnail || '',
                                thumbnail_url: vid.thumbnail_url || vid.thumbnailUrl || vid.thumbnail || '',
                                isNew: false,
                              })
                            }
                            className="bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] font-medium text-sm px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const next = videos.filter((x) => x.id !== vid.id);
                              setVideos(next);
                              await persistSiteContentToCloud({ videos: next }, true);
                            }}
                            className="bg-[#FFE4E6] hover:bg-[#FECDD3] text-[#BE123C] font-medium text-sm px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                          >
                            Xóa
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 9: KHO CÂU CHUYỆN & SỰ TÍCH CÁC LOẠI HẠT */}
        <section id="su-tich-hat" className={(mobileTab === 'explore' && mobileExploreSubTab === 'story' ? 'block ' : 'hidden ') + 'md:block bg-white rounded-3xl p-6 sm:p-8 border border-emerald-300/80 space-y-6 scroll-mt-24'}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#16A34A]">
                <Icon name="BookOpen" className="w-4 h-4" />
                <span>HẠT STORY · SỰ TÍCH &amp; CÂU CHUYỆN CÁC LOẠI HẠT</span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14532D]">
                Câu Chuyện Đặc Sắc Phía Sau Mỗi Loại Hạt
              </h2>
              <p className="text-sm text-[#15803D] max-w-2xl">
                Khám phá nét đẹp văn hóa dân gian, sự tích và giá trị quê hương của từng hạt làm nên đặc sản Hạt Lành Tràng Xá.
              </p>
            </div>
            <div className="flex flex-nowrap md:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 md:pb-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setEditStoryModal({ isNew: true, id: 'story-' + Date.now(), seedName: '', tag: 'Câu chuyện hạt quê', title: '', legendOrigin: '', meaning: '', linkedCategory: 'muoi-vung' })}
                  className="px-3 py-1.5 rounded-lg bg-[#14532D] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + Thêm câu chuyện
                </button>
              )}
              {['Tất cả', ...seedStories.map((s) => s.seedName)].map((seed) => (
                <button
                  key={seed}
                  type="button"
                  onClick={() => setSelectedSeedStory(seed)}
                  className={'px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ' + (selectedSeedStory === seed ? 'bg-[#16A34A] text-white' : 'bg-[#F0FDF4] text-[#14532D] border border-emerald-300 hover:bg-[#DCFCE7]')}
                >
                  {seed}
                </button>
              ))}
            </div>
          </div>

          {/* Khu vực Hạt Story - Trượt ngang trên Mobile & Tablet */}
          <div className="lg:hidden py-1 -mx-6 sm:-mx-8">
            <div className="flex items-center justify-between px-4 sm:px-6 mb-2">
              <h3 className="text-base font-bold text-emerald-900">
                Hạt Story – Câu chuyện từng loại hạt
              </h3>
              <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                Vuốt sang ngang →
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-6 pb-3 snap-x snap-mandatory">
              {filteredStories.map((story, index) => (
                <article
                  key={'mobile-' + story.id}
                  className="snap-center shrink-0 w-[265px] sm:w-[290px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-36 w-full bg-emerald-50 overflow-hidden [&>div]:h-full [&>div]:rounded-none [&>div]:border-0">
                      <SeedStoryIllustration seedName={story.seedName} tag={story.tag} />
                      <span className="absolute top-2 left-2 z-10 bg-amber-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow">
                        Câu chuyện {index + 1}
                      </span>
                    </div>

                    <div className="p-3.5">
                      <span className="inline-block bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2 py-0.5 rounded-full mb-1.5">
                        {story.seedName}
                      </span>
                      <h4 className="font-bold text-gray-800 text-sm line-clamp-2">
                        {story.title}
                      </h4>
                      <p className="text-xs text-gray-600 mt-1.5 line-clamp-3 leading-relaxed">
                        {story.legendOrigin || story.meaning}
                      </p>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3 pt-0 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveStoryDetail(story)}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    >
                      Đọc chi tiết →
                    </button>
                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => setEditStoryModal({ ...story, isNew: false })} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-bold cursor-pointer">Sửa</button>
                        <button type="button" onClick={async () => { if (story.id === MACADAMIA_DEFAULT_STORY.id) { try { const d = getDismissedDefaultStoriesStandalone(); if (!d.includes(story.id)) localStorage.setItem(LS_DISMISSED_STORIES_KEY, JSON.stringify([...d, story.id])); } catch (e) {} } const next = seedStories.filter((x) => x.id !== story.id); setSeedStories(next); if (selectedSeedStory === story.seedName) setSelectedSeedStory('Tất cả'); await persistSiteContentToCloud({ seedStories: next }, true); }} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold cursor-pointer">Xóa</button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="hidden lg:grid lg:grid-cols-3 gap-5">
            {filteredStories.map((story) => (
              <article key={story.id} className="group rounded-2xl bg-[#F0FDF4] border border-emerald-300/80 p-5 flex flex-col justify-between gap-4 hover:border-[#16A34A] transition-colors">
                <div className="space-y-3">
                  <SeedStoryIllustration seedName={story.seedName} tag={story.tag} />
                  <div className="flex items-baseline justify-between gap-2 text-[11px]">
                    <span className="font-extrabold text-[#15803D]">{story.seedName}</span>
                    <span className="font-bold text-[#16A34A] text-right">{story.tag}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#14532D] leading-snug">{story.title}</h3>
                  <div className="space-y-2.5 text-xs sm:text-sm text-[#1E2E20] leading-relaxed">
                    <p><strong className="text-[#14532D]">Sự tích &amp; truyền kể:</strong> {story.legendOrigin}</p>
                    <p><strong className="text-[#14532D]">Hương vị Tràng Xá:</strong> {story.meaning}</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-emerald-900/10 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-medium text-[#526355]">Nhóm: {story.linkedCategoryLabel}</span>
                  <div className="flex items-center gap-2">
                    {isAdmin && (
                      <>
                        <button type="button" onClick={() => setEditStoryModal({ ...story, isNew: false })} className="px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer">Sửa</button>
                        <button type="button" onClick={async () => { if (story.id === MACADAMIA_DEFAULT_STORY.id) { try { const d = getDismissedDefaultStoriesStandalone(); if (!d.includes(story.id)) localStorage.setItem(LS_DISMISSED_STORIES_KEY, JSON.stringify([...d, story.id])); } catch (e) {} } const next = seedStories.filter((x) => x.id !== story.id); setSeedStories(next); if (selectedSeedStory === story.seedName) setSelectedSeedStory('Tất cả'); await persistSiteContentToCloud({ seedStories: next }, true); }} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold cursor-pointer">Xóa</button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => { setCatFilter(story.linkedCategory); scrollTo('gian-hang'); }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#2B5938] hover:text-[#D97706] cursor-pointer"
                    >
                      <span>Xem sản phẩm</span>
                      <Icon name="ArrowRight" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 10: HẠT PASSPORT & QUÉT QR TRUY XUẤT */}
        <section id="truy-xuat" className={(mobileTab === 'explore' && mobileExploreSubTab === 'passport' ? 'block ' : 'hidden ') + 'md:block bg-white rounded-3xl p-6 sm:p-8 border border-[#2B5938]/15 space-y-6 scroll-mt-32'}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
                <Icon name="ScanLine" className="w-4 h-4" />
                <span>Hạt Passport &amp; Truy xuất QR</span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A24]">Hộ Chiếu Số Truy Xuất Từng Mẻ Hạt</h2>
              <p className="text-sm text-[#526355] max-w-2xl">
                Nhập hoặc chọn mã mẻ trên bao bì để xem ngày rang, hộ nguyên liệu Tràng Xá và thành phần kiểm chứng.
              </p>
            </div>
            <div className="flex gap-2 w-full lg:w-auto">
              <input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="Nhập mã mẻ (VD: TX-MV-021226)"
                className="flex-1 lg:w-72 px-4 py-2.5 rounded-xl border border-emerald-300 font-mono text-sm bg-[#FFFDF7]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeProductsAll.map((p) => {
              const isSelected = activePassport && (activePassport.batchCode || '').toUpperCase() === (p.latestBatchCode || '').toUpperCase();
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setBatchCode(p.latestBatchCode || p.name)}
                  className={'p-4 rounded-xl border text-left transition-colors cursor-pointer ' + (isSelected ? 'bg-[#E8F5E9] border-[#2B5938]' : 'bg-[#F8FAF4] border-emerald-900/15 hover:bg-[#EBF2E4]')}
                >
                  <p className="font-mono text-xs font-extrabold text-[#2B5938]">{p.latestBatchCode || 'TX-HL-2026'}</p>
                  <p className="font-bold text-sm text-[#1E3A24] mt-1 line-clamp-1">{p.name}</p>
                  <p className="text-xs text-[#526355] mt-1">Rang: {formatDateVN(p.latestRoastDate)}</p>
                </button>
              );
            })}
          </div>

          {activePassport && (() => {
            const passportTraceUrl = buildBatchVerifyUrl(
              activePassport.batchCode,
              publicQrBaseUrl,
              activePassport.batchCode
            );
            return (
            <div className="bg-[#FFFDF7] rounded-xl border border-[#2B5938]/15 p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-[#2B5938]/15">
                <div className="flex flex-col items-center gap-1.5 w-full sm:w-44 shrink-0 rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                  <img
                    src={getQrImgUrl(passportTraceUrl, 240)}
                    alt={'QR ' + activePassport.batchCode}
                    className="w-32 h-32 rounded-lg bg-white p-1 shrink-0 shadow-2xs"
                  />
                  <span className="text-[10px] leading-tight text-emerald-800 break-all text-center">
                    {passportTraceUrl}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#2E7D32] font-semibold">
                    <Icon name="ShieldCheck" className="w-4 h-4" />
                    <span>Hộ chiếu số Hạt Lành đã xác thực</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1E3A24]">{activePassport.productName}</h3>
                  <p className="text-xs text-[#526355]">
                    Mã mẻ: <span className="font-mono font-semibold text-[#1E3A24]">{activePassport.batchCode}</span> · {activePassport.packaging}
                    {activePassport.price > 0 && (
                      <span> · Giá bán: <strong className="text-[#15803D]">{activePassport.price.toLocaleString('vi-VN')}đ</strong></span>
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#526355]">Ngày rang &amp; đóng hũ</p>
                  <p className="font-mono font-semibold text-[#1E3A24] mt-0.5">
                    {isMuoiVungTargetStandalone({
                      batchCode: activePassport.batchCode,
                      productName: activePassport.productName,
                    })
                      ? MUOI_VUNG_MFG_VN_STANDALONE
                      : isKeoLacTargetStandalone({
                            batchCode: activePassport.batchCode,
                            productName: activePassport.productName,
                          }) && (!activePassport.roastedDate || activePassport.roastedDate < KEO_LAC_MFG_ISO_STANDALONE)
                        ? KEO_LAC_MFG_VN_STANDALONE
                        : formatDateVN(activePassport.roastedDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#526355]">Hạn dùng tốt nhất</p>
                  <p className="font-mono font-semibold text-[#2E7D32] mt-0.5">
                    {isSuaHatTargetStandalone({
                      batchCode: activePassport.batchCode,
                      productName: activePassport.productName,
                    })
                      ? SUA_HAT_HSD_TEXT_STANDALONE
                      : isKeoLacTargetStandalone({
                            batchCode: activePassport.batchCode,
                            productName: activePassport.productName,
                          })
                        ? KEO_LAC_HSD_TEXT_STANDALONE
                        : isMuoiVungTargetStandalone({
                              batchCode: activePassport.batchCode,
                              productName: activePassport.productName,
                            })
                          ? MUOI_VUNG_HSD_TEXT_STANDALONE
                          : activePassport.expiryDate
                            ? formatDateVN(activePassport.expiryDate)
                            : '6 tháng kể từ ngày rang'}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-[#526355]">Quy mô mẻ sản xuất</p>
                  <p className="font-mono font-semibold text-[#1E3A24] mt-0.5">{activePassport.quantityProduced} đơn vị thành phẩm</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#2B5938]/15 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#1E3A24]">Hộ nông dân &amp; vùng nguyên liệu</p>
                  <p className="text-sm text-[#4B5B4D] leading-relaxed">{activePassport.farmerHousehold}</p>
                  <p className="text-xs text-[#2B5938] font-medium">{schoolOriginDisplay}</p>
                  {activePassport.originNote && <p className="text-xs text-[#526355]">{activePassport.originNote}</p>}
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#1E3A24]">Phụ trách rang chế biến &amp; hỗ trợ</p>
                  <p className="text-sm text-[#4B5B4D]">{activePassport.roasterName}</p>
                  {activePassport.ingredients && <p className="text-xs text-[#526355] leading-relaxed">{activePassport.ingredients}</p>}
                  <p className="text-xs text-[#2B5938] font-mono font-semibold pt-1">SĐT hỗ trợ: {phoneDisplay}</p>
                </div>
              </div>
            </div>
            );
          })()}

          {/* TEM QR XÁC THỰC & IN NHÃN SẢN PHẨM */}
          <div className="space-y-3 pt-3 border-t border-[#2B5938]/15">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Icon name="QrCode" className="w-4 h-4" />
                <span>Tem QR Xác Thực &amp; In Nhãn Sản Phẩm</span>
              </p>
              <p className="text-xs sm:text-sm text-[#526355]">
                Quét mã QR bằng điện thoại để mở ngay trang truy xuất thông tin sản phẩm, hình ảnh, giá bán, ngày sản xuất, hạn sử dụng, thành phần và nguồn gốc xuất xứ — hoặc tải ảnh PNG sắc nét để in dán bao bì.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {liveTraceProducts.map((tp) => {
                const qrData = buildProductVerifyUrl(tp, publicQrBaseUrl);
                const qrUrl = getQrImgUrl(qrData, 260);
                return (
                  <div key={tp.id} className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                      <div className="flex flex-col items-center gap-1.5 w-full sm:w-[164px] rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 shrink-0">
                        <img
                          src={qrUrl}
                          alt={'Mã QR ' + tp.name}
                          className="w-[136px] h-[136px] rounded-lg bg-white p-1 block shadow-2xs"
                        />
                        <span className="text-[10px] leading-tight text-emerald-800 break-all text-center">
                          {qrData}
                        </span>
                      </div>
                      <div className="flex-1 text-left space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <span>QR Truy xuất nguồn gốc</span>
                        </div>
                        <h4 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug">{tp.name}</h4>
                        <p className="text-xs sm:text-[13px] text-slate-600">
                          Mã SP: <strong className="text-slate-800">{tp.code}</strong> • Lô:{' '}
                          <strong className="text-slate-800">{tp.batchCode}</strong>
                        </p>
                        <p className="text-xs sm:text-[13px] text-slate-600">
                          Giá bán:{' '}
                          <strong className="text-emerald-700 text-sm">
                            {(isMuoiVungTargetStandalone(tp) && (tp.price === 95000 || tp.price <= 0)
                              ? MUOI_VUNG_PRICE_STANDALONE
                              : tp.price
                            ).toLocaleString('vi-VN')}đ
                          </strong>{' '}
                          • HSD:{' '}
                          <strong className="text-slate-800">
                            {isSuaHatTargetStandalone(tp)
                              ? SUA_HAT_HSD_TEXT_STANDALONE
                              : isKeoLacTargetStandalone(tp)
                                ? KEO_LAC_HSD_TEXT_STANDALONE
                                : isMuoiVungTargetStandalone(tp)
                                  ? MUOI_VUNG_HSD_TEXT_STANDALONE
                                  : tp.expiryDate}
                          </strong>
                        </p>
                        <p className="text-xs leading-relaxed text-slate-500">
                          Quét mã QR để xem đầy đủ nguồn gốc, thành phần, cách dùng và địa chỉ sản xuất.
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTraceProduct(tp);
                              setQrTraceModalOpen(true);
                            }}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
                          >
                            Xem thông tin QR
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const fileName = 'QR-' + tp.code + '-' + tp.batchCode + '.png';
                              try {
                                const res = await fetch(qrUrl);
                                const blob = await res.blob();
                                const url = URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = fileName;
                                link.click();
                                setTimeout(() => URL.revokeObjectURL(url), 1500);
                              } catch (err) {
                                const link = document.createElement('a');
                                link.href = qrUrl;
                                link.download = fileName;
                                link.click();
                              }
                            }}
                            className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition cursor-pointer"
                          >
                            Tải QR in tem
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 11: HẠT MAP (GOOGLE MAPS + SƠ ĐỒ MINH HỌA + HỒ SƠ VÙNG + ADMIN CRUD) */}
        <section id="hat-map" className={(mobileTab === 'explore' && mobileExploreSubTab === 'map' ? 'block ' : 'hidden ') + 'md:block bg-white rounded-3xl p-5 sm:p-8 border border-[#2B5938]/15 space-y-5 scroll-mt-32'}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
                <Icon name="Compass" className="w-4 h-4" />
                <span>Hạt Map · Vùng nguyên liệu Tràng Xá</span>
              </p>
              <p className="text-sm text-[#526355] max-w-2xl">
                Chọn từng điểm vùng trên bản đồ thực tế hoặc sơ đồ minh họa để xem vị trí canh tác, mùa vụ và chỉ đường tới vùng nguyên liệu Hạt Lành.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAddZoneModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Icon name="Plus" className="w-4 h-4" />
                  <span>+ Thêm vùng nguyên liệu</span>
                </button>
              )}
              <button type="button" onClick={() => scrollTo('truy-xuat')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2B5938]/25 text-xs font-semibold text-[#2B5938] hover:bg-[#E8F5E9] shrink-0 cursor-pointer">
                <Icon name="QrCode" className="w-4 h-4" />
                <span>Tra cứu Hạt Passport</span>
              </button>
            </div>
          </div>

          {/* Thanh chọn nhanh các điểm vùng (Vuốt ngang gọn gàng trên Mobile & Desktop) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5 snap-x">
            {rawMaterialZones.map((zone, idx) => {
              const isSelected = zone.id === activeZone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => { setSelectedZoneId(zone.id); setConfirmDeleteZoneId(''); }}
                  className={'snap-start inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ' + (isSelected ? 'bg-[#15803D] text-white border-[#15803D] shadow-sm' : 'bg-[#F8FAF4] text-[#1E3A24] border-[#2B5938]/20 hover:bg-[#ECFDF5] hover:border-[#16A34A]/50')}
                >
                  <Icon name="MapPin" className={'w-3.5 h-3.5 shrink-0 ' + (isSelected ? 'text-amber-300' : 'text-[#16A34A]')} />
                  <span>{formatQuickZoneLabelStandalone(zone, idx)}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-2xl border border-[#2B5938]/15 bg-[#F5F7F0] p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526355]">
                <span className="font-mono font-semibold text-[#2B5938]">XÃ TRÀNG XÁ · TỈNH THÁI NGUYÊN</span>
                <span className="font-mono">{activeZone.coords}</span>
              </div>

              <div className="relative w-full min-h-[380px] rounded-3xl bg-[#EBF2E4] border border-[#EAE5D9] shadow-md overflow-hidden">
                <div className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-white/95 p-1 rounded-full shadow-md border border-emerald-200">
                  <button
                    type="button"
                    onClick={() => setMapMode('live')}
                    className={'inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer ' + (mapMode === 'live' ? 'bg-[#15803D] text-white shadow-sm' : 'text-[#166534] hover:bg-emerald-50')}
                  >
                    <Icon name="Map" className="w-3.5 h-3.5" />
                    <span>Google Maps</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapMode('diagram')}
                    className={'inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer ' + (mapMode === 'diagram' ? 'bg-[#15803D] text-white shadow-sm' : 'text-[#166534] hover:bg-emerald-50')}
                  >
                    <Icon name="Sprout" className="w-3.5 h-3.5" />
                    <span>Sơ đồ minh họa</span>
                  </button>
                </div>

                {mapMode === 'live' ? (
                  <iframe
                    key={activeZone.id + '-' + (activeZone.mapQuery || activeZone.address)}
                    title={'Bản đồ vùng nguyên liệu Hạt Lành Tràng Xá - ' + activeZone.title}
                    src={buildZoneEmbedUrlStandalone(activeZone)}
                    width="100%"
                    height="380"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-[380px] border-0 block"
                  />
                ) : (
                  <svg viewBox="0 0 420 260" className="w-full h-[380px]">
                    <path d="M-10,205 Q85,155 170,185 T350,145 T440,170 L440,270 L-10,270 Z" fill="#DCE8D4" />
                    <path d="M-10,135 Q100,85 205,120 T430,80 L430,270 L-10,270 Z" fill="#E4EEDC" opacity="0.7" />
                    {rawMaterialZones.map((zone, idx) => {
                      if (zone.id === hubZone.id) return null;
                      const midX = (zone.cx + hubZone.cx) / 2;
                      const midY = (zone.cy + hubZone.cy) / 2 + (idx % 2 === 0 ? 12 : -12);
                      return (
                        <path
                          key={'route-' + zone.id}
                          d={'M' + zone.cx + ',' + zone.cy + ' Q' + midX + ',' + midY + ' ' + hubZone.cx + ',' + hubZone.cy}
                          fill="none"
                          stroke={idx % 2 === 0 ? '#D97706' : '#2B5938'}
                          strokeWidth="2"
                          strokeDasharray="5 4"
                        />
                      );
                    })}
                    {rawMaterialZones.map((zone, idx) => {
                      const isAct = zone.id === activeZone.id;
                      const numLabel = String(idx + 1).padStart(2, '0');
                      return (
                        <g key={zone.id} onClick={() => setSelectedZoneId(zone.id)} className="cursor-pointer">
                          {isAct && <circle cx={zone.cx} cy={zone.cy} r={24} fill="#2B5938" fillOpacity="0.14" />}
                          <circle cx={zone.cx} cy={zone.cy} r={isAct ? 14 : 11} fill={isAct ? '#2B5938' : '#FFFDF7'} stroke="#2B5938" strokeWidth="2.5" />
                          <text x={zone.cx} y={zone.cy + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill={isAct ? '#FFFFFF' : '#2B5938'}>{numLabel}</text>
                          <rect x={zone.cx - 58} y={zone.cy + 18} width="116" height="20" rx="5" fill="#FFFDF7" fillOpacity="0.92" stroke="#2B5938" strokeOpacity="0.2" />
                          <text x={zone.cx} y={zone.cy + 31} textAnchor="middle" fontSize="9" fontWeight="600" fill="#1E3A24">{String(zone.title || '').slice(0, 22)}</text>
                        </g>
                      );
                    })}
                  </svg>
                )}

                <div className="absolute left-3 right-3 bottom-3 z-30 bg-white/95 backdrop-blur-sm border border-emerald-300 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-lg">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-[#14532D] truncate">{activeZone.title}</p>
                    <p className="text-[11.5px] text-[#4B5563] truncate">{activeZone.address}</p>
                  </div>
                  <a
                    href={buildZoneDirectionsUrlStandalone(activeZone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold px-3.5 py-2 rounded-full whitespace-nowrap shrink-0 shadow-sm"
                  >
                    <Icon name="Navigation" className="w-3.5 h-3.5" />
                    <span>Chỉ đường Google Maps</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="hidden lg:flex lg:col-span-5 rounded-2xl border border-[#2B5938]/15 bg-[#FFFDF7] p-5 sm:p-6 flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs font-semibold text-[#D97706]">{activeZone.code}</p>
                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditZoneModal(activeZone)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#15803D] text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Icon name="Pencil" className="w-3 h-3" />
                        <span>Sửa vùng này</span>
                      </button>
                      {confirmDeleteZoneId === activeZone.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteZoneStandalone(activeZone.id)}
                            className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Xác nhận xóa
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteZoneId('')}
                            className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-semibold cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteZoneId(activeZone.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Icon name="Trash2" className="w-3 h-3" />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <h3 className="font-display text-xl font-bold text-[#1E3A24]">{activeZone.title}</h3>
                <p className="text-xs font-semibold text-[#15803D] flex items-start gap-1.5">
                  <Icon name="MapPin" className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{activeZone.address}</span>
                </p>
                <p className="text-sm text-[#526355] leading-relaxed">{activeZone.summary}</p>
                <dl className="pt-3 border-t border-[#2B5938]/15 space-y-2.5 text-xs">
                  <div className="flex justify-between gap-3"><dt className="text-[#526355]">Đặc điểm địa hình</dt><dd className="font-semibold text-[#1E3A24] text-right">{activeZone.altitude}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#526355]">Mùa vụ thu hoạch</dt><dd className="font-semibold text-[#1E3A24] text-right">{activeZone.harvest}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#526355]">Sản phẩm ứng dụng</dt><dd className="font-semibold text-[#2B5938] text-right">{activeZone.products}</dd></div>
                </dl>
              </div>
              <div className="space-y-2">
                <a
                  href={buildZoneDirectionsUrlStandalone(activeZone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#16A34A] text-[#15803D] hover:bg-[#15803D] hover:text-white text-xs font-bold transition-colors"
                >
                  <Icon name="MapPin" className="w-4 h-4" />
                  <span>Mở vị trí trên Google Maps</span>
                </a>
                <button type="button" onClick={() => scrollTo('gian-hang')} className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2B5938] hover:bg-[#1E462A] text-white text-xs font-semibold cursor-pointer">
                  <span>Xem sản phẩm từ vùng hạt này</span>
                  <Icon name="ArrowRight" className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[#1E3A24]">
                Các vùng nguyên liệu
              </h3>
              <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                Vuốt sang ngang ({rawMaterialZones.length}) →
              </span>
            </div>

            <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2">
              {rawMaterialZones.map((z, idx) => (
                <div
                  key={z.id}
                  onClick={() => { setSelectedZoneId(z.id); setMapMode('live'); setConfirmDeleteZoneId(''); }}
                  className={'snap-center shrink-0 w-[285px] sm:w-[310px] lg:w-[320px] p-4 sm:p-5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-3.5 ' + (z.id === activeZone.id ? 'bg-[#F0FDF4] border-[#16A34A] shadow-md' : 'bg-[#FFFDF7] border-[#2B5938]/15 hover:border-[#2B5938]/40')}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="font-bold text-[#D97706] truncate">{z.code || ('VÙNG ' + String(idx + 1).padStart(2, '0'))}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {isAdmin && (
                          <React.Fragment>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); openEditZoneModal(z); }}
                              title="Sửa vùng nguyên liệu"
                              className="p-1 rounded-md text-[#15803D] hover:bg-emerald-100 cursor-pointer"
                            >
                              <Icon name="Pencil" className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteZoneId === z.id ? (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleConfirmDeleteZoneStandalone(z.id); }}
                                className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Xóa?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setConfirmDeleteZoneId(z.id); }}
                                title="Xóa vùng nguyên liệu"
                                className="p-1 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Icon name="Trash2" className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </React.Fragment>
                        )}
                        <Icon name="MapPin" className="w-3.5 h-3.5 text-[#16A34A]" />
                      </div>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#1E3A24] leading-snug">{z.title}</h3>
                    <p className="text-[11.5px] font-semibold text-[#15803D] flex items-start gap-1">
                      <Icon name="MapPin" className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">{z.address}</span>
                    </p>
                    <p className="text-xs text-[#526355] leading-relaxed line-clamp-3">{z.summary}</p>
                    <dl className="lg:hidden pt-2.5 border-t border-[#2B5938]/12 space-y-1.5 text-[11px]">
                      <div className="flex justify-between gap-2"><dt className="text-[#526355] shrink-0">Địa hình</dt><dd className="font-semibold text-[#1E3A24] text-right truncate">{z.altitude}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-[#526355] shrink-0">Mùa vụ</dt><dd className="font-semibold text-[#1E3A24] text-right truncate">{z.harvest}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-[#526355] shrink-0">Sản phẩm</dt><dd className="font-semibold text-[#2B5938] text-right truncate">{z.products}</dd></div>
                    </dl>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <a
                      href={buildZoneDirectionsUrlStandalone(z)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-[#15803D] hover:text-white text-[#15803D] text-xs font-bold whitespace-nowrap"
                    >
                      <span>Google Maps ↗</span>
                    </a>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); scrollTo('gian-hang'); }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2B5938] hover:bg-[#1E462A] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <span>Sản phẩm</span>
                      <Icon name="ArrowRight" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 12: CAM KẾT 3 KHÔNG (BÊN TAB HẠT TRÊN MOBILE) */}
        <section id="hat-story" className={(mobileTab === 'products' ? 'block ' : 'hidden ') + 'md:block space-y-8 scroll-mt-32'}>
          {/* CAM KẾT 3 KHÔNG */}
          <div className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#2B5938]/15">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
              <h3 className="font-sans lining-nums text-xl font-extrabold tracking-tight text-[#1E3A24]">Cam kết 3 KHÔNG từ xưởng bếp Tràng Xá</h3>
              <p className="text-xs text-[#526355]">Minh bạch nguyên liệu · Rang mới mỗi tuần · Kiểm chứng bằng mã QR</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:divide-x md:divide-emerald-900/15">
              <div className="space-y-1.5 md:pr-6">
                <p className="font-mono text-xs font-semibold text-[#D97706]">01 · Nguyên bản</p>
                <h4 className="text-base font-semibold text-[#1E3A24]">Không chất bảo quản</h4>
                <p className="text-sm text-[#526355] leading-relaxed">Chỉ rang đủ theo đơn đặt hàng và mẻ tuần, đóng kín khí để giữ độ giòn thơm tự nhiên trong 3–6 tháng.</p>
              </div>
              <div className="space-y-1.5 md:px-6">
                <p className="font-mono text-xs font-semibold text-[#D97706]">02 · Thuần khiết</p>
                <h4 className="text-base font-semibold text-[#1E3A24]">Không phẩm màu tổng hợp</h4>
                <p className="text-sm text-[#526355] leading-relaxed">Sắc vàng nâu ấm hoàn toàn từ hạt lạc đỏ, vừng rang chín tới và mạch nha nếp thủ công.</p>
              </div>
              <div className="space-y-1.5 md:pl-6">
                <p className="font-mono text-xs font-semibold text-[#D97706]">03 · Tự nhiên</p>
                <h4 className="text-base font-semibold text-[#1E3A24]">Không hương liệu nhân tạo</h4>
                <p className="text-sm text-[#526355] leading-relaxed">Hương thơm béo ngậy lan tỏa hoàn toàn tự nhiên nhờ kỹ thuật rang lửa nhỏ chảo gang truyền thống.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 13: PITCH DECK */}
        <section id="pitch-brand-hub" className="hidden md:block scroll-mt-32">
          <div className="grid grid-cols-1 gap-6">
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#2B5938]/20 space-y-5">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
                  <Icon name="Briefcase" className="w-4 h-4" />
                  <span>Pitch Deck · Mô hình khởi nghiệp</span>
                </p>
                <h2 className="font-display text-2xl font-bold text-[#1E3A24]">Hạt Lành Tràng Xá – Gieo Giá Trị Vàng</h2>
                <p className="text-sm text-[#526355] leading-relaxed">
                  Nâng tầm nông sản bản địa tại <strong>{schoolOriginDisplay}</strong> từ bán thô giá thấp sang dòng thực phẩm chế biến sâu, minh bạch số hóa và bền vững cho cộng đồng địa phương.
                </p>
              </div>
              <ul className="space-y-3 text-sm text-[#374739]">
                <li className="flex items-start gap-2.5"><span className="text-[#2B5938] font-bold">✓</span><span><strong>Các dòng sản phẩm cốt lõi quy cách 500g:</strong> Muối vừng truyền thống Tràng Xá 500g, Kẹo lạc truyền thống 500g, Bột ngũ cốc dinh dưỡng Tràng Xá 500g và Combo quà quê.</span></li>
                <li className="flex items-start gap-2.5"><span className="text-[#2B5938] font-bold">✓</span><span><strong>Vận hành tinh gọn D2C:</strong> Kết hợp bán lẻ trực tuyến, quà biếu địa phương và hệ thống quản lý kho – giá vốn – mẻ rang – đơn hàng tích hợp.</span></li>
                <li className="flex items-start gap-2.5"><span className="text-[#2B5938] font-bold">✓</span><span><strong>Minh bạch Hộ chiếu số QR:</strong> Mỗi mẻ sản xuất tự động tạo mã truy xuất ngày rang, hộ canh tác và thành phần thực tế.</span></li>
              </ul>
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#2B5938]/15">
                <div><p className="font-mono text-lg font-bold text-[#2B5938]">100%</p><p className="text-xs text-[#526355]">Hạt quê Tràng Xá</p></div>
                <div><p className="font-mono text-lg font-bold text-[#D97706]">~50%</p><p className="text-xs text-[#526355]">Biên gộp chế biến</p></div>
                <div><p className="font-mono text-lg font-bold text-[#1E3A24]">3 KHÔNG</p><p className="text-xs text-[#526355]">Sạch &amp; nguyên bản</p></div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 14: HÀNH TRÌNH KHỞI NGHIỆP 8 BƯỚC */}
        <section id="hanh-trinh-khoi-nghiep" className={((mobileTab === 'journey' && mobileJourneySubTab === 'steps') ? 'block ' : 'hidden ') + 'md:block w-full rounded-3xl bg-[#FAF8F2] border border-[#EAE5D9] py-8 px-5 sm:py-12 sm:px-8 scroll-mt-24'}>
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6 md:mb-8">
              <div>
                <p className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#1E5631] mb-2">HÀNH TRÌNH KHỞI NGHIỆP ({startupJourney.length} BƯỚC)</p>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#1A3321] leading-snug">
                  Ý tưởng <span className="text-[#D4A853] mx-1">→</span> thử nghiệm <span className="text-[#D4A853] mx-1">→</span> cải tiến <span className="text-[#D4A853] mx-1">→</span> phát triển.
                </h2>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setEditJourneyModal({ isNew: true, stepIndex: null, title: '', description: '' })}
                  className="px-4 py-2 rounded-xl bg-[#1E5631] text-white text-xs font-bold cursor-pointer"
                >
                  + Thêm bước mới
                </button>
              )}
            </div>

            {/* Hành trình khởi nghiệp 8 bước - Thanh trượt ngang trên Mobile & Tablet */}
            <div className="lg:hidden py-1 -mx-5 sm:-mx-8">
              <div className="flex items-center justify-between px-4 sm:px-6 mb-2">
                <h3 className="text-base font-bold text-emerald-900">
                  Hành trình {startupJourney.length} bước
                </h3>
                <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                  Vuốt sang ngang ({startupJourney.length}) →
                </span>
              </div>

              <div className="flex gap-3 overflow-x-auto px-4 sm:px-6 pb-3.5 snap-x snap-mandatory [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-emerald-100 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-500/70">
                {startupJourney.map((item, idx) => (
                  <div
                    key={'mobile-' + item.step + '-' + item.title}
                    className="snap-center shrink-0 w-[265px] sm:w-[290px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col justify-between"
                  >
                    <div className="p-3.5">
                      <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1.5">
                        Bước {item.step || (idx + 1)}
                      </span>
                      <h4 className="font-bold text-gray-800 text-sm line-clamp-2">
                        {item.title}
                      </h4>
                      <p className="text-xs text-gray-600 mt-1.5 line-clamp-3 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="px-3.5 pb-3 pt-0 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveStepDetail(item)}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        Đọc chi tiết →
                      </button>
                      {isAdmin && (
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setEditJourneyModal({ isNew: false, stepIndex: idx, title: item.title, description: item.description })} className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 cursor-pointer">Sửa</button>
                          <button type="button" onClick={async () => { const next = startupJourney.filter((_, i) => i !== idx).map((st, i) => ({ ...st, step: i + 1 })); setStartupJourney(next); await persistSiteContentToCloud({ startupJourney: next }, true); }} className="rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 cursor-pointer">Xóa</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <ol className="hidden lg:block space-y-4">
              {startupJourney.map((item, idx) => (
                <li key={item.step + '-' + item.title} className="flex items-start gap-4">
                  <div className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#D4A853] text-[#1A3321] font-mono font-extrabold text-base flex items-center justify-center shadow-sm mt-1">
                    {item.step}
                  </div>
                  <div className="flex-1 bg-white border border-[#EAE5D9] rounded-2xl px-5 py-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#1A3321]">{item.title}</h3>
                      {isAdmin && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" onClick={() => setEditJourneyModal({ isNew: false, stepIndex: idx, title: item.title, description: item.description })} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 cursor-pointer">Sửa</button>
                          <button type="button" onClick={async () => { const next = startupJourney.filter((_, i) => i !== idx).map((st, i) => ({ ...st, step: i + 1 })); setStartupJourney(next); await persistSiteContentToCloud({ startupJourney: next }, true); }} className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 cursor-pointer">Xóa</button>
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-[#4A5550] mt-1 leading-relaxed">{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* SECTION 15: TUẦN HOÀN BAO BÌ & TÁC ĐỘNG DỰ ÁN (GỘP 2 CỘT GỌN GÀNG) */}
        <div id="tuan-hoan-tac-dong" className={(mobileTab === 'journey' && mobileJourneySubTab === 'steps' ? 'block ' : 'hidden ') + 'md:block w-full rounded-3xl overflow-hidden border border-emerald-900/15 shadow-sm scroll-mt-32'}>
          <div className="grid grid-cols-2 items-stretch">
            {/* CỘT 1: TRẢ 01 CHAI -> NHẬN 01 ĐIỂM HẠT LÀNH */}
            <section className="bg-[#23382B] p-3 sm:p-6 lg:p-7 flex flex-col">
              <div className="mb-3 sm:mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="mb-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-emerald-300">TUẦN HOÀN BAO BÌ</p>
                  <h2 className="font-sans lining-nums text-xs sm:text-base lg:text-lg font-extrabold text-white leading-snug">
                    Trả 01 chai → Nhận 01 điểm Hạt Lành
                  </h2>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setEditImpactModal({ section: 'circular', isNew: true, id: null, title: '', description: '' })}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-white shadow-sm hover:bg-emerald-600 cursor-pointer"
                  >
                    <Icon name="Plus" className="w-3.5 h-3.5" />
                    <span>Thêm thẻ</span>
                  </button>
                )}
              </div>
              <div className="space-y-2 sm:space-y-3 flex-1">
                {circularItems.map((item) => (
                  <article key={item.id} className="flex flex-col justify-between rounded-xl sm:rounded-2xl bg-[#E6E8E7] p-2.5 sm:p-4 text-[#1E2E24] shadow-2xs">
                    <div>
                      <h3 className="font-display mb-1 text-xs sm:text-base font-bold text-[#1B2B21] leading-snug">{item.title}</h3>
                      <p className="text-[11px] sm:text-xs lg:text-sm leading-relaxed text-[#38493F]">{item.description}</p>
                    </div>
                    {isAdmin && (
                      <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-black/10 pt-2">
                        <button type="button" onClick={() => setEditImpactModal({ section: 'circular', isNew: false, ...item })} className="rounded-md bg-white px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-emerald-800 cursor-pointer">Sửa</button>
                        <button type="button" onClick={async () => { const next = circularItems.filter((x) => x.id !== item.id); setCircularItems(next); await persistSiteContentToCloud({ circularItems: next }, true); }} className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-rose-700 cursor-pointer">Xóa</button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>

            {/* CỘT 2: TÁC ĐỘNG DỰ ÁN */}
            <section className="bg-[#F7F6F0] p-3 sm:p-6 lg:p-7 flex flex-col border-l border-emerald-900/10">
              <div className="mb-3 sm:mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="mb-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#2E5A40]">TÁC ĐỘNG DỰ ÁN</p>
                  <h2 className="font-display text-xs sm:text-lg lg:text-2xl font-extrabold tracking-tight text-[#1A2E22] leading-snug">
                    Đo giá trị, không tự tạo thành tích.
                  </h2>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setEditImpactModal({ section: 'impact', isNew: true, id: null, title: '', description: '' })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#23382B] px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-white shadow-sm hover:bg-[#19291F] cursor-pointer"
                  >
                    <Icon name="Plus" className="w-3.5 h-3.5" />
                    <span>Thêm mục</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-2.5 flex-1 content-start">
                {impactItems.map((item) => (
                  <article key={item.id} className="flex flex-col justify-between rounded-xl border border-stone-200/80 bg-white p-2.5 sm:p-3.5 shadow-2xs hover:bg-emerald-50/40 transition-colors">
                    <div>
                      <h3 className="mb-0.5 sm:mb-1 text-xs sm:text-sm font-bold text-[#1E5636] leading-snug">{item.title}</h3>
                      <p className="text-[11px] sm:text-xs leading-relaxed text-[#4A5550]">{item.description}</p>
                    </div>
                    {isAdmin && (
                      <div className="mt-2.5 flex items-center gap-1.5 border-t border-stone-100 pt-2">
                        <button type="button" onClick={() => setEditImpactModal({ section: 'impact', isNew: false, ...item })} className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-emerald-800 cursor-pointer">Sửa</button>
                        <button type="button" onClick={async () => { const next = impactItems.filter((x) => x.id !== item.id); setImpactItems(next); await persistSiteContentToCloud({ impactItems: next }, true); }} className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-rose-700 cursor-pointer">Xóa</button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* SECTION 16: GÓC LỜI NHẮN KHÁCH HÀNG */}
        <section id="loi-nhan-du-an" className={(mobileTab === 'products' ? 'block ' : 'hidden ') + 'md:block bg-white rounded-3xl p-5 sm:p-8 border border-[#EAE5D9] space-y-6 scroll-mt-24'}>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#16A34A]">KẾT NỐI CỘNG ĐỒNG · GÓC LỜI NHẮN</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14532D] mt-1">
              Gửi Lời Nhắn Đồng Hành Cùng Hạt Lành Tràng Xá
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSendMessage} className="lg:col-span-5 bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl p-5 space-y-3">
              <input required placeholder="Họ và tên của bạn *" value={msgForm.sender_name} onChange={(e) => setMsgForm({ ...msgForm, sender_name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm" />
              <input placeholder="Vai trò (VD: Khách hàng yêu nông sản sạch)" value={msgForm.sender_role} onChange={(e) => setMsgForm({ ...msgForm, sender_role: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm" />
              <input placeholder="Số điện thoại (tùy chọn — chỉ Admin thấy)" value={msgForm.phone} onChange={(e) => setMsgForm({ ...msgForm, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm" />
              <textarea required rows={3} placeholder="Nhập lời nhắn, góp ý hoặc lời chúc gửi nhóm dự án *" value={msgForm.content} onChange={(e) => setMsgForm({ ...msgForm, content: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm cursor-pointer">
                Gửi lời nhắn ngay
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {messages.map((m) => (
                <div key={m.id} className="p-4 rounded-2xl border border-emerald-200 bg-[#F7FDF9] flex justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-[#14532D]">{m.sender_name}</strong>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">{m.sender_role}</span>
                      {isAdmin && m.phone && <span className="text-[11px] font-mono text-emerald-800">SĐT: {m.phone}</span>}
                    </div>
                    <p className="text-sm text-[#2D3A30] leading-relaxed">{m.content}</p>
                  </div>
                  {isAdmin && (
                    <button type="button" onClick={() => handleDeleteMessage(m.id)} className="text-rose-700 hover:bg-rose-100 p-1.5 rounded-lg h-fit cursor-pointer" title="Xóa lời nhắn">
                      <Icon name="Trash2" className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 17: FOOTER 3 CỘT CHÍNH THỨC (GỌN ~2/5 TRANG TRÊN MOBILE) */}
      <footer className={((mobileTab === 'home' || mobileTab === 'account' || mobileTab === 'journey') ? 'block ' : 'hidden ') + 'md:block w-full bg-[#182B1E] text-[#F5F2EB] pt-4 md:pt-14 pb-20 md:pb-8 px-4 sm:px-6 md:px-10 font-sans'}>
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-x-3 gap-y-3 md:gap-10 pb-3.5 md:pb-12">
            <div className="col-span-2 md:col-span-5 space-y-1.5 md:space-y-3">
              <div className="flex items-center gap-2.5 md:gap-3.5">
                {brandLogo && (
                  <div className="w-9 h-9 md:w-16 md:h-16 rounded-full bg-white p-[3px] md:p-[4px] border-2 border-[#D4A853]/85 shadow-md shrink-0 overflow-hidden flex items-center justify-center">
                    <img src={brandLogo} alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng" className="w-full h-full object-contain block" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-sm md:text-2xl font-extrabold text-white tracking-tight leading-tight">Hạt Lành Tràng Xá</h3>
                  <p className="text-[10px] md:text-xs font-bold uppercase tracking-wider md:tracking-widest text-[#D4A853] mt-0.5 flex flex-wrap items-center gap-x-1">
                    <span className="whitespace-nowrap">Gieo Giá Trị Vàng</span>
                    <span>•</span>
                    <span className="whitespace-nowrap">Khởi nghiệp 2026</span>
                  </p>
                </div>
              </div>
              <p className="text-[11px] md:text-sm text-[#D1D8D3] leading-snug md:leading-relaxed">
                Dự án khởi nghiệp của học sinh Trường THCS Tràng Xá – Phân hiệu Đông Bo. Nâng tầm giá trị nông sản bản địa (lạc đỏ Tràng Xá, vừng, đỗ xanh, đỗ đen, mắc ca) kết hợp công nghệ số và truy xuất nguồn gốc QR minh bạch.
              </p>
            </div>
            <div className="col-span-1 md:col-span-3 space-y-1.5 md:space-y-3.5">
              <h4 className="text-xs md:text-base font-bold text-white">Khám phá</h4>
              <ul className="space-y-1 md:space-y-2.5 text-[11px] md:text-sm text-[#E5E9E6]">
                <li><button type="button" onClick={() => scrollTo('hanh-trinh-khoi-nghiep')} className="hover:text-[#D4A853] cursor-pointer text-left">Hành trình của hạt</button></li>
                <li><button type="button" onClick={() => scrollTo('hat-map')} className="hover:text-[#D4A853] cursor-pointer text-left">Hạt Map</button></li>
                <li><button type="button" onClick={() => scrollTo('hat-story')} className="hover:text-[#D4A853] cursor-pointer text-left">Hạt Story</button></li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      if (isAdmin) {
                        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
                        showToast('Bạn đang ở chế độ Quản trị viên (Admin)!');
                      } else {
                        setLoginUser('Hạt Lành Tràng Xá');
                        setLoginError('');
                        setLoginPass('');
                        setLoginOpen(true);
                      }
                    }}
                    className="mt-0.5 md:mt-1 px-2 py-1 md:px-3.5 md:py-2 bg-[#162b1e] hover:bg-emerald-900 border border-emerald-500/40 text-white text-[11px] md:text-sm font-medium rounded-lg transition cursor-pointer text-left leading-tight"
                  >
                    Trang dành cho giám khảo
                  </button>
                </li>
              </ul>
            </div>
            <div className="col-span-1 md:col-span-4">
              <h4 className="text-white font-bold text-xs md:text-lg mb-1.5 md:mb-4">Kết nối</h4>
              <div className="space-y-1 md:space-y-3 text-emerald-100/90 text-[11px] md:text-sm">
                <p className="break-all">
                  <a href="mailto:hatlanhtrangxa@gmail.com" className="hover:text-white transition-colors">
                    hatlanhtrangxa@gmail.com
                  </a>
                </p>
                <div className="flex items-center gap-1.5 md:gap-3 flex-wrap">
                  <a
                    href={'tel:' + phoneDisplay}
                    className="text-white font-bold text-xs md:text-lg tracking-wide hover:text-amber-300 transition-colors"
                  >
                    {phoneDisplay}
                  </a>
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <a
                      href="https://www.facebook.com/share/1R2xTq4BQM/?mibextid=wwXIfr"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Facebook Hạt Lành Tràng Xá"
                      aria-label="Facebook Hạt Lành Tràng Xá"
                      className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:scale-110 transition-transform shadow-sm"
                    >
                      <svg className="w-3 h-3 md:w-4 md:h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                      </svg>
                    </a>
                    <a
                      href={'https://zalo.me/' + String(phoneDisplay || '0817822301').replace(/[^0-9]/g, '')}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={'Chat Zalo: ' + phoneDisplay}
                      aria-label={'Chat Zalo: ' + phoneDisplay}
                      className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-[#0068FF] text-white flex items-center justify-center hover:scale-110 transition-transform shadow-sm font-bold text-[9px] md:text-[11px] tracking-tighter"
                    >
                      Zalo
                    </a>
                  </div>
                </div>
                <p className="text-white font-semibold leading-tight">Trường THCS Tràng Xá – Phân hiệu Đông Bo</p>
                <p className="text-white font-semibold leading-tight">Xã Tràng Xá, tỉnh Thái Nguyên</p>
              </div>
            </div>
          </div>
          <div className="border-t border-[#2A4031] pt-2.5 md:pt-6 flex flex-wrap items-center justify-between gap-2 md:gap-4 text-[10px] md:text-xs text-[#9AA89F]">
            <p className="text-stone-300">© 2026 Hạt Lành Tràng Xá – Gieo Giá Trị Vàng.</p>
            <div className="visitor-counter scale-90 origin-left md:scale-100" aria-live="polite">
              <span className="pulse-dot" aria-hidden="true" />
              <span>Lượt truy cập:</span>
              <strong id="visit-count">{visitCount !== null ? visitCount.toLocaleString('vi-VN') : 'Đang tải...'}</strong>
            </div>
            <p className="tracking-wide text-[#B4C2B9]">Local × Modern × Natural × Technology × Storytelling</p>
            <div className="inline-flex items-center gap-1 p-0.5 md:p-1 rounded-full bg-black/25 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  if (isAdmin) {
                    setOrdersModalOpen(true);
                  } else {
                    setLoginOpen(true);
                  }
                }}
                className={
                  'inline-flex items-center gap-1 md:gap-1.5 px-2.5 md:px-3 py-0.5 md:py-1 rounded-full text-[11px] md:text-xs font-medium transition cursor-pointer whitespace-nowrap ' +
                  (isAdmin
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30'
                    : 'bg-white text-emerald-900 hover:bg-stone-100')
                }
                title={isAdmin ? 'Mở quản lý Admin' : 'Đăng nhập Quản trị viên (Admin)'}
              >
                <Icon name="ShieldCheck" className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
                <span>{isAdmin ? (pendingOrdersCount > 0 ? 'Đang là Admin (' + pendingOrdersCount + ')' : 'Đang là Admin') : 'Admin'}</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleLogout()}
                  className="inline-flex items-center gap-1 px-2.5 md:px-3 py-0.5 md:py-1 rounded-full text-[11px] md:text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer whitespace-nowrap"
                  title="Thoát chế độ Quản trị (Admin)"
                >
                  <Icon name="LogOut" className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
                  <span>Thoát</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* BOTTOM TAB BAR 5 TAB CỐ ĐỊNH DƯỚI ĐÁY MÀN HÌNH (CHỈ HIỆN TRÊN MOBILE < 768px) */}
      <nav
        aria-label="Điều hướng chính di động"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-gradient-to-r from-[#DCFCE7]/95 via-[#ECFDF5]/95 to-[#D1FAE5]/95 backdrop-blur-md border-t-2 border-[#4ADE80]/60 shadow-[0_-6px_20px_rgba(22,101,52,0.12)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-5 h-[62px] max-w-lg mx-auto px-1">
          {[
            {
              key: 'home',
              label: 'Trang chủ',
              isAct: mobileTab === 'home',
              onClick: () => switchMobileTab('home'),
            },
            {
              key: 'hat',
              label: 'Hạt',
              isAct: mobileTab === 'products',
              onClick: () => switchMobileTab('products'),
            },
            {
              key: 'map',
              label: 'Map',
              isAct: mobileTab === 'explore' && mobileExploreSubTab === 'map',
              onClick: () => {
                setMobileExploreSubTab('map');
                switchMobileTab('explore');
                setActiveTab('hat-map');
              },
            },
            {
              key: 'qr',
              label: 'Quét QR',
              isAct: mobileTab === 'explore' && mobileExploreSubTab !== 'map',
              onClick: () => {
                setMobileExploreSubTab('passport');
                switchMobileTab('explore');
                setActiveTab('qr-passport');
              },
            },
            {
              key: 'group',
              label: 'Nhóm',
              isAct: mobileTab === 'journey' || mobileTab === 'account',
              onClick: () => {
                setMobileJourneySubTab('evidence');
                switchMobileTab('journey');
                setActiveTab('evidence');
              },
            },
          ].map(({ key, label, isAct, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              className={
                'relative flex flex-col items-center justify-center gap-0.5 my-1 mx-0.5 rounded-xl cursor-pointer transition-all ' +
                (isAct
                  ? 'bg-[#BBF7D0]/85 text-[#14532D] border border-[#4ADE80]/70 shadow-2xs'
                  : 'text-[#166534]/75 hover:bg-[#DCFCE7]/60')
              }
            >
              {isAct && <span className="absolute -top-1 inset-x-3 h-[2.5px] rounded-b-full bg-[#16A34A]" />}
              <span className="relative">
                {key === 'home' && <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={isAct ? 2.4 : 2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z" /></svg>}
                {key === 'hat' && <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={isAct ? 2.4 : 2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21V9m0 0c0-4 3-6 7-6 0 4-2 7-7 7m0-1c0-3.5-2.5-5.5-6-5.5 0 3.5 2 6 6 6" /></svg>}
                {key === 'map' && <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={isAct ? 2.4 : 2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.686-6-11a6 6 0 1 1 12 0c0 5.314-6 11-6 11z" /><circle cx="12" cy="10" r="2.2" /></svg>}
                {key === 'qr' && <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={isAct ? 2.4 : 2} viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path strokeLinecap="round" strokeLinejoin="round" d="M14 14h3v3h-3zm4 4h3v3h-3zm-4 3h2m5-7h-2" /></svg>}
                {key === 'group' && <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={isAct ? 2.4 : 2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="3.5" /><path strokeLinecap="round" strokeLinejoin="round" d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a3.5 3.5 0 0 1 0 6.75" /></svg>}
                {key === 'hat' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-black flex items-center justify-center leading-none">
                    {cartCount}
                  </span>
                )}
                {key === 'group' && isAdmin && pendingOrdersCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </span>
              <span className={'text-[11px] leading-tight whitespace-nowrap ' + (isAct ? 'font-extrabold text-[#14532D]' : 'font-semibold')}>
                {label}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {/* MODAL CHI TIẾT NGƯỜI GIEO HẠT (2 CỘT) */}
      {selectedPerson && (
        <div onClick={() => setSelectedPerson(null)} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div onClick={(e) => e.stopPropagation()} className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl relative my-auto">
            <button type="button" onClick={() => setSelectedPerson(null)} className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white text-gray-600 hover:text-red-600 flex items-center justify-center shadow-md cursor-pointer">
              <Icon name="X" className="w-5 h-5" />
            </button>
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 bg-[#EFECE3] p-6 flex flex-col justify-center items-center">
                <div className="w-full aspect-[4/5] max-h-[380px] rounded-2xl overflow-hidden border-4 border-white shadow-md bg-white flex items-center justify-center">
                  {selectedPerson.photoUrl ? (
                    <img src={selectedPerson.photoUrl} alt={selectedPerson.name} className="w-full h-full object-cover object-top" />
                  ) : (
                    <div className="text-center p-4 text-[#1E5631]/70">
                      <Icon name="Users" className="w-12 h-12 mx-auto" />
                      <p className="text-xs font-bold mt-2">{selectedPerson.name}</p>
                    </div>
                  )}
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1E5631] text-white text-xs font-bold">
                  {selectedPerson.badge || selectedPerson.group}
                </span>
              </div>
              <div className="md:col-span-7 p-6 sm:p-8 bg-white flex flex-col justify-between max-h-[85vh] overflow-y-auto">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#D4A853] mb-1">HỒ SƠ NGƯỜI GIEO HẠT • HẠT LÀNH TRÀNG XÁ</p>
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E5631]">{selectedPerson.name}</h3>
                  <p className="text-sm sm:text-base font-semibold text-[#374151] mt-1">{selectedPerson.role}</p>
                  {selectedPerson.quote && (
                    <div className="mt-4 bg-[#FAF5E6] border-l-4 border-[#D4A853] rounded-r-xl p-4 text-sm text-[#7A5210] italic">
                      “{selectedPerson.quote}”
                    </div>
                  )}
                  <div className="mt-5">
                    <h4 className="text-sm font-extrabold uppercase tracking-wide text-[#1A3321] mb-2.5">Vai trò &amp; Đóng góp trong dự án</h4>
                    <ul className="space-y-2">
                      {parseLines(selectedPerson.tasks).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-[#374151] leading-relaxed">
                          <span className="text-[#1E5631] font-bold">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {selectedPerson.classOrUnit && (
                  <div className="mt-6 pt-4 border-t border-[#EAE5D9] text-xs text-[#6B7280]">
                    Đơn vị: <strong className="text-[#1A3321]">{selectedPerson.classOrUnit}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PHÓNG TO ẢNH MINH CHỨNG */}
      {lightboxPhoto && (
        <div onClick={() => setLightboxPhoto(null)} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="relative bg-black max-h-[75vh] flex items-center justify-center">
              <img src={lightboxPhoto.imageUrl} alt={lightboxPhoto.title} className="max-h-[75vh] w-auto object-contain" />
              <button type="button" onClick={() => setLightboxPhoto(null)} className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-stone-900 cursor-pointer">
                <Icon name="X" className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <p className="font-mono text-xs font-bold text-[#16A34A]">{lightboxPhoto.date}</p>
              <h3 className="font-display font-extrabold text-base text-[#14532D] mt-0.5">{lightboxPhoto.title}</h3>
              {lightboxPhoto.note && <p className="text-sm text-[#1E2E20] mt-1">{lightboxPhoto.note}</p>}
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT SẢN PHẨM & ĐÁNH GIÁ KHÁCH HÀNG */}
      {activeProduct && (() => {
        const activeSummary = computeProductReviewSummaryStandalone(productReviews, activeProduct.id, activeProduct.rating);
        const activeDetailReviews = getProductReviewsDetailStandalone(productReviews, activeProduct.id);
        const activeUnitLabel = getProductUnitLabelStandalone(activeProduct.packaging);
        const activeVerifiedMatch = reviewLookupInput.trim()
          ? findVerifiedOrderForProductStandalone(orders, activeProduct.id, activeProduct.name, reviewLookupInput)
          : null;
        const STAR_TEXT = { 1: 'Chưa hài lòng', 2: 'Cần cải thiện', 3: 'Bình thường', 4: 'Rất ngon', 5: 'Tuyệt vời!' };
        return (
          <div onClick={() => setActiveProduct(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
              <div className="overflow-y-auto">
                {activeProduct.imageUrl && <img src={activeProduct.imageUrl} alt={activeProduct.name} className="w-full h-56 sm:h-64 object-cover object-center" />}
                <div className="p-5 sm:p-6 space-y-3">
                  <h3 className="font-display text-2xl font-bold text-[#14532D]">{activeProduct.name}</h3>
                  <div className="flex items-center flex-wrap gap-x-1.5 gap-y-1 text-xs font-medium text-[#526355]">
                    <span className="inline-flex items-center gap-0.5 text-[#F2A31B]">
                      <GoldStarIcon className="w-3.5 h-3.5" />
                      <strong className="font-bold tabular-nums text-[#B45309]">{activeSummary.averageRating.toFixed(1)}</strong>
                      {activeSummary.hasReviews && (
                        <span className="text-[#526355] font-normal ml-0.5">({activeSummary.totalReviews} đánh giá)</span>
                      )}
                    </span>
                    <span className="text-stone-300" aria-hidden="true">•</span>
                    <span>Đã bán <strong className="font-mono font-bold text-[#1E3A24]">{getProductSoldCountStandalone(activeProduct).toLocaleString('vi-VN')}</strong> {activeUnitLabel}</span>
                    <span className="text-stone-300" aria-hidden="true">•</span>
                    <span className="text-[#15803D] font-semibold">Truy xuất nguồn gốc QR</span>
                  </div>
                  <p className="font-mono text-xl font-extrabold text-[#16A34A]">{formatVND(activeProduct.price)} · {activeProduct.packaging}</p>
                  <p className="text-sm text-[#374151] leading-relaxed">{activeProduct.description}</p>
                  <p className="text-xs bg-[#F0FDF4] p-3 rounded-xl text-[#14532D]">
                    <strong>Thành phần:</strong>{' '}
                    {isMuoiVungTargetStandalone(activeProduct)
                      ? MUOI_VUNG_INGREDIENTS_STANDALONE
                      : isKeoLacTargetStandalone(activeProduct)
                        ? KEO_LAC_INGREDIENTS_STANDALONE
                        : isSuaHatTargetStandalone(activeProduct)
                          ? cleanNutMilkTextStandalone(activeProduct.ingredients)
                          : activeProduct.ingredients}
                  </p>
                  {isSuaHatTargetStandalone(activeProduct) && (
                    <p className="text-xs bg-rose-50 border border-rose-200/70 p-2.5 rounded-xl text-rose-800">
                      <strong>Hạn sử dụng:</strong> {SUA_HAT_HSD_TEXT_STANDALONE}
                    </p>
                  )}
                  {isKeoLacTargetStandalone(activeProduct) && (
                    <p className="text-xs bg-emerald-50 border border-emerald-200/70 p-2.5 rounded-xl text-emerald-900">
                      <strong>NSX &amp; Hạn sử dụng:</strong> NSX {KEO_LAC_MFG_VN_STANDALONE} · HSD: {KEO_LAC_HSD_TEXT_STANDALONE}
                    </p>
                  )}
                  {isMuoiVungTargetStandalone(activeProduct) && (
                    <p className="text-xs bg-emerald-50 border border-emerald-200/70 p-2.5 rounded-xl text-emerald-900">
                      <strong>NSX &amp; Hạn sử dụng:</strong> NSX {MUOI_VUNG_MFG_VN_STANDALONE} · HSD: {MUOI_VUNG_HSD_TEXT_STANDALONE}
                    </p>
                  )}
                  <div className="flex gap-2 pt-2">
                    <button type="button" onClick={() => { handleQuickOrder(activeProduct); setActiveProduct(null); }} className="flex-1 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm cursor-pointer">
                      Đặt mua ngay
                    </button>
                    <button type="button" onClick={() => setActiveProduct(null)} className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-bold cursor-pointer">
                      Đóng
                    </button>
                  </div>
                </div>

                {/* KHỐI ĐÁNH GIÁ & GÓP Ý TỪ KHÁCH HÀNG ĐÃ MUA */}
                <div className="border-t border-emerald-900/10 bg-[#FAF8F2] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-lg font-bold text-[#14532D]">Đánh giá & Góp ý từ khách hàng</h4>
                      <p className="text-xs text-[#526355]">Điểm sao trung bình và nhận xét xác thực từ đơn hàng đã mua</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setShowReviewForm((prev) => !prev); setReviewFormError(''); setReviewFormSuccess(''); }}
                      className="px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] text-[#FEF08A] text-xs font-bold cursor-pointer"
                    >
                      {showReviewForm ? 'Ẩn biểu mẫu' : '✍️ Viết đánh giá'}
                    </button>
                  </div>

                  {/* Tổng quan điểm sao trung bình (COUNT + ROUND(AVG(rating), 1)) */}
                  <div className="bg-white rounded-2xl border border-emerald-900/10 p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-4 flex flex-col items-center justify-center text-center sm:border-r sm:border-emerald-900/10 sm:pr-4">
                      <div className="flex items-baseline gap-1">
                        <span className="font-mono text-3xl font-extrabold text-[#B45309] tabular-nums">{activeSummary.averageRating.toFixed(1)}</span>
                        <span className="text-xs font-semibold text-[#526355]">/ 5.0</span>
                      </div>
                      <div className="flex items-center gap-0.5 my-1">
                        {[1, 2, 3, 4, 5].map((sv) => (
                          <GoldStarIcon key={sv} className={'w-4 h-4 ' + (sv <= Math.round(activeSummary.averageRating) ? 'opacity-100' : 'opacity-25')} />
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-[#14532D]">
                        {activeSummary.totalReviews > 0 ? (activeSummary.totalReviews + ' lượt đánh giá') : 'Chưa có góp ý chi tiết'}
                      </span>
                    </div>
                    <div className="sm:col-span-8 space-y-1.5">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const cnt = activeSummary.breakdown[star] || 0;
                        const pct = activeSummary.totalReviews > 0 ? Math.round((cnt / activeSummary.totalReviews) * 100) : 0;
                        return (
                          <div key={star} className="flex items-center gap-2 text-xs">
                            <span className="w-8 font-mono font-semibold text-[#526355] inline-flex items-center gap-0.5 shrink-0">
                              {star}<GoldStarIcon className="w-3 h-3" />
                            </span>
                            <div className="flex-1 h-2 rounded-full bg-stone-100 overflow-hidden">
                              <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: pct + '%' }} />
                            </div>
                            <span className="w-8 text-right font-mono text-[11px] text-[#526355] tabular-nums">{cnt}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {reviewFormSuccess && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                      ✅ {reviewFormSuccess}
                    </div>
                  )}

                  {showReviewForm && (
                    <form onSubmit={handleSubmitProductReviewStandalone} className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#14532D]">Chọn số sao đánh giá:</span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setReviewRatingInput(s)}
                              className="p-1 cursor-pointer"
                              aria-label={'Chọn ' + s + ' sao'}
                            >
                              <GoldStarIcon className={'w-6 h-6 ' + (s <= reviewRatingInput ? 'opacity-100 scale-105' : 'opacity-25')} />
                            </button>
                          ))}
                          <span className="ml-1.5 text-xs font-bold text-[#B45309]">{reviewRatingInput}/5 · {STAR_TEXT[reviewRatingInput]}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#14532D]">Xác thực đơn đã mua (Nhập SĐT đặt hàng hoặc Mã đơn)</label>
                        <input
                          type="text"
                          value={reviewLookupInput}
                          onChange={(e) => { setReviewLookupInput(e.target.value); setReviewFormError(''); }}
                          placeholder="Ví dụ: 0912345678 hoặc DH-2026-1234"
                          className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
                        />
                        {activeVerifiedMatch ? (
                          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                            ✓ Đã xác thực đơn <strong>#{activeVerifiedMatch.orderCode}</strong> · Khách: <strong>{activeVerifiedMatch.customerName}</strong> · Đã mua <strong>{activeVerifiedMatch.purchasedQuantity} {activeUnitLabel}</strong>
                          </div>
                        ) : (reviewLookupInput.trim().length >= 4 && !isAdmin) ? (
                          <p className="text-[11px] text-amber-700">Chưa khớp đơn hàng nào mua sản phẩm này theo SĐT / Mã đơn vừa nhập.</p>
                        ) : null}
                      </div>

                      {isAdmin && !activeVerifiedMatch && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-amber-900 mb-1">Admin ghi nhận khách mua trực tiếp (Họ tên)</label>
                            <input
                              type="text"
                              value={reviewManualName}
                              onChange={(e) => setReviewManualName(e.target.value)}
                              placeholder="Tên khách hàng..."
                              className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-amber-900 mb-1">Số lượng đã mua</label>
                            <input
                              type="number"
                              min={1}
                              value={reviewManualQty}
                              onChange={(e) => setReviewManualQty(Math.max(1, Number(e.target.value) || 1))}
                              className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs font-mono"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-[#14532D] mb-1">Góp ý & Cảm nhận về sản phẩm</label>
                        <textarea
                          rows={3}
                          value={reviewCommentInput}
                          onChange={(e) => { setReviewCommentInput(e.target.value); setReviewFormError(''); }}
                          placeholder="Chia sẻ cảm nhận về độ giòn, mùi thơm, đóng gói..."
                          className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
                        />
                      </div>

                      {reviewFormError && <p className="text-xs font-semibold text-rose-600">{reviewFormError}</p>}

                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowReviewForm(false)} className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer">Hủy</button>
                        <button type="submit" disabled={reviewSubmitting} className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs font-bold cursor-pointer">
                          {reviewSubmitting ? 'Đang gửi...' : 'Gửi đánh giá xác thực'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Danh sách góp ý chi tiết (ORDER BY created_at DESC) */}
                  {activeDetailReviews.length === 0 ? (
                    <div className="bg-white/80 rounded-2xl border border-dashed border-emerald-900/15 p-4 text-center space-y-1">
                      <p className="text-sm font-semibold text-[#14532D]">Chưa có nhận xét chi tiết cho sản phẩm này</p>
                      <p className="text-xs text-[#526355]">Khách hàng đã đặt mua sản phẩm có thể bấm "Viết đánh giá" bằng SĐT hoặc mã đơn hàng.</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {activeDetailReviews.map((rev) => (
                        <article key={rev.id} className="bg-white rounded-2xl border border-emerald-900/10 p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-full bg-[#DCFCE7] text-[#14532D] font-bold text-xs flex items-center justify-center shrink-0">
                                {String(rev.customerName || 'K').trim().charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-bold text-[#1C2A1E] truncate">{rev.customerName}</span>
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#15803D]">
                                    ✓ Đã mua {rev.purchasedQuantity} {activeUnitLabel}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="inline-flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((s) => (
                                      <GoldStarIcon key={s} className={'w-3 h-3 ' + (s <= rev.rating ? 'opacity-100' : 'opacity-25')} />
                                    ))}
                                  </span>
                                  <span className="text-[11px] text-[#526355]">{formatReviewDateStandalone(rev.createdAt)}</span>
                                </div>
                              </div>
                            </div>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleDeleteProductReviewStandalone(rev.id)}
                                className="px-2 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                          {rev.comment && <p className="text-sm text-[#374151] leading-relaxed pl-0 sm:pl-10">{rev.comment}</p>}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL PHÁT VIDEO */}
      {playingVideo && (
        <div onClick={() => setPlayingVideo(null)} className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-[#14532D] text-white flex items-center justify-between">
              <strong className="text-sm truncate">{playingVideo.title}</strong>
              <button type="button" onClick={() => setPlayingVideo(null)} className="px-2.5 py-1 rounded-lg bg-white/15 text-xs font-bold cursor-pointer">Đóng</button>
            </div>
            <div className="aspect-video bg-black">
              {(() => {
                const videoHref = playingVideo.url || playingVideo.videoUrl || '';
                const info = getEmbedVideoInfo(videoHref);
                if (!info) return <div className="w-full h-full flex items-center justify-center text-white text-sm p-6"><a href={videoHref} target="_blank" rel="noopener noreferrer" className="underline">Mở liên kết video ↗</a></div>;
                if (info.type === 'video') return <video src={info.src} controls autoPlay className="w-full h-full" />;
                return <iframe src={info.src} className="w-full h-full border-0" allow="autoplay; encrypted-media" allowFullScreen title={playingVideo.title} />;
              })()}
            </div>
          </div>
        </div>
      )}

      {/* BẢNG ĐẶT HÀNG NHANH 1 CHẠM (MOBILE BOTTOM SHEET / DESKTOP CENTERED MODAL) */}
      {cartOpen && (
        <div onClick={handleCloseCheckoutModal} className="fixed inset-0 z-50 bg-[#142818]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="hltx-sheet-up bg-[#FFFDF7] w-full max-w-2xl max-h-[90vh] sm:max-h-[92vh] rounded-t-3xl sm:rounded-3xl border-t sm:border border-emerald-300 shadow-2xl flex flex-col overflow-hidden">
            <div className="sm:hidden bg-[#F0FDF4] pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-emerald-900/20" aria-hidden="true" />
            </div>
            <div className="px-4 sm:px-6 py-3 sm:py-3.5 bg-[#F0FDF4] border-b border-emerald-200 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#14532D] truncate">
                  {confirmedOrderSlip ? 'Phiếu Xác Nhận Đặt Hàng' : 'Đặt Hàng Nhanh — Hạt Lành Tràng Xá'}
                </h3>
                <p className="text-[11.5px] text-[#15803D] font-medium truncate">
                  {confirmedOrderSlip ? ('Mã đơn #' + confirmedOrderSlip.orderCode + ' đã gửi tức thì') : ('Thanh toán khi nhận hàng (COD) · Hotline ' + phoneDisplay)}
                </p>
              </div>
              <button type="button" onClick={handleCloseCheckoutModal} className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-[#14532D] hover:bg-emerald-100 cursor-pointer shrink-0">
                Đóng ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
              {confirmedOrderSlip ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#E8F5E9] border border-emerald-300 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-extrabold text-base text-[#15803D]">✓ Đặt hàng thành công!</span>
                      <span className="font-mono text-xs font-extrabold text-[#14532D] bg-white px-2.5 py-1 rounded-lg border border-emerald-300">#{confirmedOrderSlip.orderCode}</span>
                    </div>
                    <p className="text-sm text-[#1C2A1E]">
                      Đơn hàng của bạn đã được đồng bộ trực tiếp tới xưởng <strong>Hạt Lành Tràng Xá</strong>. Hỗ trợ nhanh: <a href={'tel:' + phoneDisplay} className="font-mono font-bold text-[#15803D] underline">{phoneDisplay}</a>.
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-2 text-sm">
                    <div className="flex justify-between gap-3"><span className="text-stone-500">Người nhận</span><span className="font-bold text-[#14532D] text-right">{confirmedOrderSlip.customerName}</span></div>
                    <div className="flex justify-between gap-3"><span className="text-stone-500">Số điện thoại</span><span className="font-mono font-bold text-[#14532D] text-right">{confirmedOrderSlip.customerPhone}</span></div>
                    <div className="flex justify-between gap-3"><span className="text-stone-500 shrink-0">Địa chỉ</span><span className="text-right">{confirmedOrderSlip.customerAddress}</span></div>
                    {confirmedOrderSlip.note && <div className="flex justify-between gap-3"><span className="text-stone-500 shrink-0">Ghi chú</span><span className="text-right italic text-stone-600">{confirmedOrderSlip.note}</span></div>}
                  </div>
                  <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-2 text-sm">
                    <p className="text-xs font-bold uppercase text-[#15803D]">Sản phẩm đã đặt</p>
                    {confirmedOrderSlip.items.map((it) => (
                      <div key={it.id} className="flex justify-between gap-2">
                        <span><strong>{it.name}</strong> <span className="font-mono text-stone-500">× {it.qty}</span></span>
                        <span className="font-mono font-bold text-[#14532D]">{formatVND(it.price * it.qty)}</span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-emerald-100 flex justify-between text-stone-600">
                      <span>Phí giao hàng</span>
                      <span className="font-mono font-semibold text-[#15803D]">{confirmedOrderSlip.shippingFee === 0 ? 'Miễn phí' : formatVND(confirmedOrderSlip.shippingFee)}</span>
                    </div>
                    <div className="flex justify-between font-extrabold text-base text-[#16A34A]">
                      <span>Tổng thanh toán (COD)</span>
                      <span className="font-mono">{formatVND(confirmedOrderSlip.totalAmount)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => { handleCloseCheckoutModal(); setOrderLookupOpen(true); }}
                      className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm cursor-pointer"
                    >
                      🚚 Theo dõi quá trình giao hàng
                    </button>
                    <button type="button" onClick={handleCloseCheckoutModal} className="w-full py-3.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm cursor-pointer">
                      Tiếp tục xem gian hàng
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#15803D]">1. Sản phẩm đặt mua ({cartCount})</p>
                      <button
                        type="button"
                        onClick={() => setShowAddMoreInCheckout((v) => !v)}
                        className="px-3 py-1.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#14532D] border border-emerald-300 text-xs font-extrabold cursor-pointer"
                      >
                        + Thêm sản phẩm khác {showAddMoreInCheckout ? '▲' : '▼'}
                      </button>
                    </div>

                    {cart.length === 0 ? (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center text-sm text-amber-900">
                        Chưa chọn sản phẩm nào. Hãy chọn món bên dưới để đặt nhanh nhé!
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {cart.map((item) => (
                          <div key={item.product.id} className="p-3 rounded-2xl bg-white border border-emerald-200 flex items-center gap-3">
                            {item.product.imageUrl && (
                              <img src={item.product.imageUrl} alt={item.product.name} className="w-14 h-14 rounded-xl object-cover object-center shrink-0 border border-emerald-100" />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-bold text-sm text-[#14532D] leading-snug">{item.product.name}</p>
                                  <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-[#526355] mt-0.5">
                                    <span className="inline-flex items-center gap-0.5 text-[#F2A31B]">
                                      <GoldStarIcon className="w-3 h-3" />
                                      <strong className="font-bold tabular-nums text-[#B45309]">{formatProductRatingStandalone(item.product.rating)}</strong>
                                    </span>
                                    <span className="text-stone-300" aria-hidden="true">•</span>
                                    <span>Đã bán <strong className="font-mono font-bold text-[#1E3A24]">{getProductSoldCountStandalone(item.product).toLocaleString('vi-VN')}</strong> sản phẩm</span>
                                    <span className="text-stone-300" aria-hidden="true">•</span>
                                    <span className="text-[#15803D] font-semibold">Truy xuất nguồn gốc QR</span>
                                  </div>
                                  <p className="text-xs text-stone-500 mt-0.5">{item.product.packaging} · Đơn giá: <span className="font-mono font-semibold text-[#15803D]">{formatVND(item.product.price)}</span></p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setCart((p) => p.filter((x) => x.product.id !== item.product.id))}
                                  className="text-xs font-bold text-stone-400 hover:text-rose-600 px-1.5 py-0.5 cursor-pointer"
                                  title="Bỏ sản phẩm"
                                >
                                  ✕
                                </button>
                              </div>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                {(() => {
                                  const liveProd = products.find((p) => p.id === item.product.id) || item.product;
                                  const maxStock = Math.max(0, Math.round(Number(liveProd.stock) || 0));
                                  const atLimit = maxStock > 0 && item.qty >= maxStock;
                                  return (
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <div className="inline-flex items-center border border-emerald-300 rounded-xl overflow-hidden bg-[#F8FAF4]">
                                        <button type="button" onClick={() => setCart((p) => p.map((x) => (x.product.id === item.product.id ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0))} className="w-9 h-9 font-bold text-base text-[#14532D] hover:bg-[#DCFCE7] cursor-pointer">-</button>
                                        <span className="w-9 text-center font-mono font-extrabold text-sm bg-white h-9 inline-flex items-center justify-center border-x border-emerald-200">{item.qty}</span>
                                        <button
                                          type="button"
                                          disabled={atLimit || maxStock <= 0}
                                          onClick={() => {
                                            if (item.qty >= maxStock) {
                                              showToast('"' + item.product.name + '" chỉ còn ' + maxStock + ' phần trong kho.');
                                              return;
                                            }
                                            setCart((p) => p.map((x) => (x.product.id === item.product.id ? { ...x, qty: Math.min(maxStock, x.qty + 1) } : x)));
                                          }}
                                          className="w-9 h-9 font-bold text-base text-[#14532D] hover:bg-[#DCFCE7] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                        >
                                          +
                                        </button>
                                      </div>
                                      <span className="text-[11px] font-medium text-stone-500">
                                        {maxStock > 0 ? ('Kho còn ' + maxStock) : 'Hết hàng'}
                                      </span>
                                    </div>
                                  );
                                })()}
                                <span className="font-mono font-extrabold text-sm text-[#16A34A]">{formatVND((Number(item.product.price) || 0) * item.qty)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {showAddMoreInCheckout && (
                      <div className="p-3.5 rounded-2xl bg-[#F0FDF4] border border-dashed border-[#16A34A]/60 space-y-2">
                        <p className="text-xs font-extrabold text-[#14532D]">Chọn mua kèm đặc sản Hạt Lành Tràng Xá:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {activeProductsAll.map((prod) => {
                            const inCart = cart.find((x) => x.product.id === prod.id);
                            return (
                              <button
                                key={prod.id}
                                type="button"
                                onClick={() => handleAddExtraProduct(prod)}
                                className="flex items-center gap-2 p-2 rounded-xl bg-white hover:bg-[#DCFCE7]/60 border border-emerald-200 text-left cursor-pointer"
                              >
                                {prod.imageUrl && <img src={prod.imageUrl} alt={prod.name} className="w-10 h-10 rounded-lg object-cover object-center shrink-0" />}
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold text-[#14532D] truncate">{prod.name}</p>
                                  <p className="text-[11px] font-mono font-bold text-[#16A34A]">{formatVND(prod.price)}</p>
                                </div>
                                <span className="px-2 py-1 rounded-lg bg-[#16A34A] text-white text-[11px] font-extrabold shrink-0">
                                  {inCart ? ('+1 (' + inCart.qty + ')') : '+ Thêm'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {cart.length > 0 && (
                      <div className="p-3.5 rounded-2xl bg-white border border-emerald-200 space-y-2 text-sm">
                        <div className="p-2.5 rounded-xl bg-[#E8F5E9] text-xs text-[#14532D]">
                          {remainingForFreeShip > 0 ? (
                            <span>Mua thêm <strong className="font-mono text-[#15803D]">{formatVND(remainingForFreeShip)}</strong> để được <strong>miễn phí giao hàng toàn quốc</strong> (đơn từ {formatVND(FREE_SHIP_THRESHOLD)}).</span>
                          ) : (
                            <span className="font-bold text-[#15803D]">✓ Đơn hàng của bạn được MIỄN PHÍ giao hàng toàn quốc!</span>
                          )}
                        </div>
                        <div className="flex justify-between text-stone-600"><span>Tiền hàng ({cartCount} sản phẩm)</span><span className="font-mono font-semibold">{formatVND(cartSubtotal)}</span></div>
                        <div className="flex justify-between text-stone-600"><span>Phí giao hàng</span><span className="font-mono font-semibold text-[#15803D]">{cartShippingFee === 0 ? 'Miễn phí (0đ)' : formatVND(cartShippingFee)}</span></div>
                        <div className="flex justify-between font-extrabold text-base text-[#14532D] pt-2 border-t border-emerald-100"><span>Tổng thanh toán (COD)</span><span className="font-mono text-[#16A34A]">{formatVND(cartTotalAmount)}</span></div>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSubmitOrder} className="space-y-3 pt-4 border-t border-emerald-200">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#15803D]">2. Thông tin người nhận hàng</p>
                    {orderFormError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{orderFormError}</div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#14532D] mb-1">Họ và tên người nhận *</label>
                        <input required placeholder="VD: Nguyễn Thị Lan" value={orderForm.name} onChange={(e) => setOrderForm({ ...orderForm, name: e.target.value })} className="w-full px-3.5 py-3 rounded-xl border border-emerald-300 bg-white text-base sm:text-sm min-h-[46px]" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#14532D] mb-1">Số điện thoại *</label>
                        <input required type="tel" inputMode="tel" placeholder="VD: 0987 654 321" value={orderForm.phone} onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })} className="w-full px-3.5 py-3 rounded-xl border border-emerald-300 bg-white font-mono text-base sm:text-sm min-h-[46px]" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14532D] mb-1">Địa chỉ nhận hàng *</label>
                      <textarea required rows={2} placeholder="Số nhà, thôn/xóm/đường, xã/phường, quận/huyện, tỉnh/thành phố" value={orderForm.address} onChange={(e) => setOrderForm({ ...orderForm, address: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white text-base sm:text-sm resize-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14532D] mb-1">Email nhận thông báo giao hàng & mời đánh giá (không bắt buộc)</label>
                      <input type="email" placeholder="VD: khachhang@gmail.com" value={orderForm.email || ''} onChange={(e) => setOrderForm({ ...orderForm, email: e.target.value })} className="w-full px-3.5 py-3 rounded-xl border border-emerald-300 bg-white text-base sm:text-sm min-h-[46px]" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14532D] mb-1">Ghi chú (nếu có)</label>
                      <input placeholder="VD: Giao giờ hành chính, lấy mẻ rang mới nhất..." value={orderForm.note} onChange={(e) => setOrderForm({ ...orderForm, note: e.target.value })} className="w-full px-3.5 py-3 rounded-xl border border-emerald-300 bg-white text-base sm:text-sm min-h-[46px]" />
                    </div>
                    <button type="submit" disabled={orderSubmitting || cart.length === 0} className="w-full py-3.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-55 text-white font-extrabold text-base cursor-pointer min-h-[50px] shadow-md">
                      {orderSubmitting ? 'Đang gửi đơn hàng...' : ('Xác nhận đặt hàng · ' + formatVND(cartTotalAmount))}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HỘP THOẠI CỔNG ĐĂNG NHẬP ADMIN DÀNH CHO BAN GIÁM KHẢO */}
      {loginOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLoginOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-emerald-100 overflow-hidden"
          >
            {/* Header */}
            <div className="bg-emerald-800 px-5 py-4 text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base">Cổng Đăng Nhập Quản Trị (Admin)</h3>
                <p className="text-xs text-emerald-100 mt-0.5">
                  Dự án khởi nghiệp Hạt Lành Tràng Xá – SV_STARTUP 2026
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                aria-label="Đóng"
                className="text-emerald-200 hover:text-white text-xl font-bold leading-none px-1 cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Form đăng nhập */}
            <form onSubmit={handleLoginSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Tên đăng nhập
                </label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-emerald-50/50 text-emerald-950 font-semibold text-sm focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  placeholder="Nhập mật khẩu..."
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-emerald-600"
                  autoFocus
                />
              </div>

              {loginError && (
                <p className="text-xs text-red-600 font-medium">{loginError}</p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLoginOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  Đăng nhập Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC THỰC & TRUY XUẤT NGUỒN GỐC QR SẢN PHẨM */}
      {qrTraceModalOpen && selectedTraceProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-trace-title"
          onClick={() => setQrTraceModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl border border-emerald-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                  HẠT LÀNH TRÀNG XÁ • XÁC THỰC SẢN PHẨM
                </span>
                <h3 id="qr-trace-title" className="mt-1.5 text-[17px] sm:text-lg font-bold text-emerald-950 leading-snug">
                  {selectedTraceProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrTraceModalOpen(false)}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                aria-label="Đóng"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-emerald-50/70 p-3.5 border border-emerald-100">
                <div>
                  <span className="block text-xs text-slate-500">Mã sản phẩm</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedTraceProduct.code}</span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Lô sản xuất</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedTraceProduct.batchCode}</span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Giá niêm yết</span>
                  <span className="font-bold text-emerald-700 text-sm">
                    {(isMuoiVungTargetStandalone(selectedTraceProduct) && (selectedTraceProduct.price === 95000 || selectedTraceProduct.price <= 0)
                      ? MUOI_VUNG_PRICE_STANDALONE
                      : selectedTraceProduct.price
                    ).toLocaleString('vi-VN')}đ
                    {selectedTraceProduct.weight ? ' / ' + selectedTraceProduct.weight : ''}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Hạn sử dụng</span>
                  <span className="font-bold text-rose-700 text-sm">
                    {isSuaHatTargetStandalone(selectedTraceProduct)
                      ? SUA_HAT_HSD_TEXT_STANDALONE
                      : isKeoLacTargetStandalone(selectedTraceProduct)
                        ? KEO_LAC_HSD_TEXT_STANDALONE
                        : isMuoiVungTargetStandalone(selectedTraceProduct)
                          ? MUOI_VUNG_HSD_TEXT_STANDALONE
                          : selectedTraceProduct.expiryDate}{' '}
                    <span className="font-normal text-xs text-slate-600">
                      (NSX:{' '}
                      {isMuoiVungTargetStandalone(selectedTraceProduct)
                        ? MUOI_VUNG_MFG_VN_STANDALONE
                        : isKeoLacTargetStandalone(selectedTraceProduct)
                          ? KEO_LAC_MFG_VN_STANDALONE
                          : selectedTraceProduct.mfgDate}
                      )
                    </span>
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
                <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  Địa chỉ sản xuất &amp; Nguồn gốc
                </div>
                <p className="font-semibold text-slate-900 text-[13.5px] sm:text-sm leading-snug">{selectedTraceProduct.productionAddress}</p>
                <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed">{selectedTraceProduct.origin}</p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
                <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  Thành phần đầy đủ
                </div>
                <p className="text-[13px] sm:text-sm text-slate-700 leading-relaxed">
                  {isMuoiVungTargetStandalone(selectedTraceProduct)
                    ? MUOI_VUNG_INGREDIENTS_STANDALONE
                    : isKeoLacTargetStandalone(selectedTraceProduct)
                      ? KEO_LAC_INGREDIENTS_STANDALONE
                      : isSuaHatTargetStandalone(selectedTraceProduct)
                        ? cleanNutMilkTextStandalone(selectedTraceProduct.ingredients)
                        : selectedTraceProduct.ingredients}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
                <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  Cách dùng &amp; Bảo quản
                </div>
                <p className="text-[13px] sm:text-sm text-slate-700 leading-relaxed">
                  <strong>Cách dùng:</strong> {selectedTraceProduct.usage}
                </p>
                {(isSuaHatTargetStandalone(selectedTraceProduct)
                  ? SUA_HAT_STORAGE_TEXT_STANDALONE
                  : selectedTraceProduct.storage) && (
                  <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed mt-1">
                    <strong>Bảo quản:</strong>{' '}
                    {isSuaHatTargetStandalone(selectedTraceProduct)
                      ? SUA_HAT_STORAGE_TEXT_STANDALONE
                      : selectedTraceProduct.storage}
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[13px] text-amber-950 leading-relaxed">
                Cần hỗ trợ hoặc đối chiếu thông tin lô hàng, vui lòng liên hệ trực tiếp:{' '}
                <strong>{selectedTraceProduct.hotline}</strong> (Dự án Hạt Lành Tràng Xá – Gieo Giá Trị Vàng).
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setQrTraceModalOpen(false)}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
              >
                Đã kiểm tra xong
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ADMIN: TẢI / SỬA ẢNH MINH CHỨNG */}
      {isAdmin && evidenceUploadModal && (
        <div onClick={() => setEvidenceUploadModal(null)} className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveEvidencePhotos} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl my-auto">
            <h3 className="font-bold text-lg text-[#14532D]">
              {evidenceUploadModal.editingId ? 'Sửa ảnh minh chứng dự án' : 'Tải ảnh minh chứng dự án'}
            </h3>
            <label className="cursor-pointer flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl border-2 border-dashed border-[#22C55E] bg-[#F0FDF4] text-center">
              <Icon name="ImagePlus" className="w-7 h-7 text-[#16A34A]" />
              <span className="font-bold text-sm text-[#14532D]">
                {evidenceUploadModal.editingId ? 'Chọn ảnh mới (nếu muốn thay ảnh)' : 'Chọn 1 hoặc nhiều ảnh từ máy'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple={!evidenceUploadModal.editingId}
                className="hidden"
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length === 0) return;
                  const urls = await Promise.all(files.map((f) => compressFileToDataUrl(f, 800, 0.75)));
                  setEvidenceUploadModal((prev) => ({
                    ...prev,
                    previews: prev.editingId ? [urls[0]] : [...(prev.previews || []), ...urls],
                  }));
                }}
              />
            </label>
            {evidenceUploadModal.previews && evidenceUploadModal.previews.length > 0 && (
              <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto">
                {evidenceUploadModal.previews.map((src, i) => (
                  <img key={i} src={src} alt="preview" className="h-16 w-full object-cover rounded-lg border" />
                ))}
              </div>
            )}
            <input required placeholder="Tiêu đề minh chứng *" value={evidenceUploadModal.title} onChange={(e) => setEvidenceUploadModal({ ...evidenceUploadModal, title: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea rows={2} placeholder="Ghi chú ngắn..." value={evidenceUploadModal.note} onChange={(e) => setEvidenceUploadModal({ ...evidenceUploadModal, note: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input placeholder="Ngày thực hiện (VD: 14/12/2026)" value={evidenceUploadModal.date || ''} onChange={(e) => setEvidenceUploadModal({ ...evidenceUploadModal, date: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#16A34A] text-white font-bold text-sm cursor-pointer">
                {evidenceUploadModal.editingId ? 'Lưu thay đổi' : 'Đẩy ảnh lên'}
              </button>
              <button type="button" onClick={() => setEvidenceUploadModal(null)} className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer">Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADMIN: THÊM / SỬA TUẦN HOÀN & TÁC ĐỘNG */}
      {isAdmin && editImpactModal && (
        <div onClick={() => setEditImpactModal(null)} className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form onSubmit={handleSaveImpactItem} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold text-lg text-[#14532D]">{editImpactModal.isNew ? 'Thêm nội dung mới' : 'Chỉnh sửa nội dung'}</h3>
            <input required placeholder="Tiêu đề mục *" value={editImpactModal.title} onChange={(e) => setEditImpactModal({ ...editImpactModal, title: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea required rows={4} placeholder="Mô tả chi tiết *" value={editImpactModal.description} onChange={(e) => setEditImpactModal({ ...editImpactModal, description: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#23382B] text-white font-bold text-sm cursor-pointer">Lưu nội dung</button>
              <button type="button" onClick={() => setEditImpactModal(null)} className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer">Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADMIN: THÊM / SỬA SẢN PHẨM */}
      {isAdmin && editProductModal && (
        <div onClick={() => setEditProductModal(null)} className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveProduct} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl my-auto">
            <h3 className="font-bold text-lg text-[#14532D]">{editProductModal.isNew ? 'Thêm sản phẩm mới' : 'Chỉnh sửa sản phẩm'}</h3>
            <input required placeholder="Tên sản phẩm *" value={editProductModal.name} onChange={(e) => setEditProductModal({ ...editProductModal, name: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <div className="grid grid-cols-3 gap-2">
              <label className="text-[11px] font-bold text-stone-600">
                Giá bán (VNĐ)
                <input type="number" required placeholder="Giá bán" value={editProductModal.price} onChange={(e) => setEditProductModal({ ...editProductModal, price: e.target.value })} className="mt-1 w-full p-2 rounded-xl border text-sm font-mono font-bold text-emerald-700" />
              </label>
              <label className="text-[11px] font-bold text-stone-600">
                Giá vốn (VNĐ)
                <input type="number" min={0} placeholder="Giá vốn" value={editProductModal.costPrice || 0} onChange={(e) => setEditProductModal({ ...editProductModal, costPrice: e.target.value })} className="mt-1 w-full p-2 rounded-xl border text-sm font-mono" />
              </label>
              <label className="text-[11px] font-bold text-stone-600">
                Tồn kho (hũ)
                <input type="number" min={0} placeholder="Tồn kho" value={editProductModal.stock || 0} onChange={(e) => setEditProductModal({ ...editProductModal, stock: e.target.value })} className="mt-1 w-full p-2 rounded-xl border text-sm font-mono font-bold" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
              <label className="text-[11px] font-bold text-amber-950">
                Số sao đánh giá (1.0 – 5.0)
                <input
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={editProductModal.rating !== undefined ? editProductModal.rating : 5.0}
                  onChange={(e) => setEditProductModal({ ...editProductModal, rating: e.target.value })}
                  className="mt-1 w-full p-2 rounded-xl border border-amber-300 bg-white text-sm font-mono font-bold text-amber-700"
                />
              </label>
              <label className="text-[11px] font-bold text-amber-950">
                Số lượng đã bán (thực tế)
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={editProductModal.soldCount !== undefined ? editProductModal.soldCount : getProductSoldCountStandalone(editProductModal)}
                  onChange={(e) => setEditProductModal({ ...editProductModal, soldCount: e.target.value })}
                  className="mt-1 w-full p-2 rounded-xl border border-amber-300 bg-white text-sm font-mono font-bold text-[#14532D]"
                />
              </label>
            </div>
            <input placeholder="Quy cách (VD: Hũ 500g)" value={editProductModal.packaging} onChange={(e) => setEditProductModal({ ...editProductModal, packaging: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <select value={editProductModal.category} onChange={(e) => setEditProductModal({ ...editProductModal, category: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm bg-white">
              <option value="muoi-vung">Muối vừng</option>
              <option value="keo-lac">Kẹo lạc</option>
              <option value="bot-ngu-coc">Bột ngũ cốc</option>
              <option value="sua-hat">Sữa hạt</option>
              <option value="combo">Combo quà</option>
            </select>
            <textarea rows={2} placeholder="Thành phần" value={editProductModal.ingredients} onChange={(e) => setEditProductModal({ ...editProductModal, ingredients: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea rows={2} placeholder="Mô tả chi tiết" value={editProductModal.description} onChange={(e) => setEditProductModal({ ...editProductModal, description: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <label className="block text-xs font-bold text-[#15803D] cursor-pointer">
              Chọn ảnh mới từ máy:
              <input
                type="file"
                accept="image/*"
                className="block mt-1 text-xs"
                onChange={async (e) => {
                  const f = e.target.files && e.target.files[0];
                  if (!f) return;
                  const dataUrl = await compressFileToDataUrl(f, 800, 0.75);
                  setEditProductModal((prev) => ({ ...prev, imageUrl: dataUrl }));
                }}
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#16A34A] text-white font-bold text-sm cursor-pointer">Lưu lên đám mây</button>
              <button type="button" onClick={() => setEditProductModal(null)} className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer">Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADMIN: THÊM / SỬA THÀNH VIÊN */}
      {isAdmin && editMemberModal && (
        <div onClick={() => setEditMemberModal(null)} className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveMember} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl my-auto">
            <h3 className="font-bold text-lg text-[#14532D]">{editMemberModal.isNew ? 'Thêm Người Gieo Hạt' : 'Chỉnh sửa hồ sơ'}</h3>
            <input required placeholder="Họ và tên *" value={editMemberModal.name} onChange={(e) => setEditMemberModal({ ...editMemberModal, name: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input required placeholder="Vai trò / Chức danh *" value={editMemberModal.role} onChange={(e) => setEditMemberModal({ ...editMemberModal, role: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input placeholder="Nhãn nổi bật" value={editMemberModal.badge || ''} onChange={(e) => setEditMemberModal({ ...editMemberModal, badge: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input placeholder="Đơn vị công tác / Lớp" value={editMemberModal.classOrUnit} onChange={(e) => setEditMemberModal({ ...editMemberModal, classOrUnit: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input placeholder="Trích dẫn / Thông điệp" value={editMemberModal.quote || ''} onChange={(e) => setEditMemberModal({ ...editMemberModal, quote: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea rows={3} required placeholder="Nhiệm vụ & đóng góp (mỗi ý 1 dòng)" value={editMemberModal.tasks} onChange={(e) => setEditMemberModal({ ...editMemberModal, tasks: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <label className="block text-xs font-bold text-[#1E5631] cursor-pointer">
              Chọn ảnh chân dung từ máy (tự nén 800px):
              <input
                type="file"
                accept="image/*"
                className="block mt-1 text-xs"
                onChange={async (e) => {
                  const f = e.target.files && e.target.files[0];
                  if (!f) return;
                  const dataUrl = await compressFileToDataUrl(f, 800, 0.75);
                  setEditMemberModal((prev) => ({ ...prev, photoUrl: dataUrl }));
                }}
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#1E5631] text-white font-bold text-sm cursor-pointer">Lưu lên đám mây</button>
              <button type="button" onClick={() => setEditMemberModal(null)} className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer">Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADMIN: THÊM / SỬA CÂU CHUYỆN HẠT */}
      {isAdmin && editStoryModal && (
        <div onClick={() => setEditStoryModal(null)} className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveStory} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl my-auto">
            <h3 className="font-bold text-lg text-[#14532D]">{editStoryModal.isNew ? 'Thêm câu chuyện hạt mới' : 'Chỉnh sửa câu chuyện hạt'}</h3>
            <input required placeholder="Tên loại hạt *" value={editStoryModal.seedName} onChange={(e) => setEditStoryModal({ ...editStoryModal, seedName: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input placeholder="Nhãn ngắn" value={editStoryModal.tag} onChange={(e) => setEditStoryModal({ ...editStoryModal, tag: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input required placeholder="Tiêu đề câu chuyện *" value={editStoryModal.title} onChange={(e) => setEditStoryModal({ ...editStoryModal, title: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea required rows={3} placeholder="Sự tích & truyền kể *" value={editStoryModal.legendOrigin} onChange={(e) => setEditStoryModal({ ...editStoryModal, legendOrigin: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea required rows={3} placeholder="Hương vị Tràng Xá *" value={editStoryModal.meaning} onChange={(e) => setEditStoryModal({ ...editStoryModal, meaning: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <select value={editStoryModal.linkedCategory} onChange={(e) => setEditStoryModal({ ...editStoryModal, linkedCategory: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm bg-white">
              <option value="muoi-vung">Muối vừng</option>
              <option value="keo-lac">Kẹo lạc</option>
              <option value="bot-ngu-coc">Ngũ cốc</option>
              <option value="sua-hat">Sữa hạt</option>
              <option value="combo">Combo</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#16A34A] text-white font-bold text-sm cursor-pointer">Lưu lên đám mây</button>
              <button type="button" onClick={() => setEditStoryModal(null)} className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer">Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADMIN: THÊM / SỬA HÀNH TRÌNH KHỞI NGHIỆP */}
      {isAdmin && editJourneyModal && (
        <div onClick={() => setEditJourneyModal(null)} className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form onSubmit={handleSaveJourneyStep} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold text-lg text-[#1A3321]">{editJourneyModal.isNew ? 'Thêm bước hành trình' : ('Chỉnh sửa bước ' + ((editJourneyModal.stepIndex || 0) + 1))}</h3>
            <input required placeholder="Tên bước *" value={editJourneyModal.title} onChange={(e) => setEditJourneyModal({ ...editJourneyModal, title: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea rows={4} placeholder="Mô tả chi tiết" value={editJourneyModal.description} onChange={(e) => setEditJourneyModal({ ...editJourneyModal, description: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#1E5631] text-white font-bold text-sm cursor-pointer">Lưu lên đám mây</button>
              <button type="button" onClick={() => setEditJourneyModal(null)} className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer">Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADMIN: THÊM / SỬA VÙNG NGUYÊN LIỆU HẠT MAP */}
      {isAdmin && editZoneModal && (
        <div onClick={() => setEditZoneModal(null)} className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <form onSubmit={handleSaveZoneStandalone} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl border border-emerald-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-3.5 my-auto">
            <div className="flex items-center justify-between gap-3 border-b border-emerald-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">Quản trị Hạt Map · Supabase Sync</p>
                <h3 className="font-display text-lg font-bold text-[#14532D]">
                  {editZoneModal.isNew ? 'Thêm vùng nguyên liệu mới' : 'Chỉnh sửa vùng nguyên liệu'}
                </h3>
              </div>
              <button type="button" onClick={() => setEditZoneModal(null)} className="p-2 rounded-full hover:bg-stone-100 text-stone-500 cursor-pointer" aria-label="Đóng">
                <Icon name="X" className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">Mã &amp; Tên xóm / Tiểu vùng *</label>
                <input
                  required
                  type="text"
                  placeholder="VD: VÙNG 02 • XÓM LÀ BO"
                  value={editZoneModal.code}
                  onChange={(e) => setEditZoneModal({ ...editZoneModal, code: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">Tên vùng nguyên liệu (Tiêu đề lớn) *</label>
                <input
                  required
                  type="text"
                  placeholder="VD: Vùng mắc ca & chè xanh hữu cơ"
                  value={editZoneModal.title}
                  onChange={(e) => setEditZoneModal({ ...editZoneModal, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">Địa chỉ chi tiết *</label>
              <input
                required
                type="text"
                placeholder="VD: Xóm Là Bo, xã Tràng Xá, tỉnh Thái Nguyên"
                value={editZoneModal.address}
                onChange={(e) => setEditZoneModal({ ...editZoneModal, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">Tọa độ GPS (Vĩ độ, Kinh độ) hoặc Link Google Maps</label>
              <input
                type="text"
                placeholder="VD: 21.682, 106.038 hoặc dán https://maps.google.com/..."
                value={editZoneModal.mapInput}
                onChange={(e) => setEditZoneModal({ ...editZoneModal, mapInput: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm font-mono"
              />
              <p className="text-[11px] text-[#526355]">
                Tự động tạo bản đồ nhúng Google Maps và nút chỉ đường chính xác theo tọa độ, link hoặc địa chỉ này.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">Mô tả phương thức canh tác</label>
              <textarea
                rows={3}
                placeholder="VD: Canh tác theo hướng an toàn tại xóm Là Bo, xã Tràng Xá..."
                value={editZoneModal.summary}
                onChange={(e) => setEditZoneModal({ ...editZoneModal, summary: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">Đặc điểm địa hình</label>
                <input
                  type="text"
                  placeholder="VD: Đồi đất pha cát • 180m"
                  value={editZoneModal.altitude}
                  onChange={(e) => setEditZoneModal({ ...editZoneModal, altitude: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">Mùa vụ thu hoạch</label>
                <input
                  type="text"
                  placeholder="VD: Vụ Xuân (Tháng 5–6) & Vụ Thu (Tháng 10–11)"
                  value={editZoneModal.harvest}
                  onChange={(e) => setEditZoneModal({ ...editZoneModal, harvest: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">Sản phẩm ứng dụng</label>
              <input
                type="text"
                placeholder="VD: Muối vừng truyền thống Tràng Xá, Kẹo Lạc Giòn Tan Truyền Thống"
                value={editZoneModal.products}
                onChange={(e) => setEditZoneModal({ ...editZoneModal, products: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-emerald-100">
              <button type="button" onClick={() => setEditZoneModal(null)} className="px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer">Hủy bỏ</button>
              <button type="submit" disabled={savingZone} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60">
                <Icon name="Save" className="w-4 h-4" />
                <span>{savingZone ? 'Đang lưu...' : 'Lưu vùng nguyên liệu'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADMIN: THÊM / SỬA VIDEO */}
      {isAdmin && editVideoModal && (
        <div onClick={() => setEditVideoModal(null)} className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveVideo} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-lg text-[#14532D]">{editVideoModal.isNew ? 'Thêm Video Dự Án' : 'Chỉnh sửa Video'}</h3>
            <input required placeholder="Tiêu đề video *" value={editVideoModal.title || ''} onChange={(e) => setEditVideoModal({ ...editVideoModal, title: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <input required placeholder="Link YouTube / Google Drive / MP4 *" value={editVideoModal.url || ''} onChange={(e) => setEditVideoModal({ ...editVideoModal, url: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <textarea rows={2} placeholder="Mô tả video" value={editVideoModal.description || ''} onChange={(e) => setEditVideoModal({ ...editVideoModal, description: e.target.value })} className="w-full p-2.5 rounded-xl border text-sm" />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">Ảnh đại diện video (tự lấy từ YouTube hoặc tải ảnh riêng)</label>
              <input
                type="text"
                placeholder="Link ảnh bìa (để trống sẽ tự lấy ảnh YouTube)"
                value={editVideoModal.thumbnail_url || editVideoModal.thumbnail || ''}
                onChange={(e) => setEditVideoModal({ ...editVideoModal, thumbnail: e.target.value, thumbnail_url: e.target.value })}
                className="w-full p-2.5 rounded-xl border text-xs"
              />
              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#165B33] text-xs font-bold cursor-pointer border border-emerald-200">
                  Chọn ảnh từ máy
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files && e.target.files[0];
                      if (!f) return;
                      const dataUrl = await compressFileToDataUrl(f, 800, 0.78);
                      setEditVideoModal((prev) => prev ? { ...prev, thumbnail: dataUrl, thumbnail_url: dataUrl } : prev);
                      e.target.value = '';
                    }}
                  />
                </label>
                {(editVideoModal.thumbnail_url || editVideoModal.thumbnail) && (
                  <button
                    type="button"
                    onClick={() => setEditVideoModal((prev) => prev ? { ...prev, thumbnail: '', thumbnail_url: '' } : prev)}
                    className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Dùng ảnh tự động
                  </button>
                )}
              </div>
              {(() => {
                const previewThumb = resolveVideoThumbnailStandalone(editVideoModal);
                if (!previewThumb) return null;
                return (
                  <div className="relative h-28 w-full rounded-xl overflow-hidden bg-[#165B33] border border-emerald-200">
                    <img src={previewThumb} alt="Xem trước ảnh đại diện video" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </div>
                );
              })()}
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#16A34A] text-white font-bold text-sm cursor-pointer">Lưu video</button>
              <button type="button" onClick={() => setEditVideoModal(null)} className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer">Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* THÔNG BÁO ĐƠN HÀNG MỚI ĐÁM MÂY TỨC THÌ (ADMIN) */}
      {isAdmin && newOrderAlert && (
        <div className="fixed top-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-[#14532D] text-white rounded-2xl border-2 border-[#FACC15] shadow-2xl p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-black text-[#FEF08A] leading-snug">
              🔔 ĐƠN HÀNG MỚI TỪ {newOrderAlert.customer_name} ({newOrderAlert.customer_phone})!
            </span>
            <button type="button" onClick={() => setNewOrderAlert(null)} className="text-xs text-emerald-200 shrink-0 cursor-pointer">Đóng</button>
          </div>
          <p className="text-xs text-emerald-200 font-mono">Mã đơn: #{newOrderAlert.order_code}</p>
          <p className="text-xs text-emerald-100">{(newOrderAlert.items || []).map((i) => i.name + ' ×' + i.qty).join(', ')}</p>
          <p className="font-mono font-extrabold text-[#FACC15]">Tổng COD: {formatVND(newOrderAlert.total_amount)}</p>
          <button type="button" onClick={() => { setNewOrderAlert(null); setOrdersModalOpen(true); }} className="w-full py-2 rounded-xl bg-[#FACC15] text-[#14532D] text-xs font-extrabold cursor-pointer">
            Mở chi tiết &amp; Đóng gói ngay
          </button>
        </div>
      )}

      {/* MODAL ADMIN: QUẢN LÝ ĐƠN HÀNG & ĐÓNG GÓI TỨC THÌ */}
      {isAdmin && ordersModalOpen && (
        <div onClick={() => setOrdersModalOpen(false)} className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-[#FFFDF7] rounded-3xl border-2 border-[#16A34A] max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#14532D] text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-extrabold">📦 Quản lý Đơn hàng &amp; Đóng gói Tức thì</h3>
                <p className="text-xs text-emerald-100">Đồng bộ đám mây tự động 100% (kiểm tra mỗi 5s) · Tổng {orders.length} đơn · Chờ xác nhận: {pendingOrdersCount}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchOrders(false)}
                  disabled={isSyncingOrders}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {isSyncingOrders ? '⏳ Đang đồng bộ...' : '🔄 Đồng bộ'}
                </button>
                <button
                  type="button"
                  onClick={() => { exportOrdersCsvStandalone(orders); showToast('Đã xuất danh sách đơn hàng ra file Excel (.CSV)!'); }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#14532D] text-xs font-extrabold cursor-pointer"
                >
                  📊 Xuất Excel (.CSV)
                </button>
                <button type="button" onClick={() => setOrdersModalOpen(false)} className="px-3 py-1.5 rounded-xl bg-white/15 text-white text-xs font-bold cursor-pointer">Đóng</button>
              </div>
            </div>

            <div className="px-5 py-3 bg-[#F0FDF4] border-b border-emerald-200 flex flex-wrap gap-1.5">
              {['Tất cả', 'Chờ xác nhận', 'Đang giao hàng', 'Đã hoàn thành'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrdersFilter(st)}
                  className={'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ' + (ordersFilter === st ? 'bg-[#16A34A] text-white' : 'bg-white text-[#14532D] border border-emerald-200')}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {orders.filter((o) => ordersFilter === 'Tất cả' || (o.status || 'Chờ xác nhận') === ordersFilter).length === 0 ? (
                <p className="text-center text-sm text-stone-500 py-10">Chưa có đơn hàng nào trong mục này.</p>
              ) : (
                orders
                  .filter((o) => ordersFilter === 'Tất cả' || (o.status || 'Chờ xác nhận') === ordersFilter)
                  .map((order) => (
                    <div key={order.id} className="bg-white rounded-2xl border-2 border-emerald-200 overflow-hidden shadow-sm">
                      <div className="px-4 py-3 bg-[#F7FDF9] border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <strong className="font-mono text-sm text-[#14532D]">#{order.order_code}</strong>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">{order.status || 'Chờ xác nhận'}</span>
                          <span className="font-mono text-stone-500">{formatOrderDateTime(order.created_at)}</span>
                        </div>
                        <span className="font-mono text-base font-extrabold text-[#16A34A]">{formatVND(order.total_amount)}</span>
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F2] p-3 rounded-xl border border-[#EAE5D9] text-xs sm:text-sm">
                          <div className="space-y-1">
                            <p className="font-extrabold text-[#14532D]">{order.customer_name}</p>
                            <p className="text-stone-700">📍 {order.customer_address}</p>
                            {order.customer_note && <p className="text-amber-800 italic">📝 Ghi chú: {order.customer_note}</p>}
                          </div>
                          <a href={'tel:' + String(order.customer_phone || '').replace(/\\s+/g, '')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#16A34A] text-white font-mono text-xs font-bold">
                            📞 {order.customer_phone} (Gọi ngay)
                          </a>
                        </div>

                        <div className="rounded-xl border border-emerald-200 overflow-x-auto">
                          <table className="w-full text-left text-xs sm:text-sm">
                            <thead>
                              <tr className="bg-emerald-50 text-[#14532D] border-b border-emerald-200">
                                <th className="py-2 px-3 font-bold">Sản phẩm cần đóng gói</th>
                                <th className="py-2 px-3 font-bold text-center">Số lượng</th>
                                <th className="py-2 px-3 font-bold text-right">Thành tiền</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-emerald-100">
                              {(order.items || []).map((it, idx) => (
                                <tr key={idx}>
                                  <td className="py-2 px-3 font-bold text-[#14532D]">{it.name} {it.packaging ? <span className="font-normal text-stone-500">({it.packaging})</span> : null}</td>
                                  <td className="py-2 px-3 text-center"><span className="inline-block px-2.5 py-0.5 rounded-lg bg-[#FEF08A] border border-amber-400 font-mono font-black text-[#14532D]">× {it.qty}</span></td>
                                  <td className="py-2 px-3 text-right font-mono font-bold">{formatVND(it.subtotal || (it.price * it.qty))}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="bg-orange-50/90 border border-orange-200 rounded-xl p-3 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={VTP_CREATE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => handlePushViettelPostStandalone(order)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#DC2626] hover:from-[#C2410C] hover:to-[#B91C1C] text-white text-xs font-extrabold shadow-xs cursor-pointer"
                              >
                                📮 Đẩy đơn sang Viettel Post
                              </a>
                              <a
                                href={'tel:' + VTP_HOTLINE}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-orange-100 text-orange-900 border border-orange-300 text-xs font-bold"
                              >
                                📞 Tổng đài VTP: {VTP_HOTLINE}
                              </a>
                            </div>
                            {order.tracking_code && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-300 text-orange-900 font-mono text-xs font-extrabold">
                                🚚 {order.shipping_carrier || VTP_CARRIER}: {order.tracking_code}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <input
                              type="text"
                              value={trackingDrafts[order.id] != null ? trackingDrafts[order.id] : (order.tracking_code || '')}
                              onChange={(e) => setTrackingDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))}
                              placeholder="Nhập Mã vận đơn Viettel Post..."
                              className="flex-1 px-3 py-2 rounded-xl border border-orange-300 bg-white text-xs sm:text-sm font-mono font-semibold text-[#1C2A1E]"
                            />
                            <button
                              type="button"
                              disabled={savingTrackingId === order.id}
                              onClick={() => handleSaveTrackingStandalone(order)}
                              className="px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#052E16] text-[#FEF08A] text-xs font-extrabold cursor-pointer disabled:opacity-60 shrink-0"
                            >
                              {savingTrackingId === order.id ? 'Đang lưu...' : '💾 Lưu mã vận đơn'}
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap gap-1.5">
                            {['Chờ xác nhận', 'Đang giao hàng', 'Đã hoàn thành', 'Đã hủy'].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={async () => {
                                  const res = await handleChangeOrderStatusAndSyncSold(order, st);
                                  if (res && res.skippedDuplicate) {
                                    showToast('Đơn #' + order.order_code + ' đã ở trạng thái "' + st + '" — bỏ qua để chống cộng kho/trừ bán 2 lần.');
                                  } else if (!res || !res.error) {
                                    showToast('✅ Đã chuyển đơn #' + order.order_code + ' sang "' + st + '" (Tồn kho & lượt bán đã đồng bộ)');
                                  }
                                }}
                                className={'px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ' + ((order.status || 'Chờ xác nhận') === st ? (st === 'Đã hủy' ? 'bg-rose-600 text-white border-rose-600' : 'bg-[#14532D] text-white border-[#14532D]') : (st === 'Đã hủy' ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50' : 'bg-white text-[#14532D] border-emerald-300'))}
                              >
                                {st === 'Chờ xác nhận' ? '⏳ ' : st === 'Đang giao hàng' ? '🚚 ' : st === 'Đã hoàn thành' ? '✅ ' : '❌ '}{st}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {toOrderLifecycleStateStandalone(order.status) === 'COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => dispatchReviewInviteForOrderStandalone(order, true)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#14532D] border border-emerald-300 text-xs font-extrabold cursor-pointer"
                              >
                                ⭐ Mời đánh giá
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyOrderSlip(order)}
                              className="px-3 py-1.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#14532D] border border-amber-400 text-xs font-extrabold cursor-pointer"
                            >
                              {copiedOrderId === order.id ? '✓ Đã copy phiếu!' : '📋 Copy phiếu gửi hàng'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOrderAndRestoreStock(order)}
                              className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL ADMIN: CẤU HÌNH ĐỒNG BỘ SUPABASE & HOTLINE */}
      {isAdmin && supabaseModalOpen && (
        <div onClick={() => setSupabaseModalOpen(false)} className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold text-lg text-[#14532D]">Đồng bộ Supabase Realtime &amp; Hotline</h3>
            <p className="text-xs text-stone-600">Đã cấu hình sẵn kết nối bảng <code>site_content</code> (id = <code>main_config</code>) và <code>orders</code> để đồng bộ tức thì trên toàn quốc.</p>
            <label className="block text-xs font-bold text-[#14532D]">
              Số Hotline hiển thị toàn trang:
              <input placeholder="0817822301" value={hotline} onChange={(e) => setHotline(e.target.value)} className="mt-1 w-full p-2.5 rounded-xl border text-sm font-mono" />
            </label>
            <label className="block text-xs font-bold text-[#14532D]">
              Supabase Project URL:
              <input placeholder="https://xxxx.supabase.co" value={supabaseConfig.url} onChange={(e) => setSupabaseConfig({ ...supabaseConfig, url: normalizeSupabaseUrlStandalone(e.target.value) })} className="mt-1 w-full p-2.5 rounded-xl border text-sm font-mono" />
            </label>
            <label className="block text-xs font-bold text-[#14532D]">
              Supabase Publishable / Anon Key:
              <input placeholder="sb_publishable_..." value={supabaseConfig.anonKey} onChange={(e) => setSupabaseConfig({ ...supabaseConfig, anonKey: e.target.value.trim() })} className="mt-1 w-full p-2.5 rounded-xl border text-sm font-mono" />
            </label>
            <button
              type="button"
              onClick={async () => {
                setSupabaseModalOpen(false);
                await persistSiteContentToCloud({ hotline: hotline.trim() || '0817822301' }, true);
              }}
              className="w-full py-2.5 rounded-xl bg-[#16A34A] text-white font-bold text-sm cursor-pointer"
            >
              Lưu &amp; Đồng bộ lên đám mây
            </button>
          </div>
        </div>
      )}

      {/* MODAL ĐỌC CHI TIẾT CÂU CHUYỆN HẠT */}
      {activeStoryDetail && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveStoryDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-emerald-200 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-emerald-100 pb-3">
              <div>
                <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1">
                  {activeStoryDetail.seedName} · {activeStoryDetail.tag}
                </span>
                <h3 className="font-display text-lg font-bold text-[#14532D] leading-snug">
                  {activeStoryDetail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStoryDetail(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer shrink-0"
              >
                <Icon name="X" className="w-5 h-5" />
              </button>
            </div>
            <SeedStoryIllustration seedName={activeStoryDetail.seedName} tag={activeStoryDetail.tag} />
            <div className="space-y-3 text-sm text-[#1E2E20] leading-relaxed">
              <p><strong className="text-[#14532D]">Sự tích &amp; truyền kể:</strong> {activeStoryDetail.legendOrigin}</p>
              <p><strong className="text-[#14532D]">Hương vị Tràng Xá:</strong> {activeStoryDetail.meaning}</p>
            </div>
            <div className="pt-3 border-t border-emerald-100 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#526355]">Nhóm: {activeStoryDetail.linkedCategoryLabel}</span>
              <button
                type="button"
                onClick={() => {
                  const cat = activeStoryDetail.linkedCategory;
                  setActiveStoryDetail(null);
                  setCatFilter(cat);
                  scrollTo('gian-hang');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <span>Xem sản phẩm</span>
                <Icon name="ArrowRight" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ĐỌC CHI TIẾT BƯỚC HÀNH TRÌNH GIEO HẠT */}
      {activeStepDetail && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveStepDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-emerald-200 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-emerald-100 pb-3">
              <div>
                <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1">
                  Bước {activeStepDetail.step} · Hạt Story – Hành trình gieo hạt
                </span>
                <h3 className="font-display text-lg font-bold text-[#1A3321]">
                  {activeStepDetail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStepDetail(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer shrink-0"
              >
                <Icon name="X" className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#4A5550] leading-relaxed">
              {activeStepDetail.description}
            </p>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setActiveStepDetail(null)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* THÔNG BÁO REALTIME CHO KHÁCH HÀNG KHI ADMIN ĐỔI TRẠNG THÁI / CẬP NHẬT MÃ VTP */}
      {customerNotice && (
        <div className="fixed bottom-4 left-4 sm:left-auto sm:right-4 z-50 max-w-sm w-[calc(100vw-2rem)] bg-gradient-to-r from-lime-600 to-emerald-700 text-white p-4 rounded-2xl shadow-2xl border-2 border-amber-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-extrabold text-xs sm:text-sm text-amber-200">🔔 CẬP NHẬT ĐƠN HÀNG HẠT LÀNH</p>
              <p className="text-sm mt-1 leading-snug">
                Đơn <span className="font-mono font-bold underline">#{customerNotice.orderCode}</span> đã chuyển sang:{' '}
                <span className="inline-block bg-white text-emerald-900 font-extrabold px-2 py-0.5 rounded-full text-xs mt-0.5">{customerNotice.statusLabel}</span>
              </p>
              {customerNotice.trackingCode && (
                <p className="text-xs mt-1.5 bg-emerald-950/40 px-2.5 py-1.5 rounded-lg">
                  📦 Mã vận đơn Viettel Post: <strong className="font-mono text-amber-300">{customerNotice.trackingCode}</strong>
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setCustomerNotice(null);
                  setOrderLookupOpen(true);
                  setLookupSearched(true);
                  fetchOrders(false);
                }}
                className="mt-2.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-xs px-3.5 py-1.5 rounded-xl shadow cursor-pointer"
              >
                Xem chi tiết đơn hàng →
              </button>
            </div>
            <button type="button" onClick={() => setCustomerNotice(null)} className="text-white/85 hover:text-white font-bold text-lg leading-none cursor-pointer px-1">×</button>
          </div>
        </div>
      )}

      {/* MODAL TRA CỨU HÀNH TRÌNH ĐƠN HÀNG DÀNH CHO KHÁCH HÀNG */}
      {orderLookupOpen && (() => {
        const cleanQ = String(lookupQuery || '').trim();
        const qLower = cleanQ.toLowerCase();
        const qDigits = cleanQ.replace(/[\\s.-]+/g, '');
        const lookupMatches = cleanQ
          ? orders.filter((o) => {
              const pDigits = String(o.customer_phone || o.phone || '').replace(/[\\s.-]+/g, '');
              const codeLower = String(o.order_code || o.id || '').toLowerCase();
              return (qDigits && pDigits && (pDigits.includes(qDigits) || qDigits.includes(pDigits))) || codeLower.includes(qLower);
            })
          : [];
        const getStep = (raw) => {
          const s = String(raw || '').toLowerCase();
          if (s.includes('hủy') || s === 'cancelled') return { step: 0, label: 'Đã hủy', icon: '❌', badge: 'bg-rose-100 text-rose-800 border-rose-200' };
          if (s.includes('hoàn thành') || s.includes('đã giao') || s === 'delivered' || s === 'completed') return { step: 3, label: 'Đã hoàn thành', icon: '✅', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
          if (s.includes('giao hàng') || s === 'shipping') return { step: 2, label: 'Đang giao hàng', icon: '🚚', badge: 'bg-blue-100 text-blue-800 border-blue-200' };
          return { step: 1, label: 'Chờ xác nhận', icon: '⏳', badge: 'bg-amber-100 text-amber-800 border-amber-200' };
        };
        return (
          <div onClick={() => setOrderLookupOpen(false)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border-2 border-lime-400">
              <div className="bg-gradient-to-r from-emerald-800 to-lime-700 text-white p-5 flex items-center justify-between gap-3 shrink-0">
                <div>
                  <h3 className="text-lg font-extrabold">🔍 Tra Cứu Hành Trình Đơn Hàng</h3>
                  <p className="text-xs text-lime-100 mt-0.5">Hạt Lành Tràng Xá · Cập nhật trực tiếp từ Viettel Post</p>
                </div>
                <button type="button" onClick={() => setOrderLookupOpen(false)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center font-bold cursor-pointer">✕</button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = lookupQuery.trim();
                  if (!q) return;
                  setLookupSearched(true);
                  if (/^\\d{9,11}$/.test(q.replace(/[\\s.-]+/g, ''))) {
                    try {
                      localStorage.setItem('hatlanh_customer_phone', q);
                      localStorage.setItem('hlt_customer_phone', q);
                    } catch (err) {}
                  }
                  fetchOrders(false);
                }}
                className="p-4 bg-lime-50/70 border-b border-lime-200 flex gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder={'Nhập SĐT hoặc Mã đơn (VD: ' + phoneDisplay + ')...'}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-emerald-300 bg-white text-sm text-[#14532D]"
                />
                <button type="submit" className="bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-5 py-2.5 rounded-xl text-sm cursor-pointer shrink-0">Tra cứu</button>
              </form>
              <div className="p-4 overflow-y-auto space-y-4 flex-1">
                {lookupSearched && cleanQ && lookupMatches.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    Không tìm thấy đơn hàng nào khớp với <strong>"{cleanQ}"</strong>.
                  </div>
                )}
                {lookupMatches.map((o) => {
                  const st = getStep(o.status);
                  return (
                    <div key={o.id} className="border-2 border-emerald-100 rounded-2xl p-4 bg-white shadow-xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2">
                        <div>
                          <span className="font-mono font-extrabold text-emerald-800">#{o.order_code}</span>
                          <span className="text-xs text-gray-400 ml-2">{new Date(o.created_at).toLocaleString('vi-VN')}</span>
                        </div>
                        <span className={'px-3 py-1 rounded-full text-xs font-bold border ' + st.badge}>{st.icon} {st.label}</span>
                      </div>
                      {st.step === 0 ? (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 text-center">❌ Đơn hàng đã hủy</div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5 text-center text-xs pt-1">
                          <div className={'p-2 rounded-lg font-bold ' + (st.step >= 1 ? 'bg-lime-100 text-emerald-900 border border-lime-400' : 'bg-gray-100 text-gray-400')}>1. Đã nhận đơn</div>
                          <div className={'p-2 rounded-lg font-bold ' + (st.step >= 2 ? 'bg-blue-100 text-blue-900 border border-blue-400' : 'bg-gray-100 text-gray-400')}>2. Giao Viettel Post</div>
                          <div className={'p-2 rounded-lg font-bold ' + (st.step >= 3 ? 'bg-emerald-100 text-emerald-900 border border-emerald-400' : 'bg-gray-100 text-gray-400')}>3. Đã hoàn thành</div>
                        </div>
                      )}
                      {o.tracking_code && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs">
                            <span className="text-amber-800 block">Mã vận đơn {o.shipping_carrier || VTP_CARRIER}:</span>
                            <strong className="font-mono text-sm text-emerald-900 tracking-wider select-all">{o.tracking_code}</strong>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyCustomerTrackingStandalone(o.id, o.tracking_code)}
                              className="bg-white border border-amber-300 text-amber-900 text-xs font-bold px-2.5 py-1.5 rounded-lg hover:bg-amber-100 cursor-pointer"
                            >
                              {copiedTrackingId === o.id ? '✓ Đã copy' : '📋 Copy mã'}
                            </button>
                            <a
                              href={VTP_TRACK_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => { copyTextSafe(o.tracking_code); showToast('Đã copy mã ' + o.tracking_code + ' — dán vào trang tra cứu Viettel Post!'); }}
                              className="bg-red-600 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg hover:bg-red-700"
                            >
                              Tra cứu VTP ↗
                            </a>
                          </div>
                        </div>
                      )}
                      <div className="text-xs text-gray-600 space-y-1">
                        <p><strong>Người nhận:</strong> {o.customer_name} - {o.customer_phone}</p>
                        <p><strong>Địa chỉ:</strong> {o.customer_address || 'Nhận tại quầy'}</p>
                        <p><strong>Sản phẩm:</strong> {summarizeOrderItemsStandalone(o)}</p>
                        <p className="text-right font-mono font-extrabold text-emerald-700 text-sm pt-1">Tổng thanh toán: {formatVND(o.total_amount)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TOAST THÔNG BÁO */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 left-3 sm:left-auto z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-xl border border-[#22C55E] text-xs font-bold max-w-sm ml-auto">
          {toast}
        </div>
      )}
      </div>
    </div>
  );
}

class StandaloneErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: (error && error.message) || 'Lỗi hiển thị giao diện.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#ECFDF5] text-[#14532D] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-emerald-200 shadow-lg p-6 text-center space-y-3">
            <h2 className="font-bold text-lg text-[#14532D]">Hạt Lành Tràng Xá</h2>
            <p className="text-xs text-stone-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  window.__HLTX_MOUNTED__ = true;
  ReactDOM.createRoot(rootEl).render(
    <StandaloneErrorBoundary>
      <App />
    </StandaloneErrorBoundary>
  );
}
`;
}

export async function exportStandaloneHtml({
  products,
  batches,
}: StandaloneExportInput): Promise<void> {
  // Nhúng toàn bộ ảnh sản phẩm, thành viên, minh chứng & ảnh thương hiệu thành Base64 Data URL để file HTML chạy độc lập 100%
  const embeddedProducts = await Promise.all(
    products.map(async (p) => ({
      ...p,
      imageUrl: await imageUrlToDataUrl(p.imageUrl, 800),
    }))
  );

  const roastingImage = await imageUrlToDataUrl(BRAND_IMAGES.roasting, 900);
  const pageBackgroundImage = await imageUrlToDataUrl(
    '/assets/aistudio/Gemini_Generated_Image__22__b0fe5563.png',
    1600
  );

  const savedCustomLogo = localStorage.getItem('hl_trang_xa_official_logo_v3');
  const brandLogo =
    savedCustomLogo && savedCustomLogo.startsWith('data:image/')
      ? savedCustomLogo
      : OFFICIAL_BRAND_LOGO_DATA_URL;

  const rawMembers = readJsonLocalStorage<Array<Record<string, unknown>>>(
    'hltx_seed_sower_members_v1',
    DEFAULT_STANDALONE_MEMBERS
  );
  const members = await Promise.all(
    rawMembers.map(async (m) => ({
      ...m,
      photoUrl:
        typeof m.photoUrl === 'string' && m.photoUrl
          ? await imageUrlToDataUrl(m.photoUrl, 800)
          : '',
    }))
  );

  const rawEvidences = readJsonLocalStorage<Array<Record<string, unknown>>>(
    'hltx_admin_evidence_photos_v1',
    []
  );
  const evidences = await Promise.all(
    rawEvidences.map(async (ev) => ({
      ...ev,
      imageUrl:
        typeof ev.imageUrl === 'string' && ev.imageUrl
          ? await imageUrlToDataUrl(ev.imageUrl, 900)
          : '',
    }))
  );

  const linkQrEvidences = readJsonLocalStorage(
    'hatlanh_link_qr_evidences_v1',
    DEFAULT_STANDALONE_LINK_QR
  );
  const videos = readJsonLocalStorage(
    'hatlanh_videos_metadata_v1',
    DEFAULT_STANDALONE_VIDEOS
  );
  const circularItems = readJsonLocalStorage(
    'hatlanh_circular_items_v1',
    DEFAULT_STANDALONE_CIRCULAR
  );
  const impactItems = readJsonLocalStorage(
    'hatlanh_impact_items_v1',
    DEFAULT_STANDALONE_IMPACT
  );
  const messages = readJsonLocalStorage(
    'hltx_project_messages_v1',
    DEFAULT_STANDALONE_MESSAGES
  );
  const orders = readJsonLocalStorage(
    'hltx_orders_backup_v1',
    readJsonLocalStorage('hltx_orders_v1', [])
  );
  const seedStories = readJsonLocalStorage('hltx_seed_stories_v1', []);
  const startupJourney = readJsonLocalStorage('hltx_startup_journey_v1', []);
  const hatMapZones = readJsonLocalStorage('hltx_hat_map_zones_v1', []);
  const productReviews = readJsonLocalStorage('hltx_product_reviews_v1', []);
  const savedHotline = localStorage.getItem('hltx_hotline_v1') || CONTACT_PHONE;
  const savedFinance = readJsonLocalStorage('hltx_finance_settings_v1', {
    initialCapital: Math.max(0, Number(localStorage.getItem('hltx_initial_capital_v1')) || 0),
    extraCost: 0,
    capitalNote: '',
  });
  const savedSupabase = readJsonLocalStorage('hltx_supabase_sync_cfg_v1', {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
  });
  const supabaseConfig = {
    url: normalizeSupabaseProjectUrl(savedSupabase.url || DEFAULT_SUPABASE_URL),
    anonKey: (savedSupabase.anonKey || '').trim() || DEFAULT_SUPABASE_ANON_KEY,
  };

  const readRawAssetAsDataUrl = async (url: string): Promise<string> => {
    try {
      const resp = await fetch(url);
      if (!resp.ok) return '';
      const blob = await resp.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });
    } catch {
      return '';
    }
  };

  const [peanutGifData, sesameGifData, blackBeanGifData, riceGifData] = await Promise.all([
    readRawAssetAsDataUrl('/assets/aistudio/Gemini_Generated_Gif__4__ada84b29.gif'),
    readRawAssetAsDataUrl('/assets/aistudio/Gemini_Generated_Gif__2__2ab7d407.gif'),
    readRawAssetAsDataUrl('/assets/aistudio/Gemini_Generated_Gif_1f020408.gif'),
    readRawAssetAsDataUrl('/assets/aistudio/Gemini_Generated_Gif__6__89d953ea.gif'),
  ]);
  const seedStoryGifs: Record<string, string> = {};
  if (peanutGifData) seedStoryGifs.peanut = peanutGifData;
  if (sesameGifData) seedStoryGifs.sesame = sesameGifData;
  if (blackBeanGifData) seedStoryGifs['black-bean'] = blackBeanGifData;
  if (riceGifData) seedStoryGifs.rice = riceGifData;

  const payload: BakedDataPayload = {
    exportedAt: new Date().toISOString(),
    contactPhone: savedHotline,
    schoolOrigin: SCHOOL_ORIGIN,
    brandLogo,
    roastingImage,
    pageBackgroundImage,
    products: embeddedProducts,
    batches,
    seedStories,
    seedStoryGifs,
    startupJourney,
    members,
    evidences,
    linkQrEvidences,
    videos,
    circularItems,
    impactItems,
    messages,
    hatMapZones,
    productReviews,
    orders,
    projectFinance: {
      initialCapital: Math.max(0, Number(savedFinance.initialCapital) || 0),
      extraCost: Math.max(0, Number(savedFinance.extraCost) || 0),
      capitalNote: typeof savedFinance.capitalNote === 'string' ? savedFinance.capitalNote : '',
      updatedAt: new Date().toISOString(),
    },
    supabaseConfig,
  };

  const safeBakedJson = escapeJsonForScriptTag(payload);
  const appBabelCode = getStandaloneAppBabelSource()
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'))
    .join('\n');

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>Hạt Lành Tràng Xá — Gieo Giá Trị Vàng</title>
  <meta name="description" content="Nông sản sạch từ đất lành Tràng Xá, Thái Nguyên: Muối vừng lạc đỏ 500g, Kẹo lạc, Bột ngũ cốc 500g và Sữa hạt." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            display: ['"Playfair Display"', 'Georgia', 'serif'],
            sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
          },
        },
      },
    };
  </script>
  <script crossorigin src="https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js"></script>
  <script crossorigin src="https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@babel/standalone@7.26.9/babel.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/lucide@0.460.0/dist/umd/lucide.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>
  <style id="hltx-core-style">
    html, body { max-width: 100%; overflow-x: clip; scroll-behavior: smooth; }
    @media (max-width: 639px) {
      body { font-size: 14px; line-height: 1.55; }
      main section h2:not(.compact-heading) { font-size: clamp(1.2rem, 5.2vw, 1.4rem) !important; line-height: 1.28 !important; }
      main section h3 { line-height: 1.35; }
      input, select, textarea { font-size: 16px; }
    }
    .visitor-counter {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(212, 175, 55, 0.35);
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 14px;
      color: #d1d5db;
      font-family: inherit;
    }
    .visitor-counter strong {
      color: #eab308;
      font-weight: 700;
      letter-spacing: 0.5px;
      font-variant-numeric: tabular-nums;
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      background-color: #22c55e;
      border-radius: 50%;
      display: inline-block;
      box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7);
      animation: hltx-visit-pulse 1.8s infinite;
    }
    @keyframes hltx-visit-pulse {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(34, 197, 94, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
    }
    @keyframes hltx-sheet-up {
      from { opacity: 0.5; transform: translateY(28px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .hltx-sheet-up {
      animation: hltx-sheet-up 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    }
    /* Ẩn thanh cuộn ngang nhưng vẫn cho phép vuốt mượt trên điện thoại */
    .no-scrollbar::-webkit-scrollbar {
      display: none;
    }
    .no-scrollbar {
      -ms-overflow-style: none;  /* IE và Edge */
      scrollbar-width: none;  /* Firefox */
      -webkit-overflow-scrolling: touch;
    }
    @keyframes hl-seed-float-1 {
      0%, 100% { transform: translate3d(0, 0, 0) rotate(-6deg) scale(1); }
      50% { transform: translate3d(9px, -9px, 0) rotate(8deg) scale(1.06); }
    }
    @keyframes hl-seed-float-2 {
      0%, 100% { transform: translate3d(0, 0, 0) rotate(7deg) scale(1); }
      50% { transform: translate3d(-10px, -8px, 0) rotate(-9deg) scale(1.05); }
    }
    @keyframes hl-seed-bob {
      0%, 100% { transform: translate3d(0, 0, 0) rotate(-4deg); }
      35% { transform: translate3d(6px, -7px, 0) rotate(6deg); }
      70% { transform: translate3d(-5px, -2px, 0) rotate(-7deg); }
    }
    @keyframes hl-seed-sway {
      0%, 100% { transform: translate3d(0, 0, 0) rotate(-8deg) scale(0.98); }
      50% { transform: translate3d(7px, 6px, 0) rotate(10deg) scale(1.06); }
    }
    .hl-seed-float-1 { animation: hl-seed-float-1 5.6s ease-in-out infinite; }
    .hl-seed-float-2 { animation: hl-seed-float-2 6.8s ease-in-out infinite; }
    .hl-seed-bob { animation: hl-seed-bob 6.2s ease-in-out infinite; }
    .hl-seed-sway { animation: hl-seed-sway 7.4s ease-in-out infinite; }
    @keyframes hl-bg-drift {
      0%, 100% { transform: scale(1.06) translate3d(0%, 0%, 0); }
      33% { transform: scale(1.095) translate3d(-1.3%, -0.8%, 0); }
      66% { transform: scale(1.08) translate3d(1.1%, -0.4%, 0); }
    }
    @keyframes hl-bg-farmers-sway {
      0%, 100% { transform: translate3d(0px, 0px, 0) skewX(0deg); }
      40% { transform: translate3d(4.5px, -3.5px, 0) skewX(0.95deg); }
      75% { transform: translate3d(-2.5px, 1.5px, 0) skewX(-0.55deg); }
    }
    @keyframes hl-bg-terrace-breeze {
      0%, 100% { transform: translate3d(0px, 0px, 0) skewX(0deg); }
      50% { transform: translate3d(-5px, 1.8px, 0) skewX(-1.1deg); }
    }
    @keyframes hl-bg-foliage-sway {
      0%, 100% { transform: translate3d(0px, 0px, 0) rotate(0deg); }
      50% { transform: translate3d(4px, -2px, 0) rotate(0.45deg); }
    }
    @keyframes hl-bg-cloud-drift {
      0% { transform: translate3d(-18%, 0, 0); opacity: 0.22; }
      50% { opacity: 0.44; }
      100% { transform: translate3d(22%, 0, 0); opacity: 0.22; }
    }
    @keyframes hl-bg-sunray-pulse {
      0%, 100% { opacity: 0.24; transform: scale(1) rotate(-12deg); }
      50% { opacity: 0.48; transform: scale(1.06) rotate(-9deg); }
    }
    @keyframes hl-bg-bird-glide {
      0% { transform: translate3d(-12vw, 18px, 0) scale(0.85); opacity: 0; }
      10% { opacity: 0.55; }
      50% { transform: translate3d(48vw, -16px, 0) scale(1); opacity: 0.65; }
      90% { opacity: 0.45; }
      100% { transform: translate3d(112vw, 10px, 0) scale(0.82); opacity: 0; }
    }
    @keyframes hl-bg-wing-flap {
      0%, 100% { transform: scaleY(1); }
      50% { transform: scaleY(0.55); }
    }
    @keyframes hl-bg-mote-float {
      0% { transform: translate3d(0px, 14px, 0) rotate(0deg) scale(0.85); opacity: 0; }
      20% { opacity: 0.58; }
      55% { transform: translate3d(24px, -26px, 0) rotate(18deg) scale(1.08); opacity: 0.65; }
      85% { opacity: 0.4; }
      100% { transform: translate3d(44px, -58px, 0) rotate(-14deg) scale(0.85); opacity: 0; }
    }
    .hl-bg-drift { animation: hl-bg-drift 28s ease-in-out infinite; will-change: transform; }
    .hl-bg-farmers-sway { animation: hl-bg-farmers-sway 6.2s ease-in-out infinite; will-change: transform; }
    .hl-bg-terrace-breeze { animation: hl-bg-terrace-breeze 7.6s ease-in-out infinite; will-change: transform; }
    .hl-bg-foliage-sway { animation: hl-bg-foliage-sway 5.4s ease-in-out infinite; will-change: transform; }
    .hl-bg-cloud-1 { animation: hl-bg-cloud-drift 38s ease-in-out infinite alternate; will-change: transform, opacity; }
    .hl-bg-cloud-2 { animation: hl-bg-cloud-drift 48s ease-in-out infinite alternate-reverse; will-change: transform, opacity; }
    .hl-bg-sunray { animation: hl-bg-sunray-pulse 11s ease-in-out infinite; will-change: transform, opacity; }
    .hl-bg-bird-1 { animation: hl-bg-bird-glide 26s linear infinite; will-change: transform, opacity; }
    .hl-bg-bird-2 { animation: hl-bg-bird-glide 32s linear 8s infinite; will-change: transform, opacity; }
    .hl-bg-bird-3 { animation: hl-bg-bird-glide 29s linear 16s infinite; will-change: transform, opacity; }
    .hl-bg-wing { transform-origin: center; animation: hl-bg-wing-flap 1.15s ease-in-out infinite; }
    .hl-bg-mote { animation: hl-bg-mote-float 13s ease-in-out infinite; will-change: transform, opacity; }
    @media (prefers-reduced-motion: reduce) {
      .hl-bg-drift, .hl-bg-farmers-sway, .hl-bg-terrace-breeze, .hl-bg-foliage-sway,
      .hl-bg-cloud-1, .hl-bg-cloud-2, .hl-bg-sunray, .hl-bg-bird-1, .hl-bg-bird-2,
      .hl-bg-bird-3, .hl-bg-wing, .hl-bg-mote {
        animation: none !important;
      }
    }
  </style>
</head>
<body class="bg-[#ECFDF5] text-[#14532D] antialiased">
  <div id="root">
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:'Plus Jakarta Sans',sans-serif;color:#14532D;padding:24px;text-align:center;">
      <div>
        <div style="font-size:20px;font-weight:800;letter-spacing:0.02em;">HẠT LÀNH TRÀNG XÁ</div>
        <div style="font-size:13px;opacity:0.75;margin-top:6px;">Đang khởi tạo gian hàng nông sản sạch...</div>
      </div>
    </div>
  </div>
  <script id="hltx-baked-data" type="application/json">${safeBakedJson}</script>
  <script id="hltx-app-source" type="text/babel" data-presets="react">${appBabelCode}</script>
  <script id="hltx-boot-guard">
    window.addEventListener('load', function () {
      setTimeout(function () {
        if (!window.__HLTX_MOUNTED__ && window.Babel && typeof window.Babel.transformScriptTags === 'function') {
          try { window.Babel.transformScriptTags(); } catch (e) {}
        }
      }, 1200);
    });
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = 'index.html';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
}
