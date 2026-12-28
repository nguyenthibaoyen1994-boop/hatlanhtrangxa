import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Flame,
  Minus,
  PackagePlus,
  Plus,
  QrCode,
  X,
} from 'lucide-react';
import { SCHOOL_ORIGIN } from '../../data/seedData';
import { formatDateVN, formatVND, RecordBatchInput } from '../../services/dataService';
import { Product, ProductionBatch, RawMaterial } from '../../types';
import {
  isKeoLacTarget,
  isMuoiVungTarget,
  isSuaHatTarget,
  KEO_LAC_HSD_TEXT,
  KEO_LAC_MFG_ISO,
  KEO_LAC_MFG_VN,
  MUOI_VUNG_HSD_TEXT,
  MUOI_VUNG_MFG_VN,
  SUA_HAT_HSD_TEXT,
} from '../../utils/nutMilkHelpers';
import { QrVisual } from '../common/QrVisual';

interface InventoryBatchesTabProps {
  materials: RawMaterial[];
  products: Product[];
  batches: ProductionBatch[];
  onAdjustMaterial: (id: string, delta: number) => Promise<void>;
  onRestockMaterial: (id: string, addedQty: number, newUnitCost?: number) => Promise<void>;
  onRecordBatch: (input: RecordBatchInput) => Promise<ProductionBatch>;
}

const MATERIAL_CATEGORY_LABELS: Record<RawMaterial['category'], string> = {
  'nong-san': 'Nông sản hạt',
  'phu-lieu': 'Phụ liệu tự nhiên',
  'bao-bi': 'Hũ & Bao bì QR',
};

export function InventoryBatchesTab({
  materials,
  products,
  batches,
  onAdjustMaterial,
  onRestockMaterial,
  onRecordBatch,
}: InventoryBatchesTabProps) {
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [restockTarget, setRestockTarget] = useState<RawMaterial | null>(null);
  const [restockQty, setRestockQty] = useState(10);
  const [restockCost, setRestockCost] = useState(0);
  const [previewBatch, setPreviewBatch] = useState<ProductionBatch | null>(null);

  // Batch creation state
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantityProduced, setQuantityProduced] = useState(15);
  const [roastedDate, setRoastedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [shelfLifeMonths, setShelfLifeMonths] = useState(4);
  const [originNote, setOriginNote] = useState(
    `${SCHOOL_ORIGIN} · Lạc nhân đỏ & vừng bản địa thu hoạch trực tiếp.`
  );
  const [roasterName, setRoasterName] = useState('Bếp rang thủ công Hạt Lành — Xã Tràng Xá');
  const [usageByMaterial, setUsageByMaterial] = useState<Record<string, number>>({});
  const [batchError, setBatchError] = useState('');
  const [batchSuccessMsg, setBatchSuccessMsg] = useState('');

  // Auto-calculate BOM when product or produced quantity changes
  useEffect(() => {
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;
    const nextMap: Record<string, number> = {};
    materials.forEach((mat) => {
      const recipeItem = product.recipe.find((r) => r.materialId === mat.id);
      nextMap[mat.id] = recipeItem
        ? Number((recipeItem.amountPerUnit * quantityProduced).toFixed(2))
        : 0;
    });
    setUsageByMaterial(nextMap);
  }, [selectedProductId, quantityProduced, products, materials]);

  const batchPreviewMetrics = useMemo(() => {
    let totalCost = 0;
    const shortages: string[] = [];

    materials.forEach((mat) => {
      const used = Number(usageByMaterial[mat.id] || 0);
      if (used > 0) {
        totalCost += used * mat.unitCost;
        if (used > mat.quantity) {
          shortages.push(`${mat.name} (cần ${used}, còn ${mat.quantity} ${mat.unit})`);
        }
      }
    });

    const unitCost = quantityProduced > 0 ? Math.round(totalCost / quantityProduced) : 0;
    return { totalCost: Math.round(totalCost), unitCost, shortages };
  }, [materials, usageByMaterial, quantityProduced]);

  const handleOpenRestock = (mat: RawMaterial) => {
    setRestockTarget(mat);
    setRestockQty(mat.unit === 'kg' ? 10 : 50);
    setRestockCost(mat.unitCost);
  };

  const handleConfirmRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockTarget || restockQty <= 0) return;
    await onRestockMaterial(restockTarget.id, restockQty, restockCost);
    setRestockTarget(null);
  };

  const handleSubmitBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBatchError('');

    if (!selectedProductId || quantityProduced <= 0) {
      setBatchError('Vui lòng chọn sản phẩm và nhập số lượng thành phẩm lớn hơn 0.');
      return;
    }

    if (batchPreviewMetrics.shortages.length > 0) {
      setBatchError(`Không đủ nguyên liệu tồn kho: ${batchPreviewMetrics.shortages.join('; ')}.`);
      return;
    }

    const customUsages = Object.entries(usageByMaterial)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([materialId, quantityUsed]) => ({
        materialId,
        quantityUsed: Number(quantityUsed),
      }));

    try {
      const created = await onRecordBatch({
        productId: selectedProductId,
        quantityProduced,
        roastedDate,
        shelfLifeMonths,
        originNote,
        roasterName,
        customUsages,
      });
      setBatchModalOpen(false);
      setBatchSuccessMsg(
        `Đã ghi nhận mẻ ${created.batchCode} (+${created.quantityProduced} thành phẩm) và tự động trừ kho nguyên liệu.`
      );
      window.setTimeout(() => setBatchSuccessMsg(''), 6000);
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Lỗi khi ghi nhận mẻ sản xuất.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#1C2A1E]">
            Kho nguyên liệu thô & Nhật ký mẻ rang
          </h2>
          <p className="text-xs text-[#526355] mt-0.5">
            Khi ghi nhận mẻ sản xuất mới, hệ thống tự động trừ kho nguyên liệu, cộng tồn thành phẩm và phát mã QR truy xuất.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setBatchError('');
            setBatchModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Flame className="w-4 h-4" />
          <span>Ghi nhận mẻ sản xuất mới</span>
        </button>
      </div>

      {batchSuccessMsg && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#E8F5E9] border border-[#2E7D32]/25 text-xs font-semibold text-[#2E7D32]"
        >
          {batchSuccessMsg}
        </div>
      )}

      {/* Raw Material Inventory Table */}
      <div className="bg-white rounded-xl border border-[#2E7D32]/15 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E7D32]/12 flex items-center justify-between gap-4">
          <h3 className="text-sm font-bold text-[#1C2A1E]">
            Tồn kho nguyên liệu & bao bì ({materials.length} danh mục)
          </h3>
          <span className="text-xs text-[#526355]">
            Tổng giá trị kho:{' '}
            <strong className="font-mono tabular-nums text-[#2E7D32]">
              {formatVND(materials.reduce((s, m) => s + m.quantity * m.unitCost, 0))}
            </strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#2E7D32]/10 bg-[#FFFDF7] text-xs text-[#526355]">
                <th className="py-3 px-4 font-semibold">Nguyên liệu</th>
                <th className="py-3 px-4 font-semibold">Nhóm</th>
                <th className="py-3 px-4 font-semibold text-right">Đơn giá nhập</th>
                <th className="py-3 px-4 font-semibold text-right">Tồn kho hiện tại</th>
                <th className="py-3 px-4 font-semibold">Tình trạng</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E7D32]/10">
              {materials.map((mat) => {
                const isLow = mat.quantity <= mat.minThreshold;
                const step = mat.unit === 'kg' ? 1 : 5;

                return (
                  <tr key={mat.id} className="hover:bg-[#FFFDF7] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1C2A1E]">{mat.name}</p>
                      <p className="text-xs text-[#526355]">{mat.supplier}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526355] whitespace-nowrap">
                      {MATERIAL_CATEGORY_LABELS[mat.category]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#1C2A1E] whitespace-nowrap">
                      {formatVND(mat.unitCost)}/{mat.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1C2A1E] whitespace-nowrap">
                      {mat.quantity} <span className="font-sans font-normal text-xs text-[#526355]">{mat.unit}</span>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Sắp hết (≤ {mat.minThreshold})
                        </span>
                      ) : (
                        <span className="text-[#2E7D32] font-medium">Đủ sản xuất</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustMaterial(mat.id, -step)}
                          className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#2E7D32]/20 text-[#526355] hover:bg-[#F7F4EA] cursor-pointer"
                          title={`Giảm ${step} ${mat.unit}`}
                          aria-label={`Giảm ${mat.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustMaterial(mat.id, step)}
                          className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#2E7D32]/20 text-[#2E7D32] hover:bg-[#E8F5E9] cursor-pointer"
                          title={`Tăng ${step} ${mat.unit}`}
                          aria-label={`Tăng ${mat.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRestock(mat)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#E8F5E9] hover:bg-[#2E7D32] text-[#2E7D32] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          <span>Nhập kho</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Production Batch History */}
      <div className="bg-white rounded-xl border border-[#2E7D32]/15 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E7D32]/12 flex items-center justify-between gap-4">
          <h3 className="text-sm font-bold text-[#1C2A1E]">
            Lịch sử mẻ sản xuất đã ghi nhận ({batches.length} mẻ)
          </h3>
          <span className="text-xs text-[#526355]">
            Tự động đồng bộ sang mục Truy xuất QR của khách hàng
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#2E7D32]/10 bg-[#FFFDF7] text-xs text-[#526355]">
                <th className="py-3 px-4 font-semibold">Mã mẻ QR</th>
                <th className="py-3 px-4 font-semibold">Sản phẩm</th>
                <th className="py-3 px-4 font-semibold">Ngày rang / HSD</th>
                <th className="py-3 px-4 font-semibold text-right">Thành phẩm</th>
                <th className="py-3 px-4 font-semibold text-right">Chi phí nguyên liệu</th>
                <th className="py-3 px-4 font-semibold text-right">Tem QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E7D32]/10">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-[#FFFDF7] transition-colors">
                  <td className="py-3 px-4 font-mono text-xs font-bold text-[#2E7D32] whitespace-nowrap">
                    {b.batchCode}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#1C2A1E]">{b.productName}</p>
                    <p className="text-xs text-[#526355] line-clamp-1">{b.originNote}</p>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#526355] whitespace-nowrap">
                    {isMuoiVungTarget(b)
                      ? MUOI_VUNG_MFG_VN
                      : isKeoLacTarget(b) && (!b.roastedDate || b.roastedDate < KEO_LAC_MFG_ISO)
                        ? KEO_LAC_MFG_VN
                        : formatDateVN(b.roastedDate)}{' '}
                    →{' '}
                    {isSuaHatTarget(b)
                      ? SUA_HAT_HSD_TEXT
                      : isKeoLacTarget(b)
                        ? KEO_LAC_HSD_TEXT
                        : isMuoiVungTarget(b)
                          ? MUOI_VUNG_HSD_TEXT
                          : formatDateVN(b.expiryDate)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#1C2A1E] whitespace-nowrap">
                    +{b.quantityProduced}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <p className="font-mono tabular-nums font-semibold text-[#D97706]">
                      {formatVND(b.totalMaterialCost)}
                    </p>
                    <p className="text-[11px] font-mono text-[#526355]">
                      {formatVND(b.unitCost)}/đv
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setPreviewBatch(b)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Xem mã</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Ghi nhận mẻ sản xuất mới */}
      {batchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A1E]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Ghi nhận mẻ sản xuất mới"
        >
          <div className="absolute inset-0" onClick={() => setBatchModalOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-2xl bg-[#FFFDF7] rounded-xl border border-[#2E7D32]/20 shadow-2xl max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[#2E7D32]/12 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#D97706]">
                <Flame className="w-5 h-5" />
                <h2 className="font-display text-lg font-bold text-[#1C2A1E]">
                  Ghi nhận mẻ sản xuất mới
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526355] hover:bg-[#E8F5E9] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitBatch} className="p-5 overflow-y-auto space-y-4">
              {batchError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {batchError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Sản phẩm thành phẩm
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#2E7D32]/20 rounded-lg"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.packaging})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Số lượng thành phẩm (+tồn kho)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={quantityProduced}
                    onChange={(e) => setQuantityProduced(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Ngày rang / sản xuất
                  </label>
                  <input
                    type="date"
                    required
                    value={roastedDate}
                    onChange={(e) => setRoastedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                    Hạn sử dụng (tháng)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={shelfLifeMonths}
                    onChange={(e) => setShelfLifeMonths(Math.max(1, Number(e.target.value) || 3))}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                  />
                </div>
              </div>

              {/* Editable Auto-Calculated Raw Material Deduction */}
              <div className="space-y-2.5 pt-2 border-t border-[#2E7D32]/12">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xs font-bold text-[#1C2A1E]">
                    Nguyên liệu tiêu hao (tự động trừ kho)
                  </h3>
                  <span className="text-xs text-[#526355]">
                    Tự điền theo định mức · có thể chỉnh thực tế
                  </span>
                </div>

                <div className="divide-y divide-[#2E7D32]/10 border border-[#2E7D32]/15 rounded-lg bg-white">
                  {materials.map((mat) => {
                    const used = usageByMaterial[mat.id] ?? 0;
                    const insufficient = used > mat.quantity;
                    return (
                      <div
                        key={mat.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#1C2A1E] truncate">{mat.name}</p>
                          <p
                            className={`font-mono ${
                              insufficient ? 'text-red-600 font-semibold' : 'text-[#526355]'
                            }`}
                          >
                            Còn trong kho: {mat.quantity} {mat.unit}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            step="0.05"
                            min={0}
                            value={used}
                            onChange={(e) =>
                              setUsageByMaterial((prev) => ({
                                ...prev,
                                [mat.id]: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            className={`w-22 px-2.5 py-1.5 text-right font-mono rounded border ${
                              insufficient
                                ? 'border-red-400 bg-red-50 text-red-700'
                                : 'border-[#2E7D32]/20 bg-[#FFFDF7]'
                            }`}
                          />
                          <span className="w-8 text-[#526355]">{mat.unit}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Nguồn gốc lô lạc / vừng / hạt (hiển thị khi khách quét QR)
                </label>
                <textarea
                  rows={2}
                  required
                  value={originNote}
                  onChange={(e) => setOriginNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#2E7D32]/20 rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Người / Bếp phụ trách mẻ rang
                </label>
                <input
                  type="text"
                  value={roasterName}
                  onChange={(e) => setRoasterName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#2E7D32]/20 rounded-lg"
                />
              </div>

              <div className="p-3.5 rounded-lg bg-[#E8F5E9]/70 border border-[#2E7D32]/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#1C2A1E]">
                  Chi phí nguyên liệu mẻ này:{' '}
                  <strong className="font-mono tabular-nums text-[#2E7D32]">
                    {formatVND(batchPreviewMetrics.totalCost)}
                  </strong>
                </span>
                <span className="text-[#526355]">
                  Giá vốn ước tính:{' '}
                  <strong className="font-mono tabular-nums text-[#1C2A1E]">
                    {formatVND(batchPreviewMetrics.unitCost)}/đơn vị
                  </strong>
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#2E7D32]/12">
                <button
                  type="button"
                  onClick={() => setBatchModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#2E7D32]/20 text-xs font-semibold text-[#526355] hover:bg-[#F7F4EA] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] text-white text-xs font-semibold cursor-pointer"
                >
                  Xác nhận mẻ rang & Trừ kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Nhập thêm nguyên liệu */}
      {restockTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A1E]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Nhập thêm kho nguyên liệu"
        >
          <div className="absolute inset-0" onClick={() => setRestockTarget(null)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-md bg-[#FFFDF7] rounded-xl border border-[#2E7D32]/20 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1C2A1E]">
                Nhập kho nguyên liệu
              </h2>
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526355] hover:bg-[#E8F5E9] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmRestock} className="space-y-4">
              <div className="text-xs text-[#526355]">
                <p className="text-sm font-semibold text-[#1C2A1E]">{restockTarget.name}</p>
                <p className="mt-0.5">
                  Tồn hiện tại:{' '}
                  <strong className="font-mono text-[#2E7D32]">
                    {restockTarget.quantity} {restockTarget.unit}
                  </strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Số lượng nhập thêm ({restockTarget.unit})
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(Math.max(0.5, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2A1E] mb-1">
                  Đơn giá nhập mới (VND / {restockTarget.unit})
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={restockCost}
                  onChange={(e) => setRestockCost(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#2E7D32]/20 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRestockTarget(null)}
                  className="px-4 py-2 rounded-lg border border-[#2E7D32]/20 text-xs font-semibold text-[#526355] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] text-white text-xs font-semibold cursor-pointer"
                >
                  Cập nhật tồn kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Xem tem QR mẻ rang */}
      {previewBatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A1E]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Tem QR mẻ sản xuất"
        >
          <div className="absolute inset-0" onClick={() => setPreviewBatch(null)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-sm bg-[#FFFDF7] rounded-xl border border-[#2E7D32]/20 shadow-2xl p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#2E7D32]">
                TEM TRUY XUẤT QR
              </span>
              <button
                type="button"
                onClick={() => setPreviewBatch(null)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526355] hover:bg-[#E8F5E9] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex justify-center">
              <QrVisual code={previewBatch.batchCode} size={148} />
            </div>

            <div className="space-y-1">
              <p className="font-mono text-base font-bold text-[#1C2A1E]">
                {previewBatch.batchCode}
              </p>
              <p className="font-display text-base font-bold text-[#2E7D32]">
                {previewBatch.productName}
              </p>
              <p className="text-xs text-[#526355]">
                Ngày rang:{' '}
                {isMuoiVungTarget(previewBatch)
                  ? MUOI_VUNG_MFG_VN
                  : isKeoLacTarget(previewBatch) && (!previewBatch.roastedDate || previewBatch.roastedDate < KEO_LAC_MFG_ISO)
                    ? KEO_LAC_MFG_VN
                    : formatDateVN(previewBatch.roastedDate)}{' '}
                · HSD:{' '}
                {isSuaHatTarget(previewBatch)
                  ? SUA_HAT_HSD_TEXT
                  : isKeoLacTarget(previewBatch)
                    ? KEO_LAC_HSD_TEXT
                    : isMuoiVungTarget(previewBatch)
                      ? MUOI_VUNG_HSD_TEXT
                      : formatDateVN(previewBatch.expiryDate)}
              </p>
              <p className="text-xs text-[#526355] pt-2 border-t border-[#2E7D32]/10">
                {previewBatch.originNote}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
