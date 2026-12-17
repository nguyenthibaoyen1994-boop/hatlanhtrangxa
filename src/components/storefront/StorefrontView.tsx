import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Home,
  Package,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Star,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONTACT_PHONE,
  SCHOOL_ORIGIN,
} from '../../data/seedData';
import {
  DEFAULT_PRODUCTION_ADDRESS,
  ProductTraceInfo,
} from '../../data/qrProducts';
import { formatDateVN, formatVND } from '../../services/dataService';
import {
  getProductSoldCount,
  getProductUnitLabel,
} from '../../utils/productMetrics';
import {
  computeProductReviewSummary,
  ProductReview,
} from '../../utils/productReviewsEngine';
import {
  Order,
  Product,
  ProductCategory,
  ProductionBatch,
  SeedMaker,
  StorefrontNav,
} from '../../types';
import { ProjectFinanceSettings } from '../../services/financeSyncService';
import { AdminInventoryStats } from '../admin/AdminInventoryStats';
import {
  RealtimeOrderStatus,
  RealtimeProjectOrder,
} from '../../hooks/useRealtimeOrders';
import {
  formatDirectProductQrText,
  isPrivatePreviewHost,
  QR_PUBLIC_URL_STORAGE_KEY,
  QrEncodeMode,
  QrVisual,
} from '../common/QrVisual';
import { SafeImage } from '../common/SafeImage';
import ProductQrSection from '../../ProductQrSection';
import { ContentExpandModal } from './ContentExpandModal';
import { Footer } from './Footer';
import { HatVideoSection } from './HatVideoSection';
import { ImpactCircularSection } from './ImpactCircularSection';
import { OneTouchStoriesBanner } from './OneTouchStoriesBanner';
import { OrderTrackingSystem } from './OrderTrackingSystem';
import { ProjectEvidenceSection } from './ProjectEvidenceSection';
import { ProjectMessagesSection } from './ProjectMessagesSection';
import { SeedSowersSection } from './SeedSowersSection';
import { SeedStoriesSection } from './SeedStoriesSection';
import { SixDHillCover } from './SixDHillCover';
import { StartupJourneySection } from './StartupJourneySection';
import {
  HatMapSection,
  HatStorySection,
  PitchAndBrandHubSection,
} from './StartupPortalSections';

export type MobileBottomTabId = 'home' | 'products' | 'explore' | 'journey' | 'account';
export type MobileExploreSubTabId = 'map' | 'story' | 'passport';
export type MobileJourneySubTabId = 'evidence' | 'steps' | 'videos' | 'members';

function normalizeViText(input: string): string {
  return String(input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

interface StorefrontViewProps {
  activeNav: StorefrontNav;
  onSelectNav: (nav: StorefrontNav) => void;
  products: Product[];
  batches: ProductionBatch[];
  seedMakers: SeedMaker[];
  isAuthenticated: boolean;
  selectedBatchCode: string;
  onSelectBatchCode: (code: string) => void;
  onAddToCart: (product: Product, quantity?: number, openCartAfter?: boolean) => void;
  onOpenProductDetail: (product: Product) => void;
  onUpdateMakerPhoto: (makerId: string, photoUrl: string) => void;
  onRequestAdminAccess: () => void;
  realtimeOrders?: RealtimeProjectOrder[];
  onChangeOrderStatus?: (orderId: string, status: RealtimeOrderStatus) => Promise<void>;
  onSaveOrderTrackingCode?: (
    orderId: string,
    trackingCode: string,
    shippingCarrier?: string
  ) => Promise<void>;
  onRefreshOrders?: () => void;
  hotline?: string;
  showToast: (msg: string) => void;
  mobileTab?: MobileBottomTabId;
  onChangeMobileTab?: (tab: MobileBottomTabId) => void;
  mobileExploreSubTab?: MobileExploreSubTabId;
  onChangeMobileExploreSubTab?: (sub: MobileExploreSubTabId) => void;
  mobileJourneySubTab?: MobileJourneySubTabId;
  onChangeMobileJourneySubTab?: (sub: MobileJourneySubTabId) => void;
  mobileSearchQuery?: string;
  cartCount?: number;
  pendingOrderCount?: number;
  onOpenOrdersModal?: () => void;
  onOpenOrderLookup?: () => void;
  onSyncSupabase?: () => void;
  onExportHtml?: () => void;
  isExportingHtml?: boolean;
  onLogout?: () => void;
  financeOrders?: Order[];
  financeSettings?: ProjectFinanceSettings;
  onSaveFinanceSettings?: (settings: ProjectFinanceSettings) => Promise<void>;
  onQuickSaveProduct?: (
    productId: string,
    patch: { price: number; costPrice: number; stock: number; rating?: number; soldCount?: number; sold_count?: number }
  ) => Promise<void>;
  onSyncPricingTable?: () => Promise<void>;
  productReviews?: ProductReview[];
}

export function StorefrontView({
  activeNav,
  onSelectNav,
  products,
  batches,
  isAuthenticated,
  selectedBatchCode,
  onSelectBatchCode,
  onAddToCart,
  onOpenProductDetail,
  onRequestAdminAccess,
  realtimeOrders,
  onChangeOrderStatus,
  onSaveOrderTrackingCode,
  onRefreshOrders,
  hotline = CONTACT_PHONE,
  showToast,
  mobileTab = 'home',
  onChangeMobileTab,
  mobileExploreSubTab = 'map',
  onChangeMobileExploreSubTab,
  mobileJourneySubTab = 'evidence',
  onChangeMobileJourneySubTab,
  mobileSearchQuery = '',
  cartCount = 0,
  pendingOrderCount = 0,
  onOpenOrdersModal,
  onOpenOrderLookup,
  onSyncSupabase,
  onExportHtml,
  isExportingHtml = false,
  onLogout,
  financeOrders = [],
  financeSettings,
  onSaveFinanceSettings,
  onQuickSaveProduct,
  onSyncPricingTable,
  productReviews = [],
}: StorefrontViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [batchSearch, setBatchSearch] = useState(selectedBatchCode || 'TX-MV-021226');
  const [publicQrBaseUrl, setPublicQrBaseUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem(QR_PUBLIC_URL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const isPreviewEnv = typeof window !== 'undefined' && isPrivatePreviewHost(window.location.hostname);
  const [qrMode, setQrMode] = useState<QrEncodeMode>(() => {
    if (typeof window === 'undefined') return 'link';
    try {
      const savedUrl = window.localStorage.getItem(QR_PUBLIC_URL_STORAGE_KEY) || '';
      if (/^https?:\/\//i.test(savedUrl)) return 'link';
    } catch {
      // Ignore storage access errors
    }
    return isPrivatePreviewHost(window.location.hostname) ? 'direct' : 'link';
  });

  useEffect(() => {
    if (selectedBatchCode) {
      setBatchSearch(selectedBatchCode);
    }
  }, [selectedBatchCode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const scanned = (params.get('batch') || params.get('qr') || '').trim();
    if (scanned) {
      setBatchSearch(scanned);
      onSelectBatchCode(scanned);
    }
  }, []);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );

  const liveTraceProducts = useMemo<ProductTraceInfo[]>(() => {
    const byKey = new Map<string, ProductTraceInfo>();
    visibleProducts.forEach((p) => {
      const code = p.latestBatchCode || p.sku || p.id;
      const matchedBatch = batches.find(
        (b) =>
          b.batchCode.toUpperCase() === code.toUpperCase() || b.productId === p.id
      );
      byKey.set(code.toUpperCase(), {
        id: p.id,
        code: p.sku || code,
        name: p.name,
        batchCode: code,
        mfgDate: formatDateVN(matchedBatch?.roastedDate || p.latestRoastDate),
        expiryDate: matchedBatch?.expiryDate
          ? formatDateVN(matchedBatch.expiryDate)
          : '6 tháng kể từ ngày sản xuất',
        price: p.price,
        weight: p.packaging,
        origin:
          p.farmerHousehold ||
          matchedBatch?.originNote ||
          'Vùng nguyên liệu nông sản sạch xã Tràng Xá, tỉnh Thái Nguyên.',
        productionAddress: DEFAULT_PRODUCTION_ADDRESS,
        ingredients:
          p.ingredients ||
          'Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.',
        usage:
          p.description ||
          'Dùng trực tiếp hoặc chế biến theo hướng dẫn trên bao bì sản phẩm Hạt Lành Tràng Xá.',
        storage:
          'Đậy kín sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
        hotline: hotline || CONTACT_PHONE,
      });
    });
    batches.forEach((b) => {
      const key = b.batchCode.toUpperCase();
      if (byKey.has(key)) return;
      const prod = products.find((p) => p.id === b.productId);
      byKey.set(key, {
        id: b.id,
        code: prod?.sku || b.batchCode,
        name: b.productName,
        batchCode: b.batchCode,
        mfgDate: formatDateVN(b.roastedDate),
        expiryDate: b.expiryDate
          ? formatDateVN(b.expiryDate)
          : '6 tháng kể từ ngày rang',
        price: prod?.price || 0,
        weight: prod?.packaging,
        origin:
          prod?.farmerHousehold ||
          b.originNote ||
          'Hộ nông dân vùng nguyên liệu Tràng Xá, Thái Nguyên.',
        productionAddress: DEFAULT_PRODUCTION_ADDRESS,
        ingredients:
          prod?.ingredients || 'Nông sản bản địa Tràng Xá tuyển chọn, rang chế biến thủ công.',
        usage:
          prod?.description ||
          'Sử dụng trực tiếp hoặc pha chế theo hướng dẫn trên bao bì Hạt Lành Tràng Xá.',
        storage: 'Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
        hotline: hotline || CONTACT_PHONE,
      });
    });
    return Array.from(byKey.values());
  }, [visibleProducts, batches, products, hotline]);

  const filteredProducts = useMemo(() => {
    const q = normalizeViText(mobileSearchQuery);
    return visibleProducts.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = normalizeViText(
        `${p.name} ${p.packaging} ${p.ingredients} ${p.description || ''}`
      );
      return hay.includes(q);
    });
  }, [visibleProducts, categoryFilter, mobileSearchQuery]);

  // Match searched batch code against recorded production batches OR product batch codes
  const activePassport = useMemo(() => {
    const query = (batchSearch || selectedBatchCode).trim().toUpperCase();

    const matchedBatch = query
      ? batches.find((b) => b.batchCode.toUpperCase() === query) ||
        batches.find(
          (b) =>
            b.batchCode.toUpperCase().includes(query) ||
            b.productName.toUpperCase().includes(query)
        )
      : batches[0];

    const matchedProduct = query
      ? products.find((p) => p.latestBatchCode.toUpperCase() === query) ||
        products.find(
          (p) =>
            p.latestBatchCode.toUpperCase().includes(query) ||
            p.name.toUpperCase().includes(query)
        )
      : products[0];

    if (matchedBatch) {
      const linkedProduct = products.find((p) => p.id === matchedBatch.productId);
      return {
        batchCode: matchedBatch.batchCode,
        productName: matchedBatch.productName,
        packaging: matchedBatch.packaging,
        roastedDate: matchedBatch.roastedDate,
        expiryDate: matchedBatch.expiryDate,
        quantityProduced: matchedBatch.quantityProduced,
        originNote: matchedBatch.originNote,
        roasterName: matchedBatch.roasterName,
        farmerHousehold:
          linkedProduct?.farmerHousehold || SCHOOL_ORIGIN,
        ingredients: linkedProduct?.ingredients || '',
        materialsUsed: matchedBatch.materialsUsed,
      };
    }

    if (matchedProduct) {
      return {
        batchCode: matchedProduct.latestBatchCode,
        productName: matchedProduct.name,
        packaging: matchedProduct.packaging,
        roastedDate: matchedProduct.latestRoastDate,
        expiryDate: '',
        quantityProduced: matchedProduct.stock,
        originNote: SCHOOL_ORIGIN,
        roasterName: 'Xưởng rang thủ công Hạt Lành Tràng Xá',
        farmerHousehold:
          matchedProduct.farmerHousehold || 'Hộ sản xuất & vùng hạt sạch Tràng Xá',
        ingredients: matchedProduct.ingredients,
        materialsUsed: [],
      };
    }

    return null;
  }, [batches, products, batchSearch, selectedBatchCode]);

  const handleQuickOrderClick = (product: Product) => {
    onAddToCart(product, 1, true);
  };

  const handleOpenPassport = (code: string) => {
    setBatchSearch(code);
    onSelectBatchCode(code);
    onSelectNav('passport');
  };

  const handleExploreStoryCategory = (category: ProductCategory) => {
    setCategoryFilter(category);
    onSelectNav('products');
  };

  const handleFooterNavigate = (targetId: string) => {
    if (targetId === 'hanh-trinh') {
      const scrollToJourney = () => {
        const el = document.getElementById('hanh-trinh-khoi-nghiep');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      };
      if (activeNav === 'home' || activeNav === 'story' || activeNav === 'pitch') {
        scrollToJourney();
      } else {
        onSelectNav('home');
        window.setTimeout(scrollToJourney, 60);
      }
      return;
    }

    if (targetId === 'hat-map') {
      onSelectNav('map');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (targetId === 'hat-story') {
      onSelectNav('story');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (targetId === 'giam-khao') {
      onRequestAdminAccess();
      return;
    }

    const fallbackEl = document.getElementById(targetId);
    if (fallbackEl) {
      fallbackEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const showHero = activeNav === 'home' || activeNav === 'products';
  const showStorefrontCatalog = activeNav === 'home' || activeNav === 'products';
  const showPassportSection =
    activeNav === 'passport' || activeNav === 'qr' || activeNav === 'home';

  const vis = (mobileVisible: boolean, desktopVisible: boolean) =>
    `${mobileVisible ? 'block' : 'hidden'} ${desktopVisible ? 'md:block' : 'md:hidden'}`;

  const handleSwitchMobileTab = (tab: MobileBottomTabId) => {
    onChangeMobileTab?.(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  return (
    <main id="dau-trang" className="relative bg-transparent min-h-[calc(100vh-4rem)] text-[#14532D] w-full max-w-full overflow-x-clip pb-24 md:pb-0">
      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-0 md:pt-5 pb-12 sm:pb-14 space-y-5 sm:space-y-10">
        {/* SECTION 1: 6D HILL COVER — LUÔN GIỮ CỐ ĐỊNH TRÊN ĐẦU KHI CHUYỂN CÁC MỤC */}
        <div className="block">
          <SixDHillCover
            showActions={mobileTab === 'home' && showHero}
            onExploreProducts={(cat) => {
              setCategoryFilter(cat || 'all');
              onSelectNav('products');
              window.setTimeout(() => {
                const el = document.getElementById('gian-hang');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }, 40);
            }}
            onOpenStory={() => onSelectNav('story')}
            onOpenPassport={() => onSelectNav('passport')}
            onOpenOrderLookup={onOpenOrderLookup}
          />
        </div>

        {/* THANH CHUYỂN NHANH TRONG TAB 3: KHÁM PHÁ (CHỈ HIỆN TRÊN MOBILE) */}
        <div className={`${mobileTab === 'explore' ? 'block' : 'hidden'} md:hidden`}>
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-2 border border-emerald-200 shadow-xs space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#16A34A] px-1">
              Khám phá tương tác · Chọn mục xem nhanh
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x">
              {(
                [
                  ['map', 'Hạt Map'],
                  ['story', 'Hạt Story'],
                  ['passport', 'Hộ chiếu QR'],
                ] as const
              ).map(([subId, label]) => (
                <button
                  key={subId}
                  type="button"
                  onClick={() => onChangeMobileExploreSubTab?.(subId)}
                  className={`snap-start shrink-0 px-3 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    mobileExploreSubTab === subId
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-700 hover:bg-emerald-50 active:scale-95'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* THANH CHUYỂN NHANH TRONG TAB 4: HÀNH TRÌNH (CHỈ HIỆN TRÊN MOBILE) */}
        <div className={`${mobileTab === 'journey' ? 'block' : 'hidden'} md:hidden`}>
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-2 border border-emerald-200 shadow-xs space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#16A34A] px-1">
              Hành trình &amp; Minh chứng · Chọn mục xem nhanh
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['evidence', 'Minh chứng'],
                  ['steps', 'Hành trình 8 bước'],
                  ['videos', 'Video vườn mắc ca'],
                  ['members', 'Người gieo hạt'],
                ] as const
              ).map(([subId, label]) => (
                <button
                  key={subId}
                  type="button"
                  onClick={() => onChangeMobileJourneySubTab?.(subId)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    mobileJourneySubTab === subId
                      ? 'bg-[#16A34A] text-white shadow-xs'
                      : 'bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KHỐI TÀI CHÍNH ADMIN + LIÊN HỆ NHANH TRONG TAB 5: ĐƠN & LH (CHỈ HIỆN TRÊN MOBILE) */}
        <div className={`${mobileTab === 'account' ? 'block' : 'hidden'} md:hidden space-y-4`}>
          {isAuthenticated && (
            <AdminInventoryStats
              products={products}
              orders={financeOrders}
              financeSettings={financeSettings}
              onSaveFinanceSettings={onSaveFinanceSettings}
              onQuickSaveProduct={onQuickSaveProduct}
              onSyncPricingTable={onSyncPricingTable}
            />
          )}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 border border-emerald-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#16A34A]">
                  Kết nối trực tiếp Hạt Lành Tràng Xá
                </p>
                <a href={`tel:${hotline}`} className="font-mono text-lg font-black text-[#14532D]">
                  {hotline}
                </a>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`tel:${hotline}`}
                  className="px-3 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold shadow-xs"
                >
                  Gọi ngay
                </a>
                <a
                  href="https://www.facebook.com/share/1R2xTq4BQM/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Facebook Hạt Lành Tràng Xá"
                  aria-label="Facebook Hạt Lành Tràng Xá"
                  className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                </a>
                <a
                  href={`https://zalo.me/${String(hotline || '0817822301').replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Chat Zalo: ${hotline}`}
                  aria-label={`Chat Zalo: ${hotline}`}
                  className="w-9 h-9 rounded-full bg-[#0068FF] text-white flex items-center justify-center shadow-xs font-bold text-[11px] tracking-tighter"
                >
                  Zalo
                </a>
              </div>
            </div>

            {isAuthenticated && (
              <div className="pt-2.5 border-t border-emerald-100 flex flex-wrap items-center gap-2">
                {onOpenOrdersModal && (
                  <button
                    type="button"
                    onClick={onOpenOrdersModal}
                    className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14532D] text-white text-xs font-extrabold cursor-pointer"
                  >
                    📦 Quản lý Đơn ({pendingOrderCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRequestAdminAccess}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold cursor-pointer"
                >
                  Quản trị
                </button>
                {onSyncSupabase && (
                  <button
                    type="button"
                    onClick={onSyncSupabase}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    ⚡ Supabase
                  </button>
                )}
                {onExportHtml && (
                  <button
                    type="button"
                    onClick={onExportHtml}
                    disabled={isExportingHtml}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    📥 HTML
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Thoát
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* SECTION 2: GIAN HÀNG SẢN PHẨM */}
        <section
          id="gian-hang"
          className={`${vis(mobileTab === 'home' || mobileTab === 'products', showStorefrontCatalog)} space-y-6 scroll-mt-24`}
        >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="hidden md:block">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A]">
                  Gian hàng nông sản sạch · Quy cách 500g
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14532D] mt-1">
                  Gian Hàng Hạt Lành Tràng Xá
                </h2>
                <p className="text-sm text-[#15803D] mt-0.5">
                  Đặt hàng trực tiếp trên web hoặc gọi SĐT liên hệ{' '}
                  <a
                    href={`tel:${hotline}`}
                    className="font-mono font-extrabold text-[#14532D] hover:underline"
                  >
                    {hotline}
                  </a>
                </p>
              </div>

              <div
                className="flex flex-nowrap items-center gap-1 p-1 bg-white/90 backdrop-blur-sm rounded-xl border border-emerald-300/80 overflow-x-auto whitespace-nowrap no-scrollbar max-w-full"
                role="tablist"
                aria-label="Lọc theo danh mục sản phẩm"
              >
                {(['all', 'muoi-vung', 'keo-lac', 'bot-ngu-coc', 'combo'] as const).map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#16A34A] text-white'
                          : 'text-[#14532D] hover:bg-[#DCFCE7]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            {isAuthenticated && (
              <AdminInventoryStats
                products={products}
                orders={financeOrders}
                financeSettings={financeSettings}
                onSaveFinanceSettings={onSaveFinanceSettings}
                onQuickSaveProduct={onQuickSaveProduct}
                onSyncPricingTable={onSyncPricingTable}
              />
            )}

            {filteredProducts.length === 0 ? (
              <div className="py-14 text-center rounded-2xl bg-white/90 backdrop-blur-sm border border-emerald-300/80">
                <p className="text-sm text-[#15803D]">
                  Hiện chưa có sản phẩm nào thuộc danh mục này.
                </p>
              </div>
            ) : (
              <>
                {/* Khu vực lướt ngang các sản phẩm Hạt Lành Tràng Xá (Mobile & Tablet) */}
                <div className="lg:hidden py-2 -mx-3 sm:-mx-6">
                  <div className="flex items-center justify-between px-4 sm:px-6 mb-2">
                    <h3 className="text-base font-bold text-emerald-900">
                      Đặc sản Hạt Lành Tràng Xá
                    </h3>
                    <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                      Vuốt sang ngang ({filteredProducts.length}) →
                    </span>
                  </div>

                  {/* Container vuốt ngang */}
                  <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-6 pb-3 snap-x snap-mandatory">
                    {filteredProducts.map((product) => {
                      const isAvailable = product.inStock && product.stock > 0;
                      const soldCount = getProductSoldCount(product);
                      const reviewSummary = computeProductReviewSummary(
                        productReviews,
                        product.id,
                        product.rating
                      );

                      return (
                        <article
                          key={product.id}
                          className="snap-center shrink-0 w-[260px] sm:w-[280px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            {/* Ảnh sản phẩm */}
                            <button
                              type="button"
                              onClick={() => onOpenProductDetail(product)}
                              className="relative block h-40 w-full bg-amber-50 overflow-hidden text-left cursor-pointer"
                            >
                              <SafeImage
                                src={product.imageUrl}
                                alt={product.name}
                                className="w-full h-full object-cover object-center"
                              />
                              <span className="absolute top-2 right-2 bg-amber-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow">
                                Đã bán {soldCount.toLocaleString('vi-VN')}
                              </span>
                            </button>

                            {/* Thông tin sản phẩm */}
                            <div className="p-3">
                              <h3 className="font-bold text-gray-800 text-sm line-clamp-2 min-h-[40px]">
                                <button
                                  type="button"
                                  onClick={() => onOpenProductDetail(product)}
                                  className="text-left hover:text-emerald-700 transition-colors cursor-pointer"
                                >
                                  {product.name}
                                </button>
                              </h3>

                              {/* Đánh giá 5 sao */}
                              <button
                                type="button"
                                onClick={() => onOpenProductDetail(product)}
                                className="flex items-center gap-1 mt-1 text-xs text-amber-500 cursor-pointer"
                                aria-label={`Đánh giá ${reviewSummary.averageRating.toFixed(1)} trên 5 sao`}
                              >
                                <span aria-hidden="true">★★★★★</span>
                                <span className="text-gray-500 tabular-nums">
                                  ({reviewSummary.averageRating.toFixed(1)})
                                </span>
                              </button>

                              {/* Giá bán */}
                              <div className="mt-2 flex items-baseline justify-between gap-2">
                                <span className="text-base font-extrabold text-emerald-700 font-mono tabular-nums">
                                  {Number(product.price).toLocaleString('vi-VN')}đ
                                </span>
                                <span
                                  className={`text-[11px] font-semibold ${
                                    isAvailable ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {isAvailable ? `Còn ${product.stock}` : 'Tạm hết'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Nút bấm đặt hàng lớn chuẩn Mobile */}
                          <div className="p-3 pt-0">
                            <button
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => handleQuickOrderClick(product)}
                              className={`w-full py-2.5 text-sm font-bold rounded-xl transition cursor-pointer ${
                                isAvailable
                                  ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white'
                                  : 'bg-emerald-100 text-emerald-700 cursor-not-allowed'
                              }`}
                            >
                              {isAvailable ? 'Đặt mua ngay' : 'Tạm hết mẻ'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>

                {/* Lưới 4 cột đầy đủ trên Desktop (>= 1024px) */}
                <div className="hidden lg:grid lg:grid-cols-4 gap-6">
                  {filteredProducts.map((product) => {
                    const isAvailable = product.inStock && product.stock > 0;

                    return (
                      <article
                        key={product.id}
                        className="group bg-white/90 backdrop-blur-sm rounded-2xl border border-emerald-300/80 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#16A34A]"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenProductDetail(product)}
                          className="block w-full aspect-[4/3] bg-[#F7F4EA] overflow-hidden text-left cursor-pointer"
                        >
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs text-[#526355]">
                              <span className="truncate">
                                {CATEGORY_LABELS[product.category]} · {product.packaging}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenPassport(product.latestBatchCode)}
                                className="inline-flex items-center gap-1 font-mono font-semibold shrink-0 text-[#2B5938] hover:text-[#D97706] underline-offset-2 hover:underline cursor-pointer"
                                title={`Xem Hạt Passport ${product.latestBatchCode}`}
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                <span>Passport</span>
                              </button>
                            </div>

                            <h3 className="font-display text-lg font-bold text-[#1E3A24] leading-snug">
                              <button
                                type="button"
                                onClick={() => onOpenProductDetail(product)}
                                className="text-left hover:text-[#2B5938] transition-colors cursor-pointer"
                              >
                                {product.name}
                              </button>
                            </h3>

                            <p className="text-xs text-[#4B5B4D] bg-[#F8FAF4] rounded-xl p-2.5 leading-relaxed line-clamp-3">
                              <strong className="text-[#1E3A24]">Thành phần:</strong>{' '}
                              {product.ingredients}
                            </p>

                            <p className="text-[11px] text-[#526355] font-mono">
                              Mẻ <strong className="text-[#1E3A24]">{product.latestBatchCode}</strong>{' '}
                              · {formatDateVN(product.latestRoastDate)}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#2B5938]/10 space-y-2.5">
                            <div className="space-y-1.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-mono tabular-nums text-lg font-extrabold text-[#16A34A]">
                                  {formatVND(product.price)}
                                </span>
                                <span
                                  className={`text-xs font-semibold ${
                                    isAvailable ? 'text-[#15803D]' : 'text-[#B45309]'
                                  }`}
                                >
                                  {isAvailable ? `Còn ${product.stock} phần` : 'Tạm hết mẻ'}
                                </span>
                              </div>

                              {(() => {
                                const reviewSummary = computeProductReviewSummary(
                                  productReviews,
                                  product.id,
                                  product.rating
                                );
                                return (
                                  <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => onOpenProductDetail(product)}
                                      className="inline-flex items-center gap-0.5 text-[#F2A31B] hover:underline cursor-pointer"
                                      aria-label={`Đánh giá ${reviewSummary.averageRating.toFixed(1)} trên 5 sao`}
                                    >
                                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                                      <span className="font-bold tabular-nums text-[#B45309]">
                                        {reviewSummary.averageRating.toFixed(1)}
                                      </span>
                                      {reviewSummary.hasReviews && (
                                        <span className="text-[11px] font-medium text-[#526355] ml-0.5">
                                          ({reviewSummary.totalReviews})
                                        </span>
                                      )}
                                    </button>
                                    <span className="text-stone-300" aria-hidden="true">•</span>
                                    <span className="text-[#526355] font-medium">
                                      Đã bán{' '}
                                      <strong className="font-mono font-bold text-[#1E3A24]">
                                        {getProductSoldCount(product).toLocaleString('vi-VN')}
                                      </strong>{' '}
                                      {getProductUnitLabel(product.packaging)}
                                    </span>
                                  </div>
                                );
                              })()}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={!isAvailable}
                                onClick={() => handleQuickOrderClick(product)}
                                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer min-h-[40px] whitespace-nowrap ${
                                  isAvailable
                                    ? 'bg-[#16A34A] hover:bg-[#15803D] text-white shadow-2xs'
                                    : 'bg-[#DCFCE7] text-[#15803D] cursor-not-allowed'
                                }`}
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                                <span>{isAvailable ? 'Đặt mua ngay' : 'Tạm hết'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenProductDetail(product)}
                                className="px-3 py-2.5 rounded-xl border border-emerald-300 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7] transition-colors cursor-pointer min-h-[40px] whitespace-nowrap shrink-0"
                              >
                                Chi tiết
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>

        {/* MỘT CHẠM · NHIỀU CÂU CHUYỆN (HOME ECOSYSTEM DOORS) */}
        <div className={vis(mobileTab === 'home', activeNav === 'home')}>
          <OneTouchStoriesBanner onSelectSection={onSelectNav} />
        </div>

        {/* THEO DÕI QUÁ TRÌNH GIAO HÀNG (KHÁCH HÀNG) & CẬP NHẬT TRẠNG THÁI (ADMIN) */}
        <div className={vis(mobileTab === 'account', showStorefrontCatalog)}>
          <OrderTrackingSystem
            isAdmin={isAuthenticated}
            orders={realtimeOrders}
            onChangeStatus={onChangeOrderStatus}
            onSaveTrackingCode={onSaveOrderTrackingCode}
            onRefreshOrders={onRefreshOrders}
            showToast={showToast}
          />
        </div>

        {/* PHÂN KHU "NHỮNG NGƯỜI GIEO HẠT" — HỒ SƠ THÀNH VIÊN (CHỈ ADMIN ĐƯỢC THÊM / SỬA / XÓA) */}
        <div
          className={vis(
            mobileTab === 'journey' && mobileJourneySubTab === 'members',
            activeNav === 'home' || activeNav === 'makers'
          )}
        >
          <SeedSowersSection
            isAuthenticated={isAuthenticated}
            onOpenFullAdmin={onRequestAdminAccess}
            showToast={showToast}
          />
        </div>

        {/* PHÂN KHU "MINH CHỨNG DỰ ÁN - MỘT LỜI NÓI KHÔNG BẰNG MỘT LẦN TRẢI NGHIỆM TUYỆT VỜI" */}
        <div
          className={vis(
            mobileTab === 'journey' && mobileJourneySubTab === 'evidence',
            activeNav === 'home' || activeNav === 'evidence'
          )}
        >
          <ProjectEvidenceSection
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        </div>

        {/* PHÂN KHU "HẠT VIDEO" — QUÁ TRÌNH SẢN XUẤT THỰC TẾ */}
        <div
          className={vis(
            mobileTab === 'journey' && mobileJourneySubTab === 'videos',
            activeNav === 'home' || activeNav === 'evidence' || activeNav === 'story'
          )}
        >
          <HatVideoSection
            isAdminProp={isAuthenticated}
            showToast={showToast}
          />
        </div>

        {/* KHO CÂU CHUYỆN & SỰ TÍCH CÁC LOẠI HẠT (HOME & STORY) */}
        <div
          className={vis(
            mobileTab === 'explore' && mobileExploreSubTab === 'story',
            activeNav === 'home' || activeNav === 'story'
          )}
        >
          <SeedStoriesSection
            onExploreCategory={handleExploreStoryCategory}
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        </div>

        {/* SECTION 3: HẠT PASSPORT & QUÉT QR TRUY XUẤT */}
        <section
          id="truy-xuat"
          className={`${vis(mobileTab === 'explore' && mobileExploreSubTab === 'passport', showPassportSection)} bg-white/90 backdrop-blur-sm rounded-2xl p-6 sm:p-8 border border-[#2B5938]/12 space-y-6 scroll-mt-24`}
        >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
                  <ScanLine className="w-4 h-4" />
                  <span>Hạt Passport & Truy xuất QR</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A24]">
                  Hộ Chiếu Số Truy Xuất Từng Mẻ Hạt
                </h2>
                <p className="text-sm text-[#526355] max-w-2xl">
                  Nhập hoặc chọn mã mẻ trên bao bì để xem ngày rang, hộ nguyên liệu Tràng Xá và thành phần kiểm chứng.
                </p>
              </div>

              <div className="flex gap-2 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-72">
                  <Search className="w-4 h-4 text-[#526355] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={batchSearch}
                    onChange={(e) => setBatchSearch(e.target.value)}
                    placeholder="Nhập mã mẻ (VD: TX-MV-021226)"
                    aria-label="Nhập mã mẻ rang để tra cứu Hạt Passport"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-[#FFFDF7] border border-[#2B5938]/22 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2B5938]/25 focus:border-[#2B5938]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onSelectBatchCode(batchSearch)}
                  className="inline-flex items-center gap-1.5 bg-[#2B5938] hover:bg-[#1E462A] text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ScanLine className="w-4 h-4" />
                  <span>Tra cứu</span>
                </button>
              </div>
            </div>

            {/* Quick Select Cards for Active Batch Codes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {visibleProducts.map((p) => {
                const isSelected =
                  activePassport?.batchCode.toUpperCase() === p.latestBatchCode.toUpperCase();
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setBatchSearch(p.latestBatchCode);
                      onSelectBatchCode(p.latestBatchCode);
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E8F5E9]/80 border-[#2B5938]'
                        : 'bg-[#F8FAF4] border-[#2B5938]/12 hover:bg-[#EBF2E4]'
                    }`}
                  >
                    <p className="font-mono text-xs font-extrabold text-[#2B5938]">
                      {p.latestBatchCode}
                    </p>
                    <p className="font-bold text-sm text-[#1E3A24] mt-1 line-clamp-1">{p.name}</p>
                    <p className="text-xs text-[#526355] mt-1">
                      Rang: {formatDateVN(p.latestRoastDate)}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Verified Hạt Passport Dossier */}
            <div className="bg-[#FFFDF7] rounded-xl border border-[#2B5938]/15 p-5 sm:p-6">
              {activePassport ? (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#2B5938]/12">
                    <div className="flex items-start gap-4">
                      <QrVisual
                        code={activePassport.batchCode}
                        size={120}
                        mode={qrMode}
                        publicBaseUrl={publicQrBaseUrl}
                        directText={formatDirectProductQrText({
                          name: activePassport.productName,
                          batchCode: activePassport.batchCode,
                          weight: activePassport.packaging,
                          mfgDate: formatDateVN(activePassport.roastedDate),
                          expiryDate: activePassport.expiryDate
                            ? formatDateVN(activePassport.expiryDate)
                            : '6 thang ke tu ngay rang',
                          ingredients: activePassport.ingredients,
                          hotline: hotline || CONTACT_PHONE,
                        })}
                        className="shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-[#2E7D32] font-semibold">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>Hộ chiếu số Hạt Lành đã xác thực</span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#1E3A24]">
                          {activePassport.productName}
                        </h3>
                        <p className="text-xs text-[#526355]">
                          Mã mẻ:{' '}
                          <span className="font-mono font-semibold text-[#1E3A24]">
                            {activePassport.batchCode}
                          </span>{' '}
                          · {activePassport.packaging}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-[#526355]">Ngày rang & đóng hũ</p>
                      <p className="font-mono tabular-nums font-semibold text-[#1E3A24] mt-0.5">
                        {formatDateVN(activePassport.roastedDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#526355]">Hạn dùng tốt nhất</p>
                      <p className="font-mono tabular-nums font-semibold text-[#2E7D32] mt-0.5">
                        {activePassport.expiryDate
                          ? formatDateVN(activePassport.expiryDate)
                          : '6 tháng kể từ ngày rang'}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-[#526355]">Quy mô mẻ sản xuất</p>
                      <p className="font-mono tabular-nums font-semibold text-[#1E3A24] mt-0.5">
                        {activePassport.quantityProduced} đơn vị thành phẩm
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#2B5938]/12 text-sm">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#1E3A24]">
                        Hộ nông dân & vùng nguyên liệu
                      </p>
                      <p className="text-sm text-[#4B5B4D] leading-relaxed">
                        {activePassport.farmerHousehold}
                      </p>
                      <p className="text-xs text-[#2B5938] font-medium">{SCHOOL_ORIGIN}</p>
                      <p className="text-xs text-[#526355]">{activePassport.originNote}</p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#1E3A24]">
                        Phụ trách rang chế biến & hỗ trợ
                      </p>
                      <p className="text-sm text-[#4B5B4D]">{activePassport.roasterName}</p>
                      {activePassport.ingredients && (
                        <p className="text-xs text-[#526355] leading-relaxed">
                          {activePassport.ingredients}
                        </p>
                      )}
                      <p className="text-xs text-[#2B5938] font-mono font-semibold pt-1">
                        SĐT hỗ trợ: {hotline}
                      </p>
                    </div>
                  </div>

                  {activePassport.materialsUsed.length > 0 && (
                    <div className="pt-3 border-t border-[#2B5938]/10">
                      <p className="text-xs font-semibold text-[#1E3A24] mb-1.5">
                        Định lượng nguyên liệu mẻ rang:
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#526355]">
                        {activePassport.materialsUsed.map((m) => (
                          <span key={m.materialId}>
                            {m.materialName}{' '}
                            <span className="font-mono tabular-nums text-[#1E3A24]">
                              ({m.quantityUsed} {m.unit})
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <QrCode className="w-8 h-8 text-[#526355] mx-auto opacity-60" />
                  <p className="text-sm font-semibold text-[#1E3A24]">
                    Không tìm thấy mã mẻ &ldquo;{batchSearch}&rdquo;
                  </p>
                  <p className="text-xs text-[#526355]">
                    Vui lòng kiểm tra mã trên tem hũ hoặc chọn nhanh một mẻ rang phía trên.
                  </p>
                </div>
              )}
            </div>

            {/* Tem QR Truy Xuất Nguồn Gốc Sản Phẩm (Quét QR & Tải QR In Tem) */}
            <div className="space-y-3 pt-2 border-t border-[#2B5938]/12">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                    <QrCode className="w-4 h-4" />
                    <span>Tem QR Xác Thực &amp; In Nhãn Sản Phẩm</span>
                  </p>
                  <p className="text-xs sm:text-sm text-[#526355]">
                    {qrMode === 'direct'
                      ? 'Đang bật chế độ QR đọc trực tiếp: quét bằng Zalo hoặc Camera điện thoại sẽ hiện thẳng thông tin sản phẩm mà không cần tài khoản hay đăng nhập.'
                      : 'Đang bật chế độ QR mở link web công khai: quét bằng iPhone/Android sẽ mở thẳng bảng xác thực sản phẩm trên trang web mà không cần đăng nhập.'}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F0FDF4] border border-emerald-200 self-start shrink-0">
                  <button
                    type="button"
                    onClick={() => setQrMode('direct')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      qrMode === 'direct'
                        ? 'bg-[#16A34A] text-white shadow-2xs'
                        : 'text-[#14532D] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    ⚡ Đọc ngay (không cần TK)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrMode('link')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      qrMode === 'link'
                        ? 'bg-[#16A34A] text-white shadow-2xs'
                        : 'text-[#14532D] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    🌐 Mở link web
                  </button>
                </div>
              </div>

              {isPreviewEnv && qrMode === 'link' && !/^https?:\/\//i.test(publicQrBaseUrl) && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-amber-950">
                  <span className="flex-1">
                    <strong>Lưu ý:</strong> Bạn đang xem bản thử nội bộ (Google yêu cầu đăng nhập khi mở từ máy khác). Dán link web công khai (GitHub Pages / trang đã xuất bản) vào đây để khách quét mở thẳng không cần tài khoản:
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="url"
                      value={publicQrBaseUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPublicQrBaseUrl(val);
                        try {
                          if (val.trim()) {
                            window.localStorage.setItem(QR_PUBLIC_URL_STORAGE_KEY, val.trim());
                          } else {
                            window.localStorage.removeItem(QR_PUBLIC_URL_STORAGE_KEY);
                          }
                        } catch {
                          // Ignore storage errors
                        }
                      }}
                      placeholder="https://...github.io/..."
                      className="w-52 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs text-[#14532D] focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              )}

              <ProductQrSection
                extraProducts={liveTraceProducts}
                qrMode={qrMode}
                publicBaseUrl={publicQrBaseUrl}
              />
            </div>
          </section>

        {/* SECTION 4: HẠT MAP */}
        <div
          className={vis(
            mobileTab === 'explore' && mobileExploreSubTab === 'map',
            activeNav === 'map'
          )}
        >
          <HatMapSection
            onSelectNav={onSelectNav}
            isAdmin={isAuthenticated}
            showToast={showToast}
          />
        </div>

        {/* SECTION 5: HẠT STORY */}
        <div
          className={vis(
            mobileTab === 'explore' && mobileExploreSubTab === 'story',
            activeNav === 'story'
          )}
        >
          <HatStorySection onSelectNav={onSelectNav} />
        </div>

        {/* SECTION 6: PITCH DECK */}
        <div
          className={vis(
            false,
            activeNav === 'pitch'
          )}
        >
          <PitchAndBrandHubSection
            mode="pitch"
            onSelectNav={onSelectNav}
          />
        </div>

        {/* SECTION 7: HÀNH TRÌNH KHỞI NGHIỆP (8 BƯỚC) */}
        <div
          className={vis(
            (mobileTab === 'journey' && mobileJourneySubTab === 'steps') ||
              (mobileTab === 'explore' && mobileExploreSubTab === 'story'),
            activeNav === 'home' || activeNav === 'story' || activeNav === 'pitch'
          )}
        >
          <StartupJourneySection
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        </div>

        {/* SECTION 8: TUẦN HOÀN BAO BÌ & TÁC ĐỘNG DỰ ÁN (HOME & PITCH/GREEN) */}
        <div
          className={vis(
            mobileTab === 'explore' && mobileExploreSubTab === 'story',
            activeNav === 'home' || activeNav === 'pitch'
          )}
        >
          <ImpactCircularSection
            isAdminProp={isAuthenticated}
            showToast={showToast}
          />
        </div>

        {/* SECTION 9: GÓC LỜI NHẮN GỬI DỰ ÁN (PROJECT_MESSAGES) */}
        <div
          className={vis(
            mobileTab === 'account',
            activeNav === 'home' || activeNav === 'story' || activeNav === 'evidence'
          )}
        >
          <ProjectMessagesSection
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        </div>

      </div>

      {/* FOOTER */}
      <div className={vis(mobileTab === 'account', true)}>
        <Footer
          onNavigate={handleFooterNavigate}
          isAuthenticated={isAuthenticated}
          onRequestAdminAccess={onRequestAdminAccess}
          onExitMobile={() => {
            if (isAuthenticated && onLogout) {
              onLogout();
            } else {
              handleSwitchMobileTab('home');
            }
          }}
        />
      </div>

      {/* BOTTOM TAB BAR 5 TAB CỐ ĐỊNH DƯỚI ĐÁY MÀN HÌNH (CHỈ HIỆN TRÊN MOBILE < 768px) */}
      <nav
        aria-label="Điều hướng chính di động"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-gradient-to-r from-[#DCFCE7]/95 via-[#ECFDF5]/95 to-[#D1FAE5]/95 backdrop-blur-md border-t-2 border-[#4ADE80]/60 shadow-[0_-6px_20px_rgba(22,101,52,0.12)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-5 h-[62px] max-w-lg mx-auto px-1">
          {(
            [
              { id: 'home', label: 'Trang chủ', IconComp: Home },
              { id: 'products', label: 'Sản phẩm', IconComp: ShoppingBag },
              { id: 'explore', label: 'Khám phá', IconComp: Compass },
              { id: 'journey', label: 'Hành trình', IconComp: Sprout },
              { id: 'account', label: 'Đơn & LH', IconComp: Package },
            ] as const
          ).map(({ id, label, IconComp }) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSwitchMobileTab(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 my-1 mx-0.5 rounded-xl cursor-pointer transition-all ${
                  active
                    ? 'bg-[#BBF7D0]/85 text-[#14532D] border border-[#4ADE80]/70 shadow-2xs'
                    : 'text-[#166534]/75 hover:bg-[#DCFCE7]/60'
                }`}
              >
                {active && (
                  <span className="absolute -top-1 inset-x-3 h-[2.5px] rounded-b-full bg-[#16A34A]" />
                )}
                <span className="relative">
                  <IconComp className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                  {id === 'products' && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-black flex items-center justify-center leading-none">
                      {cartCount}
                    </span>
                  )}
                  {id === 'account' && isAuthenticated && pendingOrderCount > 0 && (
                    <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </span>
                <span className={`text-[10px] leading-none ${active ? 'font-extrabold text-[#14532D]' : 'font-semibold'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* KHUNG PHÓNG TO ẢNH & NỘI DUNG CHI TIẾT GIỮA TRANG */}
      <ContentExpandModal />
    </main>
  );
}
