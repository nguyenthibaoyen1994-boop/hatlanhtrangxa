import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  ClipboardList,
  Home,
  Info,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Play,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, CONTACT_PHONE } from '../../data/seedData';
import { RealtimeProjectOrder } from '../../hooks/useRealtimeOrders';
import { formatDateVN, formatVND } from '../../services/dataService';
import {
  getCachedSiteContent,
  JourneyStepItem,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
} from '../../services/siteContentService';
import { Product, ProductCategory, ProductionBatch } from '../../types';
import { SafeImage } from '../common/SafeImage';
import { QrVisual } from '../common/QrVisual';
import { useOfficialBrandLogo } from './BrandLogo';
import { HatVideoItem } from './HatVideoSection';
import { INITIAL_SEED_SOWER_MEMBERS } from './SeedSowersSection';
import { SEED_STORIES } from './SeedStoriesSection';
import { SeedStoryIllustration } from './SeedStoryIllustration';
import { INITIAL_JOURNEY_STEPS } from './StartupJourneySection';
import { VisitorCounter } from './VisitorCounter';

type MobileSeedSower = (typeof INITIAL_SEED_SOWER_MEMBERS)[number];
type MobileSeedStory = (typeof SEED_STORIES)[number];

export type MobileTabId = 'home' | 'products' | 'journey' | 'contact';

interface MobileStorefrontShellProps {
  activeTab: MobileTabId;
  onChangeTab: (tab: MobileTabId) => void;
  products: Product[];
  batches: ProductionBatch[];
  cartCount: number;
  hotline: string;
  isAuthenticated: boolean;
  pendingOrderCount: number;
  realtimeOrders: RealtimeProjectOrder[];
  onQuickOrder: (product: Product, quantity?: number) => void;
  onOpenProductDetail: (product: Product) => void;
  onOpenOrderLookup: () => void;
  onRequestAdminAccess: () => void;
  onOpenOrdersModal: () => void;
  onSyncSupabase: () => void;
  onExportHtml: () => void;
  isExportingHtml: boolean;
  onLogout: () => void;
}

const DEFAULT_MOBILE_VIDEOS: HatVideoItem[] = [
  {
    id: 'vid-1',
    title: 'Khảo sát vùng nguyên liệu & vườn mắc ca Tràng Xá',
    caption: 'Ghi hình thực tế quá trình khảo sát nguyên liệu bản địa và quy trình chọn hạt sạch tại Tràng Xá.',
    badge: 'Video dự án',
    sourceType: 'url',
    videoUrl: 'https://youtu.be/labHuHqIuSs',
    thumbnailUrl: 'https://i.ytimg.com/vi/labHuHqIuSs/hqdefault.jpg',
  },
];

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (shortMatch) return shortMatch[1];
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch) return watchMatch[1];
  const embedMatch = trimmed.match(/youtube\.com\/(?:embed|shorts)\/([a-zA-Z0-9_-]{6,})/);
  if (embedMatch) return embedMatch[1];
  return null;
}

function extractDriveId(url: string): string | null {
  if (!url) return null;
  const m1 = url.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (m1) return m1[1];
  const m2 = url.match(/drive\.google\.com\/open\?id=([^&]+)/);
  if (m2) return m2[1];
  return null;
}

function resolveVideoThumb(vid: HatVideoItem): string {
  const custom = (vid.thumbnail_url || vid.thumbnailUrl || vid.thumbnail || '').trim();
  if (custom) return custom;
  const rawUrl = (vid.url || vid.videoUrl || '').trim();
  const ytId = extractYouTubeId(rawUrl);
  if (ytId) return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  const driveId = extractDriveId(rawUrl);
  if (driveId) return `https://drive.google.com/thumbnail?id=${driveId}&sz=w800`;
  return '';
}

function resolveEmbedUrl(rawUrl: string): string | null {
  const ytId = extractYouTubeId(rawUrl);
  if (ytId) return `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`;
  const driveId = extractDriveId(rawUrl);
  if (driveId) return `https://drive.google.com/file/d/${driveId}/preview`;
  return null;
}

function readLocalArray<T>(key: string): T[] | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

const MOBILE_CATEGORIES: ('all' | ProductCategory)[] = [
  'all',
  'muoi-vung',
  'keo-lac',
  'bot-ngu-coc',
  'combo',
];

export function MobileStorefrontShell({
  activeTab,
  onChangeTab,
  products,
  batches,
  cartCount,
  hotline,
  isAuthenticated,
  pendingOrderCount,
  realtimeOrders,
  onQuickOrder,
  onOpenProductDetail,
  onOpenOrderLookup,
  onRequestAdminAccess,
  onOpenOrdersModal,
  onSyncSupabase,
  onExportHtml,
  isExportingHtml,
  onLogout,
}: MobileStorefrontShellProps) {
  const { logoSrc } = useOfficialBrandLogo();
  const phoneDisplay = hotline || CONTACT_PHONE;
  const cleanPhoneDigits = phoneDisplay.replace(/[^0-9]/g, '') || '0817822301';

  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [journeySubTab, setJourneySubTab] = useState<'all' | 'steps' | 'videos' | 'members'>('all');

  // Synced content states (matching desktop Supabase site_content & localStorage)
  const [stories, setStories] = useState<MobileSeedStory[]>(() => {
    const cached = getCachedSiteContent().seedStories;
    if (Array.isArray(cached) && cached.length > 0) return cached as MobileSeedStory[];
    return readLocalArray<MobileSeedStory>('hltx_seed_stories_v1') || SEED_STORIES;
  });

  const [journeySteps, setJourneySteps] = useState<JourneyStepItem[]>(() => {
    const cached = getCachedSiteContent().startupJourney;
    if (Array.isArray(cached) && cached.length > 0) return cached;
    return readLocalArray<JourneyStepItem>('hltx_startup_journey_v1') || INITIAL_JOURNEY_STEPS;
  });

  const [videos, setVideos] = useState<HatVideoItem[]>(() => {
    const cached = getCachedSiteContent().videos;
    if (Array.isArray(cached) && cached.length > 0) return cached as unknown as HatVideoItem[];
    return readLocalArray<HatVideoItem>('hatlanh_videos_metadata_v1') || DEFAULT_MOBILE_VIDEOS;
  });

  const [members, setMembers] = useState<MobileSeedSower[]>(() => {
    const cached = getCachedSiteContent().seedSowerMembers;
    if (Array.isArray(cached) && cached.length > 0) return cached as unknown as MobileSeedSower[];
    return readLocalArray<MobileSeedSower>('hltx_seed_sower_members_v1') || INITIAL_SEED_SOWER_MEMBERS;
  });

  // Popups / Detail Modals
  const [activeStory, setActiveStory] = useState<MobileSeedStory | null>(null);
  const [activeStep, setActiveStep] = useState<JourneyStepItem | null>(null);
  const [activeVideo, setActiveVideo] = useState<HatVideoItem | null>(null);
  const [activeMember, setActiveMember] = useState<MobileSeedSower | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);

  // Quick inline order search inside Tab 4
  const [orderSearchInput, setOrderSearchInput] = useState('');

  useEffect(() => {
    const onSiteContentUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentData>).detail;
      if (!detail) return;
      if (Array.isArray(detail.seedStories) && detail.seedStories.length > 0) {
        setStories(detail.seedStories as MobileSeedStory[]);
      }
      if (Array.isArray(detail.startupJourney) && detail.startupJourney.length > 0) {
        setJourneySteps(detail.startupJourney);
      }
      if (Array.isArray(detail.videos) && detail.videos.length > 0) {
        setVideos(detail.videos as unknown as HatVideoItem[]);
      }
      if (Array.isArray(detail.seedSowerMembers) && detail.seedSowerMembers.length > 0) {
        setMembers(detail.seedSowerMembers as unknown as MobileSeedSower[]);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
  }, []);

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );

  const filteredProducts = useMemo(() => {
    if (categoryFilter === 'all') return activeProducts;
    return activeProducts.filter((p) => p.category === categoryFilter);
  }, [activeProducts, categoryFilter]);

  const matchedOrders = useMemo(() => {
    const q = orderSearchInput.trim().toLowerCase();
    if (!q) return [];
    const digits = q.replace(/[^0-9]/g, '');
    return realtimeOrders
      .filter((ord) => {
        const phone = String(ord.customer_phone || '').replace(/[^0-9]/g, '');
        const code = String(ord.order_code || '').toLowerCase();
        const name = String(ord.customer_name || '').toLowerCase();
        return (
          (digits.length >= 4 && phone.includes(digits)) ||
          code.includes(q) ||
          name.includes(q)
        );
      })
      .slice(0, 5);
  }, [orderSearchInput, realtimeOrders]);

  const latestBatch = batches[0] || null;

  const handleTabSwitch = (nextTab: MobileTabId) => {
    onChangeTab(nextTab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  return (
    <div className="md:hidden min-h-[calc(100vh-3.5rem)] pb-20">
      <div className="px-3.5 pt-3 pb-4 space-y-5">
        {/* ================= TAB 1: TRANG CHỦ ================= */}
        {activeTab === 'home' && (
          <div className="space-y-5">
            {/* Compact Hero Banner */}
            <section
              className="relative overflow-hidden rounded-2xl border border-emerald-300/80 p-4 shadow-sm"
              style={{
                background:
                  'linear-gradient(155deg, #ECFDF5 0%, #DCFCE7 48%, #BBF7D0 100%)',
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-white p-1 border-2 border-[#D4A853] shadow-sm shrink-0 overflow-hidden">
                  <img
                    src={logoSrc}
                    alt="Logo Hạt Lành Tràng Xá"
                    className="w-full h-full object-contain block"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wider uppercase text-[#15803D]">
                    Gieo Giá Trị Vàng · Thái Nguyên
                  </p>
                  <h1 className="font-display text-xl font-extrabold text-[#14532D] leading-tight mt-0.5">
                    Hạt Lành Tràng Xá
                  </h1>
                </div>
              </div>

              <p className="mt-3 text-[13.5px] text-[#1E3A24] leading-relaxed">
                Đặc sản nông sản sạch Tràng Xá — lạc đỏ quê, vừng vàng, đỗ đen xanh lòng,
                mắc ca rang thủ công mỗi mẻ, truy xuất nguồn gốc QR minh bạch.
              </p>

              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('products')}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#16A34A] active:scale-[0.98] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-transform cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Đặt hàng nhanh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPassportOpen(true)}
                  className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/95 text-[#14532D] border border-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <QrCode className="w-4 h-4 text-[#16A34A]" />
                  <span>Passport QR</span>
                </button>
              </div>
            </section>

            {/* Vùng nguyên liệu nổi bật (Horizontal Snap Scroll) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#14532D]">
                    Vùng nguyên liệu Tràng Xá
                  </h2>
                  <p className="text-xs text-[#526355]">
                    Vuốt ngang xem câu chuyện từng loại hạt quê
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('journey')}
                  className="text-xs font-bold text-[#16A34A] inline-flex items-center gap-0.5 shrink-0 cursor-pointer min-h-[36px] px-1"
                >
                  <span>Hành trình</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1.5 -mx-3.5 px-3.5 no-scrollbar">
                {stories.map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => setActiveStory(story)}
                    className="w-[74vw] max-w-[265px] shrink-0 snap-start text-left bg-white/95 rounded-2xl border border-emerald-200/90 overflow-hidden shadow-2xs active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    <div className="h-[138px] overflow-hidden bg-[#F7F4EA]">
                      <SeedStoryIllustration
                        seedName={story.seedName}
                        tag={story.tag}
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="text-[11px] font-semibold text-[#16A34A] truncate">
                        {story.tag}
                      </p>
                      <h3 className="font-display text-[15px] font-bold text-[#14532D] line-clamp-1">
                        {story.seedName}
                      </h3>
                      <p className="text-xs text-[#526355] line-clamp-2 leading-relaxed">
                        {story.title}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Sản phẩm bán chạy (Quick preview -> Tab Sản phẩm) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#14532D]">
                  Đặc sản nổi bật
                </h2>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('products')}
                  className="text-xs font-bold text-[#16A34A] inline-flex items-center gap-0.5 cursor-pointer min-h-[36px] px-1"
                >
                  <span>Xem tất cả</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {activeProducts.slice(0, 4).map((product) => (
                  <div
                    key={product.id}
                    className="bg-white/95 rounded-2xl border border-emerald-200/90 overflow-hidden flex flex-col justify-between shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => onQuickOrder(product, 1)}
                      className="text-left cursor-pointer"
                    >
                      <div className="aspect-[4/3] bg-[#F7F4EA] overflow-hidden">
                        <SafeImage
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 space-y-1">
                        <h3 className="text-[13px] font-bold text-[#14532D] line-clamp-2 leading-snug min-h-[36px]">
                          {product.name}
                        </h3>
                        <p className="font-mono tabular-nums text-sm font-extrabold text-[#16A34A]">
                          {formatVND(product.price)}
                        </p>
                      </div>
                    </button>
                    <div className="px-2.5 pb-2.5">
                      <button
                        type="button"
                        onClick={() => onQuickOrder(product, 1)}
                        className="w-full min-h-[36px] py-1.5 rounded-xl bg-[#16A34A] active:bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                      >
                        Đặt ngay
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Cam kết 3 Không */}
            <section className="bg-white/90 rounded-2xl border border-emerald-200/80 p-3.5">
              <div className="grid grid-cols-3 gap-2 text-center divide-x divide-emerald-100">
                <div className="px-1">
                  <p className="text-xs font-extrabold text-[#14532D]">100% Sạch</p>
                  <p className="text-[11px] text-[#526355] mt-0.5">Hạt quê Tràng Xá</p>
                </div>
                <div className="px-1">
                  <p className="text-xs font-extrabold text-[#14532D]">3 Không</p>
                  <p className="text-[11px] text-[#526355] mt-0.5">Không bảo quản</p>
                </div>
                <div className="px-1">
                  <p className="text-xs font-extrabold text-[#14532D]">Tem QR</p>
                  <p className="text-[11px] text-[#526355] mt-0.5">Truy xuất rõ mẻ</p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 2: SẢN PHẨM (2 CỘT + BOTTOM SHEET) ================= */}
        {activeTab === 'products' && (
          <div className="space-y-3.5">
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#14532D]">
                Gian Hàng Hạt Lành
              </h1>
              <p className="text-xs text-[#526355] mt-0.5">
                Chạm vào sản phẩm để mở form đặt hàng nhanh (COD)
              </p>
            </div>

            {/* Category Segmented Scroll Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-3.5 px-3.5 no-scrollbar">
              {MOBILE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 min-h-[38px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#16A34A] text-white shadow-2xs'
                        : 'bg-white/95 text-[#14532D] border border-emerald-200'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-12 text-center rounded-2xl bg-white/90 border border-emerald-200">
                <p className="text-sm text-[#526355]">
                  Chưa có sản phẩm trong danh mục này.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredProducts.map((product) => {
                  const isAvailable = product.inStock && product.stock > 0;
                  return (
                    <article
                      key={product.id}
                      className="bg-white/95 rounded-2xl border border-emerald-200/90 overflow-hidden flex flex-col justify-between shadow-2xs"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            isAvailable
                              ? onQuickOrder(product, 1)
                              : onOpenProductDetail(product)
                          }
                          className="block w-full aspect-[4/3] bg-[#F7F4EA] overflow-hidden cursor-pointer relative"
                        >
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="p-2.5 space-y-1">
                          <p className="text-[11px] text-[#526355] truncate">
                            {product.packaging} ·{' '}
                            {isAvailable ? `Còn ${product.stock}` : 'Tạm hết'}
                          </p>
                          <h3
                            onClick={() =>
                              isAvailable
                                ? onQuickOrder(product, 1)
                                : onOpenProductDetail(product)
                            }
                            className="text-[13px] font-bold text-[#14532D] leading-snug line-clamp-2 min-h-[36px] cursor-pointer"
                          >
                            {product.name}
                          </h3>
                          <p className="font-mono tabular-nums text-[15px] font-extrabold text-[#16A34A] pt-0.5">
                            {formatVND(product.price)}
                          </p>
                        </div>
                      </div>

                      <div className="px-2.5 pb-2.5 pt-1 flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => onQuickOrder(product, 1)}
                          className={`flex-1 min-h-[38px] py-2 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            isAvailable
                              ? 'bg-[#16A34A] active:bg-[#15803D] text-white'
                              : 'bg-emerald-50 text-[#526355] cursor-not-allowed'
                          }`}
                        >
                          {isAvailable ? 'Đặt ngay' : 'Tạm hết'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenProductDetail(product)}
                          aria-label={`Xem chi tiết ${product.name}`}
                          className="w-[38px] h-[38px] rounded-xl border border-emerald-200 bg-[#F8FAF4] text-[#14532D] inline-flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: HÀNH TRÌNH (VUỐT NGANG + TAB CON + POPUP) ================= */}
        {activeTab === 'journey' && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#14532D]">
                Hành Trình Hạt Lành
              </h1>
              <p className="text-xs text-[#526355] mt-0.5">
                Vuốt ngang từng mục và chạm vào thẻ để xem chi tiết
              </p>
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center gap-1 p-1 bg-white/95 rounded-xl border border-emerald-200 overflow-x-auto no-scrollbar">
              {[
                { id: 'all' as const, label: 'Tất cả' },
                { id: 'steps' as const, label: '8 Bước' },
                { id: 'videos' as const, label: 'Video thực tế' },
                { id: 'members' as const, label: 'Người gieo hạt' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setJourneySubTab(t.id)}
                  className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    journeySubTab === t.id
                      ? 'bg-[#16A34A] text-white shadow-2xs'
                      : 'text-[#14532D]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* 3A. Hành trình khởi nghiệp 8 bước */}
            {(journeySubTab === 'all' || journeySubTab === 'steps') && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#14532D]">
                    Hành trình khởi nghiệp ({journeySteps.length} bước)
                  </h2>
                  <span className="text-[11px] font-medium text-[#526355]">
                    Vuốt ngang →
                  </span>
                </div>

                <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1.5 -mx-3.5 px-3.5 no-scrollbar">
                  {journeySteps.map((step) => (
                    <button
                      key={`${step.step}-${step.title}`}
                      type="button"
                      onClick={() => setActiveStep(step)}
                      className="w-[74vw] max-w-[265px] shrink-0 snap-start text-left bg-white/95 rounded-2xl border border-[#EAE5D9] p-4 shadow-2xs active:scale-[0.98] transition-transform cursor-pointer flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="w-8 h-8 rounded-lg bg-[#D4A853] text-[#1A3321] font-mono tabular-nums font-extrabold text-sm inline-flex items-center justify-center">
                            {String(step.step).padStart(2, '0')}
                          </span>
                          <span className="text-[11px] font-semibold text-[#16A34A]">
                            Bước {step.step}/{journeySteps.length}
                          </span>
                        </div>
                        <h3 className="font-display text-[15px] font-bold text-[#1A3321] leading-snug">
                          {step.title}
                        </h3>
                        <p className="text-xs text-[#4A5550] line-clamp-3 leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#16A34A] inline-flex items-center gap-1">
                        <span>Xem chi tiết</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* 3B. Video khảo sát vườn mắc ca & quy trình thực tế */}
            {(journeySubTab === 'all' || journeySubTab === 'videos') && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#14532D]">
                    Video khảo sát & thực tế
                  </h2>
                  <span className="text-[11px] font-medium text-[#526355]">
                    {videos.length} video
                  </span>
                </div>

                <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1.5 -mx-3.5 px-3.5 no-scrollbar">
                  {videos.map((vid) => {
                    const thumb = resolveVideoThumb(vid);
                    const caption = vid.description || vid.caption || '';
                    return (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => setActiveVideo(vid)}
                        className="w-[80vw] max-w-[300px] shrink-0 snap-start text-left bg-white/95 rounded-2xl border border-emerald-200/90 overflow-hidden shadow-2xs active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <div className="relative h-40 w-full bg-[#165B33] overflow-hidden">
                          {thumb && (
                            <img
                              src={thumb}
                              alt={vid.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                          <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center">
                            <div className="w-11 h-11 rounded-full border-2 border-[#EAB308] bg-black/30 flex items-center justify-center">
                              <Play className="w-4 h-4 text-[#EAB308] fill-current ml-0.5" />
                            </div>
                            <span className="text-white text-xs font-semibold mt-1.5 drop-shadow">
                              Bấm để phát video
                            </span>
                          </div>
                        </div>
                        <div className="p-3 space-y-1">
                          <h3 className="text-sm font-bold text-[#165B33] line-clamp-2 leading-snug">
                            {vid.title}
                          </h3>
                          {caption && (
                            <p className="text-xs text-[#4B5B4D] line-clamp-2 leading-relaxed">
                              {caption}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3C. Hồ sơ "Những người gieo hạt" */}
            {(journeySubTab === 'all' || journeySubTab === 'members') && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#14532D]">
                    Hồ sơ Người gieo hạt
                  </h2>
                  <span className="text-[11px] font-medium text-[#526355]">
                    {members.length} thành viên
                  </span>
                </div>

                <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1.5 -mx-3.5 px-3.5 no-scrollbar">
                  {members.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => setActiveMember(person)}
                      className="w-[62vw] max-w-[220px] shrink-0 snap-start text-left bg-white/95 rounded-2xl border border-[#EAE5D9] overflow-hidden shadow-2xs active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      <div className="w-full h-44 bg-[#F5F2EB] overflow-hidden flex items-center justify-center">
                        {person.photoUrl ? (
                          <img
                            src={person.photoUrl}
                            alt={person.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <div className="text-center text-[#1E5631]/65 px-3">
                            <Users className="w-9 h-9 mx-auto mb-1" />
                            <p className="text-xs font-bold line-clamp-1">{person.name}</p>
                          </div>
                        )}
                      </div>
                      <div className="p-3 space-y-1">
                        <p className="text-[11px] font-semibold text-[#9A6B16] truncate">
                          {person.badge || person.group}
                        </p>
                        <h3 className="font-display text-sm font-extrabold text-[#1A3321] line-clamp-1">
                          {person.name}
                        </h3>
                        <p className="text-xs text-[#4A5550] line-clamp-2 leading-snug">
                          {person.role}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ================= TAB 4: ĐƠN & LIÊN HỆ ================= */}
        {activeTab === 'contact' && (
          <div className="space-y-4">
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#14532D]">
                Đơn Hàng & Liên Hệ
              </h1>
              <p className="text-xs text-[#526355] mt-0.5">
                Tra cứu đơn trực tuyến, kết nối nhanh & quản trị dự án
              </p>
            </div>

            {/* 4A. Tra cứu đơn hàng Online */}
            <section className="bg-white/95 rounded-2xl border border-emerald-200/90 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#16A34A]" />
                  <h2 className="text-sm font-extrabold text-[#14532D]">
                    Tra cứu đơn hàng online
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenOrderLookup}
                  className="text-xs font-bold text-[#16A34A] cursor-pointer"
                >
                  Mở đầy đủ →
                </button>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#526355] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearchInput}
                    onChange={(e) => setOrderSearchInput(e.target.value)}
                    placeholder="Nhập SĐT hoặc Mã đơn..."
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8FAF4] border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 min-h-[44px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={onOpenOrderLookup}
                  className="px-4 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold whitespace-nowrap min-h-[44px] cursor-pointer"
                >
                  Tra cứu
                </button>
              </div>

              {orderSearchInput.trim().length > 0 && (
                <div className="space-y-2 pt-1">
                  {matchedOrders.length === 0 ? (
                    <p className="text-xs text-[#526355] text-center py-2">
                      Không tìm thấy đơn khớp &ldquo;{orderSearchInput}&rdquo;. Bấm &ldquo;Tra cứu&rdquo; để kiểm tra toàn bộ.
                    </p>
                  ) : (
                    matchedOrders.map((ord) => (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={onOpenOrderLookup}
                        className="w-full text-left p-3 rounded-xl bg-[#F8FAF4] border border-emerald-200/80 space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#14532D]">
                            #{ord.order_code}
                          </span>
                          <span className="text-[11px] font-bold text-[#15803D]">
                            {String(ord.status || 'Chờ xác nhận')}
                          </span>
                        </div>
                        <p className="text-xs text-[#4B5B4D] truncate">
                          {ord.customer_name} · {ord.customer_phone}
                        </p>
                        <div className="flex items-center justify-between text-xs pt-0.5">
                          <span className="text-[#526355]">
                            {ord.tracking_code
                              ? `VTP: ${ord.tracking_code}`
                              : 'Đang cập nhật vận đơn'}
                          </span>
                          <span className="font-mono tabular-nums font-extrabold text-[#16A34A]">
                            {formatVND(ord.total_amount)}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </section>

            {/* 4B. Hotline + Facebook + Zalo */}
            <section className="bg-white/95 rounded-2xl border border-emerald-200/90 p-4 space-y-3 shadow-2xs">
              <h2 className="text-sm font-extrabold text-[#14532D]">
                Liên hệ trực tiếp Hạt Lành Tràng Xá
              </h2>

              <a
                href={`tel:${cleanPhoneDigits}`}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#14532D] active:bg-[#0F3D21] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xs"
              >
                <Phone className="w-4 h-4 text-[#FEF08A]" />
                <span>Gọi nhanh Hotline: {phoneDisplay}</span>
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="https://www.facebook.com/share/1R2xTq4BQM/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-3 py-2.5 rounded-xl bg-[#1877F2] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-2xs"
                >
                  <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  <span>Facebook</span>
                </a>

                <a
                  href={`https://zalo.me/${cleanPhoneDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-3 py-2.5 rounded-xl bg-[#0068FF] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <span className="font-black text-xs tracking-tight">Zalo</span>
                  <span>Chat ngay</span>
                </a>
              </div>

              <div className="pt-2 border-t border-emerald-100 space-y-1.5 text-xs text-[#4B5B4D]">
                <a
                  href="mailto:hatlanhtrangxa@gmail.com"
                  className="flex items-center gap-2 hover:text-[#14532D]"
                >
                  <Mail className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  <span>hatlanhtrangxa@gmail.com</span>
                </a>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>
                    Xã Tràng Xá, tỉnh Thái Nguyên · Trường THCS Tràng Xá – Phân hiệu Đông Bo
                  </span>
                </div>
              </div>
            </section>

            {/* 4C. Quản trị viên (?edit=1) */}
            <section className="bg-white/95 rounded-2xl border border-emerald-200/90 p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#14532D]">
                  Khu vực Quản trị viên
                </h2>
                <span className="font-mono text-[11px] text-[#526355]">?edit=1</span>
              </div>

              {isAuthenticated ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onOpenOrdersModal}
                      className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                    >
                      Đơn hàng ({pendingOrderCount})
                    </button>
                    <button
                      type="button"
                      onClick={onRequestAdminAccess}
                      className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold cursor-pointer"
                    >
                      Bảng quản trị
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={onSyncSupabase}
                      className="min-h-[40px] px-2 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[#14532D] text-xs font-bold cursor-pointer"
                    >
                      Supabase
                    </button>
                    <button
                      type="button"
                      onClick={onExportHtml}
                      disabled={isExportingHtml}
                      className="min-h-[40px] px-2 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isExportingHtml ? 'Đang tải...' : 'Tải HTML'}
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="min-h-[40px] px-2 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Thoát</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onRequestAdminAccess}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-emerald-300 text-[#14532D] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                  <span>Đăng nhập Quản trị viên (?edit=1)</span>
                </button>
              )}
            </section>

            {/* Visitor Counter & Quiet Copyright */}
            <div className="rounded-2xl bg-[#182B1E] text-[#F5F2EB] p-4 flex flex-col items-center gap-2.5 text-center">
              <VisitorCounter />
              <p className="text-[11px] text-[#9AA89F]">
                © 2026 Hạt Lành Tràng Xá – Gieo Giá Trị Vàng
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ================= FIXED MOBILE BOTTOM NAVIGATION BAR ================= */}
      <nav
        aria-label="Điều hướng chính trên di động"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-emerald-200/90 shadow-[0_-4px_18px_rgba(20,83,45,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {[
            { id: 'home' as const, label: 'Trang chủ', Icon: Home },
            { id: 'products' as const, label: 'Sản phẩm', Icon: ShoppingBag },
            { id: 'journey' as const, label: 'Hành trình', Icon: Sprout },
            { id: 'contact' as const, label: 'Đơn & Liên hệ', Icon: ClipboardList },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleTabSwitch(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
                  active ? 'text-[#16A34A]' : 'text-[#526355]'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 w-9 h-[3px] rounded-b-full bg-[#16A34A]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative">
                  <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.4 : 1.9} />
                  {id === 'products' && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#16A34A] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[10.5px] mt-1 leading-none whitespace-nowrap ${
                    active ? 'font-bold text-[#14532D]' : 'font-medium'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================= DETAIL POPUPS / BOTTOM SHEETS ================= */}

      {/* Story Detail Sheet */}
      {activeStory && (
        <div
          onClick={() => setActiveStory(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hltx-sheet-up w-full max-h-[85vh] bg-white rounded-t-3xl overflow-hidden flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="px-4 py-2 flex items-center justify-between border-b border-emerald-100">
              <h3 className="font-display text-base font-bold text-[#14532D] truncate">
                {activeStory.seedName}
              </h3>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                className="w-9 h-9 rounded-full bg-emerald-50 text-[#14532D] flex items-center justify-center cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-3">
              <div className="h-[180px] rounded-2xl overflow-hidden">
                <SeedStoryIllustration
                  seedName={activeStory.seedName}
                  tag={activeStory.tag}
                />
              </div>
              <p className="text-xs font-bold text-[#16A34A]">{activeStory.tag}</p>
              <h4 className="font-display text-lg font-bold text-[#14532D]">
                {activeStory.title}
              </h4>
              <p className="text-sm text-[#1E3A24] leading-relaxed">
                {activeStory.legendOrigin}
              </p>
              <p className="text-xs text-[#4B5B4D] bg-[#F0FDF4] p-3 rounded-xl leading-relaxed">
                <strong>Giá trị quê hương:</strong> {activeStory.meaning}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter(activeStory.linkedCategory || 'all');
                  setActiveStory(null);
                  handleTabSwitch('products');
                }}
                className="w-full min-h-[46px] rounded-xl bg-[#16A34A] text-white text-sm font-bold cursor-pointer"
              >
                Xem sản phẩm từ {activeStory.seedName}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Journey Step Detail Sheet */}
      {activeStep && (
        <div
          onClick={() => setActiveStep(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hltx-sheet-up w-full max-h-[80vh] bg-white rounded-t-3xl overflow-hidden flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-[#EAE5D9]">
              <span className="text-xs font-extrabold text-[#9A6B16]">
                Bước {String(activeStep.step).padStart(2, '0')} · Hành trình khởi nghiệp
              </span>
              <button
                type="button"
                onClick={() => setActiveStep(null)}
                className="w-9 h-9 rounded-full bg-stone-100 text-[#1A3321] flex items-center justify-center cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 overflow-y-auto">
              <h3 className="font-display text-xl font-extrabold text-[#1A3321]">
                {activeStep.title}
              </h3>
              <p className="text-sm text-[#4A5550] leading-relaxed">
                {activeStep.description}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {activeVideo && (
        <div
          onClick={() => setActiveVideo(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#112217] rounded-2xl overflow-hidden border border-emerald-700/50 shadow-2xl"
          >
            <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-white/10">
              <h3 className="text-sm font-bold text-white truncate">
                {activeVideo.title}
              </h3>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Đóng video"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-black w-full">
              {(() => {
                const rawUrl = activeVideo.url || activeVideo.videoUrl || '';
                const embed = resolveEmbedUrl(rawUrl);
                if (embed) {
                  return (
                    <iframe
                      src={embed}
                      title={activeVideo.title}
                      className="w-full h-full border-0"
                      allow="autoplay; encrypted-media; fullscreen"
                      allowFullScreen
                    />
                  );
                }
                if (rawUrl) {
                  return (
                    <video
                      src={rawUrl}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full"
                    />
                  );
                }
                return (
                  <div className="w-full h-full flex items-center justify-center text-xs text-emerald-100 p-4 text-center">
                    Video đang được cập nhật đường dẫn.
                  </div>
                );
              })()}
            </div>
            {(activeVideo.description || activeVideo.caption) && (
              <p className="p-4 text-xs text-emerald-100/90 leading-relaxed">
                {activeVideo.description || activeVideo.caption}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Seed Sower Member Detail Sheet */}
      {activeMember && (
        <div
          onClick={() => setActiveMember(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hltx-sheet-up w-full max-h-[88vh] bg-[#FAF8F2] rounded-t-3xl overflow-hidden flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="pt-2.5 pb-1 flex justify-center bg-white">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="px-4 py-2.5 bg-white border-b border-[#EAE5D9] flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#1E5631] truncate">
                {activeMember.badge || activeMember.group}
              </span>
              <button
                type="button"
                onClick={() => setActiveMember(null)}
                className="w-9 h-9 rounded-full bg-stone-100 text-[#1A3321] flex items-center justify-center cursor-pointer"
                aria-label="Đóng hồ sơ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-4">
              {activeMember.photoUrl && (
                <div className="w-full h-60 rounded-2xl overflow-hidden bg-white border border-[#EAE5D9]">
                  <img
                    src={activeMember.photoUrl}
                    alt={activeMember.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}
              <div>
                <h3 className="font-display text-xl font-extrabold text-[#1A3321]">
                  {activeMember.name}
                </h3>
                <p className="text-sm font-semibold text-[#16A34A] mt-0.5">
                  {activeMember.role}
                </p>
                {activeMember.classOrUnit && (
                  <p className="text-xs text-[#526355] mt-1">
                    {activeMember.classOrUnit}
                  </p>
                )}
              </div>
              {activeMember.quote && (
                <blockquote className="p-3.5 rounded-2xl bg-white border border-[#EAE5D9] text-sm italic text-[#1E3A24] leading-relaxed">
                  &ldquo;{activeMember.quote}&rdquo;
                </blockquote>
              )}
              {activeMember.tasks && (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#1A3321]">
                    Vai trò & đóng góp
                  </p>
                  <p className="text-xs text-[#4A5550] leading-relaxed">
                    {activeMember.tasks}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Passport QR Quick Sheet */}
      {passportOpen && (
        <div
          onClick={() => setPassportOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hltx-sheet-up w-full max-h-[85vh] bg-white rounded-t-3xl overflow-hidden flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="px-4 py-2.5 border-b border-emerald-100 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#14532D]">
                Hạt Passport · Truy xuất QR
              </h3>
              <button
                type="button"
                onClick={() => setPassportOpen(false)}
                className="w-9 h-9 rounded-full bg-emerald-50 text-[#14532D] flex items-center justify-center cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto">
              {latestBatch ? (
                <div className="p-4 rounded-2xl bg-[#FFFDF7] border border-emerald-200 space-y-3">
                  <div className="flex items-center gap-3.5">
                    <QrVisual code={latestBatch.batchCode} size={78} className="shrink-0" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-bold text-[#16A34A]">
                        Mẻ rang xác thực mới nhất
                      </p>
                      <h4 className="font-display text-base font-bold text-[#14532D] leading-snug">
                        {latestBatch.productName}
                      </h4>
                      <p className="font-mono text-xs font-bold text-[#1E3A24]">
                        {latestBatch.batchCode} · {formatDateVN(latestBatch.roastedDate)}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#4B5B4D] leading-relaxed">
                    {latestBatch.originNote}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[#526355] text-center py-4">
                  Mỗi hũ sản phẩm đều có tem QR truy xuất mẻ rang tại Tràng Xá.
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setPassportOpen(false);
                  handleTabSwitch('products');
                }}
                className="w-full min-h-[46px] rounded-xl bg-[#16A34A] text-white text-sm font-bold cursor-pointer"
              >
                Xem gian hàng sản phẩm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
