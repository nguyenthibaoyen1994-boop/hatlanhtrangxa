import { useEffect, useMemo, useState } from 'react';
import {
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONTACT_PHONE,
  SCHOOL_ORIGIN,
} from '../../data/seedData';
import { formatDateVN, formatVND } from '../../services/dataService';
import {
  Product,
  ProductCategory,
  ProductionBatch,
  SeedMaker,
  StorefrontNav,
} from '../../types';
import {
  RealtimeOrderStatus,
  RealtimeProjectOrder,
} from '../../hooks/useRealtimeOrders';
import { QrVisual } from '../common/QrVisual';
import { SafeImage } from '../common/SafeImage';
import { ContentExpandModal } from './ContentExpandModal';
import { Footer } from './Footer';
import { HatVideoSection } from './HatVideoSection';
import { ImpactCircularSection } from './ImpactCircularSection';
import { LinkQrEvidenceSection } from './LinkQrEvidenceSection';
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
}: StorefrontViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [batchSearch, setBatchSearch] = useState(selectedBatchCode || 'TX-MV-021226');

  useEffect(() => {
    if (selectedBatchCode) {
      setBatchSearch(selectedBatchCode);
    }
  }, [selectedBatchCode]);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );

  const filteredProducts = useMemo(() => {
    if (categoryFilter === 'all') return visibleProducts;
    return visibleProducts.filter((p) => p.category === categoryFilter);
  }, [visibleProducts, categoryFilter]);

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
      onSelectNav('pitch');
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  return (
    <main id="dau-trang" className="relative bg-transparent min-h-[calc(100vh-4rem)] text-[#14532D] w-full max-w-full overflow-x-clip">
      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 sm:pt-5 pb-12 sm:pb-14 space-y-8 sm:space-y-10">
        {/* SECTION 1: 6D HILL COVER WITH SINGLE-LINE SPROUT-GREEN TITLE */}
        {showHero && (
          <SixDHillCover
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
          />
        )}

        {/* MỘT CHẠM · NHIỀU CÂU CHUYỆN (HOME ECOSYSTEM DOORS) */}
        {activeNav === 'home' && (
          <OneTouchStoriesBanner onSelectSection={onSelectNav} />
        )}

        {/* SECTION 2: GIAN HÀNG SẢN PHẨM */}
        {showStorefrontCatalog && (
          <section id="gian-hang" className="space-y-6 scroll-mt-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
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
                className="flex items-center gap-1 p-1 bg-white/90 backdrop-blur-sm rounded-xl border border-emerald-300/80 overflow-x-auto max-w-full"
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

            {filteredProducts.length === 0 ? (
              <div className="py-14 text-center rounded-2xl bg-white/90 backdrop-blur-sm border border-emerald-300/80">
                <p className="text-sm text-[#15803D]">
                  Hiện chưa có sản phẩm nào thuộc danh mục này.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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

                        <div className="pt-3 border-t border-[#2B5938]/10 space-y-3">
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
            )}
          </section>
        )}

        {/* THEO DÕI QUÁ TRÌNH GIAO HÀNG (KHÁCH HÀNG) & CẬP NHẬT TRẠNG THÁI (ADMIN) */}
        {showStorefrontCatalog && (
          <OrderTrackingSystem
            isAdmin={isAuthenticated}
            orders={realtimeOrders}
            onChangeStatus={onChangeOrderStatus}
            onSaveTrackingCode={onSaveOrderTrackingCode}
            onRefreshOrders={onRefreshOrders}
            showToast={showToast}
          />
        )}

        {/* PHÂN KHU "NHỮNG NGƯỜI GIEO HẠT" — HỒ SƠ THÀNH VIÊN (CHỈ ADMIN ĐƯỢC THÊM / SỬA / XÓA) */}
        {(activeNav === 'home' || activeNav === 'makers') && (
          <SeedSowersSection
            isAuthenticated={isAuthenticated}
            onOpenFullAdmin={onRequestAdminAccess}
            showToast={showToast}
          />
        )}

        {/* PHÂN KHU "MINH CHỨNG DỰ ÁN - MỘT LỜI NÓI KHÔNG BẰNG MỘT LẦN TRẢI NGHIỆM TUYỆT VỜI" */}
        {(activeNav === 'home' || activeNav === 'evidence') && (
          <ProjectEvidenceSection
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        )}

        {/* PHÂN KHU "LINK & QR" MINH CHỨNG VIDEO / LIÊN KẾT */}
        {(activeNav === 'home' ||
          activeNav === 'evidence' ||
          activeNav === 'qr') && (
          <LinkQrEvidenceSection
            isAdminProp={isAuthenticated}
            showToast={showToast}
          />
        )}

        {/* PHÂN KHU "HẠT VIDEO" — QUÁ TRÌNH SẢN XUẤT THỰC TẾ */}
        {(activeNav === 'home' ||
          activeNav === 'evidence' ||
          activeNav === 'story') && (
          <HatVideoSection
            isAdminProp={isAuthenticated}
            showToast={showToast}
          />
        )}

        {/* KHO CÂU CHUYỆN & SỰ TÍCH CÁC LOẠI HẠT (HOME & STORY) */}
        {(activeNav === 'home' || activeNav === 'story') && (
          <SeedStoriesSection
            onExploreCategory={handleExploreStoryCategory}
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        )}

        {/* SECTION 3: HẠT PASSPORT & QUÉT QR TRUY XUẤT */}
        {showPassportSection && (
          <section
            id="truy-xuat"
            className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 sm:p-8 border border-[#2B5938]/12 space-y-6 scroll-mt-24"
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
                      <QrVisual code={activePassport.batchCode} size={86} className="shrink-0" />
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
          </section>
        )}

        {/* SECTION 4: HẠT MAP */}
        {activeNav === 'map' && <HatMapSection onSelectNav={onSelectNav} />}

        {/* SECTION 5: HẠT STORY */}
        {activeNav === 'story' && <HatStorySection onSelectNav={onSelectNav} />}

        {/* SECTION 6: PITCH DECK & BRAND HUB */}
        {(activeNav === 'pitch' || activeNav === 'brandhub') && (
          <PitchAndBrandHubSection mode={activeNav} onSelectNav={onSelectNav} />
        )}

        {/* SECTION 7: HÀNH TRÌNH KHỞI NGHIỆP (8 BƯỚC) */}
        {(activeNav === 'home' ||
          activeNav === 'story' ||
          activeNav === 'pitch') && (
          <StartupJourneySection
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        )}

        {/* SECTION 8: TUẦN HOÀN BAO BÌ & TÁC ĐỘNG DỰ ÁN (HOME & PITCH/GREEN) */}
        {(activeNav === 'home' || activeNav === 'pitch') && (
          <ImpactCircularSection
            isAdminProp={isAuthenticated}
            showToast={showToast}
          />
        )}

        {/* SECTION 9: GÓC LỜI NHẮN GỬI DỰ ÁN (PROJECT_MESSAGES) */}
        {(activeNav === 'home' ||
          activeNav === 'story' ||
          activeNav === 'evidence') && (
          <ProjectMessagesSection
            isAuthenticated={isAuthenticated}
            showToast={showToast}
          />
        )}

      </div>

      {/* FOOTER */}
      <Footer onNavigate={handleFooterNavigate} />

      {/* KHUNG PHÓNG TO ẢNH & NỘI DUNG CHI TIẾT GIỮA TRANG */}
      <ContentExpandModal />
    </main>
  );
}
