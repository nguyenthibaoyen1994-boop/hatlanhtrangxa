import React, { useMemo } from 'react';
import { Product } from '../../types';

interface AdminInventoryStatsProps {
  products: Product[];
}

export const AdminInventoryStats: React.FC<AdminInventoryStatsProps> = ({ products }) => {
  const stats = useMemo(
    () =>
      products.reduce(
        (acc, item) => {
          const price = Number(item.price) || 0;
          const cost = Number(item.costPrice) || 0;
          const stock = Number(item.stock) || 0;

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

  const marginPercent =
    stats.totalRevenue > 0
      ? ((stats.totalProfit / stats.totalRevenue) * 100).toFixed(1)
      : '0';

  return (
    <div className="mb-6 space-y-4">
      {/* 4 Thẻ chỉ số tổng hợp (2 cột trên điện thoại, 4 cột trên máy tính) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
          <div className="text-xs text-stone-500">Tổng hàng tồn kho</div>
          <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-stone-900 mt-1">
            {stats.totalStock.toLocaleString('vi-VN')}{' '}
            <span className="text-xs font-sans font-normal">hũ</span>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
          <div className="text-xs text-stone-500">Tổng vốn tồn kho</div>
          <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-amber-700 mt-1">
            {stats.totalCost.toLocaleString('vi-VN')}đ
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
          <div className="text-xs text-stone-500">Doanh thu dự kiến</div>
          <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-emerald-700 mt-1">
            {stats.totalRevenue.toLocaleString('vi-VN')}đ
          </div>
        </div>

        <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 shadow-xs">
          <div className="text-xs text-emerald-800">
            Lợi nhuận dự kiến ({marginPercent}%)
          </div>
          <div className="text-lg md:text-2xl font-mono tabular-nums font-bold text-emerald-900 mt-1">
            {stats.totalProfit.toLocaleString('vi-VN')}đ
          </div>
        </div>
      </div>

      {/* Bảng thống kê chi tiết từng mặt hàng (Cuộn ngang đầy đủ trên điện thoại) */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px] text-xs md:text-sm">
            <thead>
              <tr className="bg-stone-50 text-stone-600 border-b border-stone-200">
                <th className="p-3 font-semibold">Sản phẩm</th>
                <th className="p-3 font-semibold text-center">Tồn kho</th>
                <th className="p-3 font-semibold text-right">Vốn / SP</th>
                <th className="p-3 font-semibold text-right">Bán / SP</th>
                <th className="p-3 font-semibold text-right">Lãi / SP</th>
                <th className="p-3 font-semibold text-right">Tổng vốn tồn</th>
                <th className="p-3 font-semibold text-right">Tổng thu dự kiến</th>
                <th className="p-3 font-semibold text-right">Tổng lãi dự kiến</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.map((item) => {
                const price = Number(item.price) || 0;
                const cost = Number(item.costPrice) || 0;
                const stock = Number(item.stock) || 0;
                const unitProfit = price - cost;

                return (
                  <tr key={item.id} className="hover:bg-stone-50/60">
                    <td className="p-3 font-medium text-stone-900">{item.name}</td>
                    <td className="p-3 text-center font-mono tabular-nums font-bold">
                      {stock.toLocaleString('vi-VN')}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-stone-600 whitespace-nowrap">
                      {cost.toLocaleString('vi-VN')}đ
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-emerald-700 font-medium whitespace-nowrap">
                      {price.toLocaleString('vi-VN')}đ
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-amber-700 whitespace-nowrap">
                      {unitProfit.toLocaleString('vi-VN')}đ
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-stone-700 whitespace-nowrap">
                      {(cost * stock).toLocaleString('vi-VN')}đ
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                      {(price * stock).toLocaleString('vi-VN')}đ
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-emerald-700 whitespace-nowrap">
                      {(unitProfit * stock).toLocaleString('vi-VN')}đ
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-emerald-50/90 font-bold text-stone-900 border-t-2 border-emerald-200">
                <td className="p-3 uppercase text-xs">Tổng cộng toàn bộ</td>
                <td className="p-3 text-center font-mono tabular-nums">
                  {stats.totalStock.toLocaleString('vi-VN')}
                </td>
                <td colSpan={3} />
                <td className="p-3 text-right font-mono tabular-nums text-amber-800 whitespace-nowrap">
                  {stats.totalCost.toLocaleString('vi-VN')}đ
                </td>
                <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                  {stats.totalRevenue.toLocaleString('vi-VN')}đ
                </td>
                <td className="p-3 text-right font-mono tabular-nums text-emerald-800 whitespace-nowrap">
                  {stats.totalProfit.toLocaleString('vi-VN')}đ
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
