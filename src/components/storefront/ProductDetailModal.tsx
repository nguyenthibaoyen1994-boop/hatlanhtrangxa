import { useEffect, useState } from 'react';
import { Check, Minus, Plus, QrCode, ShoppingBag, Star, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../../data/seedData';
import { formatVND } from '../../services/dataService';
import { Product } from '../../types';
import { formatProductRating, getProductSoldCount } from '../../utils/productMetrics';
import { SafeImage } from '../common/SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number, openCartAfter?: boolean) => void;
  onInspectBatch: (batchCode: string) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onInspectBatch,
}: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [product?.id]);

  if (!product) return null;

  const isAvailable = product.inStock && product.stock > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A1E]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-3xl bg-[#FFFDF7] rounded-xl border border-[#2E7D32]/15 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#FFFDF7]/90 text-[#1C2A1E] hover:bg-[#E8F5E9] transition-colors cursor-pointer"
          aria-label="Đóng chi tiết sản phẩm"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Left Product Image */}
          <div className="md:col-span-6 bg-[#F7F4EA] aspect-[4/3] md:aspect-auto">
            <SafeImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="md:col-span-6 p-6 flex flex-col justify-between gap-5">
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
                  <span className="text-[#526355]">{product.ingredients}</span>
                </div>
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
      </div>
    </div>
  );
}
