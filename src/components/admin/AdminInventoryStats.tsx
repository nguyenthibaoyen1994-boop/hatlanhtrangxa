import React, { useEffect, useMemo, useState } from 'react';
import { ProjectFinanceSettings } from '../../services/financeSyncService';
import { Order, Product } from '../../types';

interface AdminInventoryStatsProps {
  products: Product[];
  orders?: Order[];
  financeSettings?: ProjectFinanceSettings;
  onSaveFinanceSettings?: (settings: ProjectFinanceSettings) => Promise<void>;
  onQuickSaveProduct?: (
    productId: string,
    patch: { price: number; costPrice: number; stock: number }
  ) => Promise<void>;
  onSyncPricingTable?: () => Promise<void>;
}

const formatMoneyVN = (amount: number): string =>
  `${Math.round(Number(amount) || 0).toLocaleString('vi-VN')} đ`;

function normalizeNameKey(name: string): string {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function isOrderCancelled(status: unknown): boolean {
  const s = String(status || '').trim().toLowerCase();
  return s === 'cancelled' || s === 'canceled' || s === 'đã hủy' || s === 'da huy' || s === 'hủy';
}

export const AdminInventoryStats: React.FC<AdminInventoryStatsProps> = ({
  products,
  orders = [],
  financeSettings = { initialCapital: 0, extraCost: 0, capitalNote: '' },
  onSaveFinanceSettings,
  onQuickSaveProduct,
  onSyncPricingTable,
}) => {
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

  // Draft values cho chỉnh sửa nhanh từng sản phẩm (Giá bán, Giá vốn, Tồn kho)
  const [drafts, setDrafts] = useState<
    Record<string, { price: string; costPrice: string; stock: string }>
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
      const next: Record<string, { price: string; costPrice: string; stock: string }> = {};
      products.forEach((p) => {
        next[p.id] = {
          price: String(Number(p.price) || 0),
          costPrice: String(Number(p.costPrice) || 0),
          stock: String(Number(p.stock) || 0),
        };
      });
      // Giữ đồng bộ khi products cập nhật
      void prev;
      return next;
    });
  }, [products]);

  // 1. Tính toán Bán ra - Vốn - Lãi chặt chẽ từ danh sách đơn hàng hợp lệ (loại trừ đơn đã hủy)
  const salesReport = useMemo(() => {
    const validOrders = orders.filter((o) => !isOrderCancelled(o.status));
    const cancelledCount = orders.length - validOrders.length;

    const productById = new Map<string, Product>();
    const productByName = new Map<string, Product>();
    products.forEach((p) => {
      productById.set(p.id, p);
      productByName.set(normalizeNameKey(p.name), p);
    });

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

    // Khởi tạo đủ tất cả sản phẩm đang bán để báo cáo rõ cả mặt hàng chưa phát sinh đơn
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

    let totalSoldQty = 0;
    let totalItemsRevenue = 0;
    let totalOrdersRevenue = 0;
    let totalCogs = 0;

    validOrders.forEach((order) => {
      const orderTotal = Math.max(0, Number(order.totalAmount) || 0);
      totalOrdersRevenue += orderTotal;

      const items = Array.isArray(order.items) ? order.items : [];
      items.forEach((it) => {
        const qty = Math.max(0, Number(it.quantity) || 0);
        if (qty <= 0) return;

        const matched =
          (it.productId ? productById.get(it.productId) : undefined) ||
          productByName.get(normalizeNameKey(it.productName));

        const rowKey = matched ? matched.id : `extra:${normalizeNameKey(it.productName) || it.productId}`;
        const unitSell = Math.max(0, Number(it.unitPrice) || (matched ? Number(matched.price) || 0 : 0));
        // Ưu tiên giá vốn hiện tại Admin đặt cho sản phẩm nếu có, sau đó mới dùng unitCost lưu trên đơn
        const unitCost =
          matched && Number(matched.costPrice) > 0
            ? Number(matched.costPrice)
            : Math.max(0, Number(it.unitCost) || 0);

        const lineRev = unitSell * qty;
        const lineCogs = unitCost * qty;
        const lineProfit = lineRev - lineCogs;

        totalSoldQty += qty;
        totalItemsRevenue += lineRev;
        totalCogs += lineCogs;

        const existing = rowMap.get(rowKey) || {
          id: rowKey,
          name: matched ? matched.name : it.productName || 'Sản phẩm khác',
          sellPrice: unitSell,
          costPrice: unitCost,
          soldQty: 0,
          revenue: 0,
          cogs: 0,
          profit: 0,
        };
        existing.soldQty += qty;
        existing.revenue += lineRev;
        existing.cogs += lineCogs;
        existing.profit += lineProfit;
        rowMap.set(rowKey, existing);
      });
    });

    const actualRevenue = totalOrdersRevenue > 0 ? totalOrdersRevenue : totalItemsRevenue;
    const grossProfit = actualRevenue - totalCogs;
    const grossMarginPercent =
      actualRevenue > 0 ? ((grossProfit / actualRevenue) * 100).toFixed(1) : '0.0';

    const totalCapital =
      Math.max(0, Number(financeSettings.initialCapital) || 0) +
      Math.max(0, Number(financeSettings.extraCost) || 0);
    const capitalBalance = actualRevenue - totalCapital;
    const capitalRecoveryPercent =
      totalCapital > 0 ? ((actualRevenue / totalCapital) * 100).toFixed(1) : null;

    return {
      validOrderCount: validOrders.length,
      cancelledCount,
      totalSoldQty,
      actualRevenue,
      totalCogs,
      grossProfit,
      grossMarginPercent,
      totalCapital,
      capitalBalance,
      capitalRecoveryPercent,
      rows: Array.from(rowMap.values()),
    };
  }, [orders, products, financeSettings.initialCapital, financeSettings.extraCost]);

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
      await onQuickSaveProduct(productId, {
        price: Math.max(0, Math.round(Number(d.price) || 0)),
        costPrice: Math.max(0, Math.round(Number(d.costPrice) || 0)),
        stock: Math.max(0, Math.round(Number(d.stock) || 0)),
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

  return (
    <div className="mb-6 space-y-5">
      {/* KHỐI 1: THIẾT LẬP TIỀN VỐN BAN ĐẦU & CHI PHÍ PHÁT SINH (SV_STARTUP) */}
      {onSaveFinanceSettings && (
        <form
          onSubmit={handleSaveFinance}
          className="bg-white rounded-2xl border border-emerald-200 p-4 sm:p-5 shadow-xs space-y-3.5"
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
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#14532D]">
              📊 Báo Cáo Bán Ra – Vốn – Lãi Thực Tế (Minh Bạch SV_STARTUP)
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

        {/* 6 Thẻ chỉ số Bán ra - Vốn - Lãi rõ ràng, không nhầm lẫn */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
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
          <div className="px-4 py-2.5 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-stone-800">
              Chi tiết Bán ra – Giá vốn – Lãi theo từng mặt hàng
            </span>
            <span className="text-[11px] text-stone-500">Vuốt ngang trên điện thoại để xem đủ cột</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px] text-xs md:text-sm">
              <thead>
                <tr className="bg-stone-50/80 text-stone-600 border-b border-stone-200">
                  <th className="p-3 font-semibold">Tên sản phẩm</th>
                  <th className="p-3 font-semibold text-right">Giá bán</th>
                  <th className="p-3 font-semibold text-right">Giá vốn</th>
                  <th className="p-3 font-semibold text-center">Đã bán</th>
                  <th className="p-3 font-semibold text-right">Doanh thu</th>
                  <th className="p-3 font-semibold text-right">Giá vốn đã bán</th>
                  <th className="p-3 font-semibold text-right">Lãi mặt hàng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {salesReport.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-stone-50/60">
                    <td className="p-3 font-medium text-stone-900">{row.name}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-emerald-700 font-medium whitespace-nowrap">
                      {formatMoneyVN(row.sellPrice)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-stone-600 whitespace-nowrap">
                      {formatMoneyVN(row.costPrice)}
                    </td>
                    <td className="p-3 text-center font-mono tabular-nums font-bold text-stone-900">
                      {row.soldQty.toLocaleString('vi-VN')}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-semibold text-stone-900 whitespace-nowrap">
                      {formatMoneyVN(row.revenue)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-amber-700 whitespace-nowrap">
                      {formatMoneyVN(row.cogs)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-emerald-700 whitespace-nowrap">
                      {formatMoneyVN(row.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-emerald-50/90 font-bold text-stone-900 border-t-2 border-emerald-200">
                  <td colSpan={3} className="p-3 uppercase text-xs">
                    Tổng cộng bán ra (đơn hợp lệ)
                  </td>
                  <td className="p-3 text-center font-mono tabular-nums">
                    {salesReport.totalSoldQty.toLocaleString('vi-VN')}
                  </td>
                  <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatMoneyVN(salesReport.actualRevenue)}
                  </td>
                  <td className="p-3 text-right font-mono tabular-nums text-amber-800 whitespace-nowrap">
                    {formatMoneyVN(salesReport.totalCogs)}
                  </td>
                  <td className="p-3 text-right font-mono tabular-nums text-emerald-800 whitespace-nowrap">
                    {formatMoneyVN(salesReport.grossProfit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* KHỐI 3: CHỈNH SỬA NHANH TRỰC TIẾP GIÁ BÁN – GIÁ VỐN – TỒN KHO TỪNG SẢN PHẨM */}
      {onQuickSaveProduct && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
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
              };
              const livePrice = Math.max(0, Number(d.price) || 0);
              const liveCost = Math.max(0, Number(d.costPrice) || 0);
              const liveUnitProfit = livePrice - liveCost;
              const isDirty =
                livePrice !== Number(p.price) ||
                liveCost !== Number(p.costPrice) ||
                Math.max(0, Math.round(Number(d.stock) || 0)) !== Number(p.stock);

              return (
                <div
                  key={p.id}
                  className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-stone-50/60"
                >
                  <div className="min-w-0 lg:w-64 shrink-0">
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

                  <div className="grid grid-cols-3 gap-2 flex-1">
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
                      Tồn kho / Mở bán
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
