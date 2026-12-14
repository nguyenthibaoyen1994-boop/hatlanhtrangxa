import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Edit3,
  ExternalLink,
  Home,
  ImagePlus,
  Info,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Play,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Trash2,
  Truck,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { BRAND_IMAGES, CATEGORY_LABELS, CONTACT_PHONE } from '../../data/seedData';
import { RealtimeProjectOrder } from '../../hooks/useRealtimeOrders';
import { formatDateVN, formatVND } from '../../services/dataService';
import {
  getCachedSiteContent,
  JourneyStepItem,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';
import { Product, ProductCategory, ProductionBatch } from '../../types';
import { compressImageForCloud } from '../../utils/imageCompression';
import { QrVisual } from '../common/QrVisual';
import { SafeImage } from '../common/SafeImage';
import { useOfficialBrandLogo } from './BrandLogo';
import { HatVideoItem } from './HatVideoSection';
import { LinkQrEvidenceItem } from './LinkQrEvidenceSection';
import { EvidencePhotoItem } from './ProjectEvidenceSection';
import { INITIAL_SEED_SOWER_MEMBERS } from './SeedSowersSection';
import { SEED_STORIES } from './SeedStoriesSection';
import { SeedStoryIllustration } from './SeedStoryIllustration';
import { INITIAL_JOURNEY_STEPS } from './StartupJourneySection';
import { VisitorCounter } from './VisitorCounter';

type MobileSeedSower = (typeof INITIAL_SEED_SOWER_MEMBERS)[number];
type MobileSeedStory = (typeof SEED_STORIES)[number];

export type MobileTabId = 'home' | 'products' | 'journey' | 'account';
export type MobileJourneySubTab = 'steps' | 'videos' | 'members' | 'evidence';

interface MobileStorefrontShellProps {
  activeTab: MobileTabId;
  onChangeTab: (tab: MobileTabId) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  journeySubTab: MobileJourneySubTab;
  onChangeJourneySubTab: (sub: MobileJourneySubTab) => void;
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
    title:
      'Khảo sát vườn mắc ca tại vườn cô Nông Thanh Thùy – xóm Là Bo – xã Tràng Xá – tỉnh Thái Nguyên',
    caption:
      'Ghi hình thực tế quá trình khảo sát vùng nguyên liệu mắc ca sạch tại vườn cô Nông Thanh Thùy, xóm Là Bo, xã Tràng Xá, tỉnh Thái Nguyên.',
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

function normalizeVietnamese(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function getOrderStatusBadgeClass(rawStatus: string): string {
  const s = normalizeVietnamese(rawStatus);
  if (s.includes('huy')) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (s.includes('da giao') || s.includes('hoan thanh')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (s.includes('dang giao') || s.includes('viettel') || s.includes('van chuyen')) {
    return 'bg-sky-50 text-sky-700 border-sky-200';
  }
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

function formatRealtimeOrderStatusLabel(rawStatus: string): string {
  const s = normalizeVietnamese(rawStatus);
  if (s.includes('huy')) return 'Đã hủy';
  if (s.includes('da giao') || s.includes('hoan thanh')) return 'Đã giao';
  if (s.includes('dang giao') || s.includes('viettel') || s.includes('van chuyen')) {
    return 'Đang giao Viettel Post';
  }
  return rawStatus || 'Chờ xác nhận';
}

const MOBILE_CATEGORIES: ('all' | ProductCategory)[] = [
  'all',
  'muoi-vung',
  'keo-lac',
  'bot-ngu-coc',
  'sua-hat',
  'combo',
];

export function MobileStorefrontShell({
  activeTab,
  onChangeTab,
  searchQuery,
  onSearchQueryChange,
  journeySubTab,
  onChangeJourneySubTab,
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
  const [expandedStepNum, setExpandedStepNum] = useState<number | null>(1);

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

  const [evidencePhotos, setEvidencePhotos] = useState<EvidencePhotoItem[]>(() => {
    const cached = getCachedSiteContent().evidencePhotos;
    if (Array.isArray(cached)) return cached as EvidencePhotoItem[];
    return readLocalArray<EvidencePhotoItem>('hltx_admin_evidence_photos_v1') || [];
  });

  const [linkQrItems, setLinkQrItems] = useState<LinkQrEvidenceItem[]>(() => {
    const cached = getCachedSiteContent().linkQrItems;
    if (Array.isArray(cached) && cached.length > 0) return cached as LinkQrEvidenceItem[];
    return readLocalArray<LinkQrEvidenceItem>('hatlanh_link_qr_evidences_v1') || [];
  });

  // Popups / Detail Modals
  const [activeStory, setActiveStory] = useState<MobileSeedStory | null>(null);
  const [activeVideo, setActiveVideo] = useState<HatVideoItem | null>(null);
  const [activeMember, setActiveMember] = useState<MobileSeedSower | null>(null);
  const [activeEvidencePhoto, setActiveEvidencePhoto] = useState<EvidencePhotoItem | null>(null);
  const [evidenceFormModal, setEvidenceFormModal] = useState<{
    editingId: string | null;
    title: string;
    note: string;
    date: string;
    previews: string[];
  } | null>(null);
  const [linkQrFormModal, setLinkQrFormModal] = useState<{
    isNew: boolean;
    id: string;
    badge: string;
    title: string;
    description: string;
    date: string;
    url: string;
    actionLabel: string;
  } | null>(null);
  const [isUploadingEvidence, setIsUploadingEvidence] = useState(false);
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
      if (Array.isArray(detail.evidencePhotos)) {
        setEvidencePhotos(detail.evidencePhotos as EvidencePhotoItem[]);
      }
      if (Array.isArray(detail.linkQrItems)) {
        setLinkQrItems(detail.linkQrItems as LinkQrEvidenceItem[]);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
  }, []);

  const persistEvidencePhotos = async (next: EvidencePhotoItem[]) => {
    setEvidencePhotos(next);
    try {
      window.localStorage.setItem('hltx_admin_evidence_photos_v1', JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    await upsertSiteContentPatch({ evidencePhotos: next });
  };

  const persistLinkQrItems = async (next: LinkQrEvidenceItem[]) => {
    setLinkQrItems(next);
    try {
      window.localStorage.setItem('hatlanh_link_qr_evidences_v1', JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    await upsertSiteContentPatch({ linkQrItems: next });
  };

  const handleSaveEvidenceForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !evidenceFormModal) return;
    const baseTitle = evidenceFormModal.title.trim() || 'Minh chứng thực tế Hạt Lành Tràng Xá';
    const cleanNote = evidenceFormModal.note.trim();
    const cleanDate = evidenceFormModal.date.trim() || new Date().toLocaleDateString('vi-VN');

    if (evidenceFormModal.editingId) {
      const next = evidencePhotos.map((item) =>
        item.id === evidenceFormModal.editingId
          ? {
              ...item,
              title: baseTitle,
              note: cleanNote,
              date: cleanDate,
              imageUrl: evidenceFormModal.previews[0] || item.imageUrl,
            }
          : item
      );
      setEvidenceFormModal(null);
      await persistEvidencePhotos(next);
      return;
    }

    if (evidenceFormModal.previews.length === 0) return;
    const newItems: EvidencePhotoItem[] = evidenceFormModal.previews.map((imgUrl, idx) => ({
      id: `ev-${Date.now()}-${idx}`,
      title:
        evidenceFormModal.previews.length > 1 ? `${baseTitle} (${idx + 1})` : baseTitle,
      note: cleanNote,
      date: cleanDate,
      imageUrl: imgUrl,
    }));
    const next = [...newItems, ...evidencePhotos];
    setEvidenceFormModal(null);
    await persistEvidencePhotos(next);
  };

  const handleSaveLinkQrForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !linkQrFormModal || !linkQrFormModal.title.trim() || !linkQrFormModal.url.trim()) {
      return;
    }
    const safeUrl = /^https?:\/\//i.test(linkQrFormModal.url.trim())
      ? linkQrFormModal.url.trim()
      : 'https://hatlanhtrangxa.vn';
    const cleanItem: LinkQrEvidenceItem = {
      id: linkQrFormModal.id,
      badge: linkQrFormModal.badge.trim() || 'Minh chứng',
      title: linkQrFormModal.title.trim(),
      description: linkQrFormModal.description.trim(),
      date: linkQrFormModal.date.trim() || new Date().toISOString().slice(0, 10),
      url: safeUrl,
      actionLabel: linkQrFormModal.actionLabel.trim() || 'Mở tài liệu',
    };
    const next = linkQrFormModal.isNew
      ? [cleanItem, ...linkQrItems]
      : linkQrItems.map((x) => (x.id === cleanItem.id ? cleanItem : x));
    setLinkQrFormModal(null);
    await persistLinkQrItems(next);
  };

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = normalizeVietnamese(searchQuery);
    return activeProducts.filter((p) => {
      // Category matching (also smart-matches 'sua-hat' by name if needed)
      let catOk = categoryFilter === 'all' || p.category === categoryFilter;
      if (!catOk && categoryFilter === 'sua-hat') {
        const normName = normalizeVietnamese(`${p.name} ${p.description}`);
        catOk = normName.includes('sua hat') || normName.includes('sua');
      }
      if (!catOk) return false;
      if (!q) return true;
      const hay = normalizeVietnamese(`${p.name} ${p.packaging} ${p.ingredients} ${p.description}`);
      return hay.includes(q);
    });
  }, [activeProducts, categoryFilter, searchQuery]);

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
      .slice(0, 6);
  }, [orderSearchInput, realtimeOrders]);

  const latestBatch = batches[0] || null;

  const handleTabSwitch = (nextTab: MobileTabId) => {
    onChangeTab(nextTab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  // Pick representative thumbnails for the 5 circular category shortcuts on Home
  const categoryShortcuts = useMemo(() => {
    const findThumb = (cat: ProductCategory, keyword: string, fallback: string) => {
      const hit = activeProducts.find(
        (p) =>
          p.category === cat ||
          normalizeVietnamese(p.name).includes(normalizeVietnamese(keyword))
      );
      return hit?.imageUrl || fallback;
    };
    const maccaThumb =
      (videos[0] && resolveVideoThumb(videos[0])) ||
      'https://i.ytimg.com/vi/labHuHqIuSs/hqdefault.jpg';

    return [
      {
        id: 'muoi-vung' as const,
        label: 'Muối vừng',
        thumb: findThumb('muoi-vung', 'muoi vung', BRAND_IMAGES.muoiVung),
        onPress: () => {
          setCategoryFilter('muoi-vung');
          onSearchQueryChange('');
          handleTabSwitch('products');
        },
      },
      {
        id: 'keo-lac' as const,
        label: 'Kẹo lạc',
        thumb: findThumb('keo-lac', 'keo lac', BRAND_IMAGES.keoLac),
        onPress: () => {
          setCategoryFilter('keo-lac');
          onSearchQueryChange('');
          handleTabSwitch('products');
        },
      },
      {
        id: 'bot-ngu-coc' as const,
        label: 'Bột ngũ cốc',
        thumb: findThumb('bot-ngu-coc', 'ngu coc', BRAND_IMAGES.botNguCoc),
        onPress: () => {
          setCategoryFilter('bot-ngu-coc');
          onSearchQueryChange('');
          handleTabSwitch('products');
        },
      },
      {
        id: 'sua-hat' as const,
        label: 'Sữa hạt',
        thumb: findThumb('sua-hat', 'sua hat', BRAND_IMAGES.combo),
        onPress: () => {
          setCategoryFilter('sua-hat');
          onSearchQueryChange('');
          handleTabSwitch('products');
        },
      },
      {
        id: 'vuon-mac-ca' as const,
        label: 'Vườn mắc ca',
        thumb: maccaThumb,
        onPress: () => {
          onChangeJourneySubTab('videos');
          handleTabSwitch('journey');
        },
      },
    ];
  }, [activeProducts, videos, onSearchQueryChange, onChangeJourneySubTab]);

  const renderProductCard = (product: Product) => {
    const isAvailable = product.inStock && product.stock > 0;
    return (
      <article
        key={product.id}
        className="bg-white/95 rounded-2xl border border-emerald-100 overflow-hidden flex flex-col justify-between shadow-2xs"
      >
        <div className="p-2 pb-1.5">
          <button
            type="button"
            onClick={() =>
              isAvailable ? onQuickOrder(product, 1) : onOpenProductDetail(product)
            }
            className="block w-full aspect-square rounded-xl bg-[#F7F4EA] overflow-hidden cursor-pointer relative"
          >
            <SafeImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {!isAvailable && (
              <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-[11px] font-bold text-white">
                Tạm hết hàng
              </span>
            )}
          </button>

          <div className="pt-2 space-y-1">
            <h3
              onClick={() =>
                isAvailable ? onQuickOrder(product, 1) : onOpenProductDetail(product)
              }
              className="text-[12.5px] font-bold text-[#14532D] leading-snug line-clamp-2 min-h-[34px] cursor-pointer"
            >
              {product.name}
            </h3>
            <p className="text-[10.5px] text-[#526355] truncate">
              {product.packaging}
            </p>
            <p className="font-mono tabular-nums text-[15px] font-extrabold text-[#EA580C]">
              {formatVND(product.price)}
            </p>
          </div>
        </div>

        <div className="px-2 pb-2 pt-1 flex items-center gap-1.5">
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onQuickOrder(product, 1)}
            className={`flex-1 min-h-[36px] py-1.5 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              isAvailable
                ? 'bg-[#16A34A] active:bg-[#15803D] text-white shadow-2xs'
                : 'bg-emerald-50 text-[#526355] cursor-not-allowed'
            }`}
          >
            {isAvailable ? (
              <>
                <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
                <span>Mua</span>
              </>
            ) : (
              <span>Tạm hết</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenProductDetail(product)}
            aria-label={`Xem chi tiết ${product.name}`}
            className="w-9 h-9 rounded-xl border border-emerald-200 bg-[#F8FAF4] text-[#14532D] inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="md:hidden min-h-[calc(100vh-6rem)] pb-24 md:pb-0">
      <div className="px-3 pt-3 pb-4 space-y-4">
        {/* ================= TAB 1: TRANG CHỦ (HOME) ================= */}
        {activeTab === 'home' && (
          <div className="space-y-4">
            {/* Compact Hero Banner (rounded-2xl, tight height) */}
            <section
              className="relative overflow-hidden rounded-2xl border border-emerald-200/90 p-3.5 shadow-xs"
              style={{
                background:
                  'linear-gradient(150deg, #14532D 0%, #166534 55%, #15803D 100%)',
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-white p-1 border-2 border-[#EAB308] shadow-sm shrink-0 overflow-hidden">
                  <img
                    src={logoSrc}
                    alt="Logo Hạt Lành Tràng Xá"
                    className="w-full h-full object-contain block"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-bold tracking-wider uppercase text-[#FDE047]">
                    Nông sản sạch Tràng Xá · Thái Nguyên
                  </p>
                  <h1 className="font-display text-lg font-extrabold text-white leading-tight mt-0.5">
                    Hạt Lành Tràng Xá
                  </h1>
                </div>
              </div>

              <p className="mt-2.5 text-xs text-emerald-50/95 leading-relaxed">
                Lạc đỏ quê, vừng vàng, đỗ đen xanh lòng, mắc ca rang thủ công mỗi mẻ —
                tem QR truy xuất nguồn gốc minh bạch.
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('products')}
                  className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EAB308] active:scale-[0.98] text-[#14532D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-transform cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Đặt hàng nhanh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPassportOpen(true)}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white/15 border border-white/30 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#FDE047]" />
                  <span>Tem QR</span>
                </button>
              </div>
            </section>

            {/* Dải 5 nút danh mục tròn vuốt ngang */}
            <section className="bg-white/95 rounded-2xl border border-emerald-100 py-3 px-2 shadow-2xs">
              <div className="flex items-start justify-between gap-2 overflow-x-auto no-scrollbar px-1">
                {categoryShortcuts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onPress}
                    className="flex flex-col items-center gap-1.5 w-[64px] shrink-0 active:scale-95 transition-transform cursor-pointer"
                  >
                    <span className="w-13 h-13 rounded-full p-0.5 bg-gradient-to-br from-emerald-400 to-amber-400 shadow-xs overflow-hidden flex items-center justify-center">
                      <span className="w-full h-full rounded-full overflow-hidden bg-[#F7F4EA] block">
                        <SafeImage
                          src={item.thumb}
                          alt={item.label}
                          className="w-full h-full object-cover"
                        />
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-[#14532D] text-center leading-tight line-clamp-2">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* 4 Sản phẩm nổi bật dạng lưới 2 cột */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h2 className="font-display text-base font-extrabold text-[#14532D]">
                  Sản phẩm nổi bật
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    handleTabSwitch('products');
                  }}
                  className="text-xs font-bold text-[#16A34A] inline-flex items-center gap-0.5 cursor-pointer py-1"
                >
                  <span>Xem tất cả</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {activeProducts.slice(0, 4).map((product) => renderProductCard(product))}
              </div>
            </section>

            {/* 1 Thẻ tóm tắt hành trình -> Chuyển sang Tab Hành trình */}
            <section>
              <button
                type="button"
                onClick={() => {
                  onChangeJourneySubTab('steps');
                  handleTabSwitch('journey');
                }}
                className="w-full text-left bg-white/95 rounded-2xl border border-emerald-200/90 p-3.5 shadow-2xs active:scale-[0.99] transition-transform cursor-pointer flex items-center gap-3"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  <Sprout className="w-6 h-6 text-[#16A34A]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#16A34A]">
                    Dự án khởi nghiệp học sinh
                  </p>
                  <h3 className="font-display text-sm font-extrabold text-[#14532D] leading-snug mt-0.5">
                    Hành trình 8 bước · Vườn mắc ca · Minh chứng
                  </h3>
                  <p className="text-[11.5px] text-[#526355] line-clamp-1 mt-0.5">
                    Khám phá quy trình, ảnh minh chứng &amp; Người gieo hạt Tràng Xá
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-[#16A34A] shrink-0" />
              </button>
            </section>
          </div>
        )}

        {/* ================= TAB 2: SẢN PHẨM (PRODUCTS) ================= */}
        {activeTab === 'products' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div>
                <h1 className="font-display text-lg font-extrabold text-[#14532D]">
                  Gian Hàng Hạt Lành
                </h1>
                <p className="text-[11.5px] text-[#526355]">
                  Freeship đơn từ 150.000đ · Ship Viettel Post 20.000đ
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
                {filteredProducts.length} món
              </span>
            </div>

            {/* Category filter strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-3 px-3 no-scrollbar">
              {MOBILE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 min-h-[34px] transition-colors cursor-pointer ${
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

            {searchQuery.trim().length > 0 && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#14532D]">
                <span className="truncate">
                  Đang tìm: <strong>&ldquo;{searchQuery}&rdquo;</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  className="font-bold text-[#16A34A] shrink-0 cursor-pointer"
                >
                  Xóa lọc
                </button>
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-2xl bg-white/95 border border-emerald-100 space-y-2.5">
                <p className="text-sm font-semibold text-[#14532D]">
                  Không tìm thấy sản phẩm phù hợp
                </p>
                <p className="text-xs text-[#526355]">
                  Thử chọn danh mục &ldquo;Tất cả&rdquo; hoặc nhập từ khóa khác như Muối vừng, Kẹo lạc, Ngũ cốc.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    onSearchQueryChange('');
                  }}
                  className="px-4 py-2 rounded-full bg-[#16A34A] text-white text-xs font-bold cursor-pointer"
                >
                  Xem tất cả sản phẩm
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {filteredProducts.map((product) => renderProductCard(product))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: HÀNH TRÌNH (JOURNEY) ================= */}
        {activeTab === 'journey' && (
          <div className="space-y-3.5">
            <div className="px-0.5">
              <h1 className="font-display text-lg font-extrabold text-[#14532D]">
                Hành Trình Gieo Giá Trị Vàng
              </h1>
              <p className="text-[11.5px] text-[#526355]">
                Trường THCS Tràng Xá – Phân hiệu Đông Bo, tỉnh Thái Nguyên
              </p>
            </div>

            {/* 4 Pill Sub-tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-3 px-3 no-scrollbar">
              {[
                { id: 'steps' as const, label: '8 Bước khởi nghiệp' },
                { id: 'videos' as const, label: 'Vườn mắc ca & Video' },
                { id: 'members' as const, label: 'Người gieo hạt' },
                { id: 'evidence' as const, label: 'Minh chứng' },
              ].map((t) => {
                const active = journeySubTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeJourneySubTab(t.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 min-h-[36px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#16A34A] text-white shadow-2xs'
                        : 'bg-white/95 text-[#14532D] border border-emerald-200'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Sub-tab 1: 8 Bước khởi nghiệp (Compact expandable list) */}
            {journeySubTab === 'steps' && (
              <div className="space-y-2">
                {journeySteps.map((step) => {
                  const isOpen = expandedStepNum === step.step;
                  return (
                    <div
                      key={`${step.step}-${step.title}`}
                      className="bg-white/95 rounded-2xl border border-emerald-100 overflow-hidden shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStepNum(isOpen ? null : step.step)
                        }
                        className="w-full p-3 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-xl bg-[#D4A853] text-[#1A3321] font-mono tabular-nums font-extrabold text-xs flex items-center justify-center shrink-0">
                          {String(step.step).padStart(2, '0')}
                        </span>
                        <span className="flex-1 min-w-0 font-display text-[13.5px] font-bold text-[#14532D] leading-snug">
                          {step.title}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-[#16A34A] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#526355] shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-3.5 pb-3.5 pt-0.5 text-xs text-[#4A5550] leading-relaxed border-t border-emerald-50">
                          <p className="pt-2">{step.description}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sub-tab 2: Vườn mắc ca & Video + Vùng nguyên liệu */}
            {journeySubTab === 'videos' && (
              <div className="space-y-4">
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between px-0.5">
                    <h2 className="font-display text-sm font-extrabold text-[#14532D]">
                      Video khảo sát thực tế ({videos.length})
                    </h2>
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={onRequestAdminAccess}
                        className="text-[11px] font-bold text-[#16A34A] cursor-pointer"
                      >
                        Quản lý (Admin)
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {videos.map((vid) => {
                      const thumb = resolveVideoThumb(vid);
                      const caption = vid.description || vid.caption || '';
                      return (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={() => setActiveVideo(vid)}
                          className="w-full text-left bg-white/95 rounded-2xl border border-emerald-100 overflow-hidden shadow-2xs active:scale-[0.99] transition-transform cursor-pointer block"
                        >
                          <div className="relative h-44 w-full bg-[#165B33] overflow-hidden">
                            {thumb && (
                              <img
                                src={thumb}
                                alt={vid.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                            <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center">
                              <span className="absolute top-2.5 left-2.5 bg-white/95 text-[#165B33] text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                                {vid.badge || 'Video dự án'}
                              </span>
                              <div className="w-11 h-11 rounded-full border-2 border-[#EAB308] bg-black/30 flex items-center justify-center">
                                <Play className="w-4 h-4 text-[#EAB308] fill-current ml-0.5" />
                              </div>
                              <span className="text-white text-xs font-semibold mt-1.5 drop-shadow">
                                Bấm để phát video
                              </span>
                            </div>
                          </div>
                          <div className="p-3 space-y-1">
                            <h3 className="text-[13.5px] font-bold text-[#165B33] leading-snug">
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

                {/* Thông tin vùng nguyên liệu sạch (giữ nguyên GIF sinh động) */}
                <section className="space-y-2">
                  <div className="px-0.5">
                    <h2 className="font-display text-sm font-extrabold text-[#14532D]">
                      Vùng nguyên liệu sạch Tràng Xá
                    </h2>
                    <p className="text-[11px] text-[#526355]">
                      Chạm vào từng loại hạt để xem câu chuyện vùng trồng
                    </p>
                  </div>
                  <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-3 px-3 no-scrollbar">
                    {stories.map((story) => (
                      <button
                        key={story.id}
                        type="button"
                        onClick={() => setActiveStory(story)}
                        className="w-[68vw] max-w-[240px] shrink-0 snap-start text-left bg-white/95 rounded-2xl border border-emerald-100 overflow-hidden shadow-2xs active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <div className="h-[126px] overflow-hidden bg-[#F7F4EA]">
                          <SeedStoryIllustration
                            seedName={story.seedName}
                            tag={story.tag}
                          />
                        </div>
                        <div className="p-2.5 space-y-0.5">
                          <p className="text-[10.5px] font-semibold text-[#16A34A] truncate">
                            {story.tag}
                          </p>
                          <h3 className="font-display text-sm font-bold text-[#14532D] line-clamp-1">
                            {story.seedName}
                          </h3>
                          <p className="text-[11.5px] text-[#526355] line-clamp-2 leading-snug">
                            {story.title}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* Sub-tab 3: Người gieo hạt (Lưới 2 cột) */}
            {journeySubTab === 'members' && (
              <div className="grid grid-cols-2 gap-2.5">
                {members.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => setActiveMember(person)}
                    className="text-left bg-white/95 rounded-2xl border border-emerald-100 overflow-hidden shadow-2xs active:scale-[0.98] transition-transform cursor-pointer flex flex-col"
                  >
                    <div className="w-full aspect-[4/4] bg-[#F5F2EB] overflow-hidden flex items-center justify-center">
                      {person.photoUrl ? (
                        <img
                          src={person.photoUrl}
                          alt={person.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="text-center text-[#1E5631]/65 px-2">
                          <Users className="w-8 h-8 mx-auto mb-1" />
                          <p className="text-[11px] font-bold line-clamp-1">
                            {person.name}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 space-y-0.5 flex-1">
                      <p className="text-[10px] font-bold text-[#9A6B16] truncate">
                        {person.badge || person.group}
                      </p>
                      <h3 className="font-display text-[13px] font-extrabold text-[#1A3321] line-clamp-1">
                        {person.name}
                      </h3>
                      <p className="text-[11px] text-[#4A5550] line-clamp-2 leading-snug">
                        {person.role}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Sub-tab 4: Minh chứng dự án (Lưới 2 cột + Phóng to + Link & QR + Admin) */}
            {journeySubTab === 'evidence' && (
              <div className="space-y-4">
                {/* 4A: Ảnh minh chứng thực tế */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div>
                      <h2 className="font-display text-sm font-extrabold text-[#14532D]">
                        Ảnh minh chứng thực tế ({evidencePhotos.length})
                      </h2>
                      <p className="text-[11px] text-[#526355]">
                        Chạm vào từng ảnh để phóng to và xem mô tả chi tiết
                      </p>
                    </div>
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={() =>
                          setEvidenceFormModal({
                            editingId: null,
                            title: '',
                            note: '',
                            date: new Date().toLocaleDateString('vi-VN'),
                            previews: [],
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#16A34A] text-white text-[11px] font-bold shrink-0 cursor-pointer shadow-2xs"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Thêm ảnh</span>
                      </button>
                    )}
                  </div>

                  {evidencePhotos.length === 0 ? (
                    <div className="py-8 px-4 text-center rounded-2xl bg-white/95 border border-dashed border-emerald-300 space-y-1.5">
                      <Camera className="w-7 h-7 text-[#16A34A] mx-auto" />
                      <p className="text-xs font-bold text-[#14532D]">
                        Chưa có ảnh minh chứng nào được tải lên.
                      </p>
                      {isAuthenticated && (
                        <p className="text-[11px] text-[#526355]">
                          Bấm nút &ldquo;Thêm ảnh&rdquo; ở góc trên để tải ảnh thực tế lên Supabase.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {evidencePhotos.map((item) => (
                        <article
                          key={item.id}
                          className="bg-white/95 rounded-2xl border border-emerald-100 overflow-hidden shadow-2xs flex flex-col justify-between"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveEvidencePhoto(item)}
                            className="text-left cursor-pointer group"
                          >
                            <div className="relative aspect-[4/3] w-full bg-[#DCFCE7] overflow-hidden">
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center">
                                <ZoomIn className="w-3.5 h-3.5" />
                              </span>
                            </div>
                            <div className="p-2.5 space-y-1">
                              {item.date && (
                                <p className="font-mono text-[10px] font-bold text-[#16A34A]">
                                  {item.date}
                                </p>
                              )}
                              <h3 className="font-display text-[12.5px] font-bold text-[#14532D] leading-snug line-clamp-2">
                                {item.title}
                              </h3>
                            </div>
                          </button>

                          {isAuthenticated && (
                            <div className="px-2 pb-2 pt-0.5 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setEvidenceFormModal({
                                    editingId: item.id,
                                    title: item.title,
                                    note: item.note || '',
                                    date: item.date || new Date().toLocaleDateString('vi-VN'),
                                    previews: [item.imageUrl],
                                  })
                                }
                                className="flex-1 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Sửa</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = evidencePhotos.filter((p) => p.id !== item.id);
                                  void persistEvidencePhotos(next);
                                }}
                                className="flex-1 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Xóa</span>
                              </button>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                {/* 4B: Tài liệu Link & QR minh chứng */}
                {(linkQrItems.length > 0 || isAuthenticated) && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <h2 className="font-display text-sm font-extrabold text-[#14532D]">
                        Tài liệu Link &amp; QR ({linkQrItems.length})
                      </h2>
                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={() =>
                            setLinkQrFormModal({
                              isNew: true,
                              id: `qr-${Date.now()}`,
                              badge: 'Tài liệu minh chứng',
                              title: '',
                              description: '',
                              date: new Date().toISOString().slice(0, 10),
                              url: '',
                              actionLabel: 'Mở tài liệu',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#274734] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Thêm Link</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {linkQrItems.map((item) => {
                        const embedUrl = resolveEmbedUrl(item.url);
                        return (
                          <article
                            key={item.id}
                            className="bg-white/95 rounded-2xl border border-emerald-100 p-3 shadow-2xs flex items-start gap-3"
                          >
                            <div className="shrink-0 rounded-xl border border-stone-200 bg-white p-1.5">
                              <QrVisual code={item.url} size={58} />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#16A34A]">
                                {item.badge}
                              </p>
                              <h3 className="font-display text-[13px] font-bold text-[#14532D] leading-snug line-clamp-2">
                                {item.title}
                              </h3>
                              {item.description && (
                                <p className="text-[11px] text-[#526355] line-clamp-2 leading-relaxed">
                                  {item.description}
                                </p>
                              )}
                              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                                {embedUrl ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveVideo({
                                        id: item.id,
                                        title: item.title,
                                        caption: item.description,
                                        badge: item.badge,
                                        sourceType: 'url',
                                        videoUrl: item.url,
                                        thumbnailUrl: '',
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>{item.actionLabel || 'Xem video'}</span>
                                  </button>
                                ) : (
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-[11px] font-bold"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>{item.actionLabel || 'Mở tài liệu'}</span>
                                  </a>
                                )}

                                {isAuthenticated && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLinkQrFormModal({ ...item, isNew: false })
                                      }
                                      className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold cursor-pointer"
                                    >
                                      Sửa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = linkQrItems.filter((x) => x.id !== item.id);
                                        void persistLinkQrItems(next);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer"
                                    >
                                      Xóa
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 4: ĐƠN & LIÊN HỆ (ACCOUNT) ================= */}
        {activeTab === 'account' && (
          <div className="space-y-3.5">
            <div className="px-0.5">
              <h1 className="font-display text-lg font-extrabold text-[#14532D]">
                Đơn Hàng & Liên Hệ
              </h1>
              <p className="text-[11.5px] text-[#526355]">
                Tra cứu trạng thái Viettel Post trực tuyến & kết nối nhanh
              </p>
            </div>

            {/* 4A. Hộp Tra cứu đơn hàng online */}
            <section className="bg-white/95 rounded-2xl border border-emerald-100 p-3.5 space-y-3 shadow-2xs">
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
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAF4] border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#16A34A]/25 min-h-[42px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={onOpenOrderLookup}
                  className="px-3.5 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold whitespace-nowrap min-h-[42px] cursor-pointer"
                >
                  Tra cứu
                </button>
              </div>

              {orderSearchInput.trim().length > 0 && (
                <div className="space-y-2 pt-0.5">
                  {matchedOrders.length === 0 ? (
                    <p className="text-xs text-[#526355] text-center py-2">
                      Không tìm thấy đơn khớp &ldquo;{orderSearchInput}&rdquo;. Bấm &ldquo;Tra cứu&rdquo; để xem toàn bộ.
                    </p>
                  ) : (
                    matchedOrders.map((ord) => {
                      const statusLabel = formatRealtimeOrderStatusLabel(
                        String(ord.status || 'Chờ xác nhận')
                      );
                      const statusBadgeCls = getOrderStatusBadgeClass(statusLabel);
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={onOpenOrderLookup}
                          className="w-full text-left p-3 rounded-xl bg-[#F8FAF4] border border-emerald-200/80 space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#14532D]">
                              #{ord.order_code}
                            </span>
                            <span
                              className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${statusBadgeCls}`}
                            >
                              {statusLabel}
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
                            <span className="font-mono tabular-nums font-extrabold text-[#EA580C]">
                              {formatVND(ord.total_amount)}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </section>

            {/* 4B. Hộp Liên hệ & Kết nối (Hotline + Facebook & Zalo ngang hàng) */}
            <section className="bg-white/95 rounded-2xl border border-emerald-100 p-3.5 space-y-3 shadow-2xs">
              <h2 className="text-sm font-extrabold text-[#14532D]">
                Liên hệ & Kết nối
              </h2>

              <div className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-[#14532D] text-white">
                <a
                  href={`tel:${cleanPhoneDigits}`}
                  className="flex items-center gap-2.5 min-w-0 flex-1"
                >
                  <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4 text-[#FDE047]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10.5px] text-emerald-100/90 leading-tight">
                      Hotline đặt hàng nhanh
                    </span>
                    <span className="block font-mono text-base font-extrabold tracking-wide text-white leading-tight mt-0.5">
                      {phoneDisplay}
                    </span>
                  </span>
                </a>

                {/* Biểu tượng Facebook & Zalo đặt ngang hàng ngay cạnh số điện thoại */}
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="https://www.facebook.com/share/1R2xTq4BQM/?mibextid=wwXIfr"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Facebook Hạt Lành Tràng Xá"
                    aria-label="Facebook Hạt Lành Tràng Xá"
                    className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center active:scale-95 transition-transform shadow-sm"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                    </svg>
                  </a>

                  <a
                    href={`https://zalo.me/${cleanPhoneDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Chat Zalo: ${phoneDisplay}`}
                    aria-label={`Chat Zalo ${phoneDisplay}`}
                    className="w-9 h-9 rounded-full bg-[#0068FF] text-white flex items-center justify-center active:scale-95 transition-transform shadow-sm font-extrabold text-[11px] tracking-tighter"
                  >
                    Zalo
                  </a>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#4B5B4D]">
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
                    Trường THCS Tràng Xá – xã Tràng Xá – tỉnh Thái Nguyên
                  </span>
                </div>
              </div>
            </section>

            {/* 4C. Nút mở chế độ Quản trị viên (?edit=1) */}
            <section className="bg-white/95 rounded-2xl border border-emerald-100 p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#14532D]">
                  Quản trị viên dự án
                </h2>
                <span className="font-mono text-[11px] text-[#526355]">?edit=1</span>
              </div>

              {isAuthenticated ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onOpenOrdersModal}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                    >
                      Đơn hàng ({pendingOrderCount})
                    </button>
                    <button
                      type="button"
                      onClick={onRequestAdminAccess}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold cursor-pointer"
                    >
                      Bảng quản trị
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={onSyncSupabase}
                      className="min-h-[38px] px-2 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#14532D] text-xs font-bold cursor-pointer"
                    >
                      Supabase
                    </button>
                    <button
                      type="button"
                      onClick={onExportHtml}
                      disabled={isExportingHtml}
                      className="min-h-[38px] px-2 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isExportingHtml ? 'Đang tải...' : 'Tải HTML'}
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="min-h-[38px] px-2 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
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
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#F0FDF4] active:bg-[#DCFCE7] border border-emerald-300 text-[#14532D] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                  <span>Mở chế độ Quản trị viên (?edit=1)</span>
                </button>
              )}
            </section>

            {/* Visitor Counter & Quiet Copyright */}
            <div className="rounded-2xl bg-[#182B1E] text-[#F5F2EB] p-3.5 flex flex-col items-center gap-2 text-center">
              <VisitorCounter />
              <p className="text-[11px] text-[#9AA89F]">
                © 2026 Hạt Lành Tràng Xá – Gieo Giá Trị Vàng
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ================= FIXED MOBILE BOTTOM TAB BAR ================= */}
      <nav
        aria-label="Điều hướng chính trên di động"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-emerald-100 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {[
            { id: 'home' as const, label: 'Trang chủ', Icon: Home },
            { id: 'products' as const, label: 'Sản phẩm', Icon: ShoppingBag },
            { id: 'journey' as const, label: 'Hành trình', Icon: Sprout },
            { id: 'account' as const, label: 'Đơn & LH', Icon: ClipboardList },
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
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-mono font-bold flex items-center justify-center">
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
                className="w-full min-h-[44px] rounded-xl bg-[#16A34A] text-white text-sm font-bold cursor-pointer"
              >
                Xem sản phẩm từ {activeStory.seedName}
              </button>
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
                className="w-full min-h-[44px] rounded-xl bg-[#16A34A] text-white text-sm font-bold cursor-pointer"
              >
                Xem gian hàng sản phẩm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evidence Photo Lightbox Zoom Modal */}
      {activeEvidencePhoto && (
        <div
          onClick={() => setActiveEvidencePhoto(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
            <div className="relative bg-black flex items-center justify-center">
              <img
                src={activeEvidencePhoto.imageUrl}
                alt={activeEvidencePhoto.title}
                className="max-h-[65vh] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setActiveEvidencePhoto(null)}
                aria-label="Đóng ảnh minh chứng"
                className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-1.5 overflow-y-auto">
              {activeEvidencePhoto.date && (
                <p className="font-mono text-xs font-bold text-[#16A34A]">
                  {activeEvidencePhoto.date}
                </p>
              )}
              <h3 className="font-display text-base font-extrabold text-[#14532D] leading-snug">
                {activeEvidencePhoto.title}
              </h3>
              {activeEvidencePhoto.note && (
                <p className="text-xs text-[#4B5B4D] leading-relaxed pt-0.5">
                  {activeEvidencePhoto.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Add / Edit Evidence Photo Modal */}
      {isAuthenticated && evidenceFormModal && (
        <div
          onClick={() => setEvidenceFormModal(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
        >
          <form
            onSubmit={handleSaveEvidenceForm}
            onClick={(e) => e.stopPropagation()}
            className="hltx-sheet-up w-full max-h-[88vh] bg-white rounded-t-3xl overflow-hidden flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="px-4 py-2.5 border-b border-emerald-100 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#14532D]">
                {evidenceFormModal.editingId ? 'Sửa ảnh minh chứng' : 'Tải ảnh minh chứng lên'}
              </h3>
              <button
                type="button"
                onClick={() => setEvidenceFormModal(null)}
                className="w-9 h-9 rounded-full bg-emerald-50 text-[#14532D] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto">
              <label className="cursor-pointer flex flex-col items-center justify-center gap-1 p-4 rounded-2xl border-2 border-dashed border-[#22C55E] bg-[#F0FDF4] text-center">
                <ImagePlus className="w-6 h-6 text-[#16A34A]" />
                <span className="text-xs font-bold text-[#14532D]">
                  {isUploadingEvidence
                    ? 'Đang nén ảnh...'
                    : evidenceFormModal.editingId
                      ? 'Chọn ảnh mới (nếu muốn thay ảnh)'
                      : 'Chọn 1 hoặc nhiều ảnh từ máy'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple={!evidenceFormModal.editingId}
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    setIsUploadingEvidence(true);
                    try {
                      const compressed = await Promise.all(
                        files.map((f) => compressImageForCloud(f, 800, 0.75))
                      );
                      setEvidenceFormModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              previews: prev.editingId
                                ? [compressed[0]]
                                : [...prev.previews, ...compressed],
                            }
                          : prev
                      );
                    } finally {
                      setIsUploadingEvidence(false);
                    }
                  }}
                />
              </label>
              {evidenceFormModal.previews.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {evidenceFormModal.previews.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt="Xem trước"
                      className="h-16 w-full object-cover rounded-lg border border-emerald-200"
                    />
                  ))}
                </div>
              )}
              <input
                required
                placeholder="Tiêu đề minh chứng *"
                value={evidenceFormModal.title}
                onChange={(e) =>
                  setEvidenceFormModal({ ...evidenceFormModal, title: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-200 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Mô tả ngắn..."
                value={evidenceFormModal.note}
                onChange={(e) =>
                  setEvidenceFormModal({ ...evidenceFormModal, note: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-200 text-sm"
              />
              <input
                placeholder="Ngày thực hiện (VD: 14/12/2026)"
                value={evidenceFormModal.date}
                onChange={(e) =>
                  setEvidenceFormModal({ ...evidenceFormModal, date: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-200 text-sm"
              />
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isUploadingEvidence || evidenceFormModal.previews.length === 0}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#16A34A] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
                >
                  {evidenceFormModal.editingId ? 'Lưu thay đổi' : 'Đẩy ảnh lên'}
                </button>
                <button
                  type="button"
                  onClick={() => setEvidenceFormModal(null)}
                  className="px-4 min-h-[44px] rounded-xl border border-emerald-200 text-sm font-bold cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Admin Add / Edit Link & QR Modal */}
      {isAuthenticated && linkQrFormModal && (
        <div
          onClick={() => setLinkQrFormModal(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
        >
          <form
            onSubmit={handleSaveLinkQrForm}
            onClick={(e) => e.stopPropagation()}
            className="hltx-sheet-up w-full max-h-[85vh] bg-white rounded-t-3xl overflow-hidden flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="px-4 py-2.5 border-b border-emerald-100 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#14532D]">
                {linkQrFormModal.isNew ? 'Thêm Link & QR minh chứng' : 'Sửa Link & QR'}
              </h3>
              <button
                type="button"
                onClick={() => setLinkQrFormModal(null)}
                className="w-9 h-9 rounded-full bg-emerald-50 text-[#14532D] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto">
              <input
                placeholder="Nhãn (VD: Video quy trình)"
                value={linkQrFormModal.badge}
                onChange={(e) =>
                  setLinkQrFormModal({ ...linkQrFormModal, badge: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-200 text-sm"
              />
              <input
                required
                placeholder="Tiêu đề *"
                value={linkQrFormModal.title}
                onChange={(e) =>
                  setLinkQrFormModal({ ...linkQrFormModal, title: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-200 text-sm"
              />
              <input
                required
                type="url"
                placeholder="URL (https://...) *"
                value={linkQrFormModal.url}
                onChange={(e) =>
                  setLinkQrFormModal({ ...linkQrFormModal, url: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-200 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Mô tả ngắn"
                value={linkQrFormModal.description}
                onChange={(e) =>
                  setLinkQrFormModal({ ...linkQrFormModal, description: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-200 text-sm"
              />
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#274734] text-white text-sm font-bold cursor-pointer"
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => setLinkQrFormModal(null)}
                  className="px-4 min-h-[44px] rounded-xl border border-emerald-200 text-sm font-bold cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
