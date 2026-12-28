import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  MapPin,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Star,
  Users,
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
  cleanNutMilkText,
  isKeoLacTarget,
  isMuoiVungTarget,
  isSuaHatTarget,
  KEO_LAC_HSD_TEXT,
  KEO_LAC_INGREDIENTS_TEXT,
  KEO_LAC_MFG_ISO,
  KEO_LAC_MFG_VN,
  MUOI_VUNG_HSD_TEXT,
  MUOI_VUNG_INGREDIENTS_TEXT,
  MUOI_VUNG_MFG_VN,
  MUOI_VUNG_PRICE,
  SUA_HAT_HSD_TEXT,
  SUA_HAT_STORAGE_TEXT,
} from '../../utils/nutMilkHelpers';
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
  buildPassportVerifyUrl,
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
  const publicQrBaseUrl = useMemo<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem(QR_PUBLIC_URL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  }, []);
  const qrMode: QrEncodeMode = 'link';

  useEffect(() => {
    if (selectedBatchCode) {
      setBatchSearch(selectedBatchCode);
    }
  }, [selectedBatchCode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const scanned = (
      params.get('lot') ||
      params.get('batch') ||
      params.get('code') ||
      params.get('qr') ||
      ''
    ).trim();
    if (scanned) {
      setBatchSearch(scanned);
      onSelectBatchCode(scanned);
    }
  }, []);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );

  const liveProductTraces = useMemo<ProductTraceInfo[]>(() => {
    return visibleProducts.map((p) => {
      const code = p.latestBatchCode || p.sku || p.id;
      const matchedBatch = batches.find(
        (b) =>
          b.batchCode.toUpperCase() === code.toUpperCase() || b.productId === p.id
      );
      const targetInfo = {
        id: p.id,
        sku: p.sku,
        category: p.category,
        name: p.name,
        latestBatchCode: code,
        batchCode: matchedBatch?.batchCode,
      };
      const isSuaHat = isSuaHatTarget(targetInfo);
      const isKeoLac = isKeoLacTarget(targetInfo);
      const isMuoiVung = isMuoiVungTarget(targetInfo);
      const rawRoastDate = matchedBatch?.roastedDate || p.latestRoastDate;
      const effectiveRoastDate =
        isKeoLac && (!rawRoastDate || rawRoastDate < KEO_LAC_MFG_ISO)
          ? KEO_LAC_MFG_ISO
          : rawRoastDate;
      const rawPrice = Number(p.price) || 0;
      const effectivePrice =
        isMuoiVung && (rawPrice === 95000 || rawPrice <= 0) ? MUOI_VUNG_PRICE : rawPrice;
      return {
        id: p.id,
        code: p.sku || code,
        name: p.name,
        batchCode: matchedBatch?.batchCode || code,
        mfgDate: isMuoiVung
          ? MUOI_VUNG_MFG_VN
          : isKeoLac && (!rawRoastDate || rawRoastDate < KEO_LAC_MFG_ISO)
            ? KEO_LAC_MFG_VN
            : formatDateVN(effectiveRoastDate),
        expiryDate: isSuaHat
          ? SUA_HAT_HSD_TEXT
          : isKeoLac
            ? KEO_LAC_HSD_TEXT
            : isMuoiVung
              ? MUOI_VUNG_HSD_TEXT
              : matchedBatch?.expiryDate
                ? formatDateVN(matchedBatch.expiryDate)
                : '6 tháng kể từ ngày sản xuất',
        price: effectivePrice,
        weight: p.packaging,
        origin:
          p.farmerHousehold ||
          matchedBatch?.originNote ||
          'Vùng nguyên liệu nông sản sạch xã Tràng Xá, tỉnh Thái Nguyên.',
        productionAddress: DEFAULT_PRODUCTION_ADDRESS,
        ingredients: isMuoiVung
          ? MUOI_VUNG_INGREDIENTS_TEXT
          : isKeoLac
            ? KEO_LAC_INGREDIENTS_TEXT
            : isSuaHat
              ? cleanNutMilkText(p.ingredients) ||
                'Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.'
              : p.ingredients ||
                'Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.',
        usage:
          p.usageGuide ||
          p.description ||
          'Dùng trực tiếp hoặc chế biến theo hướng dẫn trên bao bì sản phẩm Hạt Lành Tràng Xá.',
        storage: isSuaHat
          ? SUA_HAT_STORAGE_TEXT
          : 'Đậy kín sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
        hotline: hotline || CONTACT_PHONE,
        image: p.imageUrl || '',
      };
    });
  }, [visibleProducts, batches, hotline]);

  const liveBatchExtraTraces = useMemo<ProductTraceInfo[]>(() => {
    const existingBatchCodes = new Set(
      liveProductTraces.map((item) => item.batchCode.toUpperCase())
    );
    const extras: ProductTraceInfo[] = [];
    batches.forEach((b) => {
      const key = b.batchCode.toUpperCase();
      if (existingBatchCodes.has(key)) return;
      const prod = products.find((p) => p.id === b.productId);
      const batchTarget = {
        id: prod?.id,
        productId: b.productId,
        sku: prod?.sku,
        category: prod?.category,
        name: prod?.name,
        productName: b.productName,
        batchCode: b.batchCode,
      };
      const isSuaHat = isSuaHatTarget(batchTarget);
      const isKeoLac = isKeoLacTarget(batchTarget);
      const isMuoiVung = isMuoiVungTarget(batchTarget);
      const rawBatchPrice = Number(prod?.price) || 0;
      const effectiveBatchPrice =
        isMuoiVung && (rawBatchPrice === 95000 || rawBatchPrice <= 0)
          ? MUOI_VUNG_PRICE
          : rawBatchPrice;
      extras.push({
        id: b.id,
        code: prod?.sku || b.batchCode,
        name: prod?.name || b.productName,
        batchCode: b.batchCode,
        mfgDate: isMuoiVung
          ? MUOI_VUNG_MFG_VN
          : isKeoLac && (!b.roastedDate || b.roastedDate < KEO_LAC_MFG_ISO)
            ? KEO_LAC_MFG_VN
            : formatDateVN(b.roastedDate),
        expiryDate: isSuaHat
          ? SUA_HAT_HSD_TEXT
          : isKeoLac
            ? KEO_LAC_HSD_TEXT
            : isMuoiVung
              ? MUOI_VUNG_HSD_TEXT
              : b.expiryDate
                ? formatDateVN(b.expiryDate)
                : '6 tháng kể từ ngày rang',
        price: effectiveBatchPrice,
        weight: prod?.packaging || b.packaging,
        origin:
          prod?.farmerHousehold ||
          b.originNote ||
          'Hộ nông dân vùng nguyên liệu Tràng Xá, Thái Nguyên.',
        productionAddress: DEFAULT_PRODUCTION_ADDRESS,
        ingredients: isMuoiVung
          ? MUOI_VUNG_INGREDIENTS_TEXT
          : isKeoLac
            ? KEO_LAC_INGREDIENTS_TEXT
            : isSuaHat
              ? cleanNutMilkText(prod?.ingredients) || 'Nông sản bản địa Tràng Xá tuyển chọn, rang chế biến thủ công.'
              : prod?.ingredients || 'Nông sản bản địa Tràng Xá tuyển chọn, rang chế biến thủ công.',
        usage:
          prod?.usageGuide ||
          prod?.description ||
          'Sử dụng trực tiếp hoặc pha chế theo hướng dẫn trên bao bì Hạt Lành Tràng Xá.',
        storage: isSuaHat
          ? SUA_HAT_STORAGE_TEXT
          : 'Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
        hotline: hotline || CONTACT_PHONE,
      });
    });
    return extras;
  }, [liveProductTraces, batches, products, hotline]);

  const filteredProducts = useMemo(() => {
    const q = normalizeViText(mobileSearchQuery);
    return visibleProducts.filter((p) => {
      let catOk = categoryFilter === 'all' || p.category === categoryFilter;
      if (!catOk && categoryFilter === 'sua-hat') {
        const nm = normalizeViText(`${p.name} ${p.description || ''}`);
        catOk = nm.includes('sua hat') || nm.includes('sua');
      }
      if (!catOk) return false;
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
        productName: linkedProduct?.name || matchedBatch.productName,
        packaging: linkedProduct?.packaging || matchedBatch.packaging,
        price: Number(linkedProduct?.price) || 0,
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
        price: Number(matchedProduct.price) || 0,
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
        <div className={`${mobileTab === 'explore' && mobileExploreSubTab !== 'map' ? 'block' : 'hidden'} md:hidden`}>
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-2.5 border border-emerald-200 shadow-xs space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A] px-1">
              Khám phá tương tác
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x">
              {(
                [
                  ['passport', 'Hộ chiếu QR'],
                  ['story', 'Hạt Story'],
                ] as const
              ).map(([subId, label]) => {
                const isActive = mobileExploreSubTab === subId;
                return (
                  <button
                    key={subId}
                    type="button"
                    onClick={() => onChangeMobileExploreSubTab?.(subId)}
                    className={`snap-start shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-emerald-50 active:scale-95'
                    }`}
                  >
                    {subId === 'passport' ? (
                      <svg viewBox="0 0 20 20" className="w-[17px] h-[17px] shrink-0" aria-hidden="true">
                        <rect
                          x="1"
                          y="1"
                          width="18"
                          height="18"
                          rx="3.5"
                          fill="#FFFFFF"
                          stroke={isActive ? 'none' : '#A7F3D0'}
                          strokeWidth="1"
                        />
                        <rect x="3.5" y="3.5" width="5" height="5" rx="0.8" fill="none" stroke="#065F46" strokeWidth="1.3" />
                        <rect x="5.2" y="5.2" width="1.6" height="1.6" fill="#065F46" />
                        <rect x="11.5" y="3.5" width="5" height="5" rx="0.8" fill="none" stroke="#065F46" strokeWidth="1.3" />
                        <rect x="13.2" y="5.2" width="1.6" height="1.6" fill="#065F46" />
                        <rect x="3.5" y="11.5" width="5" height="5" rx="0.8" fill="none" stroke="#065F46" strokeWidth="1.3" />
                        <rect x="5.2" y="13.2" width="1.6" height="1.6" fill="#065F46" />
                        <rect x="11" y="11" width="1.8" height="1.8" fill="#065F46" />
                        <rect x="14.5" y="11" width="2.2" height="1.8" fill="#065F46" />
                        <rect x="12.8" y="13" width="1.8" height="1.8" fill="#065F46" />
                        <rect x="11" y="15" width="2.2" height="1.8" fill="#065F46" />
                        <rect x="14.8" y="14.8" width="2" height="2" fill="#065F46" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
                        {isActive && <circle cx="10" cy="10" r="9.2" fill="#FFFFFF" fillOpacity="0.92" />}
                        <circle cx="10" cy="10.2" r="7.4" fill="#8B4513" stroke="#5C2808" strokeWidth="0.9" />
                        <path d="M4.2 13.8 A7.4 7.4 0 0 0 16.8 7.5 A7.2 7.2 0 0 1 4.2 13.8 Z" fill="#5C2808" opacity="0.55" />
                        <ellipse cx="7.4" cy="7.1" rx="2.5" ry="1.4" transform="rotate(-32 7.4 7.1)" fill="#D28E54" opacity="0.72" />
                        <circle cx="6.5" cy="6.4" r="0.75" fill="#FDE68A" opacity="0.7" />
                        <path
                          d="M12.2 6.8 C14.4 8.2 15.1 11.4 13.4 14.3 C12.4 13.4 12.1 10.6 12.2 6.8 Z"
                          fill="#FEF3C7"
                          stroke="#5C2808"
                          strokeWidth="0.75"
                          strokeLinejoin="round"
                        />
                        <circle cx="10.2" cy="3.5" r="1.05" fill="#5C2808" />
                      </svg>
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* THANH CHUYỂN NHANH TRONG TAB 4: HÀNH TRÌNH (CHỈ HIỆN TRÊN MOBILE) */}
        <div className={`${mobileTab === 'journey' ? 'block' : 'hidden'} md:hidden`}>
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-2.5 border border-emerald-200 shadow-xs space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A] px-1">
              Hành trình &amp; Minh chứng
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['evidence', 'Minh chứng'],
                  ['videos', 'Hạt Video'],
                  ['steps', 'Hành trình 8 bước'],
                  ['members', 'Người gieo hạt'],
                ] as const
              ).map(([subId, label]) => (
                <button
                  key={subId}
                  type="button"
                  onClick={() => onChangeMobileJourneySubTab?.(subId)}
                  className={`px-2.5 py-2 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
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
                {(['all', 'muoi-vung', 'keo-lac', 'bot-ngu-coc', 'sua-hat', 'combo'] as const).map((cat) => {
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
                {/* Khu vực lướt ngang các sản phẩm Hạt Lành Tràng Xá (Mobile < 768px) */}
                <div className="md:hidden py-2 -mx-3 sm:-mx-6">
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
                              <span className="absolute top-2 right-2 bg-amber-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full shadow">
                                Đã bán {soldCount.toLocaleString('vi-VN')}
                              </span>
                            </button>

                            {/* Thông tin sản phẩm */}
                            <div className="p-3.5">
                              <h3 className="font-bold text-gray-800 text-[15px] leading-snug line-clamp-2 min-h-[42px]">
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
                                className="flex items-center gap-1 mt-1.5 text-[13px] text-amber-500 cursor-pointer"
                                aria-label={`Đánh giá ${reviewSummary.averageRating.toFixed(1)} trên 5 sao`}
                              >
                                <span aria-hidden="true">★★★★★</span>
                                <span className="text-gray-500 text-xs tabular-nums">
                                  ({reviewSummary.averageRating.toFixed(1)})
                                </span>
                              </button>

                              {/* Giá bán */}
                              <div className="mt-2 flex items-baseline justify-between gap-2">
                                <span className="text-[17px] font-extrabold text-emerald-700 font-mono tabular-nums">
                                  {Number(product.price).toLocaleString('vi-VN')}đ
                                </span>
                                <span
                                  className={`text-xs font-semibold ${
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

                {/* Xếp toàn bộ sản phẩm trên 1 hàng ngang trên máy tính (>= 768px) */}
                <div
                  className="hidden md:grid gap-4 lg:gap-5 overflow-x-auto pb-2"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(filteredProducts.length, 4)}, minmax(200px, 1fr))`,
                  }}
                >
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
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                      <div className="flex flex-col items-center gap-1.5 w-full sm:w-44 shrink-0 rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                        <QrVisual
                          code={activePassport.batchCode}
                          lot={activePassport.batchCode}
                          size={120}
                          mode={qrMode}
                          publicBaseUrl={publicQrBaseUrl}
                          className="shrink-0"
                        />
                        <span className="text-[10px] leading-tight text-emerald-800 break-all text-center">
                          {buildPassportVerifyUrl(
                            activePassport.batchCode,
                            publicQrBaseUrl,
                            activePassport.batchCode
                          )}
                        </span>
                      </div>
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
                          {activePassport.price > 0 && (
                            <>
                              {' '}· Giá bán:{' '}
                              <span className="font-bold text-[#15803D]">
                                {activePassport.price.toLocaleString('vi-VN')}đ
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-[#526355]">Ngày rang & đóng hũ</p>
                      <p className="font-mono tabular-nums font-semibold text-[#1E3A24] mt-0.5">
                        {isMuoiVungTarget({
                          batchCode: activePassport.batchCode,
                          productName: activePassport.productName,
                        })
                          ? MUOI_VUNG_MFG_VN
                          : isKeoLacTarget({
                                batchCode: activePassport.batchCode,
                                productName: activePassport.productName,
                              }) && (!activePassport.roastedDate || activePassport.roastedDate < KEO_LAC_MFG_ISO)
                            ? KEO_LAC_MFG_VN
                            : formatDateVN(activePassport.roastedDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#526355]">Hạn dùng tốt nhất</p>
                      <p className="font-mono tabular-nums font-semibold text-[#2E7D32] mt-0.5">
                        {isSuaHatTarget({
                          batchCode: activePassport.batchCode,
                          productName: activePassport.productName,
                        })
                          ? SUA_HAT_HSD_TEXT
                          : isKeoLacTarget({
                                batchCode: activePassport.batchCode,
                                productName: activePassport.productName,
                              })
                            ? KEO_LAC_HSD_TEXT
                            : isMuoiVungTarget({
                                  batchCode: activePassport.batchCode,
                                  productName: activePassport.productName,
                                })
                              ? MUOI_VUNG_HSD_TEXT
                              : activePassport.expiryDate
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
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <QrCode className="w-4 h-4" />
                  <span>Tem QR Xác Thực &amp; In Nhãn Sản Phẩm</span>
                </p>
                <p className="text-xs sm:text-sm text-[#526355]">
                  Quét mã QR bằng điện thoại để xem ngay thông tin sản phẩm, giá bán, ngày sản xuất, hạn sử dụng, thành phần và nguồn gốc xuất xứ — hoặc tải ảnh PNG sắc nét để in dán bao bì.
                </p>
              </div>

              <ProductQrSection
                products={liveProductTraces}
                extraProducts={liveBatchExtraTraces}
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

        {/* SECTION 5: CAM KẾT 3 KHÔNG (HIỂN THỊ BÊN TAB HẠT TRÊN MOBILE) */}
        <div
          className={vis(
            mobileTab === 'products',
            activeNav === 'home' || activeNav === 'products' || activeNav === 'story'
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
            mobileTab === 'journey' && mobileJourneySubTab === 'steps',
            activeNav === 'home' || activeNav === 'story' || activeNav === 'pitch'
          )}
        >
          <StartupJourneySection
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        </div>

        {/* SECTION 8: TUẦN HOÀN BAO BÌ & TÁC ĐỘNG DỰ ÁN (HOME, NHÓM/HÀNH TRÌNH & PITCH/GREEN) */}
        <div
          className={vis(
            mobileTab === 'journey' && mobileJourneySubTab === 'steps',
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
            mobileTab === 'products',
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
      <div className={vis(mobileTab === 'home' || mobileTab === 'account' || mobileTab === 'journey', true)}>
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
          {[
            {
              key: 'home',
              label: 'Trang chủ',
              IconComp: Home,
              active: mobileTab === 'home',
              onClick: () => handleSwitchMobileTab('home'),
            },
            {
              key: 'hat',
              label: 'Hạt',
              IconComp: Sprout,
              active: mobileTab === 'products',
              onClick: () => handleSwitchMobileTab('products'),
            },
            {
              key: 'map',
              label: 'Map',
              IconComp: MapPin,
              active: mobileTab === 'explore' && mobileExploreSubTab === 'map',
              onClick: () => {
                onChangeMobileExploreSubTab?.('map');
                handleSwitchMobileTab('explore');
              },
            },
            {
              key: 'qr',
              label: 'Quét QR',
              IconComp: QrCode,
              active: mobileTab === 'explore' && mobileExploreSubTab !== 'map',
              onClick: () => {
                onChangeMobileExploreSubTab?.('passport');
                handleSwitchMobileTab('explore');
              },
            },
            {
              key: 'group',
              label: 'Nhóm',
              IconComp: Users,
              active: mobileTab === 'journey' || mobileTab === 'account',
              onClick: () => {
                onChangeMobileJourneySubTab?.('evidence');
                handleSwitchMobileTab('journey');
              },
            },
          ].map(({ key, label, IconComp, active, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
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
                {key === 'hat' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-black flex items-center justify-center leading-none">
                    {cartCount}
                  </span>
                )}
                {key === 'group' && isAuthenticated && pendingOrderCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </span>
              <span className={`text-[11px] leading-tight whitespace-nowrap ${active ? 'font-extrabold text-[#14532D]' : 'font-semibold'}`}>
                {label}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {/* KHUNG PHÓNG TO ẢNH & NỘI DUNG CHI TIẾT GIỮA TRANG */}
      <ContentExpandModal />
    </main>
  );
}
