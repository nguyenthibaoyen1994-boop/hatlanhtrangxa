import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  Package,
  TrendingUp,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../../data/seedData';
import { formatDateTimeVN, formatVND } from '../../services/dataService';
import { AdminTab, Order, Product, ProductionBatch, RawMaterial } from '../../types';

interface OverviewTabProps {
  orders: Order[];
  batches: ProductionBatch[];
  materials: RawMaterial[];
  products: Product[];
  onNavigateTab: (tab: AdminTab) => void;
}

type TimeRange = 'today' | 'month' | 'all';

const STATUS_TEXT: Record<Order['status'], string> = {
  new: 'Mới đặt',
  making: 'Đang làm mẻ mới',
  shipping: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

export function OverviewTab({
  orders,
  batches,
  materials,
  products,
  onNavigateTab,
}: OverviewTabProps) {
  const [range, setRange] = useState<TimeRange>('month');

  const filteredData = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = now.toISOString().slice(0, 7);

    const matchesDate = (isoOrDate: string) => {
      if (range === 'all') return true;
      const datePart = isoOrDate.slice(0, 10);
      if (range === 'today') return datePart === todayStr;
      return datePart.startsWith(monthStr);
    };

    const validOrders = orders.filter((o) => o.status !== 'cancelled' && matchesDate(o.createdAt));
    const filteredBatches = batches.filter((b) => matchesDate(b.roastedDate || b.createdAt));

    const completedOrders = validOrders.filter((o) => o.status === 'completed');
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const completedRevenue = completedOrders.reduce((s, o) => s + o.totalAmount, 0);

    // Chi phí nguyên liệu tính từ giá vốn hàng bán trong kỳ + thống kê chi phí mẻ rang trong kỳ
    const cogsFromOrders = validOrders.reduce((s, o) => s + (o.totalCost || 0), 0);
    const batchMaterialSpend = filteredBatches.reduce((s, b) => s + b.totalMaterialCost, 0);
    const materialCostMetric = cogsFromOrders > 0 ? cogsFromOrders : batchMaterialSpend;

    const netProfit = totalRevenue - materialCostMetric;
    const profitMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

    // Pending orders across entire system (always actionable)
    const pendingOrders = orders.filter((o) => o.status === 'new' || o.status === 'making');
    const shippingOrders = orders.filter((o) => o.status === 'shipping');

    // Category revenue & cost breakdown
    const productById = new Map(products.map((p) => [p.id, p]));
    const catMap = new Map<string, { label: string; revenue: number; cost: number; units: number }>();

    validOrders.forEach((order) => {
      order.items.forEach((item) => {
        const prod = productById.get(item.productId);
        const catKey = prod?.category || 'muoi-vung';
        const label = CATEGORY_LABELS[catKey] || 'Khác';
        const prev = catMap.get(catKey) || { label, revenue: 0, cost: 0, units: 0 };
        prev.revenue += item.unitPrice * item.quantity;
        prev.cost += item.unitCost * item.quantity;
        prev.units += item.quantity;
        catMap.set(catKey, prev);
      });
    });

    const categoryBreakdown = Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue);

    return {
      validOrders,
      totalRevenue,
      completedRevenue,
      materialCostMetric,
      batchMaterialSpend,
      netProfit,
      profitMargin,
      pendingOrders,
      shippingOrders,
      categoryBreakdown,
      batchCount: filteredBatches.length,
    };
  }, [orders, batches, products, range]);

  const lowStockMaterials = useMemo(
    () => materials.filter((m) => m.quantity <= m.minThreshold),
    [materials]
  );

  const maxCategoryRevenue = Math.max(
    1,
    ...filteredData.categoryBreakdown.map((c) => c.revenue)
  );

  return (
    <div className="space-y-6">
      {/* Header Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#1C2A1E]">
            Báo cáo tài chính & hiệu quả xưởng rang
          </h2>
          <p className="text-xs text-[#526355] mt-0.5">
            Tự động đồng bộ từ đơn hàng (Web, Zalo, Facebook) và nhật ký mẻ sản xuất.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#E8F5E9]/70 rounded-lg self-start sm:self-auto"
          role="tablist"
          aria-label="Lọc theo thời gian"
        >
          {(
            [
              { id: 'today', label: 'Hôm nay' },
              { id: 'month', label: 'Tháng này' },
              { id: 'all', label: 'Tất cả' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={range === item.id}
              onClick={() => setRange(item.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                range === item.id
                  ? 'bg-[#2E7D32] text-white'
                  : 'text-[#1C2A1E]/75 hover:text-[#2E7D32]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#2E7D32]/15 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#526355]">
            <span>Doanh thu bán hàng</span>
            <DollarSign className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#2E7D32]">
            {formatVND(filteredData.totalRevenue)}
          </p>
          <p className="text-xs text-[#526355]">
            Đã hoàn thành:{' '}
            <span className="font-mono tabular-nums font-medium text-[#1C2A1E]">
              {formatVND(filteredData.completedRevenue)}
            </span>
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#2E7D32]/15 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#526355]">
            <span>Chi phí nguyên liệu & bao bì</span>
            <Package className="w-4 h-4 text-[#D97706]" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#1C2A1E]">
            {formatVND(filteredData.materialCostMetric)}
          </p>
          <p className="text-xs text-[#526355]">
            {filteredData.batchCount} mẻ rang ({formatVND(filteredData.batchMaterialSpend)})
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#2E7D32]/15 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#526355]">
            <span>Lợi nhuận thực tế</span>
            <TrendingUp className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#D97706]">
            {formatVND(filteredData.netProfit)}
          </p>
          <p className="text-xs text-[#526355]">
            Biên lợi nhuận gộp:{' '}
            <span className="font-mono tabular-nums font-semibold text-[#2E7D32]">
              {filteredData.profitMargin}%
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left bg-white rounded-xl border border-[#2E7D32]/15 hover:border-[#2E7D32]/40 p-5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#526355]">
            <span>Đơn chờ xử lý</span>
            <Clock className="w-4 h-4 text-[#D97706]" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#1C2A1E]">
            {filteredData.pendingOrders.length}{' '}
            <span className="text-sm font-sans font-medium text-[#526355]">đơn</span>
          </p>
          <p className="text-xs text-[#2E7D32] font-medium inline-flex items-center gap-1">
            <span>{filteredData.shippingOrders.length} đơn đang giao · Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </p>
        </button>
      </div>

      {/* Middle Analytical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Revenue vs Cost Breakdown */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#2E7D32]/15 p-5 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#1C2A1E]">
                Doanh thu & Chi phí theo dòng sản phẩm
              </h3>
              <p className="text-xs text-[#526355] mt-0.5">
                So sánh doanh thu bán ra (xanh lá) và giá vốn nguyên liệu (vàng nâu)
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#526355] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#2E7D32]" />
                Doanh thu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]/80" />
                Chi phí
              </span>
            </div>
          </div>

          {filteredData.categoryBreakdown.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#526355]">
              Chưa có đơn hàng phát sinh trong khoảng thời gian đã chọn.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredData.categoryBreakdown.map((item) => {
                const revWidth = Math.max(6, Math.round((item.revenue / maxCategoryRevenue) * 100));
                const costWidth = Math.max(4, Math.round((item.cost / maxCategoryRevenue) * 100));
                const profit = item.revenue - item.cost;

                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1C2A1E]">
                        {item.label}{' '}
                        <span className="font-mono font-normal text-[#526355]">
                          ({item.units} sp)
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[#2E7D32] font-semibold">
                        {formatVND(item.revenue)}{' '}
                        <span className="text-[#526355] font-normal">
                          · Lãi {formatVND(profit)}
                        </span>
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2.5 w-full bg-[#F7F4EA] rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#2E7D32] rounded-sm transition-all duration-300"
                          style={{ width: `${revWidth}%` }}
                        />
                      </div>
                      <div className="h-1.5 w-full bg-[#F7F4EA] rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#D97706]/80 rounded-sm transition-all duration-300"
                          style={{ width: `${costWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock Raw Materials Alert */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#2E7D32]/15 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#1C2A1E]">
                  Cảnh báo tồn kho nguyên liệu
                </h3>
                <p className="text-xs text-[#526355] mt-0.5">
                  Các nguyên liệu chạm ngưỡng cần nhập thêm
                </p>
              </div>
              {lowStockMaterials.length > 0 && (
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
              )}
            </div>

            {lowStockMaterials.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#E8F5E9]/60 text-xs text-[#2E7D32] font-medium">
                Toàn bộ {materials.length} loại nguyên liệu đều trên mức an toàn.
              </div>
            ) : (
              <div className="divide-y divide-[#2E7D32]/10">
                {lowStockMaterials.map((mat) => (
                  <div key={mat.id} className="py-3 first:pt-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C2A1E] truncate">{mat.name}</p>
                      <p className="text-xs text-[#526355]">
                        Định mức tối thiểu: {mat.minThreshold} {mat.unit}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums text-sm font-bold text-[#B45309]">
                        {mat.quantity} {mat.unit}
                      </p>
                      <p className="text-[11px] text-[#B45309]">Cần nhập thêm</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className="w-full py-2.5 px-4 rounded-lg border border-[#2E7D32]/25 text-xs font-semibold text-[#2E7D32] hover:bg-[#E8F5E9] transition-colors cursor-pointer"
          >
            Mở Kho Nguyên Liệu & Ghi nhận mẻ rang
          </button>
        </div>
      </div>

      {/* Recent Orders Quick Table */}
      <div className="bg-white rounded-xl border border-[#2E7D32]/15 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E7D32]/12 flex items-center justify-between gap-4">
          <h3 className="text-sm font-bold text-[#1C2A1E]">Đơn hàng gần đây</h3>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
          >
            Quản lý tất cả đơn hàng
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#2E7D32]/10 text-xs text-[#526355] bg-[#FFFDF7]">
                <th className="py-3 px-4 font-semibold">Mã đơn</th>
                <th className="py-3 px-4 font-semibold">Khách hàng</th>
                <th className="py-3 px-4 font-semibold">Kênh</th>
                <th className="py-3 px-4 font-semibold">Trạng thái</th>
                <th className="py-3 px-4 font-semibold text-right">Tổng tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E7D32]/10">
              {orders.slice(0, 5).map((order) => (
                <tr key={order.id} className="hover:bg-[#FFFDF7] transition-colors">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1C2A1E] whitespace-nowrap">
                    {order.orderCode}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#1C2A1E]">{order.customerName}</p>
                    <p className="text-xs text-[#526355]">{formatDateTimeVN(order.createdAt)}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#526355] capitalize">{order.source}</td>
                  <td className="py-3 px-4 text-xs font-medium text-[#1C2A1E] whitespace-nowrap">
                    {STATUS_TEXT[order.status]}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#2E7D32] whitespace-nowrap">
                    {formatVND(order.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
