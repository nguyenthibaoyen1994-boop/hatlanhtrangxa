import { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  FileSpreadsheet,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  exportOrdersToCsv,
  formatShippingSlip,
  isPendingOrderStatus,
  normalizeOrderItems,
  RealtimeOrderStatus,
  RealtimeProjectOrder,
} from '../../hooks/useRealtimeOrders';
import { formatDateTimeVN, formatVND } from '../../services/dataService';
import {
  canonicalizeRealtimeStatus,
  copyTextToClipboard,
  formatViettelPostClipboard,
  VIETTEL_POST_CARRIER,
  VIETTEL_POST_CREATE_URL,
  VIETTEL_POST_HOTLINE,
} from '../../utils/viettelPost';

interface AdminOrdersModalProps {
  open: boolean;
  orders: RealtimeProjectOrder[];
  isSyncing?: boolean;
  supabaseConnected?: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onChangeStatus: (id: string, status: RealtimeOrderStatus) => Promise<void> | void;
  onSaveTrackingCode?: (
    id: string,
    trackingCode: string,
    shippingCarrier?: string
  ) => Promise<void> | void;
  onRemoveOrder: (id: string) => Promise<void> | void;
  showToast: (msg: string) => void;
}

const STATUS_OPTIONS: RealtimeOrderStatus[] = [
  'Chờ xác nhận',
  'Đang giao hàng',
  'Đã hoàn thành',
  'Đã hủy',
];

function getStatusBadgeStyle(status: string): string {
  const canonical = canonicalizeRealtimeStatus(status);
  if (canonical === 'Đã hoàn thành') {
    return 'bg-emerald-100 text-emerald-900 border-emerald-300';
  }
  if (canonical === 'Đang giao hàng') {
    return 'bg-sky-100 text-sky-900 border-sky-300';
  }
  if (canonical === 'Đã hủy') {
    return 'bg-rose-100 text-rose-900 border-rose-300';
  }
  return 'bg-amber-100 text-amber-900 border-amber-300';
}

function getStatusIcon(status: string) {
  const canonical = canonicalizeRealtimeStatus(status);
  if (canonical === 'Đã hoàn thành') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
  if (canonical === 'Đang giao hàng') return <Truck className="w-3.5 h-3.5 shrink-0" />;
  if (canonical === 'Đã hủy') return <X className="w-3.5 h-3.5 shrink-0" />;
  return <Clock className="w-3.5 h-3.5 shrink-0" />;
}

export function AdminOrdersModal({
  open,
  orders,
  isSyncing = false,
  supabaseConnected = false,
  onClose,
  onRefresh,
  onChangeStatus,
  onSaveTrackingCode,
  onRemoveOrder,
  showToast,
}: AdminOrdersModalProps) {
  const [filterStatus, setFilterStatus] = useState<'Tất cả' | RealtimeOrderStatus>('Tất cả');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string>('');
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [savingTrackingId, setSavingTrackingId] = useState<string>('');

  const counts = useMemo(() => {
    let pending = 0;
    let shipping = 0;
    let completed = 0;
    let cancelled = 0;
    let revenue = 0;
    orders.forEach((o) => {
      const st = canonicalizeRealtimeStatus(o.status);
      if (st === 'Đang giao hàng') shipping += 1;
      else if (st === 'Đã hoàn thành') completed += 1;
      else if (st === 'Đã hủy') cancelled += 1;
      else pending += 1;
      if (st !== 'Đã hủy') {
        revenue += Number(o.total_amount) || 0;
      }
    });
    return { total: orders.length, pending, shipping, completed, cancelled, revenue };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const st = canonicalizeRealtimeStatus(o.status);
      if (filterStatus !== 'Tất cả') {
        if (filterStatus === 'Chờ xác nhận') {
          if (!isPendingOrderStatus(st)) return false;
        } else if (st !== filterStatus) {
          return false;
        }
      }
      if (!q) return true;
      const itemsText = normalizeOrderItems(o.items)
        .map((i) => i.name)
        .join(' ')
        .toLowerCase();
      return (
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.customer_address.toLowerCase().includes(q) ||
        itemsText.includes(q)
      );
    });
  }, [orders, filterStatus, query]);

  if (!open) return null;

  const handleCopySlip = async (order: RealtimeProjectOrder) => {
    const text = formatShippingSlip(order);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(order.id);
    showToast(`Đã copy phiếu gửi hàng #${order.order_code} — sẵn sàng dán gửi Zalo/Shipper!`);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === order.id ? '' : curr));
    }, 2400);
  };

  const handlePushViettelPost = async (order: RealtimeProjectOrder) => {
    const items = normalizeOrderItems(order.items);
    const itemsSummary =
      order.items_summary ||
      items.map((it) => `${it.name} × ${it.qty}`).join(', ') ||
      'Sản phẩm Hạt Lành Tràng Xá';
    const text = formatViettelPostClipboard({
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      customerAddress: order.customer_address,
      itemsSummary,
      totalAmount: order.total_amount,
    });
    await copyTextToClipboard(text);
    showToast('Đã copy thông tin đơn hàng! Đang mở trang tạo đơn Viettel Post...');
  };

  const handleSaveTracking = async (order: RealtimeProjectOrder) => {
    const code = (trackingDrafts[order.id] ?? order.tracking_code ?? '').trim();
    if (!code) {
      showToast('Vui lòng nhập mã vận đơn Viettel Post trước khi lưu.');
      return;
    }
    setSavingTrackingId(order.id);
    try {
      if (onSaveTrackingCode) {
        await onSaveTrackingCode(order.id, code, VIETTEL_POST_CARRIER);
      } else {
        await onChangeStatus(order.id, 'Đang giao hàng');
      }
      setTrackingDrafts((prev) => ({ ...prev, [order.id]: code }));
    } finally {
      setSavingTrackingId('');
    }
  };

  const handleExportCsv = () => {
    if (orders.length === 0) {
      showToast('Chưa có đơn hàng nào để xuất file Excel (.CSV).');
      return;
    }
    exportOrdersToCsv(filtered.length > 0 ? filtered : orders);
    showToast(`Đã xuất ${filtered.length || orders.length} đơn hàng sang file Excel (.CSV)!`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0F2415]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Quản lý Đơn hàng Hạt Lành Tràng Xá"
      data-hl-no-expand="true"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-5xl max-h-[92vh] bg-[#FFFDF7] rounded-3xl border-2 border-[#16A34A]/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#14532D] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FACC15] text-[#14532D] flex items-center justify-center shrink-0 shadow-sm">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold leading-tight truncate">
                Quản lý Đơn hàng &amp; Đóng gói Tức thì
              </h2>
              <p className="text-xs text-emerald-100/90 mt-0.5">
                {supabaseConnected
                  ? 'Đang bật đồng bộ đám mây tự động 100% + Supabase Realtime (tự kiểm tra đơn mới mỗi 5 giây)'
                  : 'Đang bật đồng bộ đám mây tự động 100% — tự kiểm tra đơn mới từ mọi tỉnh thành mỗi 5 giây'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isSyncing}
              title="Kiểm tra & tải ngay đơn hàng mới nhất từ đám mây"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Đồng bộ</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#14532D] text-xs font-extrabold cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Xuất Excel (.CSV)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ quản lý đơn hàng"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="px-4 sm:px-6 py-3 bg-[#F0FDF4] border-b border-emerald-200/80 grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="bg-white rounded-xl border border-amber-200 px-3 py-2">
            <p className="text-[11px] font-bold text-amber-800">⏳ Chờ xác nhận</p>
            <p className="font-mono text-lg font-extrabold text-amber-900">{counts.pending} đơn</p>
          </div>
          <div className="bg-white rounded-xl border border-sky-200 px-3 py-2">
            <p className="text-[11px] font-bold text-sky-800">🚚 Đang giao hàng</p>
            <p className="font-mono text-lg font-extrabold text-sky-900">{counts.shipping} đơn</p>
          </div>
          <div className="bg-white rounded-xl border border-emerald-200 px-3 py-2">
            <p className="text-[11px] font-bold text-emerald-800">✅ Đã hoàn thành</p>
            <p className="font-mono text-lg font-extrabold text-emerald-900">{counts.completed} đơn</p>
          </div>
          <div className="bg-white rounded-xl border border-emerald-300 px-3 py-2">
            <p className="text-[11px] font-bold text-[#14532D]">Tổng giá trị đơn</p>
            <p className="font-mono text-lg font-extrabold text-[#16A34A]">{formatVND(counts.revenue)}</p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-emerald-200/70 flex flex-col md:flex-row md:items-center justify-between gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['Tất cả', ...STATUS_OPTIONS] as const).map((st) => {
              const active = filterStatus === st;
              const num =
                st === 'Tất cả'
                  ? counts.total
                  : st === 'Chờ xác nhận'
                  ? counts.pending
                  : st === 'Đang giao hàng'
                  ? counts.shipping
                  : st === 'Đã hủy'
                  ? counts.cancelled
                  : counts.completed;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#F0FDF4] text-[#14532D] hover:bg-emerald-100'
                  }`}
                >
                  {st} <span className="font-mono opacity-85">({num})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#526355] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm mã đơn, tên, SĐT, sản phẩm..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#FFFDF7] border border-emerald-300/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30"
            />
          </div>
        </div>

        {/* Orders Scroll List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-emerald-200 py-14 px-6 text-center space-y-2">
              <Package className="w-10 h-10 text-emerald-600/50 mx-auto" />
              <p className="font-bold text-base text-[#14532D]">Chưa có đơn hàng nào</p>
              <p className="text-xs text-[#526355] max-w-md mx-auto">
                Ngay khi khách hàng bấm &ldquo;Xác nhận đặt hàng&rdquo; ở giỏ hàng, chi tiết sản phẩm, số lượng, SĐT và địa chỉ sẽ xuất hiện lập tức tại đây.
              </p>
            </div>
          ) : (
            filtered.map((order) => {
              const items = normalizeOrderItems(order.items);
              const totalUnits = items.reduce((s, it) => s + it.qty, 0);
              const currentStatus = canonicalizeRealtimeStatus(order.status);
              const isCopied = copiedId === order.id;

              return (
                <article
                  key={order.id}
                  className="bg-white rounded-2xl border-2 border-emerald-200/90 shadow-xs overflow-hidden"
                >
                  {/* Top Order Bar */}
                  <div className="px-4 sm:px-5 py-3 bg-[#F7FDF9] border-b border-emerald-200/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-extrabold text-sm sm:text-base text-[#14532D]">
                        #{order.order_code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadgeStyle(currentStatus)}`}
                      >
                        {getStatusIcon(currentStatus)}
                        <span>{currentStatus}</span>
                      </span>
                      <span className="text-xs font-mono text-[#526355]">
                        {formatDateTimeVN(order.created_at)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-[#526355] mr-1.5">Tổng thanh toán:</span>
                      <span className="font-mono text-base sm:text-lg font-extrabold text-[#16A34A]">
                        {formatVND(order.total_amount)}
                      </span>
                    </div>
                  </div>

                  {/* Customer Info + Items Table */}
                  <div className="p-4 sm:p-5 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-sm bg-[#FAF8F2] border border-[#EAE5D9] rounded-xl p-3.5">
                      <div className="md:col-span-5 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#526355]">
                          Khách hàng &amp; Liên hệ
                        </p>
                        <p className="font-extrabold text-[#14532D] text-base">
                          {order.customer_name}
                        </p>
                        <a
                          href={`tel:${order.customer_phone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-mono text-xs font-bold transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{order.customer_phone} (Bấm gọi ngay)</span>
                        </a>
                      </div>

                      <div className="md:col-span-7 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#526355]">
                          Địa chỉ giao hàng &amp; Ghi chú
                        </p>
                        <p className="text-sm text-[#1C2A1E] flex items-start gap-1.5">
                          <MapPin className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                          <span>{order.customer_address}</span>
                        </p>
                        {order.customer_note && (
                          <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1">
                            Ghi chú khách: {order.customer_note}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Packing Items Table */}
                    <div className="rounded-xl border border-emerald-200 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="bg-emerald-50/90 text-[#14532D] border-b border-emerald-200">
                              <th className="py-2.5 px-3 font-bold">Sản phẩm cần đóng gói</th>
                              <th className="py-2.5 px-3 font-bold text-center">Số lượng</th>
                              <th className="py-2.5 px-3 font-bold text-right">Đơn giá</th>
                              <th className="py-2.5 px-3 font-bold text-right">Thành tiền</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-emerald-100">
                            {items.map((item, idx) => (
                              <tr key={`${order.id}-${item.id}-${idx}`} className="bg-white">
                                <td className="py-2.5 px-3">
                                  <p className="font-bold text-[#14532D]">{item.name}</p>
                                  {item.packaging && (
                                    <p className="text-[11px] text-[#526355]">
                                      Quy cách: {item.packaging}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className="inline-flex items-center justify-center min-w-[44px] px-2.5 py-1 rounded-lg bg-[#FEF08A] border border-amber-400 text-[#14532D] font-mono text-sm font-black">
                                    × {item.qty}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono text-[#526355]">
                                  {formatVND(item.price)}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold text-[#14532D]">
                                  {formatVND(item.subtotal)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-[#F0FDF4] border-t border-emerald-200 font-bold text-[#14532D]">
                              <td className="py-2 px-3 text-xs">
                                Tổng cộng ({items.length} loại · <strong>{totalUnits} sản phẩm</strong>)
                              </td>
                              <td />
                              <td />
                              <td className="py-2 px-3 text-right font-mono text-sm sm:text-base text-[#16A34A] font-extrabold">
                                {formatVND(order.total_amount)}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>

                    {/* Viettel Post Integration Bar */}
                    <div className="bg-orange-50/90 border border-orange-200 rounded-xl p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={VIETTEL_POST_CREATE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              void handlePushViettelPost(order);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#DC2626] hover:from-[#C2410C] hover:to-[#B91C1C] text-white text-xs font-extrabold shadow-xs transition cursor-pointer"
                          >
                            <span>📮 Đẩy đơn sang Viettel Post</span>
                          </a>
                          <a
                            href={`tel:${VIETTEL_POST_HOTLINE}`}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-orange-100 text-orange-900 border border-orange-300 text-xs font-bold transition"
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
                          placeholder="Nhập Mã vận đơn Viettel Post..."
                          className="flex-1 px-3 py-2 rounded-xl border border-orange-300 bg-white text-xs sm:text-sm font-mono font-semibold text-[#1C2A1E] focus:outline-none focus:ring-2 focus:ring-orange-400"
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

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {STATUS_OPTIONS.map((st) => {
                          const active = currentStatus === st;
                          const icon =
                            st === 'Chờ xác nhận'
                              ? '⏳'
                              : st === 'Đang giao hàng'
                                ? '🚚'
                                : st === 'Đã hủy'
                                  ? '❌'
                                  : '✅';
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => onChangeStatus(order.id, st)}
                              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#14532D] text-white border-[#14532D] shadow-xs'
                                  : 'bg-white text-[#14532D] border-emerald-300 hover:bg-[#F0FDF4]'
                              }`}
                            >
                              {icon} {st}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopySlip(order)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                            isCopied
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#14532D] border border-amber-400'
                          }`}
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <ClipboardCopy className="w-3.5 h-3.5" />
                          )}
                          <span>{isCopied ? 'Đã copy phiếu!' : 'Copy phiếu gửi hàng'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveOrder(order.id)}
                          title="Xóa đơn hàng này"
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

interface RealtimeOrderAlertBannerProps {
  order: RealtimeProjectOrder | null;
  onDismiss: () => void;
  onOpenOrders: () => void;
}

export function RealtimeOrderAlertBanner({
  order,
  onDismiss,
  onOpenOrders,
}: RealtimeOrderAlertBannerProps) {
  if (!order) return null;
  const items = normalizeOrderItems(order.items);
  const summary = items.map((i) => `${i.name} ×${i.qty}`).join(', ');

  return (
    <div
      role="alert"
      data-hl-no-expand="true"
      className="fixed top-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-[#14532D] text-white rounded-2xl border-2 border-[#FACC15] shadow-2xl p-4 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-80" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
          </span>
          <BellRing className="w-4 h-4 text-[#FACC15] shrink-0" />
          <p className="text-xs font-black tracking-wide text-[#FEF08A] leading-snug">
            🔔 ĐƠN HÀNG MỚI TỪ {order.customer_name} ({order.customer_phone})!
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo đơn mới"
          className="text-emerald-200 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="text-xs space-y-1">
        <p className="font-bold text-sm text-white">
          {order.customer_name} · <span className="font-mono text-[#FEF08A]">{order.customer_phone}</span>
        </p>
        <p className="text-emerald-100 line-clamp-2">{summary}</p>
        <p className="font-mono font-extrabold text-sm text-[#FACC15]">
          Tổng COD: {formatVND(order.total_amount)}
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          onDismiss();
          onOpenOrders();
        }}
        className="w-full py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#14532D] text-xs font-extrabold cursor-pointer"
      >
        Mở chi tiết &amp; Đóng gói ngay
      </button>
    </div>
  );
}
