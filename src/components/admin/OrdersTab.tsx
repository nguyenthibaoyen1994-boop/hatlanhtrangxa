import React, { useMemo, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  FileSpreadsheet,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  appStatusToRealtimeStatus,
  exportOrdersToCsv,
  formatShippingSlip,
  RealtimeProjectOrder,
} from '../../hooks/useRealtimeOrders';
import { CreateOrderInput, formatDateTimeVN, formatVND } from '../../services/dataService';
import { Order, OrderItem, OrderSource, OrderStatus, Product } from '../../types';
import {
  copyTextToClipboard,
  formatViettelPostClipboard,
  VIETTEL_POST_CARRIER,
  VIETTEL_POST_CREATE_URL,
  VIETTEL_POST_HOTLINE,
} from '../../utils/viettelPost';

interface OrdersTabProps {
  orders: Order[];
  products: Product[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onSaveTrackingCode?: (
    orderId: string,
    trackingCode: string,
    shippingCarrier?: string
  ) => Promise<void>;
  onCreateManualOrder: (input: CreateOrderInput) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  showToast?: (msg: string) => void;
}

const STATUS_META: Record<
  OrderStatus,
  { label: string; next?: OrderStatus; nextLabel?: string; textClass: string }
> = {
  new: {
    label: 'Mới đặt',
    next: 'making',
    nextLabel: 'Bắt đầu làm mẻ mới',
    textClass: 'text-[#B45309]',
  },
  making: {
    label: 'Đang làm mẻ mới',
    next: 'shipping',
    nextLabel: 'Chuyển giao hàng',
    textClass: 'text-[#1D4ED8]',
  },
  shipping: {
    label: 'Đang giao',
    next: 'completed',
    nextLabel: 'Xác nhận hoàn thành',
    textClass: 'text-[#7C3AED]',
  },
  completed: {
    label: 'Hoàn thành',
    textClass: 'text-[#2E7D32]',
  },
  cancelled: {
    label: 'Đã hủy',
    textClass: 'text-[#991B1B]',
  },
};

const SOURCE_LABELS: Record<OrderSource, string> = {
  web: 'Website',
  zalo: 'Zalo',
  facebook: 'Facebook',
  direct: 'Tại xưởng',
};

export function OrdersTab({
  orders,
  products,
  onUpdateStatus,
  onSaveTrackingCode,
  onCreateManualOrder,
  onDeleteOrder,
  showToast,
}: OrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState('');
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [savingTrackingId, setSavingTrackingId] = useState('');

  // Manual order form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [source, setSource] = useState<OrderSource>('zalo');
  const [note, setNote] = useState('');
  const [waiveShipping, setWaiveShipping] = useState(true);
  const [lineItems, setLineItems] = useState<Array<{ productId: string; quantity: number }>>(() =>
    products[0] ? [{ productId: products[0].id, quantity: 1 }] : []
  );
  const [formError, setFormError] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderCode.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q) ||
        order.customerAddress.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return counts;
  }, [orders]);

  const manualOrderTotal = useMemo(() => {
    return lineItems.reduce((sum, li) => {
      const prod = products.find((p) => p.id === li.productId);
      return sum + (prod ? prod.price * li.quantity : 0);
    }, 0);
  }, [lineItems, products]);

  const handleAddLine = () => {
    const unused = products.find((p) => !lineItems.some((li) => li.productId === p.id)) || products[0];
    if (!unused) return;
    setLineItems((prev) => [...prev, { productId: unused.id, quantity: 1 }]);
  };

  const handleSubmitManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError('Vui lòng nhập tên và số điện thoại khách hàng.');
      return;
    }

    const builtItems: OrderItem[] = [];
    for (const li of lineItems) {
      const prod = products.find((p) => p.id === li.productId);
      if (!prod || li.quantity <= 0) continue;
      const existing = builtItems.find((i) => i.productId === prod.id);
      if (existing) {
        existing.quantity += li.quantity;
      } else {
        builtItems.push({
          productId: prod.id,
          productName: prod.name,
          packaging: prod.packaging,
          quantity: li.quantity,
          unitPrice: prod.price,
          unitCost: prod.costPrice,
        });
      }
    }

    if (builtItems.length === 0) {
      setFormError('Vui lòng chọn ít nhất 1 sản phẩm với số lượng hợp lệ.');
      return;
    }

    await onCreateManualOrder({
      customerName,
      customerPhone,
      customerAddress: customerAddress.trim() || 'Khách nhận trực tiếp / gửi nhà xe',
      note,
      source,
      items: builtItems,
      waiveShipping,
      initialStatus: 'new',
    });

    setModalOpen(false);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setNote('');
    setLineItems(products[0] ? [{ productId: products[0].id, quantity: 1 }] : []);
  };

  const toRealtimeShape = (order: Order): RealtimeProjectOrder => ({
    id: order.id,
    order_code: order.orderCode,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    customer_address: order.customerAddress,
    customer_note: order.note,
    items: order.items.map((it) => ({
      id: it.productId,
      name: it.productName,
      packaging: it.packaging,
      price: it.unitPrice,
      qty: it.quantity,
      subtotal: it.unitPrice * it.quantity,
    })),
    total_amount: order.totalAmount,
    status: appStatusToRealtimeStatus(order.status),
    created_at: order.createdAt,
  });

  const handleCopySlip = async (order: Order) => {
    const text = formatShippingSlip(toRealtimeShape(order));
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
    setCopiedOrderId(order.id);
    showToast?.(`Đã copy phiếu gửi hàng #${order.orderCode} — sẵn sàng dán gửi Zalo/Shipper!`);
    window.setTimeout(() => {
      setCopiedOrderId((curr) => (curr === order.id ? '' : curr));
    }, 2400);
  };

  const handlePushViettelPost = async (order: Order) => {
    const itemsSummary =
      order.items.map((it) => `${it.productName} × ${it.quantity}`).join(', ') ||
      'Sản phẩm Hạt Lành Tràng Xá';
    const text = formatViettelPostClipboard({
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerAddress: order.customerAddress,
      itemsSummary,
      totalAmount: order.totalAmount,
    });
    await copyTextToClipboard(text);
    showToast?.('Đã copy thông tin đơn hàng! Đang mở trang tạo đơn Viettel Post...');
  };

  const handleSaveTracking = async (order: Order) => {
    const code = (trackingDrafts[order.id] ?? order.trackingCode ?? '').trim();
    if (!code) {
      showToast?.('Vui lòng nhập mã vận đơn Viettel Post trước khi lưu.');
      return;
    }
    setSavingTrackingId(order.id);
    try {
      if (onSaveTrackingCode) {
        await onSaveTrackingCode(order.id, code, VIETTEL_POST_CARRIER);
      } else {
        await onUpdateStatus(order.id, 'shipping');
      }
      setTrackingDrafts((prev) => ({ ...prev, [order.id]: code }));
    } finally {
      setSavingTrackingId('');
    }
  };

  const handleExportCsv = () => {
    const list = filteredOrders.length > 0 ? filteredOrders : orders;
    if (list.length === 0) {
      showToast?.('Chưa có đơn hàng nào để xuất Excel (.CSV).');
      return;
    }
    exportOrdersToCsv(list.map(toRealtimeShape));
    showToast?.(`Đã xuất ${list.length} đơn hàng sang file Excel (.CSV)!`);
  };

  return (
    <div className="space-y-5">
      {/* Top Action & Filter Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#526355] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo mã đơn, tên khách, SĐT..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] text-[#14532D] border border-amber-400 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>📊 Xuất Excel (.CSV)</span>
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm đơn Zalo / Facebook</span>
          </button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#E8F5E9]/70 rounded-lg overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'all', label: 'Tất cả' },
            { id: 'new', label: 'Mới đặt' },
            { id: 'making', label: 'Đang làm mẻ mới' },
            { id: 'shipping', label: 'Đang giao' },
            { id: 'completed', label: 'Hoàn thành' },
            { id: 'cancelled', label: 'Đã hủy' },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2E7D32] text-white'
                  : 'text-[#1C2A1E]/75 hover:text-[#2E7D32]'
              }`}
            >
              {tab.label}{' '}
              <span className="font-mono opacity-80">({statusCounts[tab.id] || 0})</span>
            </button>
          );
        })}
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#2E7D32]/15 py-14 text-center space-y-2">
          <p className="text-sm font-semibold text-[#1C2A1E]">Chưa có đơn hàng phù hợp</p>
          <p className="text-xs text-[#526355]">
            Đơn khách đặt từ trang gian hàng hoặc thêm thủ công từ Zalo/Facebook sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const meta = STATUS_META[order.status];
            const profit = order.totalAmount - (order.totalCost || 0) - order.shippingFee;

            return (
              <div
                key={order.id}
                className="bg-white rounded-xl border border-[#2E7D32]/15 p-4 sm:p-5 space-y-4"
              >
                {/* Row 1: Order Meta & Total */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#2E7D32]/10">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-mono font-bold text-[#1C2A1E] text-sm">
                        #{order.orderCode}
                      </span>
                      <span aria-hidden="true" className="text-[#526355]">·</span>
                      <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                      <span aria-hidden="true" className="text-[#526355]">·</span>
                      <span className="text-[#526355]">Nguồn: {SOURCE_LABELS[order.source]}</span>
                      <span aria-hidden="true" className="text-[#526355]">·</span>
                      <span className="font-mono text-[#526355]">
                        {formatDateTimeVN(order.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <p className="text-sm font-bold text-[#1C2A1E]">{order.customerName}</p>
                      <a
                        href={`tel:${order.customerPhone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-mono text-xs font-bold transition-colors"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{order.customerPhone}</span>
                      </a>
                    </div>
                    <p className="text-xs text-[#526355]">{order.customerAddress}</p>
                    {order.note && (
                      <p className="text-xs italic text-[#B45309]">Ghi chú: {order.note}</p>
                    )}
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="font-mono tabular-nums text-lg font-bold text-[#2E7D32]">
                      {formatVND(order.totalAmount)}
                    </p>
                    <p className="text-xs text-[#526355] font-mono tabular-nums">
                      Lãi ước tính: {formatVND(Math.max(0, profit))}
                    </p>
                  </div>
                </div>

                {/* Row 2: Structured Packing Table with Bold Quantity */}
                <div className="rounded-lg border border-[#2E7D32]/15 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F0FDF4] text-[#14532D] border-b border-[#2E7D32]/12">
                          <th className="py-2 px-3 font-bold">Sản phẩm đóng gói</th>
                          <th className="py-2 px-3 font-bold text-center">Số lượng</th>
                          <th className="py-2 px-3 font-bold text-right">Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#2E7D32]/10">
                        {order.items.map((item, idx) => (
                          <tr key={`${order.id}-${item.productId}-${idx}`} className="bg-white">
                            <td className="py-2 px-3">
                              <span className="font-semibold text-[#1C2A1E]">{item.productName}</span>{' '}
                              {item.packaging && (
                                <span className="text-[#526355]">({item.packaging})</span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className="inline-flex items-center justify-center min-w-[40px] px-2 py-0.5 rounded-md bg-[#FEF08A] border border-amber-400 text-[#14532D] font-mono font-black text-xs">
                                × {item.quantity}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#1C2A1E]">
                              {formatVND(item.unitPrice * item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Row 2B: Viettel Post Integration */}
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
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#EA580C] to-[#DC2626] hover:from-[#C2410C] hover:to-[#B91C1C] text-white text-xs font-extrabold shadow-xs transition cursor-pointer"
                      >
                        <span>📮 Đẩy đơn sang Viettel Post</span>
                      </a>
                      <a
                        href={`tel:${VIETTEL_POST_HOTLINE}`}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white hover:bg-orange-100 text-orange-900 border border-orange-300 text-xs font-bold transition"
                      >
                        <span>📞 Tổng đài VTP: {VIETTEL_POST_HOTLINE}</span>
                      </a>
                    </div>
                    {order.trackingCode && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-300 text-orange-900 font-mono text-xs font-extrabold">
                        🚚 {order.shippingCarrier || VIETTEL_POST_CARRIER}: {order.trackingCode}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={trackingDrafts[order.id] ?? order.trackingCode ?? ''}
                      onChange={(e) =>
                        setTrackingDrafts((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      placeholder="Nhập Mã vận đơn Viettel Post..."
                      className="flex-1 px-3 py-2 rounded-lg border border-orange-300 bg-white text-xs font-mono font-semibold text-[#1C2A1E] focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                    <button
                      type="button"
                      disabled={savingTrackingId === order.id}
                      onClick={() => handleSaveTracking(order)}
                      className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#052E16] text-[#FEF08A] text-xs font-extrabold transition cursor-pointer disabled:opacity-60 shrink-0"
                    >
                      {savingTrackingId === order.id ? 'Đang lưu...' : '💾 Lưu mã vận đơn'}
                    </button>
                  </div>
                </div>

                {/* Row 3: Quick Workflow Controls + Copy Shipping Slip */}
                <div className="pt-3 border-t border-[#2E7D32]/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'new' as OrderStatus, label: '⏳ Chờ xác nhận' },
                        { id: 'shipping' as OrderStatus, label: '🚚 Đang giao hàng' },
                        { id: 'completed' as OrderStatus, label: '✅ Đã hoàn thành' },
                        { id: 'cancelled' as OrderStatus, label: '❌ Đã hủy' },
                      ] as const
                    ).map((btn) => {
                      const active =
                        btn.id === 'new'
                          ? order.status === 'new' || order.status === 'making'
                          : order.status === btn.id;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => onUpdateStatus(order.id, btn.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#14532D] text-white border-[#14532D]'
                              : 'bg-white text-[#14532D] border-emerald-300 hover:bg-[#F0FDF4]'
                          }`}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopySlip(order)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        copiedOrderId === order.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#14532D] border border-amber-400'
                      }`}
                    >
                      {copiedOrderId === order.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <ClipboardCopy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedOrderId === order.id ? 'Đã copy phiếu!' : '📋 Copy phiếu gửi hàng'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteOrder(order.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#526355] hover:text-red-600 transition-colors cursor-pointer"
                      title="Xóa đơn hàng"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Order Modal (Zalo / Facebook / Direct) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A1E]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Thêm đơn hàng thủ công"
        >
          <div className="absolute inset-0" onClick={() => setModalOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-xl bg-[#FFFDF7] rounded-xl border border-[#2E7D32]/20 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[#2E7D32]/12 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1C2A1E]">
                Tạo đơn hàng thủ công (Zalo / Facebook)
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526355] hover:bg-[#E8F5E9] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitManualOrder} className="p-5 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Kênh đặt hàng
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value as OrderSource)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
                  >
                    <option value="zalo">Zalo</option>
                    <option value="facebook">Facebook</option>
                    <option value="direct">Khách mua tại xưởng</option>
                    <option value="web">Website</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0984 512 389"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Tên khách hàng *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Chị Nguyễn Thị Lan"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Địa chỉ giao hàng
                </label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="TP. Thái Nguyên / Hà Nội..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
                />
              </div>

              {/* Line Items */}
              <div className="space-y-2.5 pt-2 border-t border-[#2E7D32]/12">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1C2A1E]">
                    Sản phẩm trong đơn
                  </label>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
                  >
                    + Thêm dòng sản phẩm
                  </button>
                </div>

                {lineItems.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={line.productId}
                      onChange={(e) =>
                        setLineItems((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, productId: e.target.value } : item
                          )
                        )
                      }
                      className="flex-1 px-3 py-2 text-xs bg-white border border-[#2E7D32]/20 rounded-lg"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatVND(p.price)} · Tồn {p.stock})
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        setLineItems((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, quantity: Math.max(1, Number(e.target.value) || 1) }
                              : item
                          )
                        )
                      }
                      className="w-18 px-2.5 py-2 text-xs font-mono text-center bg-white border border-[#2E7D32]/20 rounded-lg"
                    />

                    {lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLineItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-2 text-[#526355] hover:text-red-600 cursor-pointer"
                        aria-label="Xóa dòng"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-[#526355] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waiveShipping}
                    onChange={(e) => setWaiveShipping(e.target.checked)}
                    className="rounded border-[#2E7D32]/30 text-[#2E7D32]"
                  />
                  Miễn phí vận chuyển cho đơn này
                </label>
                <div className="text-right">
                  <span className="text-xs text-[#526355] mr-2">Tổng tiền tự tính:</span>
                  <span className="font-mono tabular-nums text-base font-bold text-[#2E7D32]">
                    {formatVND(manualOrderTotal)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Ghi chú đơn hàng
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Yêu cầu gói quà, thời gian giao..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#2E7D32]/12">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#2E7D32]/20 text-xs font-semibold text-[#526355] hover:bg-[#F7F4EA] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] text-white text-xs font-semibold cursor-pointer"
                >
                  Lưu đơn hàng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
