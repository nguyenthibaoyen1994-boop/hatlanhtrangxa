import React, { useEffect, useMemo, useState } from 'react';
import { ProjectFinanceSettings } from '../../services/financeSyncService';
import { Order, Product } from '../../types';
import { getProductSoldCount, normalizeProductRating } from '../../utils/productMetrics';

interface AdminInventoryStatsProps {
  products: Product[];
  orders?: Order[];
  financeSettings?: ProjectFinanceSettings;
  onSaveFinanceSettings?: (settings: ProjectFinanceSettings) => Promise<void>;
  onQuickSaveProduct?: (
    productId: string,
    patch: { price: number; costPrice: number; stock: number; rating?: number; soldCount?: number; sold_count?: number }
  ) => Promise<void>;
  onSyncPricingTable?: () => Promise<void>;
}

const formatMoneyVN = (amount: number): string =>
  `${Math.round(Number(amount) || 0).toLocaleString('vi-VN')} đ`;

const formatProfitVN = (amount: number): string => {
  const rounded = Math.round(Number(amount) || 0);
  return `${rounded > 0 ? '+' : ''}${rounded.toLocaleString('vi-VN')} đ`;
};

function normalizeBasic(name: unknown): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeNameKey(name: unknown): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '');
}

function parseSummaryFallback(summary: unknown): Array<{ productId: string; productName: string; quantity: number; unitPrice: number; unitCost: number }> {
  const raw = String(summary || '').trim();
  if (!raw) return [];
  return raw
    .split(/,\s*(?![^()]*\))|\n|;/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((seg) => {
      const m = seg.match(/^(.+?)\s*[x×*]\s*(\d+)\s*$/i);
      return {
        productId: '',
        productName: (m ? m[1] : seg).trim(),
        quantity: m ? Math.max(1, parseInt(m[2], 10) || 1) : 1,
        unitPrice: 0,
        unitCost: 0,
      };
    });
}

function isOrderCancelled(status: unknown): boolean {
  const s = String(status || '').trim().toLowerCase();
  return s === 'cancelled' || s === 'canceled' || s === 'đã hủy' || s === 'da huy' || s === 'hủy' || s === 'huy';
}

function isOrderCompleted(status: unknown): boolean {
  const s = String(status || '').trim().toLowerCase();
  return (
    s === 'completed' ||
    s === 'delivered' ||
    s === 'đã hoàn thành' ||
    s === 'da hoan thanh' ||
    s === 'hoàn thành' ||
    s === 'hoan thanh'
  );
}

export const AdminInventoryStats: React.FC<AdminInventoryStatsProps> = ({
  products,
  orders = [],
  financeSettings = { initialCapital: 0, extraCost: 0, capitalNote: '' },
  onSaveFinanceSettings,
  onQuickSaveProduct,
  onSyncPricingTable,
}) => {
  const [hideZeroSold, setHideZeroSold] = useState(false);
  const [completedOnly, setCompletedOnly] = useState(false);
  const [initialCapitalInput, setInitialCapitalInput] = useState<string>(
    financeSettings.initialCapital > 0 ? String(financeSettings.initialCapital) : ''
  );
  const [extraCostInput, setExtraCostInput] = useState<string>(
    financeSettings.extraCost > 0 ? String(financeSettings.extraCost) : ''
  );
  const [capitalNoteInput, setCapitalNoteInput] = useState<string>(
    financeSettings.capitalNote || ''
  );
  const [savingFinance, setSavingFinance] = useState(false);
  const [syncingPricing, setSyncingPricing] = useState(false);

  // Draft values cho chỉnh sửa nhanh từng sản phẩm (Giá bán, Giá vốn, Tồn kho, Đánh giá sao, Đã bán)
  const [drafts, setDrafts] = useState<
    Record<string, { price: string; costPrice: string; stock: string; rating: string; soldCount: string }>
  >({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);

  useEffect(() => {
    setInitialCapitalInput(
      financeSettings.initialCapital > 0 ? String(financeSettings.initialCapital) : ''
    );
    setExtraCostInput(
      financeSettings.extraCost > 0 ? String(financeSettings.extraCost) : ''
    );
    setCapitalNoteInput(financeSettings.capitalNote || '');
  }, [
    financeSettings.initialCapital,
    financeSettings.extraCost,
    financeSettings.capitalNote,
  ]);

  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<string, { price: string; costPrice: string; stock: string; rating: string; soldCount: string }> = {};
      products.forEach((p) => {
        next[p.id] = {
          price: String(Number(p.price) || 0),
          costPrice: String(Number(p.costPrice) || 0),
          stock: String(Number(p.stock) || 0),
          rating: normalizeProductRating(p.rating).toFixed(1),
          soldCount: String(getProductSoldCount(p)),
        };
      });
      // Giữ đồng bộ khi products cập nhật
      void prev;
      return next;
    });
  }, [products]);

  // 1. Tính toán Bán ra - Vốn - Lãi chặt chẽ theo từng sản phẩm (khớp theo ID hoặc tên chuẩn hóa)
  const salesReport = useMemo(() => {
    const nonCancelledOrders = orders.filter((o) => !isOrderCancelled(o.status));
    const cancelledCount = orders.length - nonCancelledOrders.length;
    const eligibleOrders = completedOnly
      ? nonCancelledOrders.filter((o) => isOrderCompleted(o.status))
      : nonCancelledOrders;

    const productById = new Map<string, Product>();
    const productByBasicName = new Map<string, Product>();
    const productByAsciiKey = new Map<string, Product>();
    products.forEach((p) => {
      productById.set(String(p.id).trim().toLowerCase(), p);
      if (p.sku) productById.set(String(p.sku).trim().toLowerCase(), p);
      productByBasicName.set(normalizeBasic(p.name), p);
      productByAsciiKey.set(normalizeNameKey(p.name), p);
    });

    const matchProduct = (productId?: string, productName?: string): Product | undefined => {
      const cleanId = String(productId || '').trim().toLowerCase();
      if (cleanId && productById.has(cleanId)) return productById.get(cleanId);
      const basic = normalizeBasic(productName);
      if (basic && productByBasicName.has(basic)) return productByBasicName.get(basic);
      const ascii = normalizeNameKey(productName);
      if (ascii && productByAsciiKey.has(ascii)) return productByAsciiKey.get(ascii);
      if (ascii && ascii.length >= 6) {
        return products.find((p) => {
          const pAscii = normalizeNameKey(p.name);
          return pAscii.includes(ascii) || ascii.includes(pAscii);
        });
      }
      return undefined;
    };

    const rowMap = new Map<
      string,
      {
        id: string;
        name: string;
        sellPrice: number;
        costPrice: number;
        soldQty: number;
        revenue: number;
        cogs: number;
        profit: number;
      }
    >();

    products.forEach((p) => {
      rowMap.set(p.id, {
        id: p.id,
        name: p.name,
        sellPrice: Math.max(0, Number(p.price) || 0),
        costPrice: Math.max(0, Number(p.costPrice) || 0),
        soldQty: 0,
        revenue: 0,
        cogs: 0,
        profit: 0,
      });
    });

    eligibleOrders.forEach((order) => {
      const rawItems = Array.isArray(order.items) && order.items.length > 0
        ? order.items
        : parseSummaryFallback((order as unknown as { items_summary?: string }).items_summary);

      rawItems.forEach((it) => {
        const qty = Math.max(0, Number(it.quantity) || 0);
        if (qty <= 0) return;

        const matched = matchProduct(it.productId, it.productName);
        if (matched) {
          const entry = rowMap.get(matched.id)!;
          entry.soldQty += qty;
          return;
        }

        const extraKey = `extra:${normalizeNameKey(it.productName) || it.productId || 'khac'}`;
        const unitSell = Math.max(0, Number(it.unitPrice) || 0);
        const unitCost = Math.max(0, Number(it.unitCost) || 0);
        const existing = rowMap.get(extraKey) || {
          id: extraKey,
          name: it.productName || 'Sản phẩm khác',
          sellPrice: unitSell,
          costPrice: unitCost,
          soldQty: 0,
          revenue: 0,
          cogs: 0,
          profit: 0,
        };
        existing.soldQty += qty;
        rowMap.set(extraKey, existing);
      });
    });

    let totalSoldQty = 0;
    let actualRevenue = 0;
    let totalCogs = 0;
    let grossProfit = 0;

    const allRows = Array.from(rowMap.values()).map((row) => {
      const revenue = row.sellPrice * row.soldQty;
      const cogs = row.costPrice * row.soldQty;
      const profit = revenue - cogs;
      totalSoldQty += row.soldQty;
      actualRevenue += revenue;
      totalCogs += cogs;
      grossProfit += profit;
      return { ...row, revenue, cogs, profit };
    });

    const visibleRows = hideZeroSold ? allRows.filter((r) => r.soldQty > 0) : allRows;
    const zeroSoldCount = allRows.filter((r) => r.soldQty === 0).length;

    const grossMarginPercent =
      actualRevenue > 0 ? ((grossProfit / actualRevenue) * 100).toFixed(1) : '0.0';

    const totalCapital =
      Math.max(0, Number(financeSettings.initialCapital) || 0) +
      Math.max(0, Number(financeSettings.extraCost) || 0);
    const capitalBalance = actualRevenue - totalCapital;
    const capitalRecoveryPercent =
      totalCapital > 0 ? ((actualRevenue / totalCapital) * 100).toFixed(1) : null;

    return {
      validOrderCount: eligibleOrders.length,
      totalNonCancelledCount: nonCancelledOrders.length,
      cancelledCount,
      totalSoldQty,
      actualRevenue,
      totalCogs,
      grossProfit,
      grossMarginPercent,
      totalCapital,
      capitalBalance,
      capitalRecoveryPercent,
      rows: visibleRows,
      zeroSoldCount,
    };
  }, [orders, products, financeSettings.initialCapital, financeSettings.extraCost, hideZeroSold, completedOnly]);

  // 2. Giá trị tồn kho hiện tại
  const inventoryStats = useMemo(
    () =>
      products.reduce(
        (acc, item) => {
          const price = Math.max(0, Number(item.price) || 0);
          const cost = Math.max(0, Number(item.costPrice) || 0);
          const stock = Math.max(0, Number(item.stock) || 0);
          acc.totalStock += stock;
          acc.totalCost += cost * stock;
          acc.totalRevenue += price * stock;
          acc.totalProfit += (price - cost) * stock;
          return acc;
        },
        { totalStock: 0, totalCost: 0, totalRevenue: 0, totalProfit: 0 }
      ),
    [products]
  );

  const handleSaveFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveFinanceSettings || savingFinance) return;
    setSavingFinance(true);
    try {
      await onSaveFinanceSettings({
        initialCapital: Math.max(
          0,
          Math.round(Number(String(initialCapitalInput).replace(/[^\d]/g, '')) || 0)
        ),
        extraCost: Math.max(
          0,
          Math.round(Number(String(extraCostInput).replace(/[^\d]/g, '')) || 0)
        ),
        capitalNote: capitalNoteInput.trim(),
      });
    } finally {
      setSavingFinance(false);
    }
  };

  const handleQuickSaveRow = async (productId: string) => {
    if (!onQuickSaveProduct || savingProductId) return;
    const d = drafts[productId];
    if (!d) return;
    setSavingProductId(productId);
    try {
      const cleanRating = normalizeProductRating(d.rating);
      const cleanSold = Math.max(0, Math.round(Number(d.soldCount) || 0));
      await onQuickSaveProduct(productId, {
        price: Math.max(0, Math.round(Number(d.price) || 0)),
        costPrice: Math.max(0, Math.round(Number(d.costPrice) || 0)),
        stock: Math.max(0, Math.round(Number(d.stock) || 0)),
        rating: cleanRating,
        soldCount: cleanSold,
        sold_count: cleanSold,
      });
    } finally {
      setSavingProductId(null);
    }
  };

  const handleSyncAll = async () => {
    if (!onSyncPricingTable || syncingPricing) return;
    setSyncingPricing(true);
    try {
      await onSyncPricingTable();
    } finally {
      setSyncingPricing(false);
    }
  };

  const mobileKpiCost =
    salesReport.totalCapital > 0 ? salesReport.totalCapital : salesReport.totalCogs;
  const mobileKpiProfit =
    salesReport.totalCapital > 0 ? salesReport.capitalBalance : salesReport.grossProfit;

  const scrollToQuickRow = (productId: string) => {
    const el = document.getElementById(`hltx-react-quick-prod-${productId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="mb-6 flex flex-col gap-4 sm:gap-5">
      {/* KHỐI 1: THIẾT LẬP TIỀN VỐN BAN ĐẦU & CHI PHÍ PHÁT SINH (SV_STARTUP) */}
      {onSaveFinanceSettings && (
        <form
          onSubmit={handleSaveFinance}
          className="order-2 md:order-1 bg-white rounded-2xl border border-emerald-200 p-4 sm:p-5 shadow-xs space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#14532D]">
                💰 Thiết Lập Tiền Vốn Ban Đầu &amp; Nguồn Vốn Dự Án SV_STARTUP
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Tự động lưu lên Supabase (bảng <span className="font-mono">project_finance</span>) và bộ nhớ dự phòng.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingFinance}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {savingFinance ? 'Đang lưu...' : '💾 Lưu thiết lập vốn'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs font-semibold text-stone-700">
              Tiền vốn ban đầu (VNĐ)
              <input
                type="number"
                min={0}
                step={10000}
                value={initialCapitalInput}
                onChange={(e) => setInitialCapitalInput(e.target.value)}
                placeholder="VD: 5000000"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-emerald-300 bg-[#FFFDF7] font-mono text-sm font-bold text-[#14532D] focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
              />
            </label>

            <label className="block text-xs font-semibold text-stone-700">
              Chi phí phát sinh / nhập thêm (VNĐ)
              <input
                type="number"
                min={0}
                step={10000}
                value={extraCostInput}
                onChange={(e) => setExtraCostInput(e.target.value)}
                placeholder="VD: 500000"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-white font-mono text-sm font-bold text-amber-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
              />
            </label>

            <label className="block text-xs font-semibold text-stone-700">
              Ghi chú nguồn vốn
              <input
                type="text"
                value={capitalNoteInput}
                onChange={(e) => setCapitalNoteInput(e.target.value)}
                placeholder="VD: Vốn mua nguyên liệu, hũ, tem nhãn đợt 1..."
                className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
              />
            </label>
          </div>
        </form>
      )}

      {/* KHỐI 2: BẢNG THỐNG KÊ BÁN RA - VỐN - LÃI CHẶT CHẼ (LOẠI TRỪ ĐƠN ĐÃ HỦY) */}
      <div className="order-1 md:order-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#14532D]">
              📊 Thống Kê Doanh Thu – Vốn – Lãi/Lỗ (SV_STARTUP)
            </h3>
            <p className="text-xs text-stone-500">
              Tính trên <strong>{salesReport.validOrderCount}</strong> đơn hàng hợp lệ
              {salesReport.cancelledCount > 0 && (
                <span> (đã loại trừ {salesReport.cancelledCount} đơn đã hủy)</span>
              )}
              . Tồn kho hiện còn: <strong className="font-mono">{inventoryStats.totalStock.toLocaleString('vi-VN')}</strong> hũ/túi.
            </p>
          </div>
          {onSyncPricingTable && (
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={syncingPricing}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {syncingPricing ? '⏳ Đang đồng bộ...' : '⚡ Đồng bộ product_pricing'}
            </button>
          )}
        </div>

        {/* 3 Thẻ KPI tổng hợp nổi bật trên Mobile (grid-cols-3 gap-2) */}
        <div className="grid grid-cols-3 gap-2 md:hidden">
          <div className="rounded-xl border border-teal-300 bg-teal-50/95 p-2.5 flex flex-col justify-between min-w-0">
            <span className="text-[10px] font-bold text-teal-900 leading-tight">
              Tổng doanh thu
            </span>
            <div className="font-mono text-[13px] font-black text-teal-800 mt-1 break-words leading-tight tabular-nums">
              {formatMoneyVN(salesReport.actualRevenue)}
            </div>
            <span className="text-[9.5px] text-teal-700/90 mt-1 truncate">
              {salesReport.totalSoldQty.toLocaleString('vi-VN')} sp đã bán
            </span>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/95 p-2.5 flex flex-col justify-between min-w-0">
            <span className="text-[10px] font-bold text-amber-900 leading-tight">
              Tổng vốn &amp; Chi phí
            </span>
            <div className="font-mono text-[13px] font-black text-amber-800 mt-1 break-words leading-tight tabular-nums">
              {formatMoneyVN(mobileKpiCost)}
            </div>
            <span className="text-[9.5px] text-amber-800/80 mt-1 truncate">
              {salesReport.totalCapital > 0 ? 'Vốn ĐT + phát sinh' : 'Giá vốn (COGS)'}
            </span>
          </div>

          <div
            className={`rounded-xl border p-2.5 flex flex-col justify-between min-w-0 ${
              mobileKpiProfit < 0
                ? 'border-rose-300 bg-rose-50/95'
                : 'border-[#15803D]/60 bg-[#DCFCE7]/95'
            }`}
          >
            <span
              className={`text-[10px] font-bold leading-tight ${
                mobileKpiProfit < 0 ? 'text-rose-900' : 'text-[#14532D]'
              }`}
            >
              Lợi nhuận (Lãi/Lỗ)
            </span>
            <div
              className={`font-mono text-[13px] font-black mt-1 break-words leading-tight tabular-nums ${
                mobileKpiProfit < 0 ? 'text-rose-700' : 'text-[#14532D]'
              }`}
            >
              {formatProfitVN(mobileKpiProfit)}
            </div>
            <span
              className={`text-[9.5px] font-semibold mt-1 truncate ${
                mobileKpiProfit < 0 ? 'text-rose-700' : 'text-[#15803D]'
              }`}
            >
              {mobileKpiProfit < 0
                ? 'Đang lỗ / chưa hoàn vốn'
                : salesReport.totalCapital > 0
                  ? `Lãi vượt vốn (${salesReport.capitalRecoveryPercent}%)`
                  : `Lãi gộp ${salesReport.grossMarginPercent}%`}
            </span>
          </div>
        </div>

        {/* 6 Thẻ chỉ số Bán ra - Vốn - Lãi trên Desktop (>= 768px — giữ nguyên 100%) */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">Tổng số lượng đã bán ra</div>
            <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-stone-900 mt-1">
              {salesReport.totalSoldQty.toLocaleString('vi-VN')}{' '}
              <span className="text-xs font-sans font-normal text-stone-500">sp</span>
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5">
              Từ {salesReport.validOrderCount} đơn không hủy
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">Doanh thu bán ra thực tế</div>
            <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-emerald-700 mt-1">
              {formatMoneyVN(salesReport.actualRevenue)}
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5">
              Tổng tiền các đơn hợp lệ
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">Giá vốn hàng bán (COGS)</div>
            <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-amber-700 mt-1">
              {formatMoneyVN(salesReport.totalCogs)}
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5">
              Vốn tồn kho hiện tại: {formatMoneyVN(inventoryStats.totalCost)}
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
            <div className="text-xs text-stone-500 font-medium">Tổng vốn đầu tư</div>
            <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-stone-900 mt-1">
              {formatMoneyVN(salesReport.totalCapital)}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5 truncate" title={financeSettings.capitalNote}>
              Ban đầu {formatMoneyVN(financeSettings.initialCapital)}
              {financeSettings.extraCost > 0
                ? ` + Phát sinh ${formatMoneyVN(financeSettings.extraCost)}`
                : ''}
            </div>
          </div>

          {/* Chỉ tiêu 1: Lãi gộp trên đơn bán ra */}
          <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 shadow-xs">
            <div className="text-xs text-emerald-800 font-semibold">
              Lãi gộp trên đơn bán ra ({salesReport.grossMarginPercent}%)
            </div>
            <div className="text-lg md:text-2xl font-mono tabular-nums font-extrabold text-emerald-900 mt-1">
              {formatMoneyVN(salesReport.grossProfit)}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">
              = Doanh thu bán ra − Giá vốn hàng bán
            </div>
          </div>

          {/* Chỉ tiêu 2: Thu hồi vốn / Vốn còn lại so với Tiền vốn ban đầu */}
          <div
            className={`p-3.5 rounded-2xl border shadow-xs ${
              salesReport.capitalBalance >= 0
                ? 'bg-lime-50 border-lime-300'
                : 'bg-amber-50/80 border-amber-200'
            }`}
          >
            <div className="text-xs font-semibold text-stone-700">
              Thu hồi vốn so với Tổng vốn đầu tư
              {salesReport.capitalRecoveryPercent ? ` (${salesReport.capitalRecoveryPercent}%)` : ''}
            </div>
            <div
              className={`text-lg md:text-2xl font-mono tabular-nums font-extrabold mt-1 ${
                salesReport.capitalBalance >= 0 ? 'text-emerald-800' : 'text-amber-800'
              }`}
            >
              {salesReport.capitalBalance >= 0 ? '+' : ''}
              {formatMoneyVN(salesReport.capitalBalance)}
            </div>
            <div className="text-[11px] text-stone-600 mt-0.5">
              {salesReport.totalCapital <= 0
                ? 'Chưa nhập tiền vốn ban đầu'
                : salesReport.capitalBalance >= 0
                  ? 'Đã hoàn đủ vốn đầu tư & có dư'
                  : `Cần thu thêm ${formatMoneyVN(Math.abs(salesReport.capitalBalance))} để hoàn vốn`}
            </div>
          </div>
        </div>

        {/* Bảng chi tiết từng mặt hàng: Tên sản phẩm | Giá bán | Giá vốn | Đã bán | Doanh thu | Giá vốn đã bán | Lãi mặt hàng */}
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
          <div className="px-3.5 sm:px-4 py-2.5 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs sm:text-sm font-bold text-stone-800 block">
                Chi tiết Bán ra – Giá vốn – Lãi theo từng mặt hàng
              </span>
              <span className="md:hidden text-[10.5px] text-emerald-700 font-semibold">
                ← Vuốt ngang bảng để xem đủ cột · Bấm tên SP để sửa nhanh →
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-stone-700 font-medium">
                <input
                  type="checkbox"
                  checked={completedOnly}
                  onChange={(e) => setCompletedOnly(e.target.checked)}
                  className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>Chỉ đơn đã hoàn thành</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-stone-700 font-medium">
                <input
                  type="checkbox"
                  checked={hideZeroSold}
                  onChange={(e) => setHideZeroSold(e.target.checked)}
                  className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>
                  Ẩn SP chưa bán (0 đ)
                  {salesReport.zeroSoldCount > 0 ? ` (${salesReport.zeroSoldCount})` : ''}
                </span>
              </label>
            </div>
          </div>
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[680px] text-xs md:text-sm">
              <thead>
                <tr className="bg-stone-50 text-stone-600 border-b border-stone-200">
                  <th className="p-2.5 sm:p-3 font-semibold sticky left-0 z-10 bg-stone-50 min-w-[148px] max-w-[175px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] md:static md:max-w-none md:shadow-none">
                    Tên sản phẩm
                  </th>
                  <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Giá bán</th>
                  <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Giá vốn</th>
                  <th className="p-2.5 sm:p-3 font-semibold text-center whitespace-nowrap">Đã bán</th>
                  <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Doanh thu</th>
                  <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Giá vốn đã bán</th>
                  <th className="p-2.5 sm:p-3 font-semibold text-right whitespace-nowrap">Lãi mặt hàng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {salesReport.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-stone-500 text-xs">
                      Chưa có mặt hàng nào phát sinh số lượng bán ra theo bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  salesReport.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-stone-50/60">
                      <td className="p-2.5 sm:p-3 font-medium text-stone-900 sticky left-0 z-10 bg-white min-w-[148px] max-w-[175px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] md:static md:max-w-none md:shadow-none">
                        {!row.id.startsWith('extra:') && onQuickSaveProduct ? (
                          <button
                            type="button"
                            onClick={() => scrollToQuickRow(row.id)}
                            className="text-left font-semibold text-[#14532D] hover:text-[#16A34A] cursor-pointer leading-snug"
                          >
                            {row.name}
                          </button>
                        ) : (
                          <span>{row.name}</span>
                        )}
                      </td>
                      <td className="p-2.5 sm:p-3 text-right font-mono tabular-nums text-emerald-700 font-medium whitespace-nowrap">
                        {formatMoneyVN(row.sellPrice)}
                      </td>
                      <td className="p-2.5 sm:p-3 text-right font-mono tabular-nums text-stone-600 whitespace-nowrap">
                        {formatMoneyVN(row.costPrice)}
                      </td>
                      <td className="p-2.5 sm:p-3 text-center font-mono tabular-nums font-bold text-stone-900">
                        {row.soldQty.toLocaleString('vi-VN')}
                      </td>
                      <td className="p-2.5 sm:p-3 text-right font-mono tabular-nums font-semibold text-stone-900 whitespace-nowrap">
                        {formatMoneyVN(row.revenue)}
                      </td>
                      <td className="p-2.5 sm:p-3 text-right font-mono tabular-nums text-amber-700 whitespace-nowrap">
                        {formatMoneyVN(row.cogs)}
                      </td>
                      <td
                        className={`p-2.5 sm:p-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                          row.profit > 0
                            ? 'text-emerald-700'
                            : row.profit < 0
                              ? 'text-rose-700'
                              : 'text-stone-500'
                        }`}
                      >
                        {formatProfitVN(row.profit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-emerald-50 font-bold text-stone-900 border-t-2 border-emerald-200">
                  <td className="p-2.5 sm:p-3 uppercase text-[11px] sm:text-xs sticky left-0 z-10 bg-emerald-50 min-w-[148px] max-w-[175px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] md:static md:max-w-none md:shadow-none">
                    Tổng cộng {completedOnly ? '(hoàn thành)' : '(đơn hợp lệ)'}
                  </td>
                  <td colSpan={2} className="p-2.5 sm:p-3" />
                  <td className="p-2.5 sm:p-3 text-center font-mono tabular-nums">
                    {salesReport.totalSoldQty.toLocaleString('vi-VN')}
                  </td>
                  <td className="p-2.5 sm:p-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatMoneyVN(salesReport.actualRevenue)}
                  </td>
                  <td className="p-2.5 sm:p-3 text-right font-mono tabular-nums text-amber-800 whitespace-nowrap">
                    {formatMoneyVN(salesReport.totalCogs)}
                  </td>
                  <td
                    className={`p-2.5 sm:p-3 text-right font-mono tabular-nums whitespace-nowrap ${
                      salesReport.grossProfit >= 0 ? 'text-emerald-800' : 'text-rose-700'
                    }`}
                  >
                    {formatProfitVN(salesReport.grossProfit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* KHỐI 3: CHỈNH SỬA NHANH TRỰC TIẾP GIÁ BÁN – GIÁ VỐN – TỒN KHO TỪNG SẢN PHẨM */}
      {onQuickSaveProduct && (
        <div className="order-3 bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-emerald-50/70 border-b border-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-[#14532D]">
                ✏️ Sửa Nhanh Giá Bán – Giá Vốn – Tồn Kho Trực Tiếp Trên Từng Sản Phẩm
              </h3>
              <p className="text-[11px] text-stone-600">
                Nhập số mới và bấm &ldquo;Lưu thay đổi&rdquo; để cập nhật tức thì vào bảng tính lãi &amp; Supabase.
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-800 font-semibold">
              Dự kiến tồn kho: {formatMoneyVN(inventoryStats.totalRevenue)} (Lãi tồn {formatMoneyVN(inventoryStats.totalProfit)})
            </span>
          </div>

          <div className="divide-y divide-stone-100">
            {products.map((p) => {
              const d = drafts[p.id] || {
                price: String(p.price),
                costPrice: String(p.costPrice),
                stock: String(p.stock),
                rating: normalizeProductRating(p.rating).toFixed(1),
                soldCount: String(getProductSoldCount(p)),
              };
              const livePrice = Math.max(0, Number(d.price) || 0);
              const liveCost = Math.max(0, Number(d.costPrice) || 0);
              const liveRating = normalizeProductRating(d.rating);
              const liveSold = Math.max(0, Math.round(Number(d.soldCount) || 0));
              const liveUnitProfit = livePrice - liveCost;
              const isDirty =
                livePrice !== Number(p.price) ||
                liveCost !== Number(p.costPrice) ||
                Math.max(0, Math.round(Number(d.stock) || 0)) !== Number(p.stock) ||
                liveRating !== normalizeProductRating(p.rating) ||
                liveSold !== getProductSoldCount(p);

              return (
                <div
                  key={p.id}
                  id={`hltx-react-quick-prod-${p.id}`}
                  className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-stone-50/60"
                >
                  <div className="min-w-0 lg:w-56 shrink-0">
                    <div className="font-bold text-sm text-stone-900 leading-snug">{p.name}</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {p.packaging} · Lãi/SP:{' '}
                      <strong
                        className={`font-mono ${
                          liveUnitProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {formatMoneyVN(liveUnitProfit)}
                      </strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 flex-1">
                    <label className="text-[11px] font-semibold text-stone-600">
                      Giá bán (VNĐ)
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={d.price}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...d, price: e.target.value },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-emerald-300 bg-[#FFFDF7] font-mono text-xs sm:text-sm font-bold text-emerald-800"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-stone-600">
                      Giá vốn / ĐV
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={d.costPrice}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...d, costPrice: e.target.value },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white font-mono text-xs sm:text-sm font-semibold text-stone-800"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-stone-600">
                      Tồn kho
                      <input
                        type="number"
                        min={0}
                        value={d.stock}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...d, stock: e.target.value },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white font-mono text-xs sm:text-sm font-bold text-stone-900"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-amber-800">
                      ★ Sao (1–5)
                      <input
                        type="number"
                        min={1}
                        max={5}
                        step={0.1}
                        value={d.rating}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...d, rating: e.target.value },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-amber-300 bg-amber-50/40 font-mono text-xs sm:text-sm font-bold text-amber-700"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-emerald-800 col-span-2 sm:col-span-1">
                      Đã bán
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={d.soldCount}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...d, soldCount: e.target.value },
                          }))
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50/40 font-mono text-xs sm:text-sm font-bold text-emerald-900"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={savingProductId === p.id}
                    onClick={() => handleQuickSaveRow(p.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] ${
                      isDirty
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                        : 'bg-stone-100 hover:bg-emerald-50 text-stone-700 border border-stone-300'
                    }`}
                  >
                    {savingProductId === p.id ? 'Đang lưu...' : '💾 Lưu thay đổi'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
