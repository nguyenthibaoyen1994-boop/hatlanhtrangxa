import { LogOut, Search, ShoppingBag, X } from 'lucide-react';
import { CONTACT_PHONE } from '../../data/seedData';
import { StorefrontNav } from '../../types';
import { useOfficialBrandLogo } from './BrandLogo';

interface StorefrontHeaderProps {
  activeNav: StorefrontNav;
  onSelectNav: (nav: StorefrontNav) => void;
  cartCount: number;
  isAuthenticated: boolean;
  onOpenCart: () => void;
  onOpenOrderLookup?: () => void;
  onRequestAdminAccess: () => void;
  onLogout: () => void;
  onExportHtml?: () => void;
  onSyncSupabase?: () => void;
  isExportingHtml?: boolean;
  pendingOrdersCount?: number;
  onOpenOrdersModal?: () => void;
  mobileSearchQuery?: string;
  onMobileSearchChange?: (value: string) => void;
  onMobileGoAccount?: () => void;
  onMobileGoHome?: () => void;
  activeQuickTab?: ProjectQuickTabId;
}

export type ProjectQuickTabId =
  | 'products'
  | 'hat-map'
  | 'hat-story'
  | 'pitch'
  | 'qr-passport'
  | 'evidence'
  | 'makers';

// Danh sách các tab điều hướng dự án Hạt Lành Tràng Xá (vuốt ngang mượt, không xuống dòng)
const TABS: { id: ProjectQuickTabId; label: string; nav: StorefrontNav }[] = [
  { id: 'products', label: 'Sản phẩm', nav: 'products' },
  { id: 'hat-map', label: 'Hạt Map', nav: 'map' },
  { id: 'hat-story', label: 'Hạt Story', nav: 'story' },
  { id: 'pitch', label: 'Gọi vốn', nav: 'pitch' },
  { id: 'qr-passport', label: 'Hộ chiếu QR', nav: 'passport' },
  { id: 'evidence', label: 'Minh chứng', nav: 'evidence' },
  { id: 'makers', label: 'Người gieo hạt', nav: 'makers' },
];

const NAV_ITEMS: { id: StorefrontNav; label: string }[] = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'products', label: 'Sản phẩm' },
  { id: 'makers', label: 'Người gieo hạt' },
  { id: 'evidence', label: 'Minh chứng' },
  { id: 'passport', label: 'Passport' },
  { id: 'qr', label: 'Quét QR' },
  { id: 'map', label: 'Hạt Map' },
  { id: 'story', label: 'Hạt Story' },
  { id: 'pitch', label: 'Pitch' },
  { id: 'brandhub', label: 'Brand Hub' },
];

export function StorefrontHeader({
  activeNav,
  onSelectNav,
  cartCount,
  isAuthenticated,
  onOpenCart,
  onOpenOrderLookup,
  onRequestAdminAccess,
  onLogout,
  onExportHtml,
  onSyncSupabase,
  isExportingHtml = false,
  pendingOrdersCount = 0,
  onOpenOrdersModal,
  mobileSearchQuery = '',
  onMobileSearchChange,
  onMobileGoAccount,
  onMobileGoHome,
  activeQuickTab,
}: StorefrontHeaderProps) {
  const { logoSrc } = useOfficialBrandLogo();
  const canShowAdminTools =
    isAuthenticated ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('edit') === '1');

  const resolvedQuickTab: ProjectQuickTabId | '' =
    activeQuickTab ||
    (activeNav === 'products'
      ? 'products'
      : activeNav === 'map'
        ? 'hat-map'
        : activeNav === 'story'
          ? 'hat-story'
          : activeNav === 'pitch' || activeNav === 'brandhub'
            ? 'pitch'
            : activeNav === 'passport' || activeNav === 'qr'
              ? 'qr-passport'
              : activeNav === 'evidence'
                ? 'evidence'
                : activeNav === 'makers'
                  ? 'makers'
                  : '');

  return (
    <header className="sticky top-0 z-40 bg-white/95 md:bg-[#F0FDF4]/95 backdrop-blur-md border-b border-emerald-100 md:border-emerald-300/80 shadow-2xs">
      {/* MOBILE COMPACT 2-ROW HEADER (< 768px) */}
      <div className="md:hidden px-3 py-2.5 space-y-2">
        {/* Row 1: Logo + Brand Title on left; Tra cứu đơn + conditional Admin badge on right */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (onMobileGoHome ? onMobileGoHome() : onSelectNav('home'))}
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] rounded-lg"
          >
            <span className="w-9 h-9 rounded-full bg-white p-[2px] flex items-center justify-center shrink-0 border border-amber-400/90 shadow-xs overflow-hidden">
              <img
                src={logoSrc}
                alt="Logo Hạt Lành Tràng Xá"
                className="w-full h-full object-contain block"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[14.5px] font-extrabold tracking-tight text-[#14532D] leading-tight truncate">
                Hạt Lành Tràng Xá
              </span>
              <span className="block text-[10.5px] font-medium text-[#16A34A] leading-tight truncate mt-0.5">
                Gieo Giá Trị Vàng • Thái Nguyên
              </span>
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onMobileGoAccount
                  ? onMobileGoAccount()
                  : onOpenOrderLookup
                    ? onOpenOrderLookup()
                    : onOpenCart()
              }
              title="Tra cứu đơn hàng online"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-bold bg-[#F0FDF4] active:bg-[#DCFCE7] text-[#14532D] border border-emerald-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
            >
              <Search className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Tra cứu đơn</span>
            </button>

            {canShowAdminTools && (
              <button
                type="button"
                onClick={onRequestAdminAccess}
                className="inline-flex items-center px-2.5 py-1.5 rounded-full text-[11px] font-extrabold bg-[#15803D] text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] shadow-2xs"
              >
                Admin
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Rounded Quick Search Bar */}
        {onMobileSearchChange && (
          <div className="relative">
            <Search className="w-4 h-4 text-[#526355] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={mobileSearchQuery}
              onChange={(e) => onMobileSearchChange(e.target.value)}
              placeholder="Tìm Muối vừng, Kẹo lạc, Bột ngũ cốc, Sữa hạt..."
              aria-label="Tìm kiếm nhanh sản phẩm"
              className="w-full h-9 pl-9 pr-8 rounded-full bg-[#F4F8F4] border border-emerald-200/80 text-[13px] text-[#14532D] placeholder:text-[#6B7C6E] focus:outline-none focus:bg-white focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 transition-colors"
            />
            {mobileSearchQuery.trim().length > 0 && (
              <button
                type="button"
                onClick={() => onMobileSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="w-6 h-6 rounded-full bg-emerald-100 text-[#14532D] flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP & TABLET HEADER (>= 768px) — PRESERVED */}
      <div className="hidden md:flex max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2 lg:py-0 flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
        {/* Zone 1: Official Emblem Logo + Brand Wordmark + Slogan */}
        <button
          type="button"
          onClick={() => onSelectNav('home')}
          className="flex items-center gap-2 sm:gap-2.5 text-left min-w-0 shrink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] rounded-md"
        >
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white p-[2.5px] flex items-center justify-center shrink-0 border border-amber-400/90 shadow-xs overflow-hidden">
            <img
              src={logoSrc}
              alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
              className="w-full h-full object-contain block"
            />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[clamp(14px,4vw,16px)] sm:text-base font-bold tracking-tight text-[#14532D] leading-tight">
              HẠT LÀNH TRÀNG XÁ
            </span>
            <span className="block text-[10px] font-bold tracking-wide sm:tracking-wider uppercase text-[#16A34A] mt-0.5 leading-snug whitespace-normal sm:whitespace-nowrap">
              GIEO GIÁ TRỊ VÀNG · SĐT: {CONTACT_PHONE}
            </span>
          </span>
        </button>

        {/* Zone 2: Desktop Single-Line Portal Navigation */}
        <nav
          aria-label="Điều hướng cổng thương hiệu"
          className="hidden lg:flex items-center gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#16A34A] text-white shadow-2xs'
                    : 'text-[#14532D] hover:bg-emerald-200/70'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Lookup + Cart + Admin Access */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto sm:ml-0">
          {onOpenOrderLookup && (
            <button
              type="button"
              onClick={onOpenOrderLookup}
              title="Tra cứu hành trình đơn hàng & mã vận đơn Viettel Post"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-extrabold bg-white hover:bg-[#DCFCE7] text-[#14532D] border border-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px] shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-[#16A34A]" />
              <span className="hidden sm:inline">Tra cứu đơn</span>
              <span className="sm:hidden">Tra đơn</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-bold bg-[#22C55E] hover:bg-[#16A34A] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px] shadow-2xs"
            aria-label={`Mở bảng đặt hàng nhanh, hiện đang chọn ${cartCount} sản phẩm`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Đặt nhanh</span>
            {cartCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] bg-white text-[#15803D] px-1.5 py-0.5 rounded font-black leading-none">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onRequestAdminAccess}
            className={`px-3 sm:px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px] ${
              isAuthenticated
                ? 'bg-[#15803D] text-white border-[#15803D] hover:bg-[#14532D]'
                : 'bg-white text-[#14532D] border-emerald-400 hover:bg-[#DCFCE7]'
            }`}
          >
            Admin
          </button>

          {isAuthenticated && onOpenOrdersModal && (
            <button
              type="button"
              onClick={onOpenOrdersModal}
              title="Mở bảng Quản lý Đơn hàng & Đóng gói tức thì"
              className="relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-extrabold bg-[#14532D] hover:bg-[#0F3D21] text-white border border-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px] shadow-2xs"
            >
              {pendingOrdersCount > 0 && (
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-85" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                </span>
              )}
              <span>📦 Quản lý Đơn hàng ({pendingOrdersCount})</span>
            </button>
          )}

          {/* Chỉ hiển thị nút Tải HTML và Supabase khi là Admin hoặc có ?edit=1 */}
          {canShowAdminTools && (
            <div className="flex items-center gap-2 shrink-0">
              {onSyncSupabase && (
                <button
                  type="button"
                  onClick={onSyncSupabase}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs sm:text-sm font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px]"
                  title="Cấu hình & Đồng bộ Supabase"
                >
                  <span>⚡ Supabase</span>
                </button>
              )}

              {onExportHtml && (
                <button
                  type="button"
                  onClick={onExportHtml}
                  disabled={isExportingHtml}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs sm:text-sm font-medium hover:bg-amber-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px]"
                  title="Tải file HTML"
                >
                  <span>{isExportingHtml ? '⏳ Đang tải...' : '📥 Tải HTML'}</span>
                </button>
              )}
            </div>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={onLogout}
              title="Đăng xuất tài khoản Quản trị"
              aria-label="Đăng xuất tài khoản Quản trị"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-emerald-300 bg-white text-[#14532D] hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Sticky Horizontal Quick Tabs Bar (Mobile + Tablet + Desktop) */}
      <nav
        aria-label="Danh mục dự án Hạt Lành Tràng Xá"
        className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-t border-gray-100"
      >
        <div className="max-w-7xl mx-auto flex flex-nowrap items-center md:justify-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar px-3 py-2.5 snap-x">
          {TABS.map((tab) => {
            const isActive = resolvedQuickTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectNav(tab.nav)}
                className={`snap-start shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-emerald-50 active:scale-95'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
