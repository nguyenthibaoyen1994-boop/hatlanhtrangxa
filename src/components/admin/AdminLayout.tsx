import React from 'react';
import {
  BarChart3,
  ClipboardList,
  Download,
  KeyRound,
  LogOut,
  Package,
  Phone,
  RotateCcw,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { CONTACT_PHONE } from '../../data/seedData';
import { OFFICIAL_BRAND_LOGO_DATA_URL } from '../../data/brandLogoBase64';
import { AdminTab } from '../../types';

interface AdminLayoutProps {
  activeTab: AdminTab;
  adminName: string;
  onChangeTab: (tab: AdminTab) => void;
  onExitAdmin: () => void;
  onLogout: () => void;
  onResetDemo: () => void;
  onExportHtml?: () => void;
  isExportingHtml?: boolean;
  onOpenOrdersModal?: () => void;
  pendingOrderCount: number;
  lowStockCount: number;
  children: React.ReactNode;
}

const TAB_CONFIG: Array<{
  id: AdminTab;
  label: string;
  shortLabel: string;
  breadcrumb: string;
  icon: typeof BarChart3;
}> = [
  {
    id: 'products',
    label: 'Sản phẩm & Giá bán',
    shortLabel: 'Sản phẩm',
    breadcrumb: 'Danh mục, giá bán & hiển thị gian hàng',
    icon: ShoppingBag,
  },
  {
    id: 'orders',
    label: 'Quản lý Đơn hàng',
    shortLabel: 'Đơn hàng',
    breadcrumb: 'Đơn hàng từ Web, Zalo & Facebook',
    icon: ClipboardList,
  },
  {
    id: 'inventory',
    label: 'Kho & Mẻ sản xuất',
    shortLabel: 'Kho & Mẻ rang',
    breadcrumb: 'Kho nguyên liệu & nhật ký mẻ rang QR',
    icon: Package,
  },
  {
    id: 'overview',
    label: 'Doanh thu & Lợi nhuận',
    shortLabel: 'Tổng quan',
    breadcrumb: 'Báo cáo tài chính & vận hành',
    icon: BarChart3,
  },
];

export function AdminLayout({
  activeTab,
  adminName,
  onChangeTab,
  onExitAdmin,
  onLogout,
  onResetDemo,
  onExportHtml,
  isExportingHtml = false,
  onOpenOrdersModal,
  pendingOrderCount,
  lowStockCount,
  children,
}: AdminLayoutProps) {
  const currentTabMeta = TAB_CONFIG.find((t) => t.id === activeTab) || TAB_CONFIG[0];

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#1C2A1E] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#2E7D32]/12">
        <div className="h-16 px-4 flex items-center gap-2.5 border-b border-[#2E7D32]/10">
          <div className="w-10 h-10 rounded-full bg-white p-[2.5px] border border-amber-400/90 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={OFFICIAL_BRAND_LOGO_DATA_URL}
              alt="Logo Hạt Lành Tràng Xá"
              className="w-full h-full object-contain block"
            />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#2E7D32] truncate">
              HẠT LÀNH TRÀNG XÁ
            </p>
            <p className="text-[11px] text-[#526355] truncate flex items-center gap-1">
              <KeyRound className="w-3 h-3 text-[#D97706] shrink-0" />
              <span>Quản trị viên: {adminName}</span>
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Điều hướng quản trị">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const badgeCount =
              tab.id === 'orders'
                ? pendingOrderCount
                : tab.id === 'inventory'
                ? lowStockCount
                : 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#E8F5E9] text-[#2E7D32] font-semibold'
                    : 'text-[#526355] hover:bg-[#F7F4EA] hover:text-[#1C2A1E]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] font-semibold ${
                      tab.id === 'inventory' ? 'text-[#D97706]' : 'text-[#2E7D32]'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#2E7D32]/10 space-y-2">
          {onExportHtml && (
            <button
              type="button"
              onClick={onExportHtml}
              disabled={isExportingHtml}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] disabled:opacity-60 text-[#14532D] text-xs font-extrabold transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{isExportingHtml ? 'Đang xuất HTML...' : 'Xuất file HTML'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span>Xem Gian hàng khách</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất Quản trị</span>
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs text-[#526355] hover:bg-[#F7F4EA] hover:text-[#1C2A1E] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục dữ liệu mẫu</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar with Contextual Breadcrumb */}
        <header className="sticky top-0 z-30 bg-[#FFFDF7]/95 backdrop-blur-sm border-b border-[#2E7D32]/12">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#526355]">
                <span className="font-semibold text-[#2E7D32] whitespace-nowrap">
                  Quản trị viên {adminName}
                </span>
                <span aria-hidden="true">·</span>
                <a
                  href={`tel:${CONTACT_PHONE}`}
                  className="inline-flex items-center gap-1 font-mono font-semibold text-[#2E7D32] hover:underline whitespace-nowrap"
                >
                  <Phone className="w-3 h-3" />
                  <span>{CONTACT_PHONE}</span>
                </a>
                <span aria-hidden="true" className="hidden sm:inline">/</span>
                <span className="truncate hidden sm:inline">{currentTabMeta.breadcrumb}</span>
              </div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#1C2A1E] truncate">
                {currentTabMeta.label}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onOpenOrdersModal && (
                <button
                  type="button"
                  onClick={onOpenOrdersModal}
                  className="relative inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-[#14532D] hover:bg-[#0F3D21] text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] shadow-xs"
                >
                  {pendingOrderCount > 0 && (
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-85" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                    </span>
                  )}
                  <span className="hidden sm:inline">
                    📦 Quản lý Đơn hàng ({pendingOrderCount})
                  </span>
                  <span className="sm:hidden">📦 ({pendingOrderCount})</span>
                </button>
              )}
              {onExportHtml && (
                <button
                  type="button"
                  onClick={onExportHtml}
                  disabled={isExportingHtml}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] disabled:opacity-60 text-[#14532D] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] shadow-xs"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">
                    {isExportingHtml ? 'Đang xuất HTML...' : 'Xuất file HTML'}
                  </span>
                  <span className="sm:hidden">
                    {isExportingHtml ? 'Đang xuất...' : 'Xuất HTML'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitAdmin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2E7D32]/25 text-[#2E7D32] hover:bg-[#E8F5E9] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
              >
                <Store className="w-4 h-4" />
                <span>Xem Gian hàng</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Đăng xuất Quản trị"
                aria-label="Đăng xuất Quản trị"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 transition-colors cursor-pointer lg:hidden"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Tab Bar */}
          <div className="lg:hidden border-t border-[#2E7D32]/10 bg-white px-2 py-1.5 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 min-w-max">
              {TAB_CONFIG.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#2E7D32] text-white'
                        : 'text-[#526355] hover:bg-[#E8F5E9]/70'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
