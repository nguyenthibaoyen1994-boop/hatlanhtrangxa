import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Minus,
  PackagePlus,
  Phone,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  CONTACT_PHONE,
  CONTACT_PHONE_DISPLAY,
  DEFAULT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
} from '../../data/seedData';
import { formatDateTimeVN, formatVND } from '../../services/dataService';
import { CartItem, Order, Product } from '../../types';
import { formatProductRating, getProductSoldCount } from '../../utils/productMetrics';
import { SafeImage } from '../common/SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  allProducts: Product[];
  onClose: () => void;
  onAddExtraProduct: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onSubmitOrder: (formData: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    note: string;
  }) => Promise<Order>;
  onOpenOrderLookup?: () => void;
}

export function CartDrawer({
  open,
  items,
  allProducts,
  onClose,
  onAddExtraProduct,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
  onOpenOrderLookup,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [showAddMore, setShowAddMore] = useState(false);

  useEffect(() => {
    if (open) {
      setFormError('');
      setShowAddMore(items.length === 0);
    }
  }, [open, items.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmedOrder(null);
        setFormError('');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const availableProducts = useMemo(
    () => allProducts.filter((p) => p.isActive !== false && p.inStock && p.stock > 0),
    [allProducts]
  );

  const selectedIds = useMemo(() => new Set(items.map((it) => it.product.id)), [items]);

  const suggestedOtherProducts = useMemo(() => {
    const notYetSelected = availableProducts.filter((p) => !selectedIds.has(p.id));
    return notYetSelected.length > 0 ? notYetSelected : availableProducts;
  }, [availableProducts, selectedIds]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shippingFee =
    items.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : DEFAULT_SHIPPING_FEE;
  const totalAmount = subtotal + shippingFee;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (items.length === 0) {
      setFormError('Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt hàng.');
      setShowAddMore(true);
      return;
    }
    if (!customerName.trim()) {
      setFormError('Vui lòng nhập họ và tên người nhận.');
      return;
    }
    const cleanPhone = customerPhone.replace(/[\s.-]+/g, '');
    if (!/^0\d{8,10}$/.test(cleanPhone)) {
      setFormError('Vui lòng nhập số điện thoại hợp lệ (bắt đầu bằng số 0, gồm 9–11 số).');
      return;
    }
    if (customerAddress.trim().length < 6) {
      setFormError('Vui lòng nhập địa chỉ nhận hàng cụ thể.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onSubmitOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        note: note.trim(),
      });
      setConfirmedOrder(created);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setNote('');
      setShowAddMore(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gửi đơn hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setFormError('');
    setShowAddMore(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#142818]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Đặt hàng nhanh Hạt Lành Tràng Xá"
    >
      <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="hltx-sheet-up relative z-10 w-full max-w-2xl max-h-[90vh] sm:max-h-[92vh] bg-[#FFFDF7] rounded-t-3xl sm:rounded-3xl flex flex-col border-t sm:border border-[#2E7D32]/20 shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]">
        {/* Mobile Bottom-Sheet Drag Handle */}
        <div className="sm:hidden bg-[#F0FDF4] pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1.5 rounded-full bg-emerald-900/20" aria-hidden="true" />
        </div>

        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-[#F0FDF4] border-b border-emerald-200/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0 shadow-xs">
              {confirmedOrder ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <ShoppingBag className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#14532D] truncate">
                {confirmedOrder ? 'Phiếu Xác Nhận Đặt Hàng' : 'Đặt Hàng Nhanh — Hạt Lành Tràng Xá'}
              </h2>
              <p className="text-[11.5px] text-[#15803D] font-medium truncate">
                {confirmedOrder
                  ? `Mã đơn #${confirmedOrder.orderCode} đã đồng bộ tức thì`
                  : `Thanh toán khi nhận hàng (COD) · Hotline ${CONTACT_PHONE_DISPLAY}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-[#14532D] bg-white/80 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer shrink-0"
            aria-label="Đóng bảng đặt hàng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
          {confirmedOrder ? (
            <div className="py-1 space-y-5">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#E8F5E9] border border-[#2E7D32]/25 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-[#15803D]">
                    <CheckCircle2 className="w-6 h-6 shrink-0" />
                    <span className="font-bold text-base sm:text-lg">
                      Đặt hàng thành công!
                    </span>
                  </div>
                  <span className="font-mono text-xs sm:text-sm font-extrabold text-[#14532D] bg-white px-2.5 py-1 rounded-lg border border-emerald-300">
                    #{confirmedOrder.orderCode}
                  </span>
                </div>
                <p className="text-sm text-[#1C2A1E]/90 leading-relaxed">
                  Đơn hàng của bạn đã được gửi trực tiếp tới xưởng{' '}
                  <strong>Hạt Lành Tràng Xá</strong>. Đội ngũ sẽ liên hệ xác nhận và chuẩn bị mẻ
                  rang mới nhất giao tận tay bạn. Cần hỗ trợ nhanh vui lòng gọi{' '}
                  <a
                    href={`tel:${CONTACT_PHONE}`}
                    className="font-mono font-bold text-[#15803D] underline underline-offset-2"
                  >
                    {CONTACT_PHONE_DISPLAY}
                  </a>
                  .
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#526355]">Thời gian đặt</span>
                  <span className="font-mono text-xs sm:text-sm font-semibold text-[#14532D] text-right">
                    {formatDateTimeVN(confirmedOrder.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#526355]">Người nhận</span>
                  <span className="font-bold text-[#14532D] text-right">
                    {confirmedOrder.customerName}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#526355]">Số điện thoại</span>
                  <span className="font-mono font-bold tabular-nums text-[#14532D] text-right">
                    {confirmedOrder.customerPhone}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#526355] shrink-0">Địa chỉ nhận</span>
                  <span className="text-right text-[#1C2A1E]">
                    {confirmedOrder.customerAddress}
                  </span>
                </div>
                {confirmedOrder.note && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#526355] shrink-0">Ghi chú</span>
                    <span className="text-right italic text-[#526355]">
                      {confirmedOrder.note}
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                  Chi tiết sản phẩm đã đặt
                </p>
                {confirmedOrder.items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-[#1C2A1E]">
                      <strong className="font-semibold">{item.productName}</strong>{' '}
                      <span className="text-[#526355] font-mono">× {item.quantity}</span>
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#14532D] shrink-0">
                      {formatVND(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="pt-2.5 mt-2 border-t border-emerald-100 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between text-[#526355]">
                    <span>Phí giao hàng</span>
                    <span className="font-mono font-semibold text-[#15803D]">
                      {confirmedOrder.shippingFee === 0
                        ? 'Miễn phí'
                        : formatVND(confirmedOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-base font-extrabold text-[#15803D]">
                    <span>Tổng thanh toán (COD)</span>
                    <span className="font-mono tabular-nums">
                      {formatVND(confirmedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    if (onOpenOrderLookup) {
                      onOpenOrderLookup();
                    } else {
                      window.setTimeout(() => {
                        const el = document.getElementById('theo-doi-don-hang');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }, 80);
                    }
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition-colors cursor-pointer min-h-[48px]"
                >
                  🚚 Theo dõi quá trình giao hàng
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm transition-colors cursor-pointer min-h-[48px]"
                >
                  Tiếp tục xem gian hàng
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* SECTION A: SẢN PHẨM ĐANG CHỌN */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#15803D]">
                    1. Sản phẩm đặt mua ({totalUnits})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddMore((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#14532D] text-xs font-extrabold border border-emerald-300 transition-colors cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span>+ Thêm sản phẩm khác</span>
                    {showAddMore ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-center text-sm text-amber-900">
                    Chưa có sản phẩm nào được chọn. Chọn ngay sản phẩm bên dưới để đặt hàng nhé!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {items.map(({ product, quantity }) => (
                      <div
                        key={product.id}
                        className="p-3 sm:p-3.5 rounded-2xl bg-white border border-emerald-200/90 shadow-2xs flex gap-3 items-center"
                      >
                        <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden shrink-0 border border-emerald-200/70 bg-[#F7F4EA]">
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover object-center"
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="text-sm sm:text-[15px] font-bold text-[#14532D] leading-snug">
                                {product.name}
                              </h4>
                              <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-[#526355] mt-0.5">
                                <span className="inline-flex items-center gap-0.5 text-[#F2A31B]">
                                  <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                                  <strong className="font-bold tabular-nums text-[#B45309]">
                                    {formatProductRating(product.rating)}
                                  </strong>
                                </span>
                                <span className="text-stone-300" aria-hidden="true">•</span>
                                <span>
                                  Đã bán{' '}
                                  <strong className="font-mono font-bold text-[#1E3A24]">
                                    {getProductSoldCount(product).toLocaleString('vi-VN')}
                                  </strong>{' '}
                                  sản phẩm
                                </span>
                                <span className="text-stone-300" aria-hidden="true">•</span>
                                <span className="text-[#15803D] font-semibold">Truy xuất nguồn gốc QR</span>
                              </div>
                              <p className="text-xs text-[#526355] mt-0.5">
                                {product.packaging} · Đơn giá:{' '}
                                <span className="font-mono font-semibold text-[#15803D]">
                                  {formatVND(product.price)}
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id)}
                              className="p-1.5 rounded-lg text-[#526355] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                              aria-label={`Bỏ ${product.name}`}
                              title="Bỏ sản phẩm này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-0.5">
                            {(() => {
                              const liveProd = allProducts.find((p) => p.id === product.id) || product;
                              const maxStock = Math.max(0, Math.round(Number(liveProd.stock) || 0));
                              const atStockLimit = maxStock > 0 && quantity >= maxStock;
                              return (
                                <div className="flex items-center gap-2 flex-wrap">
                                  <div className="inline-flex items-center border border-emerald-300 rounded-xl bg-[#F8FAF4] overflow-hidden">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateQty(product.id, -1)}
                                      className="w-9 h-9 inline-flex items-center justify-center text-[#14532D] hover:bg-[#DCFCE7] transition-colors cursor-pointer"
                                      aria-label="Giảm số lượng"
                                    >
                                      <Minus className="w-4 h-4" />
                                    </button>
                                    <span className="w-10 text-center text-sm font-mono tabular-nums font-extrabold text-[#14532D] bg-white h-9 inline-flex items-center justify-center border-x border-emerald-200">
                                      {quantity}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={atStockLimit || maxStock <= 0}
                                      onClick={() => onUpdateQty(product.id, 1)}
                                      className="w-9 h-9 inline-flex items-center justify-center text-[#14532D] hover:bg-[#DCFCE7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                      aria-label="Tăng số lượng"
                                      title={atStockLimit ? `Tối đa ${maxStock} phần trong kho` : 'Tăng số lượng'}
                                    >
                                      <Plus className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <span className="text-[11px] font-medium text-[#526355]">
                                    {maxStock > 0 ? `Kho còn ${maxStock}` : 'Hết hàng'}
                                  </span>
                                </div>
                              );
                            })()}

                            <span className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-[#16A34A]">
                              {formatVND(product.price * quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* INLINE "+ THÊM SẢN PHẨM KHÁC" PICKER */}
                {showAddMore && (
                  <div className="p-3.5 rounded-2xl bg-[#F0FDF4] border border-dashed border-[#16A34A]/60 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#14532D]">
                        Chọn mua kèm đặc sản Hạt Lành Tràng Xá:
                      </p>
                      {items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAddMore(false)}
                          className="text-xs font-bold text-[#15803D] hover:underline cursor-pointer"
                        >
                          Thu gọn
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {suggestedOtherProducts.map((prod) => {
                        const inOrder = items.find((i) => i.product.id === prod.id);
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => onAddExtraProduct(prod)}
                            className="flex items-center gap-2.5 p-2 rounded-xl bg-white hover:bg-[#DCFCE7]/60 border border-emerald-200 hover:border-[#16A34A] text-left transition-colors cursor-pointer"
                          >
                            <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-[#F7F4EA] border border-emerald-100">
                              <SafeImage
                                src={prod.imageUrl}
                                alt={prod.name}
                                className="w-full h-full object-cover object-center"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-[#14532D] line-clamp-1">
                                {prod.name}
                              </p>
                              <p className="text-[11px] font-mono font-bold text-[#16A34A]">
                                {formatVND(prod.price)}
                                <span className="text-[#526355] font-sans font-normal">
                                  {' '}
                                  · {prod.packaging}
                                </span>
                              </p>
                            </div>
                            <span className="px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white text-[11px] font-extrabold shrink-0">
                              {inOrder ? `+1 (${inOrder.quantity})` : '+ Thêm'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SHIPPING & TOTAL SUMMARY */}
                {items.length > 0 && (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-emerald-200/90 space-y-2.5">
                    <div className="p-2.5 rounded-xl bg-[#E8F5E9]/80 border border-emerald-200 text-xs text-[#14532D] flex items-start gap-2">
                      <Truck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <div>
                        {remainingForFreeShip > 0 ? (
                          <span>
                            Mua thêm{' '}
                            <strong className="font-mono tabular-nums text-[#15803D]">
                              {formatVND(remainingForFreeShip)}
                            </strong>{' '}
                            để được <strong>miễn phí giao hàng toàn quốc</strong> (đơn từ{' '}
                            {formatVND(FREE_SHIPPING_THRESHOLD)}).
                          </span>
                        ) : (
                          <span className="font-bold text-[#15803D]">
                            Đơn hàng của bạn được MIỄN PHÍ giao hàng toàn quốc!
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-sm">
                      <div className="flex justify-between text-[#526355]">
                        <span>Tiền hàng ({totalUnits} sản phẩm)</span>
                        <span className="font-mono tabular-nums font-medium text-[#1C2A1E]">
                          {formatVND(subtotal)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#526355]">
                        <span>Phí giao hàng</span>
                        <span className="font-mono tabular-nums font-semibold text-[#15803D]">
                          {shippingFee === 0 ? 'Miễn phí (0đ)' : formatVND(shippingFee)}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline text-base sm:text-lg font-extrabold text-[#14532D] pt-2 border-t border-emerald-100">
                        <span>Tổng thanh toán (COD)</span>
                        <span className="font-mono tabular-nums text-[#16A34A]">
                          {formatVND(totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION B: THÔNG TIN NGƯỜI NHẬN */}
              <form
                onSubmit={handleSubmit}
                className="pt-4 border-t border-emerald-200/80 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#15803D]">
                    2. Thông tin người nhận hàng
                  </h3>
                  <a
                    href={`tel:${CONTACT_PHONE}`}
                    className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#15803D] hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Gọi nhanh: {CONTACT_PHONE}</span>
                  </a>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-semibold"
                  >
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quick-order-name"
                      className="block text-xs sm:text-sm font-bold text-[#14532D] mb-1.5"
                    >
                      Họ và tên người nhận <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="quick-order-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="VD: Nguyễn Thị Lan"
                      className="w-full px-3.5 py-3 text-base sm:text-sm bg-white border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#16A34A]/35 focus:border-[#16A34A] min-h-[46px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="quick-order-phone"
                      className="block text-xs sm:text-sm font-bold text-[#14532D] mb-1.5"
                    >
                      Số điện thoại <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="quick-order-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="VD: 0987 654 321"
                      className="w-full px-3.5 py-3 text-base sm:text-sm font-mono bg-white border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#16A34A]/35 focus:border-[#16A34A] min-h-[46px]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quick-order-address"
                    className="block text-xs sm:text-sm font-bold text-[#14532D] mb-1.5"
                  >
                    Địa chỉ nhận hàng <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="quick-order-address"
                    required
                    rows={2}
                    autoComplete="street-address"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Số nhà, thôn/xóm/đường, xã/phường, quận/huyện, tỉnh/thành phố"
                    className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#16A34A]/35 focus:border-[#16A34A] resize-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quick-order-note"
                    className="block text-xs sm:text-sm font-bold text-[#14532D] mb-1.5"
                  >
                    Ghi chú (nếu có)
                  </label>
                  <input
                    id="quick-order-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="VD: Giao giờ hành chính, lấy mẻ rang mới nhất..."
                    className="w-full px-3.5 py-3 text-base sm:text-sm bg-white border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#16A34A]/35 focus:border-[#16A34A] min-h-[46px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-55 text-white font-extrabold text-base transition-colors cursor-pointer min-h-[50px] shadow-md"
                >
                  {submitting
                    ? 'Đang gửi đơn hàng lên hệ thống...'
                    : `Xác nhận đặt hàng · ${formatVND(totalAmount)}`}
                </button>
                <p className="text-center text-[11.5px] text-[#526355]">
                  Kiểm tra tem QR Hạt Passport trước khi thanh toán · Không cần thanh toán trước.
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

