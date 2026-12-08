import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CONTACT_PHONE } from '../../data/seedData';
import {
  normalizeOrderItems,
  RealtimeOrderStatus,
  RealtimeProjectOrder,
  realtimeStatusToAppStatus,
} from '../../hooks/useRealtimeOrders';
import {
  applyOrderMutations,
  fetchCloudOrders,
  mergeMutationMaps,
  readAdminOrderMutations,
  updateCloudOrderStatus,
  updateCloudOrderTracking,
  writeAdminOrderMutations,
} from '../../services/cloudOrdersService';
import {
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
} from '../../services/siteContentService';
import { getSupabaseClient } from '../../services/supabaseClient';
import {
  copyTextToClipboard,
  formatViettelPostClipboard,
  toValidOrderUuid,
  VIETTEL_POST_CARRIER,
  VIETTEL_POST_CREATE_URL,
  VIETTEL_POST_HOTLINE,
  VIETTEL_POST_TRACK_URL,
} from '../../utils/viettelPost';

export const CUSTOMER_TRACK_PHONE_KEY = 'hlt_customer_phone';
export const CUSTOMER_PHONE_EVENT = 'hltx-customer-phone-updated';

export type TrackingStatusKey = 'pending' | 'shipping' | 'delivered' | 'cancelled';

export interface OrderRecord {
  id: string;
  order_code?: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  items_summary: string;
  total_amount: number;
  note?: string;
  status: TrackingStatusKey;
  tracking_code?: string | null;
  shipping_carrier?: string | null;
  created_at: string;
  updated_at?: string;
}

const STATUS_CONFIG: Record<
  TrackingStatusKey,
  {
    label: string;
    realtimeStatus: RealtimeOrderStatus;
    step: number;
    customerMsg: string;
    badge: string;
    btnActive: string;
  }
> = {
  pending: {
    label: '⏳ Chờ xác nhận',
    realtimeStatus: 'Chờ xác nhận',
    step: 1,
    customerMsg:
      'Hạt Lành Tràng Xá đã nhận đơn và đang chuẩn bị hàng thủ công cho bạn.',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    btnActive: 'bg-amber-500 text-white border-amber-500 shadow-sm',
  },
  shipping: {
    label: '🚚 Đang giao hàng',
    realtimeStatus: 'Đang giao hàng',
    step: 2,
    customerMsg: 'Đơn hàng đã đóng gói xong và đang trên đường giao đến bạn!',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
    btnActive: 'bg-blue-600 text-white border-blue-600 shadow-sm',
  },
  delivered: {
    label: '✅ Đã giao / Đã nhận',
    realtimeStatus: 'Đã hoàn thành',
    step: 3,
    customerMsg:
      'Giao hàng thành công! Cảm ơn bạn đã đồng hành cùng Hạt Lành Tràng Xá.',
    badge: 'bg-lime-100 text-lime-800 border-lime-300',
    btnActive: 'bg-lime-600 text-white border-lime-600 shadow-sm',
  },
  cancelled: {
    label: '❌ Đã hủy',
    realtimeStatus: 'Đã hủy',
    step: 0,
    customerMsg: `Đơn hàng đã hủy. Vui lòng gọi ${CONTACT_PHONE} nếu bạn cần hỗ trợ thêm.`,
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    btnActive: 'bg-rose-600 text-white border-rose-600 shadow-sm',
  },
};

function normalizePhone(raw: string): string {
  return String(raw || '').replace(/[\s.-]+/g, '').trim();
}

function toTrackingStatus(rawStatus: string): TrackingStatusKey {
  const appStatus = realtimeStatusToAppStatus(rawStatus);
  if (appStatus === 'shipping') return 'shipping';
  if (appStatus === 'completed') return 'delivered';
  if (appStatus === 'cancelled') return 'cancelled';
  return 'pending';
}

function mapRealtimeToOrderRecord(order: RealtimeProjectOrder): OrderRecord {
  const items = normalizeOrderItems(order.items);
  const summary =
    order.items_summary && order.items_summary.trim()
      ? order.items_summary.trim()
      : items.length > 0
        ? items.map((it) => `${it.name} × ${it.qty}`).join(', ')
        : 'Sản phẩm Hạt Lành Tràng Xá';
  const validId = toValidOrderUuid(order.id);
  return {
    id: validId,
    order_code: order.order_code,
    customer_name: order.customer_name,
    customer_phone: order.customer_phone,
    customer_address: order.customer_address,
    items_summary: summary,
    total_amount: Number(order.total_amount) || 0,
    note: order.customer_note || undefined,
    status: toTrackingStatus(String(order.status || '')),
    tracking_code: order.tracking_code || null,
    shipping_carrier: order.shipping_carrier || null,
    created_at: order.created_at,
    updated_at: order.updated_at || order.created_at,
  };
}

function normalizeRawSupabaseRow(row: Record<string, unknown>): OrderRecord {
  const items = Array.isArray(row.items) ? normalizeOrderItems(row.items) : [];
  const itemsSummary =
    typeof row.items_summary === 'string' && row.items_summary.trim()
      ? row.items_summary.trim()
      : items.length > 0
        ? items.map((it) => `${it.name} × ${it.qty}`).join(', ')
        : 'Sản phẩm Hạt Lành Tràng Xá';

  const trackingCode =
    row.tracking_code != null && String(row.tracking_code).trim()
      ? String(row.tracking_code).trim()
      : null;
  const shippingCarrier =
    row.shipping_carrier != null && String(row.shipping_carrier).trim()
      ? String(row.shipping_carrier).trim()
      : trackingCode
        ? VIETTEL_POST_CARRIER
        : null;
  const validId = toValidOrderUuid(String(row.id || ''));

  return {
    id: validId,
    order_code: row.order_code
      ? String(row.order_code)
      : `DH-${validId.slice(0, 8).toUpperCase()}`,
    customer_name: String(row.customer_name || ''),
    customer_phone: String(row.customer_phone || ''),
    customer_address: String(row.customer_address || ''),
    items_summary: itemsSummary,
    total_amount: Number(row.total_amount || 0),
    note:
      row.note != null
        ? String(row.note)
        : row.customer_note != null
          ? String(row.customer_note)
          : undefined,
    status: toTrackingStatus(String(row.status || 'pending')),
    tracking_code: trackingCode,
    shipping_carrier: shippingCarrier,
    created_at: String(row.created_at || new Date().toISOString()),
    updated_at: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

function mergeRecords(primary: OrderRecord[], secondary: OrderRecord[]): OrderRecord[] {
  const map = new Map<string, OrderRecord>();
  const add = (list: OrderRecord[]) => {
    list.forEach((rec) => {
      if (!rec.id) return;
      const key = toValidOrderUuid(rec.id);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...rec, id: key });
      } else {
        const recTime = new Date(rec.updated_at || rec.created_at || 0).getTime();
        const existingTime = new Date(existing.updated_at || existing.created_at || 0).getTime();
        const preferRecStatus =
          recTime > existingTime ||
          (recTime === existingTime &&
            existing.status === 'pending' &&
            rec.status !== 'pending');
        map.set(key, {
          ...existing,
          id: key,
          status: preferRecStatus ? rec.status : existing.status,
          updated_at: preferRecStatus ? rec.updated_at : existing.updated_at,
          order_code: existing.order_code || rec.order_code,
          tracking_code: existing.tracking_code || rec.tracking_code || null,
          shipping_carrier: existing.shipping_carrier || rec.shipping_carrier || null,
        });
      }
    });
  };
  add(primary);
  add(secondary);
  const protectedList = applyOrderMutations(
    Array.from(map.values()),
    readAdminOrderMutations()
  ).map((rec) => ({
    ...rec,
    status: toTrackingStatus(String(rec.status || 'pending')),
  }));
  return protectedList.sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  );
}

export interface OrderTrackingSystemProps {
  isAdmin?: boolean;
  orders?: RealtimeProjectOrder[];
  onChangeStatus?: (orderId: string, status: RealtimeOrderStatus) => Promise<void>;
  onSaveTrackingCode?: (
    orderId: string,
    trackingCode: string,
    shippingCarrier?: string
  ) => Promise<void>;
  onRefreshOrders?: () => void;
  showToast?: (msg: string) => void;
}

export const OrderTrackingSystem: React.FC<OrderTrackingSystemProps> = ({
  isAdmin = false,
  orders: sharedOrders,
  onChangeStatus,
  onSaveTrackingCode,
  onRefreshOrders,
  showToast,
}) => {
  const supabase = useMemo(() => getSupabaseClient(), []);

  // Kiểm tra quyền Admin (đã đăng nhập hoặc ?edit=1)
  const checkAdmin =
    isAdmin ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('edit') === '1');

  const [cloudRecords, setCloudRecords] = useState<OrderRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loadingAdmin, setLoadingAdmin] = useState<boolean>(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [savingTrackingId, setSavingTrackingId] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [copiedTrackingId, setCopiedTrackingId] = useState<string>('');
  const [statusError, setStatusError] = useState<string>('');

  // State cho Khách hàng tra cứu theo SĐT
  const [trackPhone, setTrackPhone] = useState<string>(() => {
    try {
      return typeof window !== 'undefined'
        ? window.localStorage.getItem(CUSTOMER_TRACK_PHONE_KEY) || ''
        : '';
    } catch {
      return '';
    }
  });
  const [loadingCustomer, setLoadingCustomer] = useState<boolean>(false);
  const [searched, setSearched] = useState<boolean>(() => Boolean(trackPhone.trim()));

  // Gộp đơn hàng đang chia sẻ từ App (useRealtimeOrders) + bản đồng bộ trực tiếp
  const allRecords = useMemo(() => {
    const mappedShared = (sharedOrders || []).map(mapRealtimeToOrderRecord);
    return mergeRecords(mappedShared, cloudRecords);
  }, [sharedOrders, cloudRecords]);

  // 1. Tải đơn hàng từ đám mây (hltx_trangxa_orders_cloud_2026 + Supabase orders/project_orders nếu có)
  const loadLatestOrders = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingAdmin(true);
      try {
        const cloudRaw = await fetchCloudOrders();
        const fromCloud = cloudRaw.map((row) =>
          mapRealtimeToOrderRecord(row as unknown as RealtimeProjectOrder)
        );

        let fromSupabase: OrderRecord[] = [];
        if (supabase) {
          const { data, error } = await supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });
          if (!error && Array.isArray(data)) {
            fromSupabase = data.map((r) =>
              normalizeRawSupabaseRow(r as Record<string, unknown>)
            );
          }
        }

        setCloudRecords(mergeRecords(fromSupabase, fromCloud));
      } finally {
        if (!silent) setLoadingAdmin(false);
      }
    },
    [supabase]
  );

  // 2. Tra cứu đơn hàng theo SĐT cho Khách hàng
  const handleSearchCustomerOrders = useCallback(
    async (phoneToSearch?: string, silent = false) => {
      const phone = (phoneToSearch ?? trackPhone).trim();
      if (!phone) return;

      if (!silent) setLoadingCustomer(true);
      setSearched(true);
      try {
        window.localStorage.setItem(CUSTOMER_TRACK_PHONE_KEY, phone);
      } catch {
        // ignore quota errors
      }

      if (onRefreshOrders) {
        onRefreshOrders();
      }
      await loadLatestOrders(true);
      if (!silent) setLoadingCustomer(false);
    },
    [trackPhone, onRefreshOrders, loadLatestOrders]
  );

  // 3. Admin đổi trạng thái đơn hàng thực tế
  const handleUpdateStatus = async (order: OrderRecord, newStatus: TrackingStatusKey) => {
    const orderId = toValidOrderUuid(order.id);
    setUpdatingId(order.id);
    setStatusError('');
    const now = new Date().toISOString();
    const realtimeLabel = STATUS_CONFIG[newStatus].realtimeStatus;

    try {
      // Cập nhật lạc quan trên giao diện
      setCloudRecords((prev) => {
        const exists = prev.some((item) => toValidOrderUuid(item.id) === orderId);
        if (!exists) {
          return [{ ...order, id: orderId, status: newStatus, updated_at: now }, ...prev];
        }
        return prev.map((item) =>
          toValidOrderUuid(item.id) === orderId
            ? { ...item, status: newStatus, updated_at: now }
            : item
        );
      });

      if (onChangeStatus) {
        await onChangeStatus(orderId, realtimeLabel);
      } else {
        await updateCloudOrderStatus(orderId, realtimeLabel);
        if (supabase) {
          const { data: updatedRows, error: updateErr } = await supabase
            .from('orders')
            .update({ status: newStatus, updated_at: now })
            .eq('id', orderId)
            .select('id');

          if (!updateErr && (!updatedRows || updatedRows.length === 0)) {
            await supabase.from('orders').upsert(
              [
                {
                  id: orderId,
                  customer_name: order.customer_name,
                  customer_phone: order.customer_phone,
                  customer_address: order.customer_address,
                  items_summary: order.items_summary,
                  total_amount: order.total_amount,
                  note: order.note || null,
                  status: newStatus,
                  tracking_code: order.tracking_code || null,
                  shipping_carrier: order.shipping_carrier || null,
                  created_at: order.created_at || now,
                  updated_at: now,
                },
              ],
              { onConflict: 'id' }
            );
          }
        }
      }

      if (showToast) {
        showToast(
          `✅ Đã chuyển đơn #${order.order_code || orderId.slice(0, 8).toUpperCase()} sang "${STATUS_CONFIG[newStatus].label}" (Đã đồng bộ sang máy khách)!`
        );
      }
    } catch (err) {
      setStatusError(
        err instanceof Error ? `Lỗi cập nhật trạng thái: ${err.message}` : 'Không thể cập nhật trạng thái lúc này.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // 3B. Admin đẩy đơn sang Viettel Post (copy thông tin chuẩn + mở trang tạo đơn Viettel Post)
  const handlePushToViettelPost = async (order: OrderRecord) => {
    const clipText = formatViettelPostClipboard({
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      customerAddress: order.customer_address,
      itemsSummary: order.items_summary,
      totalAmount: order.total_amount,
    });
    await copyTextToClipboard(clipText);
    showToast?.('Đã copy thông tin đơn hàng! Đang mở trang tạo đơn Viettel Post...');
  };

  // 3C. Admin lưu mã vận đơn Viettel Post lên bảng orders của Supabase & tự động chuyển sang shipping
  const handleSaveTracking = async (order: OrderRecord) => {
    const draftValue = (trackingDrafts[order.id] ?? order.tracking_code ?? '').trim();
    if (!draftValue) {
      showToast?.('Vui lòng nhập mã vận đơn Viettel Post trước khi lưu.');
      return;
    }

    const orderId = toValidOrderUuid(order.id);
    setSavingTrackingId(order.id);
    setStatusError('');
    const now = new Date().toISOString();

    try {
      setCloudRecords((prev) =>
        prev.map((item) =>
          toValidOrderUuid(item.id) === orderId
            ? {
                ...item,
                tracking_code: draftValue,
                shipping_carrier: VIETTEL_POST_CARRIER,
                status: 'shipping',
                updated_at: now,
              }
            : item
        )
      );

      if (onSaveTrackingCode) {
        await onSaveTrackingCode(orderId, draftValue, VIETTEL_POST_CARRIER);
      } else {
        await updateCloudOrderTracking(
          orderId,
          draftValue,
          VIETTEL_POST_CARRIER,
          'Đang giao hàng'
        );
        if (supabase) {
          const { data: updatedRows, error: updateErr } = await supabase
            .from('orders')
            .update({
              tracking_code: draftValue,
              shipping_carrier: VIETTEL_POST_CARRIER,
              status: 'shipping',
              updated_at: now,
            })
            .eq('id', orderId)
            .select('id');

          if (!updateErr && (!updatedRows || updatedRows.length === 0)) {
            await supabase.from('orders').upsert(
              [
                {
                  id: orderId,
                  customer_name: order.customer_name,
                  customer_phone: order.customer_phone,
                  customer_address: order.customer_address,
                  items_summary: order.items_summary,
                  total_amount: order.total_amount,
                  note: order.note || null,
                  status: 'shipping',
                  tracking_code: draftValue,
                  shipping_carrier: VIETTEL_POST_CARRIER,
                  created_at: order.created_at || now,
                  updated_at: now,
                },
              ],
              { onConflict: 'id' }
            );
          }
        }
      }

      setTrackingDrafts((prev) => ({ ...prev, [order.id]: draftValue }));
      showToast?.(
        `🚚 Đã lưu mã VTP "${draftValue}" & chuyển đơn sang "Đang giao hàng"!`
      );
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? `Lỗi lưu mã vận đơn: ${err.message}`
          : 'Không thể lưu mã vận đơn lúc này.'
      );
    } finally {
      setSavingTrackingId(null);
    }
  };

  // 3D. Khách hàng copy mã vận đơn Viettel Post
  const handleCopyCustomerTracking = async (orderId: string, code: string) => {
    await copyTextToClipboard(code);
    setCopiedTrackingId(orderId);
    showToast?.(`Đã copy mã vận đơn ${code}!`);
    window.setTimeout(() => {
      setCopiedTrackingId((curr) => (curr === orderId ? '' : curr));
    }, 2200);
  };

  // Lắng nghe sự kiện khi khách hàng vừa đặt hàng xong -> tự động hiện đơn mới ngay
  useEffect(() => {
    const onPhoneUpdated = (ev: Event) => {
      const custom = ev as CustomEvent<string>;
      const nextPhone = String(custom.detail || '').trim();
      if (nextPhone) {
        setTrackPhone(nextPhone);
        setSearched(true);
        loadLatestOrders(true);
      }
    };
    window.addEventListener(CUSTOMER_PHONE_EVENT, onPhoneUpdated);
    return () => window.removeEventListener(CUSTOMER_PHONE_EVENT, onPhoneUpdated);
  }, [loadLatestOrders]);

  // 4. Tự động tải dữ liệu & lắng nghe đồng bộ đám mây + Supabase Realtime bảng public.orders
  useEffect(() => {
    loadLatestOrders(false);

    // Tự động đồng bộ tiến trình giao hàng mỗi 8 giây nếu khách đang theo dõi hoặc Admin đang mở
    const interval = window.setInterval(() => {
      if (checkAdmin || searched) {
        loadLatestOrders(true);
      }
    }, 8000);

    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    if (supabase) {
      channel = supabase
        .channel('hat-lanh-orders-realtime-tracking')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          () => {
            loadLatestOrders(true);
          }
        )
        .subscribe();
    }

    const onSiteContent = (ev: Event) => {
      const detail = (ev as CustomEvent<SiteContentData>).detail;
      if (!detail || !detail.orderStatuses) return;
      const mergedMutations = mergeMutationMaps(
        readAdminOrderMutations(),
        detail.orderStatuses
      );
      writeAdminOrderMutations(mergedMutations);
      setCloudRecords((prev) =>
        applyOrderMutations(prev, mergedMutations).map((rec) => ({
          ...rec,
          status: toTrackingStatus(String(rec.status || 'pending')),
        }))
      );
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContent);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContent);
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [checkAdmin, searched, loadLatestOrders, supabase]);

  const filteredAdminOrders = useMemo(() => {
    if (filterStatus === 'all') return allRecords;
    return allRecords.filter((o) => (o.status || 'pending') === filterStatus);
  }, [allRecords, filterStatus]);

  const customerOrders = useMemo(() => {
    const target = normalizePhone(trackPhone);
    if (!target) return [];
    return allRecords.filter((o) => normalizePhone(o.customer_phone) === target);
  }, [allRecords, trackPhone]);

  return (
    <div id="theo-doi-don-hang" className="w-full space-y-6 scroll-mt-24">
      {/* ================= KHU VỰC QUẢN TRỊ ĐƠN HÀNG (ADMIN) ================= */}
      {checkAdmin && (
        <section className="bg-white/90 backdrop-blur-sm rounded-3xl p-5 md:p-6 shadow-md border-2 border-lime-400">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold text-lime-800">
                📦 Quản Lý &amp; Cập Nhật Giao Hàng (Admin)
              </h2>
              <p className="text-xs text-gray-500">
                Bấm chọn trạng thái thực tế để đồng bộ ngay sang màn hình theo dõi của khách hàng
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onRefreshOrders) onRefreshOrders();
                loadLatestOrders(false);
              }}
              className="px-4 py-2 bg-lime-600 hover:bg-lime-700 text-white text-sm font-bold rounded-xl transition cursor-pointer"
            >
              🔄 Làm mới ({allRecords.length})
            </button>
          </div>

          {statusError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
            >
              {statusError}
            </div>
          )}

          {/* Thanh lọc trạng thái nhanh */}
          <div className="flex flex-wrap gap-2 mb-5">
            {[
              { id: 'all', name: `Tất cả (${allRecords.length})` },
              { id: 'pending', name: '⏳ Chờ xác nhận' },
              { id: 'shipping', name: '🚚 Đang giao hàng' },
              { id: 'delivered', name: '✅ Đã giao / Đã nhận' },
              { id: 'cancelled', name: '❌ Đã hủy' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  filterStatus === tab.id
                    ? 'bg-lime-700 text-white border-lime-700'
                    : 'bg-lime-50 text-lime-800 border-lime-200 hover:bg-lime-100'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </div>

          {/* Danh sách đơn hàng */}
          {loadingAdmin && allRecords.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">Đang tải danh sách đơn hàng...</p>
          ) : filteredAdminOrders.length === 0 ? (
            <p className="text-sm text-gray-500 bg-gray-50 p-4 rounded-2xl text-center">
              Chưa có đơn hàng nào trong mục này.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredAdminOrders.map((order) => {
                const st = order.status || 'pending';
                const info = STATUS_CONFIG[st] || STATUS_CONFIG.pending;

                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl border border-lime-200 bg-gradient-to-r from-lime-50/50 to-amber-50/40 space-y-3"
                  >
                    <div className="flex flex-wrap justify-between items-start gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {order.order_code && (
                            <span className="font-mono text-xs font-extrabold text-lime-800 bg-white px-2 py-0.5 rounded-lg border border-lime-200">
                              #{order.order_code}
                            </span>
                          )}
                          <span className="font-extrabold text-gray-900 text-base">
                            {order.customer_name}
                          </span>
                          <a
                            href={`tel:${order.customer_phone}`}
                            className="text-sm font-bold text-lime-700 underline"
                          >
                            📞 {order.customer_phone}
                          </a>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          🕒 Đặt lúc: {new Date(order.created_at).toLocaleString('vi-VN')}
                        </p>
                        <p className="text-sm text-gray-700 mt-1">
                          📍 {order.customer_address || 'Nhận tại quầy'}
                        </p>
                        {order.note && (
                          <p className="text-xs text-amber-800 italic mt-0.5">
                            📝 Ghi chú: {order.note}
                          </p>
                        )}
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-extrabold border ${info.badge}`}
                      >
                        {info.label}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-gray-100 flex flex-wrap justify-between items-center gap-2 text-sm">
                      <span className="font-medium text-gray-800">{order.items_summary}</span>
                      <span className="font-mono font-extrabold text-rose-600 text-base">
                        {Number(order.total_amount || 0).toLocaleString('vi-VN')}đ
                      </span>
                    </div>

                    {/* Khối kết nối Viettel Post (Admin) */}
                    <div className="bg-orange-50/90 border border-orange-200 rounded-xl p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={VIETTEL_POST_CREATE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              void handlePushToViettelPost(order);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#DC2626] hover:from-[#C2410C] hover:to-[#B91C1C] text-white text-xs font-extrabold shadow-sm transition active:scale-95 cursor-pointer"
                          >
                            <span>📮 Đẩy đơn sang Viettel Post</span>
                          </a>
                          <a
                            href={`tel:${VIETTEL_POST_HOTLINE}`}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-orange-100 text-orange-800 border border-orange-300 text-xs font-bold transition"
                          >
                            <span>📞 Tổng đài VTP: {VIETTEL_POST_HOTLINE}</span>
                          </a>
                        </div>
                        {order.tracking_code && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-300 text-orange-900 font-mono text-xs font-extrabold">
                            🚚 {order.shipping_carrier || VIETTEL_POST_CARRIER}: {order.tracking_code}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={trackingDrafts[order.id] ?? order.tracking_code ?? ''}
                          onChange={(e) =>
                            setTrackingDrafts((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          placeholder="Nhập Mã vận đơn Viettel Post (VD: VTP123456789)..."
                          className="flex-1 px-3 py-2 rounded-xl border border-orange-300 bg-white text-xs sm:text-sm font-mono font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
                        />
                        <button
                          type="button"
                          disabled={savingTrackingId === order.id}
                          onClick={() => handleSaveTracking(order)}
                          className="px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#052E16] text-[#FEF08A] text-xs font-extrabold transition cursor-pointer disabled:opacity-60 shrink-0"
                        >
                          {savingTrackingId === order.id ? 'Đang lưu...' : '💾 Lưu mã vận đơn'}
                        </button>
                      </div>
                    </div>

                    {/* 4 Nút cập nhật trạng thái thực tế */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-bold text-gray-600">Đổi trạng thái:</span>
                      {(
                        [
                          { key: 'pending', label: '⏳ Chờ xác nhận' },
                          { key: 'shipping', label: '🚚 Đang giao hàng' },
                          { key: 'delivered', label: '✅ Đã giao / Đã nhận' },
                          { key: 'cancelled', label: '❌ Hủy đơn' },
                        ] as const
                      ).map((btn) => {
                        const isCurrent = st === btn.key;
                        return (
                          <button
                            key={btn.key}
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() => handleUpdateStatus(order, btn.key)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition active:scale-95 cursor-pointer disabled:opacity-60 ${
                              isCurrent
                                ? STATUS_CONFIG[btn.key].btnActive
                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {btn.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================= KHU VỰC KHÁCH HÀNG THEO DÕI GIAO HÀNG ================= */}
      <section className="bg-gradient-to-br from-lime-50/90 via-yellow-50/90 to-emerald-50/90 backdrop-blur-sm rounded-3xl p-5 md:p-6 shadow-sm border border-emerald-300/90">
        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#14532D] mb-1">
          🚚 Theo Dõi Quá Trình Giao Hàng
        </h3>
        <p className="text-sm text-[#37513D] mb-4">
          Nhập số điện thoại đặt hàng để xem đơn của bạn đang chuẩn bị, đang giao hay đã nhận:
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearchCustomerOrders();
          }}
          className="flex flex-col sm:flex-row gap-2 mb-5"
        >
          <input
            type="tel"
            inputMode="tel"
            value={trackPhone}
            onChange={(e) => setTrackPhone(e.target.value)}
            placeholder={`Nhập SĐT đặt hàng (VD: ${CONTACT_PHONE})`}
            className="flex-1 px-4 py-3 rounded-2xl border border-emerald-300 bg-white text-base sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[46px]"
          />
          <button
            type="submit"
            className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm rounded-2xl shadow transition cursor-pointer min-h-[46px] shrink-0"
          >
            Kiểm tra
          </button>
        </form>

        {loadingCustomer ? (
          <p className="text-sm text-gray-600">Đang kiểm tra hành trình đơn hàng...</p>
        ) : searched && trackPhone.trim() && customerOrders.length === 0 ? (
          <div className="p-4 bg-amber-100/80 text-amber-900 rounded-2xl text-sm font-medium">
            Chưa tìm thấy đơn hàng nào gắn với số điện thoại <strong>{trackPhone}</strong>.
          </div>
        ) : (
          <div className="space-y-4">
            {customerOrders.map((order) => {
              const st = order.status || 'pending';
              const info = STATUS_CONFIG[st] || STATUS_CONFIG.pending;
              const currentStep = info.step;

              return (
                <div
                  key={order.id}
                  className="p-4 md:p-5 bg-white rounded-2xl border border-emerald-200 shadow-2xs space-y-3"
                >
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {order.order_code && (
                          <span className="font-mono text-xs font-extrabold text-[#15803D] bg-[#F0FDF4] px-2 py-0.5 rounded-lg border border-emerald-200">
                            #{order.order_code}
                          </span>
                        )}
                        <span className="font-extrabold text-[#14532D] text-base">
                          Khách hàng: {order.customer_name}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Cập nhật lúc:{' '}
                        {new Date(order.updated_at || order.created_at).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold border ${info.badge}`}
                    >
                      {info.label}
                    </span>
                  </div>

                  {/* Thanh tiến trình 3 bước trực quan */}
                  {st === 'cancelled' ? (
                    <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200">
                      {info.customerMsg}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 py-1">
                      <div
                        className={`p-2.5 rounded-xl text-center text-xs font-extrabold transition ${
                          currentStep >= 1
                            ? 'bg-lime-600 text-white shadow-sm'
                            : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        1. Đã nhận đơn
                      </div>
                      <div
                        className={`p-2.5 rounded-xl text-center text-xs font-extrabold transition ${
                          currentStep >= 2
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        2. Đang giao hàng
                      </div>
                      <div
                        className={`p-2.5 rounded-xl text-center text-xs font-extrabold transition ${
                          currentStep >= 3
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        3. Đã nhận hàng
                      </div>
                    </div>
                  )}

                  {st !== 'cancelled' && (
                    <p className="text-sm text-gray-700 bg-lime-50 p-3 rounded-xl border border-lime-100">
                      💬 <strong>Trạng thái hiện tại:</strong> {info.customerMsg}
                    </p>
                  )}

                  {/* Mã vận đơn Viettel Post & Tra cứu hành trình bưu tá cho Khách hàng */}
                  {order.tracking_code && (
                    <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border border-orange-200 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-orange-900">
                            📮 Vận chuyển bởi {order.shipping_carrier || VIETTEL_POST_CARRIER}
                          </span>
                          <span className="font-mono text-sm font-black text-[#C2410C] bg-white px-2.5 py-1 rounded-lg border border-orange-300 select-all">
                            {order.tracking_code}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyCustomerTracking(order.id, order.tracking_code || '')
                            }
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                              copiedTrackingId === order.id
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white hover:bg-orange-100 text-orange-900 border-orange-300'
                            }`}
                          >
                            {copiedTrackingId === order.id ? '✓ Đã copy mã' : '📋 Copy mã'}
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
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#DC2626] hover:from-[#C2410C] hover:to-[#B91C1C] text-white text-xs font-extrabold shadow-xs transition"
                          >
                            <span>🔍 Tra cứu bưu tá Viettel Post</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-gray-600 pt-2 border-t border-gray-100">
                    <span>🛍️ {order.items_summary}</span>
                    <span className="font-mono font-extrabold text-rose-600 text-sm">
                      {Number(order.total_amount || 0).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default OrderTrackingSystem;
