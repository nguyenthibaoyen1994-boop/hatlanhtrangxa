import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  MessageSquarePlus,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../../data/seedData';
import { formatVND } from '../../services/dataService';
import { Product } from '../../types';
import { getProductSoldCount, getProductUnitLabel } from '../../utils/productMetrics';
import {
  cleanNutMilkText,
  isKeoLacTarget,
  isMuoiVungTarget,
  isSuaHatTarget,
  KEO_LAC_HSD_TEXT,
  KEO_LAC_INGREDIENTS_TEXT,
  KEO_LAC_MFG_VN,
  MUOI_VUNG_HSD_TEXT,
  MUOI_VUNG_INGREDIENTS_TEXT,
  MUOI_VUNG_MFG_VN,
  SUA_HAT_HSD_TEXT,
} from '../../utils/nutMilkHelpers';
import {
  computeProductReviewSummary,
  findVerifiedOrderForProduct,
  formatReviewDate,
  getProductReviewsDetail,
  ProductReview,
} from '../../utils/productReviewsEngine';
import { SafeImage } from '../common/SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number, openCartAfter?: boolean) => void;
  onInspectBatch: (batchCode: string) => void;
  reviews?: ProductReview[];
  orders?: Array<Record<string, unknown>>;
  isAdmin?: boolean;
  onSubmitReview?: (review: ProductReview) => Promise<{ ok: boolean; error?: string }>;
  onDeleteReview?: (reviewId: string) => Promise<void>;
  initialOpenReviewForm?: boolean;
  initialReviewLookup?: string;
}

const STAR_LABELS: Record<number, string> = {
  1: 'Chưa hài lòng',
  2: 'Cần cải thiện',
  3: 'Bình thường',
  4: 'Rất ngon',
  5: 'Tuyệt vời!',
};

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onInspectBatch,
  reviews = [],
  orders = [],
  isAdmin = false,
  onSubmitReview,
  onDeleteReview,
  initialOpenReviewForm = false,
  initialReviewLookup = '',
}: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [lookupInput, setLookupInput] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualQty, setManualQty] = useState(1);
  const [commentInput, setCommentInput] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setQty(1);
    setShowReviewForm(Boolean(initialOpenReviewForm));
    setRatingInput(5);
    setCommentInput('');
    setReviewError('');
    setReviewSuccess('');
    setManualName('');
    setManualQty(1);
    if (initialReviewLookup && initialReviewLookup.trim()) {
      setLookupInput(initialReviewLookup.trim());
    } else if (typeof window !== 'undefined') {
      try {
        const savedPhone =
          window.localStorage.getItem('hatlanh_customer_phone') ||
          window.localStorage.getItem('hlt_customer_phone') ||
          '';
        setLookupInput(savedPhone);
      } catch {
        setLookupInput('');
      }
    }
  }, [product?.id, initialOpenReviewForm, initialReviewLookup]);

  const summary = useMemo(() => {
    if (!product) {
      return computeProductReviewSummary([], '', 5.0);
    }
    return computeProductReviewSummary(reviews, product.id, product.rating);
  }, [reviews, product]);

  const detailReviews = useMemo(() => {
    if (!product) return [];
    return getProductReviewsDetail(reviews, product.id);
  }, [reviews, product]);

  const verifiedMatch = useMemo(() => {
    if (!product || !lookupInput.trim()) return null;
    return findVerifiedOrderForProduct(orders, product.id, product.name, lookupInput);
  }, [orders, product, lookupInput]);

  if (!product) return null;

  const isAvailable = product.inStock && product.stock > 0;
  const unitLabel = getProductUnitLabel(product.packaging);

  const handleReviewFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onSubmitReview) return;
    setReviewError('');
    setReviewSuccess('');

    const cleanComment = commentInput.trim();
    if (cleanComment.length < 4) {
      setReviewError('Vui lòng nhập nhận xét tối thiểu 4 ký tự để chia sẻ trải nghiệm của bạn.');
      return;
    }

    let customerName = '';
    let purchasedQuantity = 1;
    let orderId: string | undefined;
    let orderCode: string | undefined;
    let customerPhone: string | undefined;

    if (verifiedMatch) {
      customerName = verifiedMatch.customerName;
      purchasedQuantity = verifiedMatch.purchasedQuantity;
      orderId = verifiedMatch.orderId || undefined;
      orderCode = verifiedMatch.orderCode || undefined;
      customerPhone = verifiedMatch.customerPhone || undefined;

      // Kiểm tra xem đơn này đã gửi đánh giá cho sản phẩm này chưa
      const alreadyReviewed = detailReviews.some(
        (r) => orderId && r.orderId && r.orderId === orderId
      );
      if (alreadyReviewed) {
        setReviewError(`Đơn hàng #${orderCode} đã gửi đánh giá cho sản phẩm này rồi.`);
        return;
      }
    } else if (isAdmin) {
      customerName = manualName.trim();
      purchasedQuantity = Math.max(1, Math.round(Number(manualQty) || 1));
      if (!customerName) {
        setReviewError('Admin vui lòng nhập tên khách hàng mua trực tiếp hoặc nhập SĐT/mã đơn để khớp tự động.');
        return;
      }
    } else {
      setReviewError(
        'Chưa tìm thấy đơn hàng đã mua sản phẩm này theo SĐT / Mã đơn vừa nhập. Vui lòng kiểm tra lại SĐT đặt hàng.'
      );
      return;
    }

    setSubmittingReview(true);
    try {
      const newReview: ProductReview = {
        id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId: product.id,
        orderId,
        orderCode,
        customerName,
        customerPhone,
        purchasedQuantity,
        rating: ratingInput,
        comment: cleanComment,
        createdAt: new Date().toISOString(),
        verifiedPurchase: true,
      };
      const result = await onSubmitReview(newReview);
      if (!result.ok) {
        setReviewError(result.error || 'Không thể gửi đánh giá lúc này. Vui lòng thử lại.');
        return;
      }
      setCommentInput('');
      setManualName('');
      setManualQty(1);
      setRatingInput(5);
      setShowReviewForm(false);
      setReviewSuccess('Cảm ơn bạn đã gửi đánh giá! Điểm sao sản phẩm đã được cập nhật.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C2A1E]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-3xl bg-[#FFFDF7] rounded-2xl border border-[#2E7D32]/15 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#FFFDF7]/95 text-[#1C2A1E] hover:bg-[#E8F5E9] shadow-sm transition-colors cursor-pointer"
          aria-label="Đóng chi tiết sản phẩm"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left Product Image */}
            <div className="md:col-span-6 bg-[#F7F4EA] aspect-[4/3] md:aspect-auto">
              <SafeImage
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover object-center"
              />
            </div>

            {/* Right Contiguous Purchase Module */}
            <div className="md:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#526355]">
                  <span>{CATEGORY_LABELS[product.category] || product.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{product.packaging}</span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-bold text-[#1C2A1E] leading-tight">
                    {product.name}
                  </h2>
                  <div className="flex items-center flex-wrap gap-x-1.5 gap-y-1 text-xs font-medium text-[#526355]">
                    <span className="inline-flex items-center gap-0.5 text-[#F2A31B]">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                      <strong className="font-bold tabular-nums text-[#B45309]">
                        {summary.averageRating.toFixed(1)}
                      </strong>
                      {summary.hasReviews && (
                        <span className="text-[#526355] font-normal ml-0.5">
                          ({summary.totalReviews} đánh giá)
                        </span>
                      )}
                    </span>
                    <span className="text-stone-300" aria-hidden="true">•</span>
                    <span>
                      Đã bán{' '}
                      <strong className="font-mono font-bold text-[#1E3A24]">
                        {getProductSoldCount(product).toLocaleString('vi-VN')}
                      </strong>{' '}
                      {unitLabel}
                    </span>
                    <span className="text-stone-300" aria-hidden="true">•</span>
                    <span className="text-[#15803D] font-semibold">Truy xuất nguồn gốc QR</span>
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono tabular-nums text-xl font-bold text-[#2E7D32]">
                      {formatVND(product.price)}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        isAvailable ? 'text-[#2E7D32]' : 'text-[#B45309]'
                      }`}
                    >
                      {isAvailable ? `Còn ${product.stock} sản phẩm` : 'Tạm hết — đang rang mẻ mới'}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#1C2A1E]/85 leading-relaxed">{product.description}</p>

                <div className="space-y-2.5 pt-3 border-t border-[#2E7D32]/12 text-xs leading-relaxed">
                  <div>
                    <span className="font-semibold text-[#1C2A1E]">Thành phần: </span>
                    <span className="text-[#526355]">
                      {isMuoiVungTarget(product)
                        ? MUOI_VUNG_INGREDIENTS_TEXT
                        : isKeoLacTarget(product)
                          ? KEO_LAC_INGREDIENTS_TEXT
                          : isSuaHatTarget(product)
                            ? cleanNutMilkText(product.ingredients)
                            : product.ingredients}
                    </span>
                  </div>
                  {isSuaHatTarget(product) && (
                    <div>
                      <span className="font-semibold text-[#1C2A1E]">Hạn sử dụng: </span>
                      <span className="font-semibold text-rose-700">{SUA_HAT_HSD_TEXT}</span>
                    </div>
                  )}
                  {isKeoLacTarget(product) && (
                    <div>
                      <span className="font-semibold text-[#1C2A1E]">NSX &amp; Hạn sử dụng: </span>
                      <span className="font-semibold text-[#2E7D32]">
                        NSX {KEO_LAC_MFG_VN} · HSD: {KEO_LAC_HSD_TEXT}
                      </span>
                    </div>
                  )}
                  {isMuoiVungTarget(product) && (
                    <div>
                      <span className="font-semibold text-[#1C2A1E]">NSX &amp; Hạn sử dụng: </span>
                      <span className="font-semibold text-[#2E7D32]">
                        NSX {MUOI_VUNG_MFG_VN} · HSD: {MUOI_VUNG_HSD_TEXT}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="font-semibold text-[#1C2A1E]">Cách dùng & Bảo quản: </span>
                    <span className="text-[#526355]">{product.usageGuide}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#2E7D32]">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Cam kết 3 KHÔNG: Không chất bảo quản · Không phẩm màu · Không hương liệu</span>
                  </div>
                </div>

                {product.latestBatchCode && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspectBatch(product.latestBatchCode);
                    }}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#D97706] hover:text-[#B45309] underline underline-offset-4 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Truy xuất mẻ rang mới nhất: {product.latestBatchCode}</span>
                  </button>
                )}
              </div>

              <div className="pt-4 border-t border-[#2E7D32]/12 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-[#2E7D32]/20 rounded-lg bg-white">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 inline-flex items-center justify-center text-[#1C2A1E] hover:bg-[#E8F5E9] cursor-pointer"
                      aria-label="Giảm số lượng"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center font-mono tabular-nums text-sm font-semibold">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                      className="w-10 h-10 inline-flex items-center justify-center text-[#1C2A1E] hover:bg-[#E8F5E9] cursor-pointer"
                      aria-label="Tăng số lượng"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => {
                      onAddToCart(product, qty, true);
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:bg-[#526355]/30 text-white text-sm font-bold transition-colors cursor-pointer min-h-[44px]"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isAvailable ? 'Đặt mua ngay' : 'Tạm hết hàng'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* =====================================================================
              ĐÁNH GIÁ & GÓP Ý TỪ KHÁCH HÀNG ĐÃ MUA (TRUY VẤN 1 & TRUY VẤN 2)
             ===================================================================== */}
          <div className="border-t border-[#2E7D32]/15 bg-[#FAF8F2] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#14532D]">
                  Đánh giá & Góp ý từ khách hàng
                </h3>
                <p className="text-xs text-[#526355]">
                  Hiển thị điểm sao trung bình và nhận xét xác thực từ đơn hàng đã mua
                </p>
              </div>
              {onSubmitReview && (
                <button
                  type="button"
                  onClick={() => {
                    setShowReviewForm((prev) => !prev);
                    setReviewError('');
                    setReviewSuccess('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] text-[#FEF08A] text-xs font-bold transition-colors cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>{showReviewForm ? 'Ẩn biểu mẫu' : 'Viết đánh giá'}</span>
                </button>
              )}
            </div>

            {/* Khối tổng quan điểm sao trung bình (COUNT + ROUND(AVG(rating), 1)) */}
            <div className="bg-white rounded-2xl border border-emerald-900/10 p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 flex flex-col items-center justify-center text-center sm:border-r sm:border-emerald-900/10 sm:pr-4">
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-extrabold text-[#B45309] tabular-nums">
                    {summary.averageRating.toFixed(1)}
                  </span>
                  <span className="text-xs font-semibold text-[#526355]">/ 5.0</span>
                </div>
                <div className="flex items-center gap-0.5 my-1" aria-label={`${summary.averageRating.toFixed(1)} trên 5 sao`}>
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <Star
                      key={starVal}
                      className={`w-4 h-4 ${
                        starVal <= Math.round(summary.averageRating)
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-stone-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#14532D]">
                  {summary.totalReviews > 0
                    ? `${summary.totalReviews} lượt đánh giá`
                    : 'Chưa có góp ý chi tiết'}
                </span>
              </div>

              <div className="sm:col-span-8 space-y-1.5">
                {([5, 4, 3, 2, 1] as const).map((star) => {
                  const count = summary.breakdown[star] || 0;
                  const pct = summary.totalReviews > 0 ? Math.round((count / summary.totalReviews) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-8 font-mono font-semibold text-[#526355] inline-flex items-center gap-0.5 shrink-0">
                        {star}
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-[11px] text-[#526355] tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {reviewSuccess && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{reviewSuccess}</span>
              </div>
            )}

            {/* Biểu mẫu gửi đánh giá xác thực đã mua hàng */}
            {showReviewForm && onSubmitReview && (
              <form
                onSubmit={handleReviewFormSubmit}
                className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-3.5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#14532D]">Chọn mức độ hài lòng:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRatingInput(s)}
                        className="p-1 cursor-pointer transition-transform hover:scale-110"
                        aria-label={`Chọn ${s} sao`}
                      >
                        <Star
                          className={`w-6 h-6 ${
                            s <= ratingInput
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-1.5 text-xs font-bold text-[#B45309]">
                      {ratingInput}/5 · {STAR_LABELS[ratingInput]}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1C2A1E]">
                    Xác thực đơn đã mua (Nhập SĐT đặt hàng hoặc Mã đơn hàng)
                  </label>
                  <input
                    type="text"
                    value={lookupInput}
                    onChange={(e) => {
                      setLookupInput(e.target.value);
                      setReviewError('');
                    }}
                    placeholder="Ví dụ: 0912345678 hoặc DH-2026-1234"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#16A34A]"
                  />
                  {verifiedMatch ? (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex flex-wrap items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        Đã xác thực đơn <strong>#{verifiedMatch.orderCode}</strong> · Khách:{' '}
                        <strong>{verifiedMatch.customerName}</strong> · Đã mua{' '}
                        <strong>
                          {verifiedMatch.purchasedQuantity} {unitLabel}
                        </strong>
                      </span>
                    </div>
                  ) : lookupInput.trim().length >= 4 && !isAdmin ? (
                    <p className="text-[11px] text-amber-700">
                      Chưa khớp đơn hàng nào mua "{product.name}" với thông tin này.
                    </p>
                  ) : null}
                </div>

                {isAdmin && !verifiedMatch && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-amber-900 mb-1">
                        Admin ghi nhận khách mua trực tiếp (Họ tên)
                      </label>
                      <input
                        type="text"
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                        placeholder="Tên khách hàng đã mua..."
                        className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-amber-900 mb-1">
                        Số lượng đã mua
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={manualQty}
                        onChange={(e) => setManualQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs font-mono"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Góp ý & Cảm nhận về hương vị sản phẩm
                  </label>
                  <textarea
                    rows={3}
                    value={commentInput}
                    onChange={(e) => {
                      setCommentInput(e.target.value);
                      setReviewError('');
                    }}
                    placeholder="Chia sẻ cảm nhận về độ giòn, mùi thơm, đóng gói của Hạt Lành Tràng Xá..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#16A34A]"
                  />
                </div>

                {reviewError && (
                  <p className="text-xs font-semibold text-rose-600">{reviewError}</p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-[#526355] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá xác thực'}
                  </button>
                </div>
              </form>
            )}

            {/* Danh sách góp ý chi tiết sắp xếp mới nhất trước (ORDER BY created_at DESC) */}
            {detailReviews.length === 0 ? (
              <div className="bg-white/80 rounded-2xl border border-dashed border-emerald-900/15 p-5 text-center space-y-1">
                <p className="text-sm font-semibold text-[#14532D]">
                  Chưa có nhận xét chi tiết cho sản phẩm này
                </p>
                <p className="text-xs text-[#526355]">
                  Khách hàng đã đặt mua sản phẩm có thể bấm &ldquo;Viết đánh giá&rdquo; bằng SĐT hoặc mã đơn để chia sẻ cảm nhận thực tế.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {detailReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="bg-white rounded-2xl border border-emerald-900/10 p-3.5 sm:p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#DCFCE7] text-[#14532D] font-bold text-xs flex items-center justify-center shrink-0">
                          {(rev.customerName || 'K').trim().charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-[#1C2A1E] truncate">
                              {rev.customerName}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#15803D]">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>
                                Đã mua {rev.purchasedQuantity} {unitLabel}
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    s <= rev.rating
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-stone-300'
                                  }`}
                                />
                              ))}
                            </span>
                            <span className="text-[11px] text-[#526355]">
                              {formatReviewDate(rev.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isAdmin && onDeleteReview && (
                        <button
                          type="button"
                          onClick={() => onDeleteReview(rev.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          title="Xóa đánh giá này"
                          aria-label="Xóa đánh giá"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {rev.comment && (
                      <p className="text-sm text-[#1C2A1E]/90 leading-relaxed pl-0 sm:pl-10">
                        {rev.comment}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
