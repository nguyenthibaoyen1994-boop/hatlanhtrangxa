import React, { useState } from 'react';
import { Edit3, Eye, EyeOff, Lock, Plus, Shield, Trash2, Upload, X } from 'lucide-react';
import { CATEGORY_LABELS, PRODUCT_IMAGE_OPTIONS } from '../../data/seedData';
import { formatDateVN, formatVND } from '../../services/dataService';
import { ProjectFinanceSettings } from '../../services/financeSyncService';
import { Order, Product, ProductCategory } from '../../types';
import { compressImageForCloud } from '../../utils/imageCompression';
import { getProductSoldCount, normalizeProductRating } from '../../utils/productMetrics';
import { SafeImage } from '../common/SafeImage';
import { AdminInventoryStats } from './AdminInventoryStats';

interface ProductsTabProps {
  products: Product[];
  orders?: Order[];
  financeSettings?: ProjectFinanceSettings;
  onSaveFinanceSettings?: (settings: ProjectFinanceSettings) => Promise<void>;
  onSyncPricingTable?: () => Promise<void>;
  onCreateProduct: (payload: Omit<Product, 'id'>) => Promise<void>;
  onUpdateProduct: (id: string, patch: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
}

interface ProductFormState {
  sku: string;
  name: string;
  category: ProductCategory;
  packaging: string;
  ingredients: string;
  farmerHousehold: string;
  description: string;
  usageGuide: string;
  price: number;
  costPrice: number;
  stock: number;
  rating: number;
  soldCount: number;
  inStock: boolean;
  isActive: boolean;
  imageUrl: string;
  latestBatchCode: string;
  latestRoastDate: string;
}

const EMPTY_FORM: ProductFormState = {
  sku: '',
  name: '',
  category: 'muoi-vung',
  packaging: 'Hũ 500g',
  ingredients: '',
  farmerHousehold: 'Hộ sản xuất & vùng hạt sạch Tràng Xá',
  description: '',
  usageGuide: 'Bảo quản nơi khô ráo, đậy kín nắp sau khi sử dụng.',
  price: 95000,
  costPrice: 48000,
  stock: 20,
  rating: 5.0,
  soldCount: 0,
  inStock: true,
  isActive: true,
  imageUrl: PRODUCT_IMAGE_OPTIONS[0].url,
  latestBatchCode: 'TX-MV-MOI',
  latestRoastDate: new Date().toISOString().slice(0, 10),
};

export function ProductsTab({
  products,
  orders = [],
  financeSettings,
  onSaveFinanceSettings,
  onSyncPricingTable,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
}: ProductsTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);

  const openCreateModal = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const shortDate = todayIso.slice(8, 10) + todayIso.slice(5, 7) + todayIso.slice(2, 4);
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      sku: `HL-SP${Math.floor(10 + Math.random() * 89)}`,
      latestBatchCode: `TX-SP-${shortDate}`,
      latestRoastDate: todayIso,
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      packaging: product.packaging,
      ingredients: product.ingredients,
      farmerHousehold: product.farmerHousehold || 'Hộ sản xuất & vùng hạt sạch Tràng Xá',
      description: product.description,
      usageGuide: product.usageGuide,
      price: product.price,
      costPrice: product.costPrice,
      stock: product.stock,
      rating: normalizeProductRating(product.rating),
      soldCount: getProductSoldCount(product),
      inStock: product.inStock,
      isActive: product.isActive !== false,
      imageUrl: product.imageUrl,
      latestBatchCode: product.latestBatchCode,
      latestRoastDate: product.latestRoastDate,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const cleanRating = normalizeProductRating(form.rating);
    const cleanSoldCount = Math.max(0, Math.round(Number(form.soldCount) || 0));

    if (editingId) {
      await onUpdateProduct(editingId, {
        ...form,
        rating: cleanRating,
        soldCount: cleanSoldCount,
        sold_count: cleanSoldCount,
        name: form.name.trim(),
        packaging: form.packaging.trim(),
        ingredients: form.ingredients.trim(),
        farmerHousehold: form.farmerHousehold.trim() || 'Hộ sản xuất & vùng hạt sạch Tràng Xá',
        description: form.description.trim(),
      });
    } else {
      await onCreateProduct({
        ...form,
        rating: cleanRating,
        soldCount: cleanSoldCount,
        sold_count: cleanSoldCount,
        name: form.name.trim(),
        packaging: form.packaging.trim(),
        ingredients: form.ingredients.trim(),
        farmerHousehold: form.farmerHousehold.trim() || 'Hộ sản xuất & vùng hạt sạch Tràng Xá',
        description: form.description.trim(),
        recipe: [
          { materialId: 'nl-1', amountPerUnit: 0.15 },
          { materialId: 'nl-2', amountPerUnit: 0.06 },
          { materialId: 'nl-7', amountPerUnit: 1 },
        ],
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#1C2A1E] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#2E7D32] shrink-0" />
            <span>Bảng Tên & Giá Sản Phẩm (Bảo Lưu Vĩnh Viễn Do Admin Đặt)</span>
          </h2>
          <p className="text-xs text-[#526355] mt-0.5">
            Chỉ quản trị viên mới được đặt hoặc sửa tên sản phẩm và giá tiền; sau khi lưu sẽ được bảo lưu không tự động thay đổi.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm sản phẩm & Đặt giá</span>
        </button>
      </div>

      {/* KHỐI THỐNG KÊ TỰ ĐỘNG NẰM NGAY TRONG TAB SẢN PHẨM */}
      <AdminInventoryStats
        products={products}
        orders={orders}
        financeSettings={financeSettings}
        onSaveFinanceSettings={onSaveFinanceSettings}
        onQuickSaveProduct={(productId, patch) => onUpdateProduct(productId, patch)}
        onSyncPricingTable={onSyncPricingTable}
      />

      {/* 1. GIAO DIỆN BẢNG TRÊN MÁY TÍNH */}
      <div className="hidden md:block bg-white rounded-2xl border border-[#2E7D32]/15 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#2E7D32]/10 bg-[#FFFDF7] text-xs text-[#526355]">
                <th className="py-3 px-4 font-semibold">Sản phẩm</th>
                <th className="py-3 px-4 font-semibold">Quy cách & Mẻ QR</th>
                <th className="py-3 px-4 font-semibold text-right">Giá bán / Giá vốn</th>
                <th className="py-3 px-4 font-semibold text-right">Tồn kho</th>
                <th className="py-3 px-4 font-semibold">Hiển thị & Trạng thái</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E7D32]/10">
              {products.map((product) => {
                const profitUnit = product.price - product.costPrice;
                const available = product.inStock && product.stock > 0;
                const isVisible = product.isActive !== false;
                const isConfirmingDelete = confirmDeleteId === product.id;

                return (
                  <tr
                    key={product.id}
                    className={`transition-colors ${
                      !isVisible ? 'bg-[#F7F4EA]/70 opacity-75' : 'hover:bg-[#FFFDF7]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-[#2E7D32]/12 bg-[#F7F4EA]">
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1C2A1E]">{product.name}</p>
                          <p className="text-xs text-[#526355] flex flex-wrap items-center gap-x-1.5">
                            <span>
                              {CATEGORY_LABELS[product.category]} · {product.sku}
                            </span>
                            {product.priceSetByAdmin && (
                              <span className="inline-flex items-center gap-1 text-[#2E7D32] font-semibold">
                                · <Lock className="w-3 h-3" /> Đã bảo lưu tên & giá
                              </span>
                            )}
                            {!isVisible && (
                              <span className="text-[#B45309] font-semibold"> · Đang ẩn khỏi khách</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526355]">
                      <p className="text-[#1C2A1E] font-medium">{product.packaging}</p>
                      <p className="font-mono mt-0.5">
                        {product.latestBatchCode} ({formatDateVN(product.latestRoastDate)})
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <p className="font-mono tabular-nums font-bold text-[#2E7D32]">
                        {formatVND(product.price)}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[#526355]">
                        Vốn {formatVND(product.costPrice)} · Lãi {formatVND(profitUnit)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#1C2A1E] whitespace-nowrap">
                      {product.stock}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProduct(product.id, { inStock: !product.inStock })
                          }
                          className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                            available
                              ? 'bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/25 hover:bg-[#2E7D32] hover:text-white'
                              : 'bg-amber-50 text-[#B45309] border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {product.inStock
                            ? product.stock > 0
                              ? 'Còn hàng'
                              : 'Hết tồn'
                            : 'Tạm hết'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProduct(product.id, { isActive: !isVisible })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#2E7D32]/20 bg-white text-xs font-medium text-[#526355] hover:text-[#1C2A1E] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
                          title={isVisible ? 'Ẩn khỏi gian hàng khách' : 'Hiện lại trên gian hàng khách'}
                        >
                          {isVisible ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Ẩn SP</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-[#2E7D32]" />
                              <span className="text-[#2E7D32] font-semibold">Hiện SP</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteProduct(product.id);
                            }}
                            className="px-2.5 py-1.5 rounded-md bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                          >
                            Xác nhận xóa
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-md border border-[#2E7D32]/20 text-xs text-[#526355] cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#2E7D32]/20 text-xs font-semibold text-[#1C2A1E] hover:bg-[#E8F5E9] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Sửa tên & giá</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            className="p-1.5 text-[#526355] hover:text-red-600 cursor-pointer"
                            title="Xóa sản phẩm"
                            aria-label={`Xóa ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. GIAO DIỆN THẺ ĐẦY ĐỦ THÔNG TIN KHI ADMIN DÙNG ĐIỆN THOẠI */}
      <div className="block md:hidden space-y-4">
        {products.map((product) => {
          const profitUnit = product.price - product.costPrice;
          const available = product.inStock && product.stock > 0;
          const isVisible = product.isActive !== false;
          const isConfirmingDelete = confirmDeleteId === product.id;

          return (
            <div
              key={product.id}
              className={`rounded-2xl p-4 border shadow-sm space-y-3 transition-colors ${
                !isVisible
                  ? 'bg-[#F7F4EA]/90 border-amber-300/80 opacity-85'
                  : 'bg-white border-stone-200'
              }`}
            >
              {/* Hàng 1: Ảnh + Tên + Mã + Bảo lưu */}
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-xl overflow-hidden border border-stone-200 bg-[#F7F4EA] shrink-0">
                  <SafeImage
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-stone-900 text-base leading-snug break-words">
                    {product.name}
                  </h4>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {CATEGORY_LABELS[product.category]} · {product.sku}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                    {product.priceSetByAdmin && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Đã bảo lưu tên & giá</span>
                      </span>
                    )}
                    {!isVisible && (
                      <span className="text-xs font-semibold text-amber-700">
                        · Đang ẩn khỏi khách
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Hàng 2: Quy cách, Mẻ QR & Tồn kho */}
              <div className="grid grid-cols-2 gap-2 bg-stone-50 p-3 rounded-xl text-xs">
                <div className="min-w-0">
                  <span className="text-stone-400 block">Quy cách & Mẻ QR</span>
                  <span className="font-semibold text-stone-800 block mt-0.5 break-words">
                    {product.packaging}
                  </span>
                  <span className="font-mono text-stone-600 block mt-0.5 break-all">
                    {product.latestBatchCode} ({formatDateVN(product.latestRoastDate)})
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-stone-400 block">Tồn kho</span>
                  <span className="font-mono tabular-nums font-bold text-lg text-stone-900 block mt-0.5">
                    {product.stock}
                  </span>
                </div>
              </div>

              {/* Hàng 3: Giá bán / Giá vốn / Lãi */}
              <div className="flex items-center justify-between border-t border-b border-stone-100 py-2.5 text-xs">
                <div>
                  <span className="text-stone-500 block">Giá bán lẻ</span>
                  <span className="font-mono tabular-nums font-bold text-base text-emerald-700">
                    {formatVND(product.price)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-stone-600 font-mono tabular-nums block">
                    Vốn: <strong>{formatVND(product.costPrice)}</strong>
                  </span>
                  <span className="text-amber-700 font-mono tabular-nums font-medium block mt-0.5">
                    Lãi: {formatVND(profitUnit)}
                  </span>
                </div>
              </div>

              {/* Hàng 4: Đầy đủ các nút Trạng thái & Thao tác */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProduct(product.id, { inStock: !product.inStock })
                    }
                    className={`px-3 py-1.5 rounded-lg font-semibold text-xs border transition-colors cursor-pointer min-h-[34px] ${
                      available
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {product.inStock
                      ? product.stock > 0
                        ? 'Còn hàng'
                        : 'Hết tồn'
                      : 'Tạm hết'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProduct(product.id, { isActive: !isVisible })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 font-medium text-xs border border-stone-200 hover:bg-stone-200/70 transition-colors cursor-pointer min-h-[34px]"
                  >
                    {isVisible ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Ẩn SP</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-700" />
                        <span className="text-emerald-700 font-semibold">Hiện SP</span>
                      </>
                    )}
                  </button>
                </div>

                {isConfirmingDelete ? (
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(null);
                        onDeleteProduct(product.id);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer min-h-[34px]"
                    >
                      Xác nhận xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs text-stone-600 cursor-pointer min-h-[34px]"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-stone-800 font-semibold text-xs border border-stone-300 shadow-xs hover:bg-emerald-50 cursor-pointer min-h-[34px]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa tên & giá</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(product.id)}
                      className="inline-flex items-center justify-center p-2 rounded-lg text-red-500 hover:bg-red-50 border border-stone-200 cursor-pointer min-h-[34px] min-w-[34px]"
                      title="Xóa sản phẩm"
                      aria-label={`Xóa ${product.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A1E]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
        >
          <div className="absolute inset-0" onClick={() => setModalOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-xl bg-[#FFFDF7] rounded-xl border border-[#2E7D32]/20 shadow-2xl max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[#2E7D32]/12 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1C2A1E]">
                {editingId
                  ? 'Sửa tên & giá bán (Bảo lưu vĩnh viễn)'
                  : 'Thêm sản phẩm & đặt giá (Bảo lưu)'}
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

            <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-8">
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Tên sản phẩm (Chỉ Admin được sửa & bảo lưu) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ví dụ: Muối Vừng Hạt Điều Tràng Xá (Hũ 300g)"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Mã SKU
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Nhóm sản phẩm
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductCategory })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg"
                  >
                    <option value="muoi-vung">Muối vừng</option>
                    <option value="keo-lac">Kẹo lạc</option>
                    <option value="bot-ngu-coc">Ngũ cốc</option>
                    <option value="sua-hat">Sữa hạt</option>
                    <option value="combo">Combo quà</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Quy cách hũ / túi *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.packaging}
                    onChange={(e) => setForm({ ...form, packaging: e.target.value })}
                    placeholder="Hũ 300g / Túi 300g"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-3.5 rounded-lg bg-[#E8F5E9]/45 border border-[#2E7D32]/15">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Giá bán (VND) *
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-3 py-2 text-sm font-mono font-bold text-[#2E7D32] bg-white border border-[#2E7D32]/25 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Giá vốn (VND)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={form.costPrice}
                    onChange={(e) =>
                      setForm({ ...form, costPrice: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Tồn thành phẩm
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 rounded-lg bg-amber-50/70 border border-amber-200/80">
                <div>
                  <label className="block text-xs font-semibold text-amber-950 mb-1">
                    Số sao đánh giá (1.0 – 5.0)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    step={0.1}
                    value={form.rating}
                    onChange={(e) =>
                      setForm({ ...form, rating: Number(e.target.value) || 5 })
                    }
                    className="w-full px-3 py-2 text-sm font-mono font-bold text-amber-700 bg-white border border-amber-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-amber-950 mb-1">
                    Số lượng đã bán (thực tế / hội chợ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={form.soldCount}
                    onChange={(e) =>
                      setForm({ ...form, soldCount: Math.max(0, Math.round(Number(e.target.value) || 0)) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono font-bold text-[#14532D] bg-white border border-amber-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Mã mẻ rang QR
                  </label>
                  <input
                    type="text"
                    value={form.latestBatchCode}
                    onChange={(e) => setForm({ ...form, latestBatchCode: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Ngày rang mới nhất
                  </label>
                  <input
                    type="date"
                    value={form.latestRoastDate}
                    onChange={(e) => setForm({ ...form, latestRoastDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Thành phần nguyên liệu *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.ingredients}
                  onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
                  placeholder="Lạc đỏ Tràng Xá, vừng vàng quê, muối hầm thảo dược..."
                  className="w-full px-3 py-2 text-xs bg-white border border-[#2E7D32]/20 rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Hộ nông dân / Vùng nguyên liệu (Hạt Passport QR)
                </label>
                <input
                  type="text"
                  value={form.farmerHousehold}
                  onChange={(e) => setForm({ ...form, farmerHousehold: e.target.value })}
                  placeholder="Hộ trồng lạc & vừng sạch xóm Đông Bo – Tràng Xá"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#2E7D32]/20 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Mô tả sản phẩm
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Mô tả hương vị, quy trình rang thủ công..."
                  className="w-full px-3 py-2 text-xs bg-white border border-[#2E7D32]/20 rounded-lg resize-none"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-[#1C2A1E]">
                    Hình ảnh sản phẩm (tải ảnh thật từ máy hoặc chọn ảnh mẫu)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F5E9] hover:bg-[#DCFCE7] text-[#14532D] border border-emerald-300 text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span>Tải ảnh từ máy (tự nén 800px)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const compressed = await compressImageForCloud(file, 800, 0.75);
                          setForm((prev) => ({ ...prev, imageUrl: compressed }));
                        } catch {
                          // ignore invalid file
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                </div>

                {form.imageUrl && (
                  <div className="flex items-center gap-3 p-2 rounded-lg bg-[#FFFDF7] border border-[#2E7D32]/15">
                    <div className="w-16 h-12 rounded overflow-hidden bg-[#F7F4EA] shrink-0">
                      <SafeImage
                        src={form.imageUrl}
                        alt={form.name || 'Xem trước ảnh sản phẩm'}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <p className="text-[11px] text-[#526355]">
                      Ảnh hiện tại sẽ được tự động lưu vĩnh viễn lên đám mây Supabase khi bạn bấm Lưu.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRODUCT_IMAGE_OPTIONS.map((opt) => {
                    const selected = form.imageUrl === opt.url;
                    return (
                      <button
                        key={opt.url}
                        type="button"
                        onClick={() => setForm({ ...form, imageUrl: opt.url })}
                        className={`p-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#2E7D32] bg-[#E8F5E9]/60'
                            : 'border-[#2E7D32]/15 bg-white hover:border-[#2E7D32]/40'
                        }`}
                      >
                        <div className="aspect-[4/3] rounded overflow-hidden bg-[#F7F4EA] mb-1">
                          <SafeImage
                            src={opt.url}
                            alt={opt.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="text-[11px] font-medium text-[#1C2A1E] truncate">
                          {opt.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#2E7D32]/12">
                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C2A1E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="rounded border-[#2E7D32]/30 text-[#2E7D32]"
                    />
                    Hiển thị cho khách
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C2A1E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.inStock}
                      onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                      className="rounded border-[#2E7D32]/30 text-[#2E7D32]"
                    />
                    Còn hàng
                  </label>
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-[#2E7D32]/20 text-xs font-semibold text-[#526355] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] text-white text-xs font-semibold cursor-pointer"
                  >
                    {editingId
                      ? 'Lưu & Bảo lưu tên, giá vĩnh viễn'
                      : 'Đăng bán & Bảo lưu giá'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
