import { Product } from '../types';
import { getProductSoldCount } from './productMetrics';

export type OrderLifecycleState = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface InventoryOrderLineItem {
  productId?: string;
  productName?: string;
  quantity: number;
}

export function normalizeProductMatchKey(name?: unknown): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Quy đổi mọi trạng thái đơn hàng (Tiếng Việt / Tiếng Anh) về 3 trạng thái vòng đời kho:
 * - PENDING: đơn đang giữ hàng (Chờ xác nhận / Đang giao hàng / new / confirmed / shipping)
 * - COMPLETED: đơn đã hoàn thành (Đã hoàn thành / Đã giao / delivered / completed)
 * - CANCELLED: đơn đã hủy (Đã hủy / cancelled)
 */
export function toOrderLifecycleState(rawStatus?: unknown): OrderLifecycleState {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (
    s === 'cancelled' ||
    s === 'canceled' ||
    s === 'đã hủy' ||
    s === 'da huy' ||
    s === 'hủy' ||
    s === 'huy'
  ) {
    return 'CANCELLED';
  }
  if (
    s === 'completed' ||
    s === 'delivered' ||
    s === 'đã hoàn thành' ||
    s === 'da hoan thanh' ||
    s === 'đã giao / đã nhận' ||
    s === 'hoàn thành' ||
    s === 'hoan thanh'
  ) {
    return 'COMPLETED';
  }
  return 'PENDING';
}

/**
 * Ràng buộc kiểm tra số lượng đặt hàng (quantity > 0) và tồn kho (stock >= quantity, không bao giờ âm).
 */
export function validateOrderItemsAgainstStock(
  items: InventoryOrderLineItem[],
  products: Product[]
): { ok: true } | { ok: false; message: string } {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, message: 'Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt hàng.' };
  }

  // Cộng gộp số lượng theo từng sản phẩm trong trường hợp trùng dòng
  const requestedByProductId = new Map<string, { qty: number; label: string }>();
  for (const item of items) {
    const qty = Math.round(Number(item.quantity) || 0);
    if (qty <= 0) {
      return { ok: false, message: 'Số lượng đặt mua mỗi sản phẩm phải lớn hơn 0.' };
    }
    const matched = findMatchingProduct(products, item);
    if (!matched) continue;
    const prev = requestedByProductId.get(matched.id);
    requestedByProductId.set(matched.id, {
      qty: (prev ? prev.qty : 0) + qty,
      label: matched.name,
    });
  }

  for (const [productId, req] of requestedByProductId.entries()) {
    const prod = products.find((p) => p.id === productId);
    if (!prod) continue;
    const availableStock = Math.max(0, Math.round(Number(prod.stock) || 0));
    if (availableStock <= 0 || !prod.inStock) {
      return {
        ok: false,
        message: `Sản phẩm "${req.label}" hiện tạm hết hàng trong kho. Vui lòng bỏ sản phẩm này hoặc chọn món khác.`,
      };
    }
    if (req.qty > availableStock) {
      return {
        ok: false,
        message: `Sản phẩm "${req.label}" hiện chỉ còn ${availableStock} phần trong kho (bạn đang chọn ${req.qty}). Vui lòng giảm số lượng.`,
      };
    }
  }

  return { ok: true };
}

function findMatchingProduct(
  products: Product[],
  item: InventoryOrderLineItem
): Product | undefined {
  if (item.productId) {
    const byId = products.find((p) => String(p.id) === String(item.productId));
    if (byId) return byId;
  }
  const key = normalizeProductMatchKey(item.productName);
  if (key) {
    return products.find((p) => normalizeProductMatchKey(p.name) === key);
  }
  return undefined;
}

function aggregateItemQtyMap(
  products: Product[],
  items: InventoryOrderLineItem[]
): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) {
    const qty = Math.max(0, Math.round(Number(item.quantity) || 0));
    if (qty <= 0) continue;
    const matched = findMatchingProduct(products, item);
    if (!matched) continue;
    map.set(matched.id, (map.get(matched.id) || 0) + qty);
  }
  return map;
}

/**
 * Trích xuất danh sách chi tiết đơn hàng (order_items) từ cả cấu trúc mảng items và chuỗi items_summary.
 */
export function extractOrderLineItems(order?: {
  items?: Array<{
    id?: string;
    productId?: string;
    name?: string;
    productName?: string;
    qty?: number;
    quantity?: number;
  }>;
  items_summary?: string;
}): InventoryOrderLineItem[] {
  if (!order) return [];
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items
      .map((it) => ({
        productId: it.productId || it.id,
        productName: it.productName || it.name,
        quantity: Math.max(1, Math.round(Number(it.quantity ?? it.qty) || 1)),
      }))
      .filter((it) => it.quantity > 0);
  }
  const summary = String(order.items_summary || '').trim();
  if (!summary) return [];
  return summary
    .split(/,\s*(?![^()]*\))|\n|;/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((seg) => {
      const m = seg.match(/^(.+?)\s*[x×*]\s*(\d+)\s*$/i);
      return {
        productName: (m ? m[1] : seg).trim(),
        quantity: m ? Math.max(1, parseInt(m[2], 10) || 1) : 1,
      };
    });
}

/**
 * Khi tạo đơn hàng mới (PENDING hoặc COMPLETED): trừ tồn kho an toàn (stock >= 0),
 * đồng thời cộng sold_count ngay nếu tạo đơn ở trạng thái COMPLETED.
 */
export function applyOrderPlacedToProducts(
  products: Product[],
  items: InventoryOrderLineItem[],
  initialStatusRaw: unknown = 'PENDING'
): { products: Product[]; changed: boolean } {
  const res = executeAtomicOrderInventoryTransaction(products, items, initialStatusRaw);
  if (!res.success) {
    return { products, changed: false };
  }
  return { products: res.products, changed: res.changed };
}

export interface AtomicOrderTransactionResult {
  success: boolean;
  products: Product[];
  changed: boolean;
  message: string;
}

/**
 * Giao dịch nguyên tử đa sản phẩm (tương đương processSuccessfulOrder với BEGIN/COMMIT/ROLLBACK):
 * 1. Sắp xếp sản phẩm tăng dần theo productId để đảm bảo thứ tự khóa nhất quán (chống Deadlock).
 * 2. Gộp số lượng theo sản phẩm & kiểm tra điều kiện `stock >= quantity` cho TẤT CẢ sản phẩm trước khi ghi.
 * 3. Nếu BẤT KỲ sản phẩm nào thiếu kho hoặc quantity <= 0 -> Hoàn tác toàn bộ (trả về nguyên vẹn mảng gốc).
 * 4. Cập nhật `stock = stock - qty` (và `sold_count = sold_count + qty` nếu trạng thái COMPLETED) trong 1 bước duy nhất.
 */
export function executeAtomicOrderInventoryTransaction(
  products: Product[],
  items: InventoryOrderLineItem[],
  orderStatusRaw: unknown = 'PENDING'
): AtomicOrderTransactionResult {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      success: false,
      products,
      changed: false,
      message: 'Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt hàng.',
    };
  }

  const lifecycle = toOrderLifecycleState(orderStatusRaw);
  if (lifecycle === 'CANCELLED') {
    return {
      success: true,
      products,
      changed: false,
      message: 'Đơn hàng ở trạng thái hủy không trừ tồn kho.',
    };
  }

  // Sắp xếp productId tăng dần (nhất quán với chiến lược chống Deadlock khi nhiều khách mua cùng lúc)
  const sortedItems = [...items].sort((a, b) =>
    String(a.productId || a.productName || '').localeCompare(
      String(b.productId || b.productName || '')
    )
  );

  // Gộp số lượng theo từng sản phẩm hợp lệ và kiểm tra quantity > 0
  const aggregated = new Map<string, { qty: number; label: string }>();
  for (const item of sortedItems) {
    const qty = Math.round(Number(item.quantity) || 0);
    if (qty <= 0) {
      return {
        success: false,
        products,
        changed: false,
        message: 'Số lượng đặt mua mỗi sản phẩm phải lớn hơn 0.',
      };
    }
    const matched = findMatchingProduct(products, item);
    if (!matched) continue;
    const prev = aggregated.get(matched.id);
    aggregated.set(matched.id, {
      qty: (prev ? prev.qty : 0) + qty,
      label: matched.name,
    });
  }

  // Kiểm tra nguyên tử (all-or-nothing): tất cả sản phẩm phải thỏa stock >= qty
  for (const [productId, req] of aggregated.entries()) {
    const prod = products.find((p) => p.id === productId);
    if (!prod) {
      return {
        success: false,
        products,
        changed: false,
        message: `Sản phẩm "${req.label}" không tồn tại trong danh mục!`,
      };
    }
    const availableStock = Math.max(0, Math.round(Number(prod.stock) || 0));
    if (!prod.inStock || availableStock < req.qty) {
      return {
        success: false,
        products,
        changed: false,
        message: `Sản phẩm "${prod.name}" không đủ số lượng tồn kho để bán! (Còn ${availableStock}, cần ${req.qty})`,
      };
    }
  }

  // Thực hiện trừ tồn kho (và cộng sold_count nếu COMPLETED) trong 1 bước duy nhất
  const incrementSold = lifecycle === 'COMPLETED';
  let changed = false;
  const nextProducts = products.map((p) => {
    const req = aggregated.get(p.id);
    if (!req || req.qty <= 0) return p;
    changed = true;
    const curStock = Math.max(0, Math.round(Number(p.stock) || 0));
    const nextStock = Math.max(0, curStock - req.qty);
    const curSold = getProductSoldCount(p);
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
    message: incrementSold
      ? 'Bán hàng thành công và đã cập nhật tồn kho & lượt bán!'
      : 'Đặt hàng thành công và đã giữ hàng trong kho!',
  };
}

/**
 * Gọi hàm PostgreSQL ACID RPC `process_successful_order` trên Supabase nếu Admin đã cài đặt
 * file `supabase_inventory_orders_schema.sql`. Nếu chưa cài RPC, trả về `{ skipped: true }` an toàn.
 */
export async function tryInvokeSupabaseAtomicOrderRpc(
  supabase: { rpc: (fn: string, params: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string; code?: string } | null }> } | null,
  payload: {
    items: Array<{ productId: string; quantity: number }>;
    status: OrderLifecycleState;
    orderUuid?: string;
    orderCode?: string;
    customerName?: string;
    customerPhone?: string;
  }
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  if (!supabase || !Array.isArray(payload.items) || payload.items.length === 0) {
    return { ok: false, skipped: true };
  }
  try {
    const sorted = [...payload.items].sort((a, b) =>
      String(a.productId).localeCompare(String(b.productId))
    );
    const { error } = await supabase.rpc('process_successful_order', {
      p_items: sorted,
      p_status: payload.status,
      p_order_uuid: payload.orderUuid || null,
      p_order_code: payload.orderCode || null,
      p_customer_name: payload.customerName || null,
      p_customer_phone: payload.customerPhone || null,
    });
    if (!error) return { ok: true };
    const msg = String(error.message || '');
    // Nếu RPC chưa được tạo trên Supabase (42883 / PGRST202 / function not found) -> bỏ qua nhẹ nhàng
    if (
      error.code === '42883' ||
      error.code === 'PGRST202' ||
      /does not exist|could not find the function/i.test(msg)
    ) {
      return { ok: false, skipped: true };
    }
    return { ok: false, error: msg || 'Lỗi cập nhật kho trên máy chủ.' };
  } catch {
    return { ok: false, skipped: true };
  }
}

const ORDER_INVENTORY_LEDGER_KEY = 'hltx_order_inventory_ledger_v1';

/**
 * Sổ đối chiếu trạng thái kho theo mã đơn hàng:
 * Ghi nhận trạng thái vòng đời kho gần nhất đã được hạch toán (`PENDING` / `COMPLETED` / `CANCELLED`)
 * nhằm đảm bảo bấm Hủy hoặc Hoàn thành 2 lần KHÔNG BAO GIỜ cộng kho hay trừ lượt bán 2 lần.
 */
export function readOrderInventoryLedger(): Record<string, OrderLifecycleState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ORDER_INVENTORY_LEDGER_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, OrderLifecycleState>) : {};
  } catch {
    return {};
  }
}

export function recordOrderInventoryLedgerState(
  orderKey: string,
  state: OrderLifecycleState
): void {
  if (typeof window === 'undefined' || !orderKey) return;
  try {
    const ledger = readOrderInventoryLedger();
    ledger[String(orderKey)] = state;
    window.localStorage.setItem(ORDER_INVENTORY_LEDGER_KEY, JSON.stringify(ledger));
  } catch {
    // ignore storage errors
  }
}

export function getAuthoritativeOrderInventoryState(
  orderKey: string,
  fallbackStatusRaw: unknown
): OrderLifecycleState {
  const ledger = readOrderInventoryLedger();
  const recorded = orderKey ? ledger[String(orderKey)] : undefined;
  if (recorded === 'PENDING' || recorded === 'COMPLETED' || recorded === 'CANCELLED') {
    return recorded;
  }
  return toOrderLifecycleState(fallbackStatusRaw);
}

/**
 * Gọi hàm PostgreSQL ACID RPC `cancel_order_safely` trên Supabase nếu Admin đã cài đặt
 * `supabase_inventory_orders_schema.sql` (kiểm tra WHERE status = prev_status chống cộng kho 2 lần).
 */
export async function tryInvokeSupabaseCancelOrderRpc(
  supabase: { rpc: (fn: string, params: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string; code?: string } | null }> } | null,
  orderUuid: string
): Promise<{ ok: boolean; alreadyCancelled?: boolean; skipped?: boolean; error?: string }> {
  if (!supabase || !orderUuid) return { ok: false, skipped: true };
  try {
    const { data, error } = await supabase.rpc('cancel_order_safely', {
      p_order_uuid: orderUuid,
      p_order_id: null,
    });
    if (!error) {
      const rec = data as { success?: boolean; alreadyCancelled?: boolean; notFound?: boolean; message?: string } | null;
      if (rec && rec.alreadyCancelled) {
        return { ok: false, alreadyCancelled: true, error: rec.message };
      }
      if (rec && rec.notFound) {
        return { ok: false, skipped: true };
      }
      return { ok: true };
    }
    const msg = String(error.message || '');
    if (
      error.code === '42883' ||
      error.code === 'PGRST202' ||
      /does not exist|could not find the function/i.test(msg)
    ) {
      return { ok: false, skipped: true };
    }
    return { ok: false, error: msg || 'Lỗi hủy đơn hàng trên máy chủ.' };
  } catch {
    return { ok: false, skipped: true };
  }
}

/**
 * Đồng bộ tồn kho (stock >= 0) và lượt bán thực tế (sold_count >= 0) khi chuyển trạng thái đơn hàng:
 * - PENDING -> COMPLETED: giữ nguyên stock (đã trừ khi đặt), sold_count += qty
 * - PENDING -> CANCELLED: hoàn lại stock += qty
 * - COMPLETED -> CANCELLED: hoàn lại stock += qty, trừ lại sold_count = max(0, sold_count - qty)
 * - COMPLETED -> PENDING: trừ lại sold_count = max(0, sold_count - qty)
 * - CANCELLED -> PENDING: trừ lại stock = max(0, stock - qty)
 * - CANCELLED -> COMPLETED: trừ lại stock = max(0, stock - qty), sold_count += qty
 */
export function applyOrderStatusTransitionToProducts(
  products: Product[],
  items: InventoryOrderLineItem[],
  prevStatusRaw: unknown,
  nextStatusRaw: unknown
): { products: Product[]; changed: boolean; stockDeltaSign: number; soldDeltaSign: number } {
  const prevState = toOrderLifecycleState(prevStatusRaw);
  const nextState = toOrderLifecycleState(nextStatusRaw);

  if (prevState === nextState) {
    return { products, changed: false, stockDeltaSign: 0, soldDeltaSign: 0 };
  }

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

  if (stockDeltaSign === 0 && soldDeltaSign === 0) {
    return { products, changed: false, stockDeltaSign: 0, soldDeltaSign: 0 };
  }

  const qtyMap = aggregateItemQtyMap(products, items);
  if (qtyMap.size === 0) {
    return { products, changed: false, stockDeltaSign: 0, soldDeltaSign: 0 };
  }

  let changed = false;
  const nextProducts = products.map((p) => {
    const qty = qtyMap.get(p.id) || 0;
    if (qty <= 0) return p;
    changed = true;
    const curStock = Math.max(0, Math.round(Number(p.stock) || 0));
    const curSold = getProductSoldCount(p);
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

  return { products: nextProducts, changed, stockDeltaSign, soldDeltaSign };
}
