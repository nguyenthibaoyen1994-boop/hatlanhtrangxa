import { Product } from '../types';
import {
  canonicalizeRealtimeStatus,
  generateOrderUuid,
  toValidOrderUuid,
} from '../utils/viettelPost';
import {
  fetchRemoteOrderStatuses,
  OrderStatusMutation,
  upsertRemoteOrderStatusMutation,
} from './siteContentService';

export const CLOUD_CHANNEL_ID = 'hltx_trangxa_orders_cloud_2026';
export const CLOUD_CHANNEL_API =
  'https://jsonblob.com/api/jsonBlob/019af8e2-7c41-7b90-8e3a-9f4d2c1b8a10';
export const CLOUD_TEXTDB_API = `https://textdb.dev/api/data/${CLOUD_CHANNEL_ID}`;
export const CLOUD_NTFY_API = `https://ntfy.sh/${CLOUD_CHANNEL_ID}`;
export const LOCAL_ORDERS_KEY = 'hltx_orders_backup_v1';
export const LEGACY_ORDERS_KEY = 'hltx_orders_v1';
const LOCAL_DELETED_KEY = 'hltx_orders_deleted_ids_v1';
export const LOCAL_ORDER_MUTATIONS_KEY = 'hltx_admin_order_mutations_v1';

export interface CloudOrderItem {
  id: string;
  name: string;
  packaging: string;
  price: number;
  qty: number;
  subtotal: number;
}

export interface CloudOrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_note?: string | null;
  items: CloudOrderItem[];
  total_amount: number;
  status: string;
  tracking_code?: string | null;
  shipping_carrier?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface SubmitRemoteCustomerOrderInput {
  id?: string;
  orderCode?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerNote?: string;
  cartItems: Array<{
    product: Pick<Product, 'id' | 'name' | 'packaging' | 'price'>;
    qty?: number;
    quantity?: number;
  }>;
  totalAmount: number;
}

interface CloudSnapshot {
  orders: CloudOrderRecord[];
  deletedIds: string[];
  remoteReachable: boolean;
}

function getTimeMs(iso?: string): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export function readAdminOrderMutations(): Record<string, OrderStatusMutation> {
  try {
    const raw =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(LOCAL_ORDER_MUTATIONS_KEY)
        : null;
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, OrderStatusMutation>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writeAdminOrderMutations(
  map: Record<string, OrderStatusMutation>
): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCAL_ORDER_MUTATIONS_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore quota errors
  }
}

export function recordAdminOrderMutation(
  orderId: string,
  patch: Partial<OrderStatusMutation> & { updated_at: string }
): OrderStatusMutation {
  const validId = toValidOrderUuid(orderId);
  const currentMap = readAdminOrderMutations();
  const prev = currentMap[validId];
  const merged: OrderStatusMutation = {
    orderId: validId,
    orderCode: patch.orderCode ?? prev?.orderCode,
    status: canonicalizeRealtimeStatus(patch.status ?? prev?.status ?? 'Chờ xác nhận'),
    tracking_code:
      patch.tracking_code !== undefined
        ? patch.tracking_code
        : prev?.tracking_code ?? null,
    shipping_carrier:
      patch.shipping_carrier !== undefined
        ? patch.shipping_carrier
        : prev?.shipping_carrier ?? null,
    deleted: patch.deleted ?? prev?.deleted ?? false,
    updated_at: patch.updated_at,
  };
  currentMap[validId] = merged;
  writeAdminOrderMutations(currentMap);
  return merged;
}

export function mergeMutationMaps(
  ...maps: Array<Record<string, OrderStatusMutation> | undefined>
): Record<string, OrderStatusMutation> {
  const out: Record<string, OrderStatusMutation> = {};
  maps.forEach((m) => {
    if (!m || typeof m !== 'object') return;
    Object.entries(m).forEach(([rawKey, entry]) => {
      if (!entry || typeof entry !== 'object') return;
      const key = toValidOrderUuid(entry.orderId || rawKey);
      const prev = out[key];
      const nextTime = getTimeMs(entry.updated_at);
      const prevTime = prev ? getTimeMs(prev.updated_at) : -1;
      if (!prev || nextTime >= prevTime) {
        out[key] = {
          ...(prev || {}),
          ...entry,
          orderId: key,
          status: canonicalizeRealtimeStatus(entry.status ?? prev?.status),
          tracking_code:
            entry.tracking_code !== undefined
              ? entry.tracking_code
              : prev?.tracking_code ?? null,
          shipping_carrier:
            entry.shipping_carrier !== undefined
              ? entry.shipping_carrier
              : prev?.shipping_carrier ?? null,
        };
      }
    });
  });
  return out;
}

export function applyOrderMutations<
  T extends {
    id: string;
    order_code?: string;
    status: string;
    tracking_code?: string | null;
    shipping_carrier?: string | null;
    created_at?: string;
    updated_at?: string;
  },
>(orders: T[], mutations: Record<string, OrderStatusMutation>): T[] {
  const byOrderCode = new Map<string, OrderStatusMutation>();
  Object.values(mutations).forEach((m) => {
    if (m.orderCode) {
      byOrderCode.set(m.orderCode.trim().toUpperCase(), m);
    }
  });

  const result: T[] = [];
  for (const order of orders) {
    const validId = toValidOrderUuid(order.id);
    const byIdMut = mutations[validId];
    const byCodeMut = order.order_code
      ? byOrderCode.get(order.order_code.trim().toUpperCase())
      : undefined;
    const mut =
      byIdMut && byCodeMut
        ? getTimeMs(byIdMut.updated_at) >= getTimeMs(byCodeMut.updated_at)
          ? byIdMut
          : byCodeMut
        : byIdMut || byCodeMut;

    const canonicalCurrent = canonicalizeRealtimeStatus(order.status);
    if (!mut) {
      result.push({ ...order, id: validId, status: canonicalCurrent } as T);
      continue;
    }
    if (mut.deleted) continue;

    const orderTime = getTimeMs(order.updated_at || order.created_at);
    const mutTime = getTimeMs(mut.updated_at);
    // Nếu bản ghi mutation của Admin mới hơn hoặc bằng thời điểm cập nhật của đơn,
    // luôn giữ trạng thái Admin đã chọn (tuyệt đối không để nhảy về "Chờ xác nhận").
    if (mutTime >= orderTime || canonicalCurrent === 'Chờ xác nhận') {
      result.push({
        ...order,
        id: validId,
        status: canonicalizeRealtimeStatus(mut.status),
        tracking_code: mut.tracking_code ?? order.tracking_code ?? null,
        shipping_carrier: mut.shipping_carrier ?? order.shipping_carrier ?? null,
        updated_at: mutTime >= orderTime ? mut.updated_at : order.updated_at,
      } as T);
      continue;
    }
    result.push({
      ...order,
      id: validId,
      status: canonicalCurrent,
      tracking_code: order.tracking_code || mut.tracking_code || null,
      shipping_carrier: order.shipping_carrier || mut.shipping_carrier || null,
    } as T);
  }
  return result;
}

export function readLocalOrdersBackup(): CloudOrderRecord[] {
  try {
    const primary = window.localStorage.getItem(LOCAL_ORDERS_KEY);
    if (primary) {
      const parsed = JSON.parse(primary);
      if (Array.isArray(parsed)) {
        return applyOrderMutations(
          parsed as CloudOrderRecord[],
          readAdminOrderMutations()
        );
      }
    }
    const legacy = window.localStorage.getItem(LEGACY_ORDERS_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) {
        return applyOrderMutations(
          parsed as CloudOrderRecord[],
          readAdminOrderMutations()
        );
      }
    }
  } catch {
    // ignore invalid json
  }
  return [];
}

function readLocalDeletedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_DELETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeLocalOrdersBackup(
  ordersList: CloudOrderRecord[],
  deletedIds?: string[]
): void {
  try {
    const serialized = JSON.stringify(ordersList);
    window.localStorage.setItem(LOCAL_ORDERS_KEY, serialized);
    window.localStorage.setItem(LEGACY_ORDERS_KEY, serialized);
    if (deletedIds) {
      window.localStorage.setItem(
        LOCAL_DELETED_KEY,
        JSON.stringify(deletedIds.slice(-300))
      );
    }
  } catch {
    // ignore quota errors
  }
}

function mergeOrderLists(
  lists: CloudOrderRecord[][],
  deletedSet: Set<string> = new Set(),
  mutations: Record<string, OrderStatusMutation> = {}
): CloudOrderRecord[] {
  const byKey = new Map<string, CloudOrderRecord>();

  lists.forEach((list) => {
    list.forEach((order) => {
      if (!order || (!order.id && !order.order_code)) return;
      const rawId = String(order.id || order.order_code);
      const id = toValidOrderUuid(rawId);
      if (
        deletedSet.has(rawId) ||
        deletedSet.has(id) ||
        (order.order_code && deletedSet.has(order.order_code)) ||
        mutations[id]?.deleted
      ) {
        return;
      }

      const normalizedStatus = canonicalizeRealtimeStatus(order.status);
      const existing = byKey.get(id);
      if (!existing) {
        byKey.set(id, { ...order, id, status: normalizedStatus });
        return;
      }

      const incomingTime = getTimeMs(order.updated_at || order.created_at);
      const existingTime = getTimeMs(existing.updated_at || existing.created_at);
      const existingStatus = canonicalizeRealtimeStatus(existing.status);

      // Ưu tiên bản có updated_at mới hơn; nếu cùng thời gian, ưu tiên trạng thái đã tiến triển (khác Chờ xác nhận)
      const preferIncomingStatus =
        incomingTime > existingTime ||
        (incomingTime === existingTime &&
          existingStatus === 'Chờ xác nhận' &&
          normalizedStatus !== 'Chờ xác nhận');

      byKey.set(id, {
        ...existing,
        ...order,
        id,
        order_code: existing.order_code || order.order_code,
        items:
          Array.isArray(existing.items) && existing.items.length > 0
            ? existing.items
            : order.items || [],
        status: preferIncomingStatus ? normalizedStatus : existingStatus,
        tracking_code: order.tracking_code || existing.tracking_code || null,
        shipping_carrier:
          order.shipping_carrier || existing.shipping_carrier || null,
        updated_at: preferIncomingStatus
          ? order.updated_at || order.created_at
          : existing.updated_at || existing.created_at,
      });
    });
  });

  const mergedList = applyOrderMutations(Array.from(byKey.values()), mutations);
  return mergedList.sort(
    (a, b) => getTimeMs(b.created_at) - getTimeMs(a.created_at)
  );
}

async function readTextDbChannel(): Promise<{
  ok: boolean;
  orders: CloudOrderRecord[];
  deletedIds: string[];
}> {
  try {
    const res = await fetch(CLOUD_TEXTDB_API, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, orders: [], deletedIds: [] };
    const text = (await res.text()).trim();
    if (!text) return { ok: false, orders: [], deletedIds: [] };
    const parsed = JSON.parse(text);
    const orders = Array.isArray(parsed)
      ? (parsed as CloudOrderRecord[])
      : Array.isArray(parsed?.orders)
        ? (parsed.orders as CloudOrderRecord[])
        : [];
    const deletedIds = Array.isArray(parsed?.deletedIds)
      ? parsed.deletedIds.map(String)
      : [];
    return { ok: true, orders, deletedIds };
  } catch {
    return { ok: false, orders: [], deletedIds: [] };
  }
}

async function readNtfyEventsChannel(): Promise<{
  ok: boolean;
  orders: CloudOrderRecord[];
  mutations: Record<string, OrderStatusMutation>;
  deletedIds: string[];
}> {
  try {
    const res = await fetch(`${CLOUD_NTFY_API}/json?poll=1&since=all`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, orders: [], mutations: {}, deletedIds: [] };
    const ndjson = await res.text();
    const orders: CloudOrderRecord[] = [];
    const mutations: Record<string, OrderStatusMutation> = {};
    const deletedIds: string[] = [];

    ndjson
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        try {
          const envelope = JSON.parse(line);
          if (
            envelope?.event !== 'message' ||
            typeof envelope.message !== 'string'
          ) {
            return;
          }
          const payload = JSON.parse(envelope.message);
          const fallbackIso = envelope.time
            ? new Date(Number(envelope.time) * 1000).toISOString()
            : new Date().toISOString();

          if (payload?.type === 'new_order' && payload.order) {
            orders.push(payload.order as CloudOrderRecord);
          } else if (payload?.type === 'status_update' && payload.orderId) {
            const validId = toValidOrderUuid(String(payload.orderId));
            const updatedAt = String(payload.updated_at || fallbackIso);
            const prev = mutations[validId];
            if (!prev || getTimeMs(updatedAt) >= getTimeMs(prev.updated_at)) {
              mutations[validId] = {
                ...(prev || {}),
                orderId: validId,
                orderCode: payload.orderCode || prev?.orderCode,
                status: canonicalizeRealtimeStatus(payload.status),
                updated_at: updatedAt,
              };
            }
          } else if (payload?.type === 'tracking_update' && payload.orderId) {
            const validId = toValidOrderUuid(String(payload.orderId));
            const updatedAt = String(payload.updated_at || fallbackIso);
            const prev = mutations[validId];
            if (!prev || getTimeMs(updatedAt) >= getTimeMs(prev.updated_at)) {
              mutations[validId] = {
                ...(prev || {}),
                orderId: validId,
                orderCode: payload.orderCode || prev?.orderCode,
                status: canonicalizeRealtimeStatus(
                  payload.status || 'Đang giao hàng'
                ),
                tracking_code: payload.tracking_code || null,
                shipping_carrier: payload.shipping_carrier || 'Viettel Post',
                updated_at: updatedAt,
              };
            }
          } else if (payload?.type === 'delete_order' && payload.orderId) {
            const validId = toValidOrderUuid(String(payload.orderId));
            deletedIds.push(String(payload.orderId), validId);
            if (payload.orderCode) deletedIds.push(String(payload.orderCode));
            mutations[validId] = {
              orderId: validId,
              orderCode: payload.orderCode,
              status: 'Đã hủy',
              deleted: true,
              updated_at: String(payload.updated_at || fallbackIso),
            };
          }
        } catch {
          // skip non-json lines
        }
      });

    return { ok: true, orders, mutations, deletedIds };
  } catch {
    return { ok: false, orders: [], mutations: {}, deletedIds: [] };
  }
}

async function readJsonBlobChannel(): Promise<{
  ok: boolean;
  orders: CloudOrderRecord[];
}> {
  try {
    const res = await fetch(CLOUD_CHANNEL_API, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.orders)) {
        return { ok: true, orders: data.orders as CloudOrderRecord[] };
      }
    }
  } catch {
    // ignore jsonblob failure
  }
  return { ok: false, orders: [] };
}

async function fetchCloudSnapshot(): Promise<CloudSnapshot> {
  const [textDb, ntfy, jsonBlob, remoteSiteStatuses] = await Promise.all([
    readTextDbChannel(),
    readNtfyEventsChannel(),
    readJsonBlobChannel(),
    fetchRemoteOrderStatuses(),
  ]);

  const localOrders = readLocalOrdersBackup();
  const localMutations = readAdminOrderMutations();
  const combinedMutations = mergeMutationMaps(
    ntfy.mutations,
    remoteSiteStatuses,
    localMutations
  );
  writeAdminOrderMutations(combinedMutations);

  const remoteReachable =
    textDb.ok ||
    ntfy.ok ||
    jsonBlob.ok ||
    Object.keys(remoteSiteStatuses).length > 0;
  const deletedIds = Array.from(
    new Set([
      ...readLocalDeletedIds(),
      ...textDb.deletedIds,
      ...ntfy.deletedIds,
      ...Object.values(combinedMutations)
        .filter((m) => m.deleted)
        .map((m) => m.orderId),
    ])
  );
  const deletedSet = new Set(deletedIds);

  // Luôn gộp cả localOrders + textDb + jsonBlob + ntfy theo timestamp updated_at mới nhất
  // và áp dụng combinedMutations để không bao giờ bị sự kiện new_order cũ ghi đè ngược về "Chờ xác nhận"!
  const merged = mergeOrderLists(
    [textDb.orders, jsonBlob.orders, ntfy.orders, localOrders],
    deletedSet,
    combinedMutations
  );

  writeLocalOrdersBackup(merged, deletedIds);
  return {
    orders: merged,
    deletedIds,
    remoteReachable,
  };
}

// Lấy toàn bộ đơn hàng mới nhất từ đám mây (tất cả khách hàng từ mọi tỉnh/mạng Wi-Fi/4G)
export async function fetchCloudOrders(): Promise<CloudOrderRecord[]> {
  const snapshot = await fetchCloudSnapshot();
  return snapshot.orders;
}

// Lưu danh sách đơn hàng lên đám mây (localStorage + textdb.dev + jsonblob)
export async function saveCloudOrders(
  ordersList: CloudOrderRecord[],
  deletedIds: string[] = readLocalDeletedIds()
): Promise<boolean> {
  writeLocalOrdersBackup(ordersList, deletedIds);

  const payloadStr = JSON.stringify({
    channel: CLOUD_CHANNEL_ID,
    updatedAt: new Date().toISOString(),
    orders: ordersList,
    deletedIds: deletedIds.slice(-300),
  });

  const [textDbOk, jsonBlobOk] = await Promise.all([
    fetch(CLOUD_TEXTDB_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=UTF-8',
      },
      body: payloadStr,
    })
      .then((res) => res.ok)
      .catch(() => false),
    fetch(CLOUD_CHANNEL_API, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: payloadStr,
    })
      .then((res) => res.ok)
      .catch(() => false),
  ]);

  return textDbOk || jsonBlobOk;
}

function publishNtfyEvent(payload: Record<string, unknown>): Promise<unknown> {
  return fetch(CLOUD_NTFY_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=UTF-8',
    },
    body: JSON.stringify({
      channel: CLOUD_CHANNEL_ID,
      ...payload,
    }),
  }).catch(() => null);
}

// Hàm Khách hàng gửi đơn mới từ bất kỳ thiết bị/mạng nào (4G/5G/Wi-Fi toàn quốc)
export async function submitRemoteCustomerOrder({
  id,
  orderCode: providedOrderCode,
  customerName,
  customerPhone,
  customerAddress,
  customerNote,
  cartItems,
  totalAmount,
}: SubmitRemoteCustomerOrderInput): Promise<{
  orderCode: string;
  newOrder: CloudOrderRecord;
  updatedOrders: CloudOrderRecord[];
}> {
  const year = new Date().getFullYear();
  const orderCode =
    providedOrderCode && providedOrderCode.trim()
      ? providedOrderCode.trim()
      : `DH-${year}-${String(Date.now()).slice(-4)}`;
  const items: CloudOrderItem[] = cartItems.map((c) => {
    const qty = Number(c.qty ?? c.quantity ?? 1) || 1;
    const price = Number(c.product.price) || 0;
    return {
      id: c.product.id,
      name: c.product.name,
      packaging: c.product.packaging || '',
      price,
      qty,
      subtotal: price * qty,
    };
  });

  const computedTotal =
    Number(totalAmount) || items.reduce((sum, it) => sum + it.subtotal, 0);
  const now = new Date().toISOString();

  const newOrder: CloudOrderRecord = {
    id: id ? toValidOrderUuid(id) : generateOrderUuid(),
    order_code: orderCode,
    customer_name: customerName.trim(),
    customer_phone: customerPhone.trim(),
    customer_address: customerAddress.trim(),
    customer_note: (customerNote || '').trim(),
    items,
    total_amount: computedTotal,
    status: 'Chờ xác nhận',
    created_at: now,
    updated_at: now,
  };

  const ntfyPush = publishNtfyEvent({
    type: 'new_order',
    order: newOrder,
  });

  const snapshot = await fetchCloudSnapshot();
  const updatedOrders = [
    newOrder,
    ...snapshot.orders.filter(
      (o) =>
        toValidOrderUuid(o.id) !== newOrder.id &&
        o.order_code !== newOrder.order_code
    ),
  ];

  await Promise.all([ntfyPush, saveCloudOrders(updatedOrders, snapshot.deletedIds)]);
  return { orderCode, newOrder, updatedOrders };
}

// Admin cập nhật trạng thái đơn hàng vĩnh viễn (khóa cục bộ + Supabase site_content + ntfy.sh + cloud)
export async function updateCloudOrderStatus(
  orderId: string,
  status: string,
  fallbackOrders: CloudOrderRecord[] = []
): Promise<CloudOrderRecord[]> {
  const validId = toValidOrderUuid(orderId);
  const canonicalStatus = canonicalizeRealtimeStatus(status);
  const now = new Date().toISOString();

  const localTarget = fallbackOrders.find(
    (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
  );

  // 1. Khóa vĩnh viễn trạng thái mới ngay trong localStorage (ưu tiên tuyệt đối trước mọi polling)
  const mutation = recordAdminOrderMutation(validId, {
    orderCode: localTarget?.order_code,
    status: canonicalStatus,
    tracking_code: localTarget?.tracking_code,
    shipping_carrier: localTarget?.shipping_carrier,
    deleted: false,
    updated_at: now,
  });

  // 2. Phát sự kiện status_update lên ntfy.sh & lưu vĩnh viễn vào Supabase site_content (main_config)
  await Promise.all([
    publishNtfyEvent({
      type: 'status_update',
      orderId: validId,
      orderCode: localTarget?.order_code,
      status: canonicalStatus,
      updated_at: now,
    }),
    upsertRemoteOrderStatusMutation(validId, mutation),
  ]);

  const snapshot = await fetchCloudSnapshot();
  const deletedSet = new Set(snapshot.deletedIds);
  const mutations = readAdminOrderMutations();
  const baseOrders = mergeOrderLists(
    [snapshot.orders, fallbackOrders],
    deletedSet,
    mutations
  );
  const updatedOrders = baseOrders.map((o) =>
    o.id === orderId || toValidOrderUuid(o.id) === validId
      ? { ...o, id: validId, status: canonicalStatus, updated_at: now }
      : o
  );
  await saveCloudOrders(updatedOrders, snapshot.deletedIds);
  return updatedOrders;
}

// Admin lưu mã vận đơn Viettel Post & tự động chuyển vĩnh viễn sang trạng thái Đang giao hàng
export async function updateCloudOrderTracking(
  orderId: string,
  trackingCode: string,
  shippingCarrier = 'Viettel Post',
  status = 'Đang giao hàng',
  fallbackOrders: CloudOrderRecord[] = []
): Promise<CloudOrderRecord[]> {
  const validId = toValidOrderUuid(orderId);
  const canonicalStatus = canonicalizeRealtimeStatus(status);
  const now = new Date().toISOString();
  const cleanCode = trackingCode.trim();

  const localTarget = fallbackOrders.find(
    (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
  );

  const mutation = recordAdminOrderMutation(validId, {
    orderCode: localTarget?.order_code,
    status: canonicalStatus,
    tracking_code: cleanCode,
    shipping_carrier: shippingCarrier,
    deleted: false,
    updated_at: now,
  });

  await Promise.all([
    publishNtfyEvent({
      type: 'tracking_update',
      orderId: validId,
      orderCode: localTarget?.order_code,
      tracking_code: cleanCode,
      shipping_carrier: shippingCarrier,
      status: canonicalStatus,
      updated_at: now,
    }),
    upsertRemoteOrderStatusMutation(validId, mutation),
  ]);

  const snapshot = await fetchCloudSnapshot();
  const deletedSet = new Set(snapshot.deletedIds);
  const mutations = readAdminOrderMutations();
  const baseOrders = mergeOrderLists(
    [snapshot.orders, fallbackOrders],
    deletedSet,
    mutations
  );
  const updatedOrders = baseOrders.map((o) =>
    o.id === orderId || toValidOrderUuid(o.id) === validId
      ? {
          ...o,
          id: validId,
          tracking_code: cleanCode,
          shipping_carrier: shippingCarrier,
          status: canonicalStatus,
          updated_at: now,
        }
      : o
  );
  await saveCloudOrders(updatedOrders, snapshot.deletedIds);
  return updatedOrders;
}

// Admin xóa đơn hàng vĩnh viễn trên đám mây
export async function deleteCloudOrder(
  orderId: string,
  fallbackOrders: CloudOrderRecord[] = []
): Promise<CloudOrderRecord[]> {
  const validId = toValidOrderUuid(orderId);
  const now = new Date().toISOString();
  const localTarget = fallbackOrders.find(
    (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
  );

  const mutation = recordAdminOrderMutation(validId, {
    orderCode: localTarget?.order_code,
    status: 'Đã hủy',
    deleted: true,
    updated_at: now,
  });

  await Promise.all([
    publishNtfyEvent({
      type: 'delete_order',
      orderId: validId,
      orderCode: localTarget?.order_code,
      updated_at: now,
    }),
    upsertRemoteOrderStatusMutation(validId, mutation),
  ]);

  const snapshot = await fetchCloudSnapshot();
  const target =
    snapshot.orders.find(
      (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
    ) || localTarget;
  const nextDeleted = Array.from(
    new Set([
      ...snapshot.deletedIds,
      orderId,
      validId,
      ...(target?.order_code ? [target.order_code] : []),
    ])
  );
  const deletedSet = new Set(nextDeleted);
  const baseOrders = mergeOrderLists(
    [snapshot.orders, fallbackOrders],
    deletedSet,
    readAdminOrderMutations()
  );
  const updatedOrders = baseOrders.filter(
    (o) => o.id !== orderId && toValidOrderUuid(o.id) !== validId
  );
  await saveCloudOrders(updatedOrders, nextDeleted);
  return updatedOrders;
}
