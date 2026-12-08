import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  normalizeOrderItems,
  RealtimeProjectOrder,
  realtimeStatusToAppStatus,
} from '../../hooks/useRealtimeOrders';
import {
  applyOrderMutations,
  fetchCloudOrders,
  mergeMutationMaps,
  readAdminOrderMutations,
  writeAdminOrderMutations,
} from '../../services/cloudOrdersService';
import {
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
} from '../../services/siteContentService';
import { getSupabaseClient } from '../../services/supabaseClient';
import {
  copyTextToClipboard,
  toValidOrderUuid,
  VIETTEL_POST_CARRIER,
  VIETTEL_POST_TRACK_URL,
} from '../../utils/viettelPost';
import { CUSTOMER_TRACK_PHONE_KEY } from './OrderTrackingSystem';

export const HATLANH_CUSTOMER_PHONE_KEY = 'hatlanh_customer_phone';
export const HATLANH_CUSTOMER_ORDERS_KEY = 'hatlanh_customer_orders';

export type CustomerPortalStatus = 'pending' | 'shipping' | 'delivered' | 'cancelled';

export interface CustomerOrderView {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  address: string;
  items_summary: string;
  total_amount: number;
  status: CustomerPortalStatus;
  tracking_code?: string;
  shipping_carrier?: string;
  created_at: string;
  updated_at?: string;
}

export const CUSTOMER_STATUS_MAP: Record<
  CustomerPortalStatus,
  {
    label: string;
    icon: string;
    badgeClass: string;
    step: number;
  }
> = {
  pending: {
    label: 'Chờ xác nhận',
    icon: '⏳',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    step: 1,
  },
  shipping: {
    label: 'Đang giao hàng',
    icon: '🚚',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    step: 2,
  },
  delivered: {
    label: 'Đã hoàn thành',
    icon: '✅',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    step: 3,
  },
  cancelled: {
    label: 'Đã hủy',
    icon: '❌',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    step: 0,
  },
};

function normalizeDigits(raw: string): string {
  return String(raw || '').replace(/[\s.-]+/g, '').trim();
}

function toPortalStatus(raw: string): CustomerPortalStatus {
  const appStatus = realtimeStatusToAppStatus(raw);
  if (appStatus === 'shipping') return 'shipping';
  if (appStatus === 'completed') return 'delivered';
  if (appStatus === 'cancelled') return 'cancelled';
  return 'pending';
}

export function getSavedCustomerPhone(): string {
  try {
    return (
      window.localStorage.getItem(HATLANH_CUSTOMER_PHONE_KEY) ||
      window.localStorage.getItem(CUSTOMER_TRACK_PHONE_KEY) ||
      ''
    ).trim();
  } catch {
    return '';
  }
}

export function getSavedCustomerOrderCodes(): string[] {
  try {
    const raw = window.localStorage.getItem(HATLANH_CUSTOMER_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function rememberCustomerOrderIdentity(phone?: string, orderCode?: string): void {
  try {
    const cleanPhone = String(phone || '').trim();
    if (cleanPhone) {
      window.localStorage.setItem(HATLANH_CUSTOMER_PHONE_KEY, cleanPhone);
      window.localStorage.setItem(CUSTOMER_TRACK_PHONE_KEY, cleanPhone);
    }
    const cleanCode = String(orderCode || '').trim();
    if (cleanCode) {
      const existing = getSavedCustomerOrderCodes();
      const next = Array.from(new Set([cleanCode, ...existing])).slice(0, 30);
      window.localStorage.setItem(HATLANH_CUSTOMER_ORDERS_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota errors
  }
}

function normalizeAnyOrderRow(raw: Record<string, unknown>): CustomerOrderView {
  const items = Array.isArray(raw.items) ? normalizeOrderItems(raw.items) : [];
  const itemsSummary =
    typeof raw.items_summary === 'string' && raw.items_summary.trim()
      ? raw.items_summary.trim()
      : items.length > 0
        ? items.map((it) => `${it.name} × ${it.qty}`).join(', ')
        : 'Sản phẩm Hạt Lành Tràng Xá';

  const validId = toValidOrderUuid(String(raw.id || ''));
  const orderCode = String(
    raw.order_code || raw.orderCode || `DH-${validId.slice(0, 8).toUpperCase()}`
  );
  const trackingCode =
    raw.tracking_code != null && String(raw.tracking_code).trim()
      ? String(raw.tracking_code).trim()
      : undefined;
  const shippingCarrier =
    raw.shipping_carrier != null && String(raw.shipping_carrier).trim()
      ? String(raw.shipping_carrier).trim()
      : trackingCode
        ? VIETTEL_POST_CARRIER
        : undefined;

  return {
    id: validId,
    order_code: orderCode,
    customer_name: String(raw.customer_name || raw.customerName || ''),
    phone: String(raw.customer_phone || raw.phone || raw.customerPhone || ''),
    address: String(raw.customer_address || raw.address || raw.customerAddress || ''),
    items_summary: itemsSummary,
    total_amount: Number(raw.total_amount ?? raw.totalAmount ?? 0) || 0,
    status: toPortalStatus(String(raw.status || 'pending')),
    tracking_code: trackingCode,
    shipping_carrier: shippingCarrier,
    created_at: String(raw.created_at || raw.createdAt || new Date().toISOString()),
    updated_at: String(
      raw.updated_at || raw.updatedAt || raw.created_at || raw.createdAt || new Date().toISOString()
    ),
  };
}

function isOrderOwnedByCurrentCustomer(order: CustomerOrderView): boolean {
  const savedPhone = normalizeDigits(getSavedCustomerPhone());
  const savedCodes = getSavedCustomerOrderCodes().map((c) => c.toUpperCase());
  const orderPhone = normalizeDigits(order.phone);
  const orderCodeUpper = order.order_code.toUpperCase();
  const orderIdUpper = order.id.toUpperCase();

  const matchesPhone = Boolean(
    savedPhone &&
      orderPhone &&
      (orderPhone === savedPhone || orderPhone.includes(savedPhone) || savedPhone.includes(orderPhone))
  );
  const matchesCode =
    savedCodes.includes(orderCodeUpper) || savedCodes.includes(orderIdUpper);

  return matchesPhone || matchesCode;
}

// ============================================================================
// 1. COMPONENT THÔNG BÁO REALTIME CHO KHÁCH HÀNG
// ============================================================================
export interface CustomerOrderNotifierProps {
  orders?: RealtimeProjectOrder[];
  onOpenLookup: () => void;
}

export const CustomerOrderNotifier: React.FC<CustomerOrderNotifierProps> = ({
  orders = [],
  onOpenLookup,
}) => {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [notification, setNotification] = useState<{
    orderCode: string;
    statusLabel: string;
    trackingCode?: string;
  } | null>(null);

  const lastSnapshotRef = useRef<Map<string, { status: CustomerPortalStatus; tracking: string }>>(
    new Map()
  );

  // Theo dõi thay đổi từ danh sách đơn đồng bộ (polling/cloud fallback khi không có WebSocket)
  useEffect(() => {
    const prevMap = lastSnapshotRef.current;
    const isInitial = prevMap.size === 0;

    orders.forEach((raw) => {
      const normalized = normalizeAnyOrderRow(raw as unknown as Record<string, unknown>);
      const prev = prevMap.get(normalized.id);
      const nextTracking = normalized.tracking_code || '';

      if (
        !isInitial &&
        prev &&
        isOrderOwnedByCurrentCustomer(normalized) &&
        (prev.status !== normalized.status || prev.tracking !== nextTracking)
      ) {
        const statusInfo = CUSTOMER_STATUS_MAP[normalized.status] || CUSTOMER_STATUS_MAP.pending;
        setNotification({
          orderCode: normalized.order_code,
          statusLabel: statusInfo.label,
          trackingCode: normalized.tracking_code,
        });
      }

      prevMap.set(normalized.id, {
        status: normalized.status,
        tracking: nextTracking,
      });
    });
  }, [orders]);

  // Lắng nghe thay đổi Realtime trực tiếp từ bảng Supabase orders & project_orders
  useEffect(() => {
    if (!supabase) return;

    const handleRealtimeRow = (
      nextRaw: Record<string, unknown>,
      oldRaw?: Record<string, unknown>
    ) => {
      const updated = normalizeAnyOrderRow(nextRaw);
      if (!isOrderOwnedByCurrentCustomer(updated)) return;

      const prevSnap = lastSnapshotRef.current.get(updated.id);
      const oldStatus =
        oldRaw && oldRaw.status != null
          ? toPortalStatus(String(oldRaw.status))
          : prevSnap?.status;
      const oldTracking =
        oldRaw && oldRaw.tracking_code != null
          ? String(oldRaw.tracking_code).trim()
          : prevSnap?.tracking || '';
      const nextTracking = updated.tracking_code || '';

      const statusChanged = !oldStatus || updated.status !== oldStatus;
      const trackingChanged = Boolean(nextTracking) && nextTracking !== oldTracking;

      if (statusChanged || trackingChanged) {
        const statusInfo = CUSTOMER_STATUS_MAP[updated.status] || CUSTOMER_STATUS_MAP.pending;
        setNotification({
          orderCode: updated.order_code,
          statusLabel: statusInfo.label,
          trackingCode: updated.tracking_code,
        });
      }

      lastSnapshotRef.current.set(updated.id, {
        status: updated.status,
        tracking: nextTracking,
      });
    };

    const channel = supabase
      .channel('public:orders:customer-status-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'DELETE') return;
          handleRealtimeRow(
            payload.new as Record<string, unknown>,
            payload.old as Record<string, unknown>
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  if (!notification) return null;

  return (
    <div
      role="status"
      data-hl-no-expand="true"
      className="fixed bottom-4 left-4 sm:left-auto sm:right-4 z-50 max-w-sm w-[calc(100vw-2rem)] bg-gradient-to-r from-lime-600 to-emerald-700 text-white p-4 rounded-2xl shadow-2xl border-2 border-amber-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-extrabold text-xs sm:text-sm flex items-center gap-1.5 text-amber-200">
            <span>🔔 CẬP NHẬT ĐƠN HÀNG HẠT LÀNH</span>
          </p>
          <p className="text-sm mt-1 leading-snug">
            Đơn <span className="font-mono font-bold underline">#{notification.orderCode}</span> đã
            chuyển sang:{' '}
            <span className="inline-block bg-white text-emerald-900 font-extrabold px-2 py-0.5 rounded-full text-xs mt-0.5">
              {notification.statusLabel}
            </span>
          </p>
          {notification.trackingCode && (
            <p className="text-xs mt-1.5 bg-emerald-950/40 px-2.5 py-1.5 rounded-lg">
              📦 Mã vận đơn Viettel Post:{' '}
              <strong className="font-mono text-amber-300">{notification.trackingCode}</strong>
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setNotification(null);
              onOpenLookup();
            }}
            className="mt-2.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-xs px-3.5 py-1.5 rounded-xl shadow transition cursor-pointer"
          >
            Xem chi tiết đơn hàng →
          </button>
        </div>
        <button
          type="button"
          onClick={() => setNotification(null)}
          aria-label="Đóng thông báo đơn hàng"
          className="text-white/85 hover:text-white font-bold text-lg leading-none cursor-pointer px-1"
        >
          ×
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 2. MODAL TRA CỨU ĐƠN HÀNG DÀNH CHO KHÁCH HÀNG
// ============================================================================
export interface CustomerOrderLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  sharedOrders?: RealtimeProjectOrder[];
  showToast?: (msg: string) => void;
}

export const CustomerOrderLookupModal: React.FC<CustomerOrderLookupModalProps> = ({
  isOpen,
  onClose,
  sharedOrders = [],
  showToast,
}) => {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [query, setQuery] = useState<string>(() => getSavedCustomerPhone());
  const [orders, setOrders] = useState<CustomerOrderView[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState<string>('');

  const handleSearch = useCallback(
    async (searchText?: string) => {
      const cleanQuery = (searchText ?? query).trim();
      if (!cleanQuery) return;

      setLoading(true);
      setSearched(true);

      const digits = normalizeDigits(cleanQuery);
      if (/^\d{9,11}$/.test(digits)) {
        rememberCustomerOrderIdentity(cleanQuery);
      }

      try {
        const mergedMap = new Map<string, CustomerOrderView>();
        const addRows = (list: CustomerOrderView[]) => {
          list.forEach((rec) => {
            const existing = mergedMap.get(rec.id);
            if (!existing) {
              mergedMap.set(rec.id, rec);
            } else {
              const recTime = new Date(rec.updated_at || rec.created_at || 0).getTime();
              const existingTime = new Date(
                existing.updated_at || existing.created_at || 0
              ).getTime();
              const preferRecStatus =
                recTime > existingTime ||
                (recTime === existingTime &&
                  existing.status === 'pending' &&
                  rec.status !== 'pending');
              mergedMap.set(rec.id, {
                ...existing,
                ...rec,
                status: preferRecStatus ? rec.status : existing.status,
                updated_at: preferRecStatus ? rec.updated_at : existing.updated_at,
                order_code: existing.order_code || rec.order_code,
                tracking_code: rec.tracking_code || existing.tracking_code,
                shipping_carrier: rec.shipping_carrier || existing.shipping_carrier,
                items_summary:
                  existing.items_summary !== 'Sản phẩm Hạt Lành Tràng Xá'
                    ? existing.items_summary
                    : rec.items_summary,
              });
            }
          });
        };

        // 1. Nguồn từ state chia sẻ & đám mây dự phòng
        addRows(
          sharedOrders.map((o) =>
            normalizeAnyOrderRow(o as unknown as Record<string, unknown>)
          )
        );
        const cloudRaw = await fetchCloudOrders();
        addRows(
          cloudRaw.map((o) =>
            normalizeAnyOrderRow(o as unknown as Record<string, unknown>)
          )
        );

        // 2. Nguồn trực tiếp từ Supabase bảng public.orders
        if (supabase) {
          const { data, error } = await supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });

          if (!error && Array.isArray(data)) {
            addRows(
              data.map((r) =>
                normalizeAnyOrderRow(r as Record<string, unknown>)
              )
            );
          }
        }

        const qLower = cleanQuery.toLowerCase();
        const qDigits = normalizeDigits(cleanQuery);
        const protectedRows = applyOrderMutations(
          Array.from(mergedMap.values()),
          readAdminOrderMutations()
        ).map((o) => ({
          ...o,
          status: toPortalStatus(String(o.status || 'pending')),
          tracking_code: o.tracking_code || undefined,
          shipping_carrier: o.shipping_carrier || undefined,
        }));
        const matched = protectedRows
          .filter((o) => {
            const pDigits = normalizeDigits(o.phone);
            const matchPhone =
              Boolean(qDigits) &&
              (pDigits.includes(qDigits) || qDigits.includes(pDigits));
            const matchCode =
              o.order_code.toLowerCase().includes(qLower) ||
              o.id.toLowerCase().includes(qLower);
            return matchPhone || matchCode;
          })
          .sort(
            (a, b) =>
              new Date(b.created_at || 0).getTime() -
              new Date(a.created_at || 0).getTime()
          );

        setOrders(matched);
      } finally {
        setLoading(false);
      }
    },
    [query, sharedOrders, supabase]
  );

  useEffect(() => {
    if (!isOpen) return;
    const saved = getSavedCustomerPhone();
    const initial = query.trim() || saved;
    if (initial && !query.trim()) {
      setQuery(initial);
    }
    if (initial) {
      void handleSearch(initial);
    }
  }, [isOpen]);

  // Tự động cập nhật trực tiếp trạng thái đơn hàng khi Admin bấm đổi trạng thái lúc khách đang mở cửa sổ tra cứu
  useEffect(() => {
    if (!isOpen) return;
    const onSiteContent = (ev: Event) => {
      const detail = (ev as CustomEvent<SiteContentData>).detail;
      if (!detail || !detail.orderStatuses) return;
      const mergedMuts = mergeMutationMaps(
        readAdminOrderMutations(),
        detail.orderStatuses
      );
      writeAdminOrderMutations(mergedMuts);
      setOrders((prev) =>
        applyOrderMutations(prev, mergedMuts).map((o) => ({
          ...o,
          status: toPortalStatus(String(o.status || 'pending')),
          tracking_code: o.tracking_code || undefined,
          shipping_carrier: o.shipping_carrier || undefined,
        }))
      );
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContent);

    if (!supabase) {
      return () => {
        window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContent);
      };
    }

    const channel = supabase
      .channel('hltx-customer-lookup-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          const currentQ = query.trim() || getSavedCustomerPhone();
          if (currentQ) {
            void handleSearch(currentQ);
          }
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContent);
      supabase.removeChannel(channel);
    };
  }, [isOpen, supabase, query, handleSearch]);

  if (!isOpen) return null;

  const handleCopyCode = async (orderId: string, code: string) => {
    await copyTextToClipboard(code);
    setCopiedOrderId(orderId);
    showToast?.(`Đã copy mã vận đơn Viettel Post: ${code}`);
    window.setTimeout(() => {
      setCopiedOrderId((curr) => (curr === orderId ? '' : curr));
    }, 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tra cứu hành trình đơn hàng Hạt Lành Tràng Xá"
      data-hl-no-expand="true"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 bg-white rounded-3xl max-w-xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border-2 border-lime-400">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 to-lime-700 text-white p-5 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <span>🔍 Tra Cứu Hành Trình Đơn Hàng</span>
            </h3>
            <p className="text-xs text-lime-100 mt-0.5">
              Hạt Lành Tràng Xá · Cập nhật trực tiếp từ Viettel Post
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tra cứu đơn hàng"
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center font-bold cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Form tìm kiếm */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSearch();
          }}
          className="p-4 bg-lime-50/70 border-b border-lime-200 flex gap-2 shrink-0"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập Số điện thoại hoặc Mã đơn (VD: 0817822301)..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-emerald-300 bg-white text-[#14532D] focus:outline-none focus:ring-2 focus:ring-lime-500 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-extrabold px-5 py-2.5 rounded-xl text-sm transition cursor-pointer shrink-0"
          >
            {loading ? 'Đang tìm...' : 'Tra cứu'}
          </button>
        </form>

        {/* Danh sách kết quả */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {!loading && searched && orders.length === 0 && (
            <div className="text-center py-8 text-gray-500 text-sm">
              Không tìm thấy đơn hàng nào khớp với <strong>&ldquo;{query}&rdquo;</strong>.
              <br />
              Vui lòng kiểm tra lại số điện thoại hoặc mã đơn đặt hàng.
            </div>
          )}

          {!searched && orders.length === 0 && (
            <div className="text-center py-8 text-gray-500 text-sm">
              Nhập số điện thoại hoặc mã đơn hàng để theo dõi trạng thái xử lý &amp; mã vận đơn
              Viettel Post theo thời gian thực.
            </div>
          )}

          {orders.map((order) => {
            const currentStatus =
              CUSTOMER_STATUS_MAP[order.status] || CUSTOMER_STATUS_MAP.pending;
            const isCopied = copiedOrderId === order.id;

            return (
              <div
                key={order.id}
                className="border-2 border-emerald-100 rounded-2xl p-4 bg-white shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2">
                  <div>
                    <span className="font-mono font-extrabold text-emerald-800">
                      #{order.order_code}
                    </span>
                    <span className="text-xs text-gray-400 ml-2">
                      {new Date(order.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${currentStatus.badgeClass}`}
                  >
                    {currentStatus.icon} {currentStatus.label}
                  </span>
                </div>

                {/* Thanh tiến trình 3 bước */}
                {order.status === 'cancelled' ? (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 text-center">
                    ❌ Đơn hàng đã hủy
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5 text-center text-xs pt-1">
                    <div
                      className={`p-2 rounded-lg font-bold ${
                        currentStatus.step >= 1
                          ? 'bg-lime-100 text-emerald-900 border border-lime-400'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      1. Đã nhận đơn
                    </div>
                    <div
                      className={`p-2 rounded-lg font-bold ${
                        currentStatus.step >= 2
                          ? 'bg-blue-100 text-blue-900 border border-blue-400'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      2. Giao Viettel Post
                    </div>
                    <div
                      className={`p-2 rounded-lg font-bold ${
                        currentStatus.step >= 3
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-400'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      3. Đã hoàn thành
                    </div>
                  </div>
                )}

                {/* Thông tin mã vận đơn Viettel Post */}
                {order.tracking_code && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="text-amber-800 block">
                        Mã vận đơn {order.shipping_carrier || VIETTEL_POST_CARRIER}:
                      </span>
                      <strong className="font-mono text-sm text-emerald-900 tracking-wider select-all">
                        {order.tracking_code}
                      </strong>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(order.id, order.tracking_code || '')}
                        className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100'
                        }`}
                      >
                        {isCopied ? '✓ Đã copy' : '📋 Copy mã'}
                      </button>
                      <a
                        href={VIETTEL_POST_TRACK_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void copyTextToClipboard(order.tracking_code || '');
                          showToast?.(
                            `Đã copy mã ${order.tracking_code} — dán vào trang tra cứu Viettel Post!`
                          );
                        }}
                        className="bg-red-600 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg hover:bg-red-700"
                      >
                        Tra cứu VTP ↗
                      </a>
                    </div>
                  </div>
                )}

                <div className="text-xs text-gray-600 space-y-1">
                  <p>
                    <strong>Người nhận:</strong> {order.customer_name} - {order.phone}
                  </p>
                  <p>
                    <strong>Địa chỉ:</strong> {order.address || 'Nhận tại quầy'}
                  </p>
                  <p>
                    <strong>Sản phẩm:</strong> {order.items_summary}
                  </p>
                  <p className="text-right font-mono font-extrabold text-emerald-700 text-sm pt-1">
                    Tổng thanh toán: {order.total_amount.toLocaleString('vi-VN')}đ
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
