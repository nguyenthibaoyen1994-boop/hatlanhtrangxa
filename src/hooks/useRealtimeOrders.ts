import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CONTACT_PHONE } from '../data/seedData';
import {
  applyOrderMutations,
  deleteCloudOrder,
  fetchCloudOrders,
  LOCAL_ORDERS_KEY,
  mergeMutationMaps,
  readAdminOrderMutations,
  readLocalOrdersBackup,
  submitRemoteCustomerOrder,
  updateCloudOrderStatus,
  updateCloudOrderTracking,
  writeAdminOrderMutations,
} from '../services/cloudOrdersService';
import {
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
} from '../services/siteContentService';
import { Order, OrderStatus, Product } from '../types';
import {
  canonicalizeRealtimeStatus,
  toValidOrderUuid,
  VIETTEL_POST_CARRIER,
} from '../utils/viettelPost';

export const ORDERS_KEY = LOCAL_ORDERS_KEY;
export const CLOUD_POLL_INTERVAL_MS = 5000;

export type RealtimeOrderStatus =
  | 'Chờ xác nhận'
  | 'Đang giao hàng'
  | 'Đã hoàn thành'
  | 'Đã hủy';

export interface RealtimeOrderItem {
  id: string;
  name: string;
  packaging: string;
  price: number;
  qty: number;
  subtotal: number;
}

export interface RealtimeProjectOrder {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_note?: string | null;
  items: RealtimeOrderItem[];
  items_summary?: string;
  total_amount: number;
  status: RealtimeOrderStatus | string;
  tracking_code?: string | null;
  shipping_carrier?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface SubmitRealtimeOrderInput {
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

export function parseItemsSummaryText(summary?: string): RealtimeOrderItem[] {
  const raw = String(summary || '').trim();
  if (!raw) return [];
  const segments = raw
    .split(/,\s*(?![^()]*\))|\n|;/)
    .map((s) => s.trim())
    .filter(Boolean);

  return segments.map((seg, idx) => {
    const match = seg.match(/^(.+?)\s*[x×*]\s*(\d+)\s*$/i);
    const name = (match ? match[1] : seg).trim();
    const qty = match ? Math.max(1, parseInt(match[2], 10) || 1) : 1;
    return {
      id: '',
      name: name || `Sản phẩm ${idx + 1}`,
      packaging: '',
      price: 0,
      qty,
      subtotal: 0,
    };
  });
}

export function normalizeOrderItems(raw: unknown): RealtimeOrderItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item: Record<string, unknown>, idx: number) => {
    const price = Number(item.price ?? item.unitPrice ?? 0) || 0;
    const qty = Number(item.qty ?? item.quantity ?? 1) || 1;
    return {
      id: String(item.id ?? item.productId ?? `item-${idx}`),
      name: String(item.name ?? item.productName ?? 'Sản phẩm Hạt Lành'),
      packaging: String(item.packaging ?? ''),
      price,
      qty,
      subtotal: Number(item.subtotal ?? price * qty) || price * qty,
    };
  });
}

export function normalizeRealtimeOrder(
  raw: Record<string, unknown>
): RealtimeProjectOrder {
  const rawItems = normalizeOrderItems(raw.items);
  const rawSummary =
    typeof raw.items_summary === 'string' && raw.items_summary.trim()
      ? raw.items_summary.trim()
      : undefined;
  const items =
    rawItems.length > 0 ? rawItems : rawSummary ? parseItemsSummaryText(rawSummary) : [];
  const computedTotal = items.reduce((sum, i) => sum + i.subtotal, 0);
  const itemsSummary =
    rawSummary ||
    (items.length > 0
      ? items.map((i) => `${i.name} × ${i.qty}`).join(', ')
      : undefined);
  const trackingCode =
    raw.tracking_code != null && String(raw.tracking_code).trim()
      ? String(raw.tracking_code).trim()
      : raw.trackingCode != null && String(raw.trackingCode).trim()
        ? String(raw.trackingCode).trim()
        : null;
  const shippingCarrier =
    raw.shipping_carrier != null && String(raw.shipping_carrier).trim()
      ? String(raw.shipping_carrier).trim()
      : raw.shippingCarrier != null && String(raw.shippingCarrier).trim()
        ? String(raw.shippingCarrier).trim()
        : trackingCode
          ? VIETTEL_POST_CARRIER
          : null;
  const rawId = String(raw.id ?? '');
  const validId = toValidOrderUuid(rawId);
  return {
    id: validId,
    order_code: String(
      raw.order_code ??
        raw.orderCode ??
        `DH-${validId.slice(0, 8).toUpperCase()}`
    ),
    customer_name: String(raw.customer_name ?? raw.customerName ?? ''),
    customer_phone: String(raw.customer_phone ?? raw.customerPhone ?? ''),
    customer_address: String(raw.customer_address ?? raw.customerAddress ?? ''),
    customer_note:
      raw.customer_note != null ? String(raw.customer_note) : String(raw.note ?? ''),
    items,
    items_summary: itemsSummary,
    total_amount:
      Number(raw.total_amount ?? raw.totalAmount ?? computedTotal) || computedTotal,
    status: canonicalizeRealtimeStatus(raw.status),
    tracking_code: trackingCode,
    shipping_carrier: shippingCarrier,
    created_at: String(raw.created_at ?? raw.createdAt ?? new Date().toISOString()),
    updated_at: String(
      raw.updated_at ?? raw.updatedAt ?? raw.created_at ?? raw.createdAt ?? new Date().toISOString()
    ),
  };
}

export function isPendingOrderStatus(status: string): boolean {
  const s = String(status || '').trim().toLowerCase();
  return s === 'chờ xác nhận' || s === 'pending' || s === 'new' || s === 'mới đặt' || s === 'making';
}

export function appStatusToRealtimeStatus(status: OrderStatus): RealtimeOrderStatus {
  if (status === 'shipping') return 'Đang giao hàng';
  if (status === 'completed') return 'Đã hoàn thành';
  if (status === 'cancelled') return 'Đã hủy';
  return 'Chờ xác nhận';
}

export function realtimeStatusToAppStatus(status: string): OrderStatus {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'đang giao hàng' || s === 'shipping' || s === 'đang giao') return 'shipping';
  if (
    s === 'đã hoàn thành' ||
    s === 'đã giao / đã nhận' ||
    s === 'đã giao' ||
    s === 'delivered' ||
    s === 'completed' ||
    s === 'hoàn thành'
  ) {
    return 'completed';
  }
  if (s === 'đã hủy' || s === 'cancelled' || s === 'hủy đơn') return 'cancelled';
  return 'new';
}

export function mapRealtimeOrderToAppOrder(order: RealtimeProjectOrder): Order {
  const normalizedItems = normalizeOrderItems(order.items);
  const sourceItems =
    normalizedItems.length > 0
      ? normalizedItems
      : parseItemsSummaryText(order.items_summary);
  const items = sourceItems.map((it) => ({
    productId: it.id,
    productName: it.name,
    packaging: it.packaging,
    quantity: it.qty,
    unitPrice: it.price,
    unitCost: it.price > 0 ? Math.round(it.price * 0.58) : 0,
  }));
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const totalCost = items.reduce((s, i) => s + i.unitCost * i.quantity, 0);
  const totalAmount = Number(order.total_amount) || subtotal;
  const shippingFee = Math.max(0, totalAmount - subtotal);

  return {
    id: order.id,
    orderCode: order.order_code,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerAddress: order.customer_address,
    note: order.customer_note || '',
    source: 'web',
    status: realtimeStatusToAppStatus(order.status),
    items,
    subtotal,
    totalCost,
    shippingFee,
    totalAmount,
    trackingCode: order.tracking_code || undefined,
    shippingCarrier: order.shipping_carrier || undefined,
    createdAt: order.created_at,
    updatedAt: order.updated_at || order.created_at,
  };
}

function formatMoneyVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0)) + 'đ';
}

function formatDateTime(iso: string): string {
  if (!iso) return '';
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

export function formatShippingSlip(order: RealtimeProjectOrder): string {
  const itemLines = normalizeOrderItems(order.items)
    .map(
      (it, idx) =>
        `${idx + 1}. ${it.name}${it.packaging ? ` (${it.packaging})` : ''} × ${it.qty} = ${formatMoneyVND(it.subtotal)}`
    )
    .join('\n');

  return [
    `📦 PHIẾU GỬI HÀNG — HẠT LÀNH TRÀNG XÁ`,
    `Mã đơn: #${order.order_code}`,
    `Thời gian đặt: ${formatDateTime(order.created_at)}`,
    `Trạng thái: ${order.status || 'Chờ xác nhận'}`,
    `------------------------------`,
    `👤 Khách hàng: ${order.customer_name}`,
    `📞 SĐT: ${order.customer_phone}`,
    `📍 Địa chỉ: ${order.customer_address}`,
    order.customer_note ? `📝 Ghi chú: ${order.customer_note}` : null,
    `------------------------------`,
    `🛒 CHI TIẾT SẢN PHẨM:`,
    itemLines,
    `------------------------------`,
    `💰 TỔNG THANH TOÁN (COD): ${formatMoneyVND(order.total_amount)}`,
    `☎️ Hotline Hạt Lành Tràng Xá: ${CONTACT_PHONE}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

export function exportOrdersToCsv(orders: RealtimeProjectOrder[]): void {
  const headers = [
    'Mã đơn',
    'Thời gian đặt',
    'Trạng thái',
    'Họ tên khách hàng',
    'Số điện thoại',
    'Địa chỉ giao hàng',
    'Ghi chú',
    'Chi tiết sản phẩm & Số lượng',
    'Tổng số lượng món',
    'Tổng tiền (VND)',
  ];

  const rows = orders.map((o) => {
    const items = normalizeOrderItems(o.items);
    const detail = items
      .map(
        (it) =>
          `${it.name}${it.packaging ? ` (${it.packaging})` : ''} x${it.qty} (${formatMoneyVND(it.subtotal)})`
      )
      .join(' | ');
    const totalQty = items.reduce((s, it) => s + it.qty, 0);
    return [
      o.order_code,
      formatDateTime(o.created_at),
      o.status || 'Chờ xác nhận',
      o.customer_name,
      o.customer_phone,
      o.customer_address,
      o.customer_note || '',
      detail,
      totalQty,
      Number(o.total_amount) || 0,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `don-hang-hat-lanh-trang-xa-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function playNewOrderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // autoplay may be blocked before user gesture
  }
}

// --- HOOK ĐỒNG BỘ ĐƠN HÀNG ĐÁM MÂY TỰ ĐỘNG 100% (JSONBLOB CLOUD + POLLING 5S + SUPABASE + LOCALSTORAGE) ---
export function useRealtimeOrders(
  supabase: SupabaseClient | null,
  enableAdminPolling = false
) {
  const [orders, setOrders] = useState<RealtimeProjectOrder[]>(() =>
    readLocalOrdersBackup().map((row) =>
      normalizeRealtimeOrder(row as unknown as Record<string, unknown>)
    )
  );
  const [newOrderAlert, setNewOrderAlert] = useState<RealtimeProjectOrder | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const hasHydratedCloudRef = useRef(false);
  const knownIdsRef = useRef<Set<string>>(new Set(orders.map((o) => o.id)));
  const ordersRef = useRef<RealtimeProjectOrder[]>(orders);

  useEffect(() => {
    ordersRef.current = orders;
    orders.forEach((o) => knownIdsRef.current.add(o.id));
  }, [orders]);

  const applyIncomingOrderList = useCallback(
    (incomingRaw: RealtimeProjectOrder[], notifyIfNew: boolean) => {
      if (notifyIfNew && hasHydratedCloudRef.current) {
        const newlyArrived = incomingRaw.find(
          (o) => !knownIdsRef.current.has(o.id)
        );
        if (newlyArrived) {
          setNewOrderAlert(newlyArrived);
          playNewOrderChime();
        }
      }
      incomingRaw.forEach((o) => knownIdsRef.current.add(o.id));
      hasHydratedCloudRef.current = true;
      setOrders(incomingRaw);
    },
    []
  );

  // Đồng bộ chéo giữa các tab cùng trình duyệt
  useEffect(() => {
    const handleStorage = (ev: StorageEvent) => {
      if (ev.key !== ORDERS_KEY || !ev.newValue) return;
      try {
        const nextList = (JSON.parse(ev.newValue) as Record<string, unknown>[]).map(
          normalizeRealtimeOrder
        );
        applyIncomingOrderList(nextList, enableAdminPolling);
      } catch {
        // ignore invalid json
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [applyIncomingOrderList, enableAdminPolling]);

  // Tải đơn mới nhất từ đám mây JSONBlob (+ Supabase nếu có)
  const fetchOrders = useCallback(
    async (silent = false) => {
      if (!silent) setIsSyncing(true);
      try {
        const cloudRaw = await fetchCloudOrders();
        const cloudNormalized = cloudRaw.map((row) =>
          normalizeRealtimeOrder(row as unknown as Record<string, unknown>)
        );

        let merged = cloudNormalized;
        if (supabase) {
          const { data, error } = await supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });

          const supaOrders =
            !error && Array.isArray(data)
              ? data.map((row) =>
                  normalizeRealtimeOrder(row as Record<string, unknown>)
                )
              : [];

          const byId = new Map<string, RealtimeProjectOrder>();
          const mergeOne = (incoming: RealtimeProjectOrder) => {
            const key = toValidOrderUuid(incoming.id);
            const incomingStatus = canonicalizeRealtimeStatus(incoming.status);
            const existing = byId.get(key);
            if (!existing) {
              byId.set(key, { ...incoming, id: key, status: incomingStatus });
              return;
            }
            const existingStatus = canonicalizeRealtimeStatus(existing.status);
            const incomingTime = new Date(
              incoming.updated_at || incoming.created_at || 0
            ).getTime();
            const existingTime = new Date(
              existing.updated_at || existing.created_at || 0
            ).getTime();
            const preferIncoming =
              incomingTime > existingTime ||
              (incomingTime === existingTime &&
                existingStatus === 'Chờ xác nhận' &&
                incomingStatus !== 'Chờ xác nhận');

            byId.set(key, {
              ...existing,
              ...incoming,
              id: key,
              order_code: existing.order_code || incoming.order_code,
              items: existing.items.length > 0 ? existing.items : incoming.items,
              items_summary: incoming.items_summary || existing.items_summary,
              status: preferIncoming ? incomingStatus : existingStatus,
              tracking_code: incoming.tracking_code || existing.tracking_code || null,
              shipping_carrier: incoming.shipping_carrier || existing.shipping_carrier || null,
              updated_at: preferIncoming
                ? incoming.updated_at || incoming.created_at
                : existing.updated_at || existing.created_at,
            });
          };

          cloudNormalized.forEach(mergeOne);
          supaOrders.forEach(mergeOne);

          merged = Array.from(byId.values()).sort(
            (a, b) =>
              new Date(b.created_at || 0).getTime() -
              new Date(a.created_at || 0).getTime()
          );
        }

        const protectedList = applyOrderMutations(merged, readAdminOrderMutations());
        applyIncomingOrderList(protectedList, enableAdminPolling);
      } finally {
        if (!silent) setIsSyncing(false);
      }
    },
    [supabase, applyIncomingOrderList, enableAdminPolling]
  );

  // Tự động tải lần đầu và kiểm tra đơn mới mỗi 5 giây khi Admin đang mở trang
  useEffect(() => {
    fetchOrders(false);

    if (!enableAdminPolling) return;
    const timer = window.setInterval(() => {
      fetchOrders(true);
    }, CLOUD_POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [fetchOrders, enableAdminPolling]);

  // Lắng nghe Supabase Realtime trực tiếp từ bảng public.orders
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('hltx-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const deletedId = toValidOrderUuid(
              String((payload.old as Record<string, unknown>)?.id || '')
            );
            if (deletedId) {
              setOrders((prev) =>
                prev.filter((o) => toValidOrderUuid(o.id) !== deletedId)
              );
            }
            return;
          }
          const incoming = normalizeRealtimeOrder(
            payload.new as Record<string, unknown>
          );
          if (payload.eventType === 'INSERT') {
            const isNew = !knownIdsRef.current.has(incoming.id);
            knownIdsRef.current.add(incoming.id);
            setOrders((prev) => {
              const exists = prev.some((o) => toValidOrderUuid(o.id) === incoming.id);
              if (exists) {
                return prev.map((o) =>
                  toValidOrderUuid(o.id) === incoming.id
                    ? {
                        ...o,
                        status: incoming.status || o.status,
                        tracking_code: incoming.tracking_code ?? o.tracking_code,
                        shipping_carrier: incoming.shipping_carrier ?? o.shipping_carrier,
                        updated_at: incoming.updated_at || o.updated_at,
                      }
                    : o
                );
              }
              return [incoming, ...prev];
            });
            if (isNew && enableAdminPolling) {
              setNewOrderAlert(incoming);
              playNewOrderChime();
            }
          } else {
            setOrders((prev) => {
              const exists = prev.some((o) => toValidOrderUuid(o.id) === incoming.id);
              const nextList = !exists
                ? [incoming, ...prev]
                : prev.map((o) =>
                    toValidOrderUuid(o.id) === incoming.id
                      ? {
                          ...o,
                          status: canonicalizeRealtimeStatus(incoming.status || o.status),
                          tracking_code: incoming.tracking_code ?? o.tracking_code,
                          shipping_carrier: incoming.shipping_carrier ?? o.shipping_carrier,
                          updated_at: incoming.updated_at || o.updated_at,
                        }
                      : o
                  );
              return applyOrderMutations(nextList, readAdminOrderMutations());
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, enableAdminPolling]);

  // Lắng nghe cập nhật tức thì từ bảng site_content (orderStatuses) qua Supabase Realtime
  useEffect(() => {
    const onSiteContentUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<SiteContentData>).detail;
      if (!detail || !detail.orderStatuses) return;
      const mergedMutations = mergeMutationMaps(
        readAdminOrderMutations(),
        detail.orderStatuses
      );
      writeAdminOrderMutations(mergedMutations);
      setOrders((prev) => applyOrderMutations(prev, mergedMutations));
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    };
  }, []);

  const submitOrder = useCallback(
    async ({
      id,
      orderCode,
      customerName,
      customerPhone,
      customerAddress,
      customerNote,
      cartItems,
      totalAmount,
    }: SubmitRealtimeOrderInput): Promise<RealtimeProjectOrder> => {
      const { newOrder, updatedOrders } = await submitRemoteCustomerOrder({
        id,
        orderCode,
        customerName,
        customerPhone,
        customerAddress,
        customerNote,
        cartItems,
        totalAmount,
      });

      const normalizedNew = normalizeRealtimeOrder(
        newOrder as unknown as Record<string, unknown>
      );
      const normalizedList = updatedOrders.map((row) =>
        normalizeRealtimeOrder(row as unknown as Record<string, unknown>)
      );
      knownIdsRef.current.add(normalizedNew.id);
      setOrders(normalizedList);

      // Ghi trực tiếp vào bảng public.orders trên Supabase (ID chuẩn UUID)
      if (supabase) {
        const itemsSummary = normalizedNew.items
          .map((it) => `${it.name} x${it.qty}`)
          .join(', ');
        await supabase.from('orders').upsert(
          [
            {
              id: toValidOrderUuid(normalizedNew.id),
              customer_name: normalizedNew.customer_name,
              customer_phone: normalizedNew.customer_phone,
              customer_address: normalizedNew.customer_address,
              items_summary: itemsSummary,
              total_amount: normalizedNew.total_amount,
              note: normalizedNew.customer_note || null,
              status: 'pending',
              created_at: normalizedNew.created_at,
              updated_at: normalizedNew.updated_at || normalizedNew.created_at,
            },
          ],
          { onConflict: 'id' }
        );
      }

      return normalizedNew;
    },
    [supabase]
  );

  const changeStatus = useCallback(
    async (
      id: string,
      status: RealtimeOrderStatus | string,
      fallbackOrder?: Partial<RealtimeProjectOrder>
    ) => {
      const validId = toValidOrderUuid(id);
      const canonicalStatus = canonicalizeRealtimeStatus(status);
      const now = new Date().toISOString();
      const target =
        ordersRef.current.find(
          (o) => o.id === id || toValidOrderUuid(o.id) === validId
        ) || (fallbackOrder ? normalizeRealtimeOrder({ ...fallbackOrder, id: validId }) : undefined);

      setOrders((prev) => {
        const exists = prev.some((o) => o.id === id || toValidOrderUuid(o.id) === validId);
        if (!exists && target) {
          return [{ ...target, id: validId, status: canonicalStatus, updated_at: now }, ...prev];
        }
        return prev.map((o) =>
          o.id === id || toValidOrderUuid(o.id) === validId
            ? { ...o, id: validId, status: canonicalStatus, updated_at: now }
            : o
        );
      });

      const updated = await updateCloudOrderStatus(validId, canonicalStatus, ordersRef.current);
      setOrders(
        applyOrderMutations(
          updated.map((row) =>
            normalizeRealtimeOrder(row as unknown as Record<string, unknown>)
          ),
          readAdminOrderMutations()
        )
      );

      if (supabase) {
        const appStatus = realtimeStatusToAppStatus(String(status));
        const trackingStatus =
          appStatus === 'shipping'
            ? 'shipping'
            : appStatus === 'completed'
              ? 'delivered'
              : appStatus === 'cancelled'
                ? 'cancelled'
                : 'pending';

        const { data: updatedRows, error: updateErr } = await supabase
          .from('orders')
          .update({ status: trackingStatus, updated_at: now })
          .eq('id', validId)
          .select('id');

        if (!updateErr && (!updatedRows || updatedRows.length === 0) && target) {
          const itemsSummary =
            target.items_summary ||
            (target.items || []).map((it) => `${it.name} × ${it.qty}`).join(', ') ||
            'Sản phẩm Hạt Lành Tràng Xá';
          await supabase.from('orders').upsert(
            [
              {
                id: validId,
                customer_name: target.customer_name,
                customer_phone: target.customer_phone,
                customer_address: target.customer_address,
                items_summary: itemsSummary,
                total_amount: target.total_amount,
                note: target.customer_note || null,
                status: trackingStatus,
                tracking_code: target.tracking_code || null,
                shipping_carrier: target.shipping_carrier || null,
                created_at: target.created_at || now,
                updated_at: now,
              },
            ],
            { onConflict: 'id' }
          );
        }
      }
    },
    [supabase]
  );

  const saveTrackingCode = useCallback(
    async (
      id: string,
      trackingCode: string,
      shippingCarrier: string = VIETTEL_POST_CARRIER,
      fallbackOrder?: Partial<RealtimeProjectOrder>
    ): Promise<boolean> => {
      const cleanCode = trackingCode.trim();
      if (!cleanCode) return false;
      const validId = toValidOrderUuid(id);
      const now = new Date().toISOString();
      const target =
        ordersRef.current.find(
          (o) => o.id === id || toValidOrderUuid(o.id) === validId
        ) || (fallbackOrder ? normalizeRealtimeOrder({ ...fallbackOrder, id: validId }) : undefined);

      setOrders((prev) => {
        const exists = prev.some((o) => o.id === id || toValidOrderUuid(o.id) === validId);
        if (!exists && target) {
          return [
            {
              ...target,
              id: validId,
              tracking_code: cleanCode,
              shipping_carrier: shippingCarrier,
              status: 'Đang giao hàng',
              updated_at: now,
            },
            ...prev,
          ];
        }
        return prev.map((o) =>
          o.id === id || toValidOrderUuid(o.id) === validId
            ? {
                ...o,
                tracking_code: cleanCode,
                shipping_carrier: shippingCarrier,
                status: 'Đang giao hàng',
                updated_at: now,
              }
            : o
        );
      });

      const updated = await updateCloudOrderTracking(
        validId,
        cleanCode,
        shippingCarrier,
        'Đang giao hàng',
        ordersRef.current
      );
      setOrders(
        updated.map((row) =>
          normalizeRealtimeOrder(row as unknown as Record<string, unknown>)
        )
      );

      if (supabase) {
        const itemsSummary =
          target?.items_summary ||
          (target?.items || []).map((it) => `${it.name} × ${it.qty}`).join(', ') ||
          'Sản phẩm Hạt Lành Tràng Xá';

        const { data: updatedRows, error: updateErr } = await supabase
          .from('orders')
          .update({
            tracking_code: cleanCode,
            shipping_carrier: shippingCarrier,
            status: 'shipping',
            updated_at: now,
          })
          .eq('id', validId)
          .select('id');

        if (!updateErr && (!updatedRows || updatedRows.length === 0) && target) {
          await supabase.from('orders').upsert(
            [
              {
                id: validId,
                customer_name: target.customer_name,
                customer_phone: target.customer_phone,
                customer_address: target.customer_address,
                items_summary: itemsSummary,
                total_amount: target.total_amount,
                note: target.customer_note || null,
                status: 'shipping',
                tracking_code: cleanCode,
                shipping_carrier: shippingCarrier,
                created_at: target.created_at || now,
                updated_at: now,
              },
            ],
            { onConflict: 'id' }
          );
        }
      }

      return true;
    },
    [supabase]
  );

  const removeOrder = useCallback(
    async (id: string) => {
      const validId = toValidOrderUuid(id);
      setOrders((prev) =>
        prev.filter((o) => o.id !== id && toValidOrderUuid(o.id) !== validId)
      );
      const updated = await deleteCloudOrder(validId, ordersRef.current);
      setOrders(
        updated.map((row) =>
          normalizeRealtimeOrder(row as unknown as Record<string, unknown>)
        )
      );

      if (supabase) {
        await supabase.from('orders').delete().eq('id', validId);
      }
    },
    [supabase]
  );

  return {
    orders,
    newOrderAlert,
    setNewOrderAlert,
    isSyncing,
    fetchOrders,
    submitOrder,
    changeStatus,
    saveTrackingCode,
    removeOrder,
  };
}
