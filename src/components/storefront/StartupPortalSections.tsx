import { useEffect, useState, FormEvent } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  Navigation,
  Palette,
  Pencil,
  Plus,
  QrCode,
  Save,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';
import { SCHOOL_ORIGIN } from '../../data/seedData';
import {
  getCachedSiteContent,
  RawMaterialZoneItem,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';
import { StorefrontNav } from '../../types';
import { useOfficialBrandLogo } from './BrandLogo';

interface PortalSectionNavProps {
  onSelectNav: (nav: StorefrontNav) => void;
  isAdmin?: boolean;
  showToast?: (message: string) => void;
}

const HAT_MAP_LS_KEY = 'hltx_hat_map_zones_v1';

const DIAGRAM_PIN_SLOTS: Array<{ cx: number; cy: number }> = [
  { cx: 135, cy: 118 },
  { cx: 285, cy: 86 },
  { cx: 215, cy: 185 },
  { cx: 92, cy: 182 },
  { cx: 332, cy: 162 },
  { cx: 205, cy: 74 },
  { cx: 78, cy: 82 },
  { cx: 338, cy: 108 },
];

export const DEFAULT_MAP_ZONES: RawMaterialZoneItem[] = [
  {
    id: 'dong-bo',
    code: 'VÙNG 01 • XÓM ĐÔNG BO',
    title: 'Vùng lạc đỏ & vừng vàng',
    address: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    mapInput: '21.682, 106.038',
    mapQuery: 'Trường THCS Tràng Xá, Thái Nguyên',
    lat: 21.682,
    lng: 106.038,
    coords: '21.682°N · 106.038°E',
    altitude: 'Đồi đất pha cát • 180m',
    harvest: 'Vụ Xuân (Tháng 5–6) & Vụ Thu (Tháng 10–11)',
    summary: `Canh tác theo hướng an toàn tại ${SCHOOL_ORIGIN}, cho hạt lạc đỏ chắc mẩy, giàu dầu bùi và vừng vàng thơm đậm.`,
    products: 'Muối vừng truyền thống Tràng Xá, Kẹo Lạc Giòn Tan Truyền Thống',
    cx: 135,
    cy: 118,
  },
  {
    id: 'dau-que',
    code: 'VÙNG 02 • NƯƠNG ĐẬU TRÀNG XÁ',
    title: 'Vùng đậu quê & ngũ cốc',
    address: 'Xã Tràng Xá, tỉnh Thái Nguyên',
    mapInput: '21.694, 106.056',
    mapQuery: 'Xã Tràng Xá, tỉnh Thái Nguyên',
    lat: 21.694,
    lng: 106.056,
    coords: '21.694°N · 106.056°E',
    altitude: 'Triền đồi trung du • 215m',
    harvest: 'Thu hoạch luân canh quanh năm',
    summary:
      'Đậu đen xanh lòng, đậu đỏ, đậu xanh và gạo lứt bản địa được tuyển chọn kỹ lưỡng trước khi rang hạ thổ và xay mịn từng mẻ nhỏ.',
    products: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
    cx: 285,
    cy: 86,
  },
  {
    id: 'xuong-rang',
    code: 'TRUNG TÂM • XƯỞNG BẾP HẠT LÀNH',
    title: 'Xưởng rang thủ công & đóng gói QR',
    address: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    mapInput: '21.675, 106.049',
    mapQuery: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    lat: 21.675,
    lng: 106.049,
    coords: '21.675°N · 106.049°E',
    altitude: 'Phân hiệu Đông Bo • Xã Tràng Xá',
    harvest: 'Rang mới hàng tuần theo đơn',
    summary:
      'Kiểm soát nhiệt độ rang từng mẻ nhỏ trên chảo gang, đóng hũ/túi kín khí ngay trong ngày và dán mã Hạt Passport QR truy xuất minh bạch.',
    products: 'Toàn bộ dòng sản phẩm & Combo Quà Quê',
    cx: 215,
    cy: 185,
  },
];

function parseZoneLocation(
  rawInput: string | undefined,
  address: string,
  fallbackQuery?: string
): {
  lat?: number;
  lng?: number;
  coords: string;
  embedQuery: string;
  externalUrl: string;
} {
  const input = String(rawInput || '').trim();
  const safeAddr = String(address || '').trim() || 'Trường THCS Tràng Xá, Thái Nguyên';
  const isUrl = /^https?:\/\//i.test(input);

  // 1) Tìm tọa độ từ link Google Maps (@lat,lng hoặc !3dLAT!4dLNG) hoặc chuỗi "lat, lng"
  let lat: number | undefined;
  let lng: number | undefined;
  const atMatch = input.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const bangMatch = input.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const qCoordMatch = input.match(/[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const plainCoordMatch = !isUrl
    ? input.match(/(-?\d+(?:\.\d+)?)\s*°?\s*[NSns]?\s*[,;·•\s]+\s*(-?\d+(?:\.\d+)?)\s*°?\s*[EWew]?/)
    : null;

  const coordHit = atMatch || bangMatch || qCoordMatch || plainCoordMatch;
  if (coordHit) {
    const pLat = parseFloat(coordHit[1]);
    const pLng = parseFloat(coordHit[2]);
    if (
      Number.isFinite(pLat) &&
      Number.isFinite(pLng) &&
      Math.abs(pLat) <= 90 &&
      Math.abs(pLng) <= 180
    ) {
      lat = pLat;
      lng = pLng;
    }
  }

  if (lat !== undefined && lng !== undefined) {
    const coords = `${Math.abs(lat).toFixed(3)}°${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lng).toFixed(3)}°${lng >= 0 ? 'E' : 'W'}`;
    const coordStr = `${lat},${lng}`;
    return {
      lat,
      lng,
      coords,
      embedQuery: coordStr,
      externalUrl: isUrl
        ? input
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordStr)}`,
    };
  }

  if (isUrl) {
    let extractedQuery = '';
    try {
      const parsed = new URL(input);
      const qParam = parsed.searchParams.get('q') || parsed.searchParams.get('query');
      if (qParam) {
        extractedQuery = qParam;
      } else {
        const placeMatch = parsed.pathname.match(/\/place\/([^/]+)/);
        if (placeMatch && placeMatch[1]) {
          extractedQuery = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
        }
      }
    } catch {
      // keep safe address fallback
    }
    return {
      coords: 'Vị trí Google Maps',
      embedQuery: extractedQuery || safeAddr,
      externalUrl: input,
    };
  }

  const query = input || fallbackQuery || safeAddr;
  return {
    coords: 'Xã Tràng Xá · Thái Nguyên',
    embedQuery: query,
    externalUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
  };
}

function buildGoogleMapsEmbedUrl(zone: RawMaterialZoneItem): string {
  const loc = parseZoneLocation(
    zone.mapInput || zone.mapUrl || (zone.lat !== undefined && zone.lng !== undefined ? `${zone.lat}, ${zone.lng}` : ''),
    zone.address,
    zone.mapQuery
  );
  // Với các vùng mặc định có mapQuery rõ tên địa danh, giữ độ chính xác cao khi chưa có link riêng
  const query =
    zone.mapInput && zone.mapInput.trim() && zone.id !== 'dong-bo' && zone.id !== 'dau-que' && zone.id !== 'xuong-rang'
      ? loc.embedQuery
      : zone.mapInput && /^https?:\/\//i.test(zone.mapInput.trim())
        ? loc.embedQuery
        : zone.mapQuery || loc.embedQuery;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
}

function buildDirectionsUrl(zone: RawMaterialZoneItem): string {
  if (zone.mapUrl && /^https?:\/\//i.test(zone.mapUrl.trim())) {
    return zone.mapUrl.trim();
  }
  const loc = parseZoneLocation(
    zone.mapInput || (zone.lat !== undefined && zone.lng !== undefined ? `${zone.lat}, ${zone.lng}` : ''),
    zone.address,
    zone.mapQuery
  );
  if (zone.mapInput && /^https?:\/\//i.test(zone.mapInput.trim())) {
    return zone.mapInput.trim();
  }
  const query =
    zone.id === 'dong-bo' && zone.mapQuery
      ? zone.mapQuery
      : zone.mapInput && !/^https?:\/\//i.test(zone.mapInput.trim())
        ? loc.embedQuery
        : zone.mapQuery || zone.address || 'Trường THCS Tràng Xá, Thái Nguyên';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function normalizeZonesList(raw: unknown): RawMaterialZoneItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_MAP_ZONES;
  const cleaned = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const slot = DIAGRAM_PIN_SLOTS[idx % DIAGRAM_PIN_SLOTS.length];
      const address = String(item.address || '').trim() || 'Xã Tràng Xá, tỉnh Thái Nguyên';
      const mapInput = String(item.mapInput || item.mapUrl || '').trim();
      const loc = parseZoneLocation(mapInput, address, String(item.mapQuery || ''));
      return {
        id: String(item.id || `zone-${idx + 1}`),
        code: String(item.code || `VÙNG ${String(idx + 1).padStart(2, '0')} • TRÀNG XÁ`),
        title: String(item.title || 'Vùng nguyên liệu Hạt Lành'),
        address,
        mapInput: mapInput || (item.lat && item.lng ? `${item.lat}, ${item.lng}` : ''),
        mapQuery: String(item.mapQuery || loc.embedQuery),
        mapUrl: /^https?:\/\//i.test(mapInput) ? mapInput : String(item.mapUrl || ''),
        lat: typeof item.lat === 'number' ? item.lat : loc.lat,
        lng: typeof item.lng === 'number' ? item.lng : loc.lng,
        coords: String(item.coords || loc.coords),
        altitude: String(item.altitude || 'Đồi trung du • Tràng Xá'),
        harvest: String(item.harvest || 'Thu hoạch theo mùa vụ'),
        summary: String(item.summary || ''),
        products: String(item.products || ''),
        cx: typeof item.cx === 'number' ? item.cx : slot.cx,
        cy: typeof item.cy === 'number' ? item.cy : slot.cy,
      };
    });
  return cleaned.length > 0 ? cleaned : DEFAULT_MAP_ZONES;
}

function readInitialMapZones(): RawMaterialZoneItem[] {
  const cached = getCachedSiteContent();
  if (Array.isArray(cached.hat_map_zones) && cached.hat_map_zones.length > 0) {
    return normalizeZonesList(cached.hat_map_zones);
  }
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(HAT_MAP_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizeZonesList(parsed);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_MAP_ZONES;
}

function formatQuickZoneLabel(zone: RawMaterialZoneItem, idx: number): string {
  const code = String(zone.code || '').trim();
  if (!code) return `Vùng ${String(idx + 1).padStart(2, '0')} - ${zone.title}`;
  const parts = code.split(/[·•|-]/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const toTitleCase = (txt: string) =>
      txt
        .toLowerCase()
        .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
    return `${toTitleCase(parts[0])} - ${toTitleCase(parts.slice(1).join(' '))}`;
  }
  return code;
}

interface ZoneFormState {
  isNew: boolean;
  id: string;
  code: string;
  title: string;
  address: string;
  mapInput: string;
  summary: string;
  altitude: string;
  harvest: string;
  products: string;
}

const BRAND_SWATCHES = [
  {
    name: 'Xanh Lá Mạ Chủ Đạo',
    hex: '#16A34A',
    role: 'Màu nhận diện nổi trội · Sức sống mầm xanh Tràng Xá',
  },
  {
    name: 'Xanh Mầm Non Tươi Sáng',
    hex: '#22C55E',
    role: 'Hành động chính, lá mầm nảy chồi & viền nổi khối 6D',
  },
  {
    name: 'Nền Xanh Mạ Non',
    hex: '#ECFDF5',
    role: 'Bề mặt trang chủ nhẹ dịu, tươi mát & thoáng mắt',
  },
  {
    name: 'Sắc Xanh Rừng Sâu',
    hex: '#14532D',
    role: 'Chữ tiêu đề đậm độ tương phản cao, vững chãi',
  },
  {
    name: 'Vàng Giá Trị Nông Sản',
    hex: '#D97706',
    role: 'Điểm nhấn sắc lạc rang & mật mạch nha',
  },
];

export function HatMapSection({ onSelectNav, isAdmin = false, showToast }: PortalSectionNavProps) {
  const [rawMaterialZones, setRawMaterialZones] = useState<RawMaterialZoneItem[]>(() =>
    readInitialMapZones()
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    () => readInitialMapZones()[0]?.id || DEFAULT_MAP_ZONES[0].id
  );
  const [mapMode, setMapMode] = useState<'live' | 'diagram'>('live');
  const [zoneModal, setZoneModal] = useState<ZoneFormState | null>(null);
  const [savingZone, setSavingZone] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string>('');

  const notify = (msg: string) => {
    if (showToast) {
      showToast(msg);
    } else {
      setLocalNotice(msg);
      window.setTimeout(() => setLocalNotice((c) => (c === msg ? '' : c)), 3500);
    }
  };

  useEffect(() => {
    const handleSiteContentUpdated = (event: Event) => {
      const custom = event as CustomEvent<SiteContentData>;
      if (Array.isArray(custom.detail?.hat_map_zones) && custom.detail.hat_map_zones.length > 0) {
        const synced = normalizeZonesList(custom.detail.hat_map_zones);
        setRawMaterialZones(synced);
        setSelectedZoneId((prev) =>
          synced.some((z) => z.id === prev) ? prev : synced[0].id
        );
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, handleSiteContentUpdated);
    return () => window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, handleSiteContentUpdated);
  }, []);

  const activeZone =
    rawMaterialZones.find((z) => z.id === selectedZoneId) ||
    rawMaterialZones[0] ||
    DEFAULT_MAP_ZONES[0];

  const openAddZoneModal = () => {
    const nextNum = String(rawMaterialZones.length + 1).padStart(2, '0');
    setZoneModal({
      isNew: true,
      id: `zone-${Date.now()}`,
      code: `VÙNG ${nextNum} • XÓM LÀ BO`,
      title: '',
      address: 'Xã Tràng Xá, tỉnh Thái Nguyên',
      mapInput: '',
      summary: '',
      altitude: 'Đồi đất pha cát • 180m',
      harvest: 'Thu hoạch theo mùa vụ',
      products: '',
    });
  };

  const openEditZoneModal = (zone: RawMaterialZoneItem) => {
    setZoneModal({
      isNew: false,
      id: zone.id,
      code: zone.code,
      title: zone.title,
      address: zone.address,
      mapInput:
        zone.mapInput ||
        zone.mapUrl ||
        (zone.lat !== undefined && zone.lng !== undefined ? `${zone.lat}, ${zone.lng}` : ''),
      summary: zone.summary,
      altitude: zone.altitude,
      harvest: zone.harvest,
      products: zone.products,
    });
  };

  const persistZones = async (nextZones: RawMaterialZoneItem[], successMessage: string) => {
    setRawMaterialZones(nextZones);
    try {
      window.localStorage.setItem(HAT_MAP_LS_KEY, JSON.stringify(nextZones));
    } catch {
      // ignore quota errors
    }
    const res = await upsertSiteContentPatch({ hat_map_zones: nextZones });
    notify(res.ok ? successMessage : `${successMessage} (đã lưu cục bộ)`);
  };

  const handleSaveZone = async (e: FormEvent) => {
    e.preventDefault();
    if (!zoneModal || !zoneModal.title.trim() || !zoneModal.address.trim()) return;
    setSavingZone(true);
    const loc = parseZoneLocation(zoneModal.mapInput, zoneModal.address);
    const existingIdx = rawMaterialZones.findIndex((z) => z.id === zoneModal.id);
    const slotIdx = existingIdx >= 0 ? existingIdx : rawMaterialZones.length;
    const slot = DIAGRAM_PIN_SLOTS[slotIdx % DIAGRAM_PIN_SLOTS.length];
    const existingZone = existingIdx >= 0 ? rawMaterialZones[existingIdx] : null;

    const cleanZone: RawMaterialZoneItem = {
      id: zoneModal.id,
      code:
        zoneModal.code.trim() ||
        `VÙNG ${String(slotIdx + 1).padStart(2, '0')} • TRÀNG XÁ`,
      title: zoneModal.title.trim(),
      address: zoneModal.address.trim(),
      mapInput: zoneModal.mapInput.trim(),
      mapQuery: loc.embedQuery,
      mapUrl: /^https?:\/\//i.test(zoneModal.mapInput.trim()) ? zoneModal.mapInput.trim() : '',
      lat: loc.lat,
      lng: loc.lng,
      coords: loc.coords,
      altitude: zoneModal.altitude.trim() || 'Đồi trung du • Tràng Xá',
      harvest: zoneModal.harvest.trim() || 'Thu hoạch theo mùa vụ',
      summary: zoneModal.summary.trim() || `Canh tác theo hướng an toàn tại ${zoneModal.address.trim()}.`,
      products: zoneModal.products.trim() || 'Sản phẩm Hạt Lành Tràng Xá',
      cx: existingZone ? existingZone.cx : slot.cx,
      cy: existingZone ? existingZone.cy : slot.cy,
    };

    const nextZones = zoneModal.isNew
      ? [...rawMaterialZones, cleanZone]
      : rawMaterialZones.map((z) => (z.id === cleanZone.id ? cleanZone : z));

    setSelectedZoneId(cleanZone.id);
    setMapMode('live');
    setZoneModal(null);
    await persistZones(nextZones, 'Đã lưu vùng nguyên liệu thành công!');
    setSavingZone(false);
  };

  const handleConfirmDeleteZone = async (zoneId: string) => {
    if (rawMaterialZones.length <= 1) {
      notify('Cần giữ lại ít nhất 1 vùng nguyên liệu trên Hạt Map.');
      setConfirmDeleteId(null);
      return;
    }
    const nextZones = rawMaterialZones.filter((z) => z.id !== zoneId);
    setConfirmDeleteId(null);
    setSelectedZoneId(nextZones[0].id);
    await persistZones(nextZones, 'Đã xóa vùng nguyên liệu khỏi Hạt Map!');
  };

  const hubZone = rawMaterialZones[rawMaterialZones.length - 1] || activeZone;

  return (
    <section id="hat-map" className="space-y-6 scroll-mt-24">
      <div className="bg-white rounded-2xl p-5 sm:p-8 border border-[#2B5938]/12 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
              <Compass className="w-4 h-4" />
              <span>Hạt Map · Vùng nguyên liệu Tràng Xá</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A24]">
              {activeZone.address || SCHOOL_ORIGIN}
            </h2>
            <p className="text-sm text-[#526355] max-w-2xl">
              Chọn từng điểm vùng trên bản đồ thực tế hoặc sơ đồ minh họa để xem vị trí canh tác, mùa vụ và chỉ đường tới vùng nguyên liệu Hạt Lành.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={openAddZoneModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Thêm vùng nguyên liệu</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectNav('passport')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2B5938]/20 text-xs font-semibold text-[#2B5938] hover:bg-[#E8F5E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>Tra cứu Hạt Passport</span>
            </button>
          </div>
        </div>

        {localNotice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-[#15803D]">
            {localNotice}
          </div>
        )}

        {/* Thanh chọn nhanh các điểm vùng (Vuốt ngang gọn gàng trên Mobile & Desktop) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5 snap-x">
          {rawMaterialZones.map((zone, idx) => {
            const isSelected = zone.id === activeZone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  setSelectedZoneId(zone.id);
                  setConfirmDeleteId(null);
                }}
                className={`snap-start inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#15803D] text-white border-[#15803D] shadow-sm'
                    : 'bg-[#F8FAF4] text-[#1E3A24] border-[#2B5938]/20 hover:bg-[#ECFDF5] hover:border-[#16A34A]/50'
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-amber-300' : 'text-[#16A34A]'}`} />
                <span>{formatQuickZoneLabel(zone, idx)}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Map Panel + Active Zone Dossier */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            data-hl-no-expand="true"
            className="lg:col-span-7 rounded-2xl border border-[#2B5938]/15 bg-[#F5F7F0] p-4 sm:p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526355]">
              <span className="font-mono font-semibold text-[#2B5938]">
                XÃ TRÀNG XÁ · TỈNH THÁI NGUYÊN
              </span>
              <span className="font-mono">{activeZone.coords}</span>
            </div>

            <div className="relative w-full min-h-[380px] rounded-3xl bg-[#EBF2E4] border border-[#EAE5D9] shadow-md overflow-hidden">
              {/* Thanh chuyển đổi chế độ góc trên phải */}
              <div className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-white/95 p-1 rounded-full shadow-md border border-emerald-200">
                <button
                  type="button"
                  onClick={() => setMapMode('live')}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
                    mapMode === 'live'
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'text-[#166534] hover:bg-emerald-50'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Google Maps</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('diagram')}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
                    mapMode === 'diagram'
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'text-[#166534] hover:bg-emerald-50'
                  }`}
                >
                  <Sprout className="w-3.5 h-3.5" />
                  <span>Sơ đồ minh họa</span>
                </button>
              </div>

              {/* Chế độ 1: Nhúng iframe Google Maps vùng nguyên liệu Hạt Lành Tràng Xá */}
              {mapMode === 'live' ? (
                <iframe
                  key={`${activeZone.id}-${activeZone.mapQuery || activeZone.address}`}
                  title={`Bản đồ vùng nguyên liệu Hạt Lành Tràng Xá - ${activeZone.title}`}
                  src={buildGoogleMapsEmbedUrl(activeZone)}
                  width="100%"
                  height="380"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-[380px] border-0 block"
                />
              ) : (
                <svg
                  viewBox="0 0 420 260"
                  className="w-full h-[380px]"
                  role="img"
                  aria-label="Sơ đồ các vùng nguyên liệu và xưởng rang Hạt Lành Tràng Xá"
                >
                  {/* Topographic contour hills */}
                  <path
                    d="M-10,205 Q85,155 170,185 T350,145 T440,170 L440,270 L-10,270 Z"
                    fill="#DCE8D4"
                  />
                  <path
                    d="M-10,135 Q100,85 205,120 T430,80 L430,270 L-10,270 Z"
                    fill="#E4EEDC"
                    opacity="0.7"
                  />
                  <path
                    d="M35,55 Q125,20 215,58 T385,42"
                    fill="none"
                    stroke="#2B5938"
                    strokeOpacity="0.16"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <path
                    d="M25,215 Q130,180 230,205 T400,192"
                    fill="none"
                    stroke="#2B5938"
                    strokeOpacity="0.15"
                    strokeWidth="1.5"
                  />

                  {/* Supply Route Connectors */}
                  {rawMaterialZones.map((zone, idx) => {
                    if (zone.id === hubZone.id) return null;
                    const midX = (zone.cx + hubZone.cx) / 2;
                    const midY = (zone.cy + hubZone.cy) / 2 + (idx % 2 === 0 ? 12 : -12);
                    return (
                      <path
                        key={`route-${zone.id}`}
                        d={`M${zone.cx},${zone.cy} Q${midX},${midY} ${hubZone.cx},${hubZone.cy}`}
                        fill="none"
                        stroke={idx % 2 === 0 ? '#D97706' : '#2B5938'}
                        strokeWidth="2"
                        strokeDasharray="5 4"
                      />
                    );
                  })}

                  {/* Clickable Zone Pins */}
                  {rawMaterialZones.map((zone, idx) => {
                    const isActive = zone.id === activeZone.id;
                    const numLabel = String(idx + 1).padStart(2, '0');
                    return (
                      <g
                        key={zone.id}
                        onClick={() => setSelectedZoneId(zone.id)}
                        className="cursor-pointer"
                      >
                        {isActive && (
                          <circle
                            cx={zone.cx}
                            cy={zone.cy}
                            r={24}
                            fill="#2B5938"
                            fillOpacity="0.14"
                          />
                        )}
                        <circle
                          cx={zone.cx}
                          cy={zone.cy}
                          r={isActive ? 14 : 11}
                          fill={isActive ? '#2B5938' : '#FFFDF7'}
                          stroke="#2B5938"
                          strokeWidth="2.5"
                        />
                        <text
                          x={zone.cx}
                          y={zone.cy + 4}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill={isActive ? '#FFFFFF' : '#2B5938'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {numLabel}
                        </text>
                        <rect
                          x={zone.cx - 58}
                          y={zone.cy + 18}
                          width="116"
                          height="20"
                          rx="5"
                          fill="#FFFDF7"
                          fillOpacity="0.92"
                          stroke="#2B5938"
                          strokeOpacity="0.2"
                        />
                        <text
                          x={zone.cx}
                          y={zone.cy + 31}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="600"
                          fill="#1E3A24"
                        >
                          {zone.title.slice(0, 22)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}

              {/* Thanh nổi đáy bản đồ hiển thị vùng đang chọn + nút chỉ đường */}
              <div className="absolute left-3 right-3 bottom-3 z-30 bg-white/95 backdrop-blur-xs border border-emerald-300 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-lg">
                <div className="min-w-0 text-left">
                  <p className="text-xs sm:text-sm font-extrabold text-[#14532D] truncate flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    <span className="truncate">{activeZone.title}</span>
                  </p>
                  <p className="text-[11.5px] text-[#4B5563] truncate mt-0.5">
                    {activeZone.address}
                  </p>
                </div>

                <a
                  href={buildDirectionsUrl(activeZone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:from-[#15803D] hover:to-[#166534] text-white text-xs font-bold px-3.5 py-2 rounded-full whitespace-nowrap shrink-0 shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Chỉ đường Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <p className="text-xs text-[#526355]">
              Nhấp vào thanh chọn nhanh phía trên, từng thẻ vùng bên dưới hoặc các điểm trên sơ đồ để định vị nhanh trên bản đồ thực tế.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#2B5938]/15 bg-[#FFFDF7] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold text-[#D97706]">{activeZone.code}</p>
                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditZoneModal(activeZone)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#15803D] text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Sửa vùng này</span>
                    </button>
                    {confirmDeleteId === activeZone.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleConfirmDeleteZone(activeZone.id)}
                          className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-semibold cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeZone.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <h3 className="font-display text-xl font-bold text-[#1E3A24]">
                {activeZone.title}
              </h3>
              <p className="text-xs font-semibold text-[#15803D] flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>{activeZone.address}</span>
              </p>
              <p className="text-sm text-[#526355] leading-relaxed">{activeZone.summary}</p>

              <dl className="pt-3 border-t border-[#2B5938]/12 space-y-2.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#526355]">Đặc điểm địa hình</dt>
                  <dd className="font-semibold text-[#1E3A24] text-right">{activeZone.altitude}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#526355]">Mùa vụ thu hoạch</dt>
                  <dd className="font-semibold text-[#1E3A24] text-right">{activeZone.harvest}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#526355]">Sản phẩm ứng dụng</dt>
                  <dd className="font-semibold text-[#2B5938] text-right">{activeZone.products}</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2">
              <a
                href={buildDirectionsUrl(activeZone)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#16A34A] text-[#15803D] hover:bg-[#15803D] hover:text-white text-xs font-bold transition-colors"
              >
                <MapPin className="w-4 h-4" />
                <span>Mở vị trí trên Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={() => onSelectNav('products')}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2B5938] hover:bg-[#1E462A] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Xem sản phẩm từ vùng hạt này</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Clickable Zone Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {rawMaterialZones.map((zone, idx) => {
            const selected = zone.id === activeZone.id;
            return (
              <div
                key={zone.id}
                data-hl-no-expand="true"
                onClick={() => {
                  setSelectedZoneId(zone.id);
                  setMapMode('live');
                  setConfirmDeleteId(null);
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  selected
                    ? 'bg-[#F0FDF4] border-[#16A34A] shadow-[0_8px_24px_rgba(22,163,74,0.16)]'
                    : 'bg-[#F8FAF4] border-[#2B5938]/12 hover:border-[#2B5938]/35'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="font-semibold text-[#D97706]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditZoneModal(zone);
                          }}
                          title="Sửa vùng nguyên liệu"
                          className="p-1 rounded-md text-[#15803D] hover:bg-emerald-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <MapPin className="w-3.5 h-3.5 text-[#16A34A]" />
                    </div>
                  </div>
                  <p className="font-bold text-sm text-[#1E3A24]">{zone.title}</p>
                  <p className="text-[11.5px] font-medium text-[#15803D] mt-0.5">{zone.address}</p>
                  <p className="text-xs text-[#526355] mt-1.5 leading-relaxed">{zone.summary}</p>
                </div>

                <a
                  href={buildDirectionsUrl(zone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-[#15803D] hover:text-white hover:border-[#15803D] text-[#15803D] text-xs font-bold transition-colors w-fit"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Mở vị trí (Google Maps)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Admin Thêm / Sửa Vùng Nguyên Liệu */}
      {isAdmin && zoneModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setZoneModal(null)}
        >
          <form
            onSubmit={handleSaveZone}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-emerald-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between gap-3 border-b border-emerald-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">
                  Quản trị Hạt Map · Supabase Sync
                </p>
                <h3 className="font-display text-lg font-bold text-[#14532D]">
                  {zoneModal.isNew ? 'Thêm vùng nguyên liệu mới' : 'Chỉnh sửa vùng nguyên liệu'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoneModal(null)}
                className="p-2 rounded-full hover:bg-stone-100 text-stone-500 cursor-pointer"
                aria-label="Đóng biểu mẫu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">
                  Mã &amp; Tên xóm / Tiểu vùng *
                </label>
                <input
                  required
                  type="text"
                  value={zoneModal.code}
                  onChange={(e) => setZoneModal({ ...zoneModal, code: e.target.value })}
                  placeholder="VD: VÙNG 02 • XÓM LÀ BO"
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">
                  Tên vùng nguyên liệu (Tiêu đề lớn) *
                </label>
                <input
                  required
                  type="text"
                  value={zoneModal.title}
                  onChange={(e) => setZoneModal({ ...zoneModal, title: e.target.value })}
                  placeholder="VD: Vùng mắc ca & chè xanh hữu cơ"
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">
                Địa chỉ chi tiết *
              </label>
              <input
                required
                type="text"
                value={zoneModal.address}
                onChange={(e) => setZoneModal({ ...zoneModal, address: e.target.value })}
                placeholder="VD: Xóm Là Bo, xã Tràng Xá, tỉnh Thái Nguyên"
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">
                Tọa độ GPS (Vĩ độ, Kinh độ) hoặc Link Google Maps
              </label>
              <input
                type="text"
                value={zoneModal.mapInput}
                onChange={(e) => setZoneModal({ ...zoneModal, mapInput: e.target.value })}
                placeholder="VD: 21.682, 106.038 hoặc dán https://maps.google.com/..."
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm font-mono"
              />
              <p className="text-[11px] text-[#526355]">
                Hệ thống tự động tạo bản đồ nhúng Google Maps và nút chỉ đường chính xác theo tọa độ, link hoặc địa chỉ này.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">
                Mô tả phương thức canh tác
              </label>
              <textarea
                rows={3}
                value={zoneModal.summary}
                onChange={(e) => setZoneModal({ ...zoneModal, summary: e.target.value })}
                placeholder="VD: Canh tác theo hướng an toàn tại xóm Là Bo, không thuốc trừ sâu hóa học..."
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">
                  Đặc điểm địa hình
                </label>
                <input
                  type="text"
                  value={zoneModal.altitude}
                  onChange={(e) => setZoneModal({ ...zoneModal, altitude: e.target.value })}
                  placeholder="VD: Đồi đất pha cát • 180m"
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1E3A24]">
                  Mùa vụ thu hoạch
                </label>
                <input
                  type="text"
                  value={zoneModal.harvest}
                  onChange={(e) => setZoneModal({ ...zoneModal, harvest: e.target.value })}
                  placeholder="VD: Vụ Xuân (Tháng 5–6) & Vụ Thu (Tháng 10–11)"
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1E3A24]">
                Sản phẩm ứng dụng
              </label>
              <input
                type="text"
                value={zoneModal.products}
                onChange={(e) => setZoneModal({ ...zoneModal, products: e.target.value })}
                placeholder="VD: Muối vừng truyền thống Tràng Xá, Kẹo Lạc Giòn Tan Truyền Thống"
                className="w-full px-3 py-2 rounded-xl border border-emerald-200 focus:border-[#16A34A] focus:outline-none text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-emerald-100">
              <button
                type="button"
                onClick={() => setZoneModal(null)}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={savingZone}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingZone ? 'Đang lưu...' : 'Lưu vùng nguyên liệu'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

export function HatStorySection({ onSelectNav: _onSelectNav }: PortalSectionNavProps) {
  void _onSelectNav;
  return (
    <section className="space-y-8">
      {/* Cam kết 3 KHÔNG */}
      <div className="bg-[#FFFDF7] rounded-2xl p-6 sm:p-8 border border-[#2B5938]/12">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
          <h3 className="font-display text-xl font-bold text-[#1E3A24]">
            Cam kết 3 KHÔNG từ xưởng bếp Tràng Xá
          </h3>
          <p className="text-xs text-[#526355]">
            Minh bạch nguyên liệu · Rang mới mỗi tuần · Kiểm chứng bằng mã QR
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:divide-x md:divide-[#2B5938]/12">
          <div className="space-y-1.5 md:pr-6">
            <p className="font-mono text-xs font-semibold text-[#D97706]">01 · Nguyên bản</p>
            <h4 className="text-base font-semibold text-[#1E3A24]">Không chất bảo quản</h4>
            <p className="text-sm text-[#526355] leading-relaxed">
              Chỉ rang đủ theo đơn đặt hàng và mẻ tuần, đóng kín khí để giữ độ giòn thơm tự nhiên trong 3–6 tháng.
            </p>
          </div>
          <div className="space-y-1.5 md:px-6">
            <p className="font-mono text-xs font-semibold text-[#D97706]">02 · Thuần khiết</p>
            <h4 className="text-base font-semibold text-[#1E3A24]">Không phẩm màu tổng hợp</h4>
            <p className="text-sm text-[#526355] leading-relaxed">
              Sắc vàng nâu ấm hoàn toàn từ hạt lạc đỏ, vừng rang chín tới và mạch nha nếp thủ công.
            </p>
          </div>
          <div className="space-y-1.5 md:pl-6">
            <p className="font-mono text-xs font-semibold text-[#D97706]">03 · Tự nhiên</p>
            <h4 className="text-base font-semibold text-[#1E3A24]">Không hương liệu nhân tạo</h4>
            <p className="text-sm text-[#526355] leading-relaxed">
              Hương thơm béo ngậy lan tỏa hoàn toàn tự nhiên nhờ kỹ thuật rang lửa nhỏ chảo gang truyền thống.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PitchAndBrandHubSection({
  mode,
  onSelectNav,
}: {
  mode: 'pitch' | 'brandhub';
  onSelectNav: (nav: StorefrontNav) => void;
}) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const { logoSrc } = useOfficialBrandLogo();

  const handleCopyHex = (hex: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(hex).catch(() => {});
    }
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((curr) => (curr === hex ? null : curr));
    }, 1500);
  };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PITCH DECK CARD */}
        <div
          className={`bg-white rounded-2xl p-6 sm:p-7 border transition-colors space-y-5 ${
            mode === 'pitch' ? 'border-[#2B5938]' : 'border-[#2B5938]/12'
          }`}
        >
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
              <Briefcase className="w-4 h-4" />
              <span>Pitch Deck · Mô hình khởi nghiệp</span>
            </p>
            <h2 className="font-display text-2xl font-bold text-[#1E3A24]">
              Hạt Lành Tràng Xá – Gieo Giá Trị Vàng
            </h2>
            <p className="text-sm text-[#526355] leading-relaxed">
              Nâng tầm nông sản bản địa tại <strong>{SCHOOL_ORIGIN}</strong> từ bán thô giá thấp sang dòng thực phẩm chế biến sâu, minh bạch số hóa và bền vững cho cộng đồng địa phương.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-[#374739]">
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#2B5938] shrink-0 mt-0.5" />
              <span>
                <strong>3 dòng sản phẩm cốt lõi quy cách 500g:</strong> Muối vừng truyền thống Tràng Xá 500g, Kẹo lạc truyền thống 500g, Bột ngũ cốc dinh dưỡng Tràng Xá 500g và Combo quà quê 1000g.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#2B5938] shrink-0 mt-0.5" />
              <span>
                <strong>Vận hành tinh gọn D2C:</strong> Kết hợp bán lẻ trực tuyến, quà biếu địa phương và hệ thống quản lý kho – giá vốn – mẻ rang – đơn hàng tích hợp.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#2B5938] shrink-0 mt-0.5" />
              <span>
                <strong>Minh bạch Hộ chiếu số QR:</strong> Mỗi mẻ sản xuất tự động tạo mã truy xuất ngày rang, hộ canh tác và thành phần thực tế.
              </span>
            </li>
          </ul>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#2B5938]/12">
            <div>
              <p className="font-mono tabular-nums text-lg font-bold text-[#2B5938]">100%</p>
              <p className="text-xs text-[#526355]">Hạt quê Tràng Xá</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-lg font-bold text-[#D97706]">~50%</p>
              <p className="text-xs text-[#526355]">Biên gộp chế biến</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-lg font-bold text-[#1E3A24]">3 KHÔNG</p>
              <p className="text-xs text-[#526355]">Sạch & nguyên bản</p>
            </div>
          </div>
        </div>

        {/* BRAND HUB CARD */}
        <div
          className={`bg-white rounded-2xl p-6 sm:p-7 border transition-colors space-y-5 ${
            mode === 'brandhub' ? 'border-[#2B5938]' : 'border-[#2B5938]/12'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white p-[4px] sm:p-[5px] border-2 border-[#D97706]/65 shadow-md shrink-0 overflow-hidden flex items-center justify-center">
              <img
                src={logoSrc}
                alt="Logo chính thức Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
                className="w-full h-full object-contain block"
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
                <Palette className="w-4 h-4" />
                <span>Brand Hub · Bộ nhận diện thương hiệu</span>
              </p>
              <h2 className="font-display text-2xl font-bold text-[#1E3A24]">
                Ngôn ngữ hình ảnh &amp; giá trị cốt lõi
              </h2>
            </div>
          </div>
          <p className="text-sm text-[#526355] leading-relaxed">
            Tông xanh lá rừng Tràng Xá (<strong>#2B5938</strong>), nền kem hạt lành (<strong>#F5F7F0</strong>) và sắc vàng giá trị nông sản (<strong>#D97706</strong>). Chữ hiển thị kết hợp Playfair Display truyền thống và Plus Jakarta Sans hiện đại.
          </p>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#1E3A24]">
              Bảng màu thương hiệu (nhấn để sao chép mã màu):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BRAND_SWATCHES.map((swatch) => {
                const isCopied = copiedHex === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => handleCopyHex(swatch.hex)}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-[#2B5938]/12 bg-[#FFFDF7] hover:border-[#2B5938]/40 text-left transition-colors cursor-pointer"
                  >
                    <span
                      className="w-9 h-9 rounded-lg shrink-0 border border-black/10"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-[#1E3A24] truncate">{swatch.name}</p>
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 text-[#526355] shrink-0" />
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-[#526355]">{swatch.hex}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#2B5938]/12 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#2B5938] font-semibold">
              <Sprout className="w-4 h-4 shrink-0" />
              <span>TỪ HẠT TRÀNG XÁ – GIEO GIÁ TRỊ VÀNG</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectNav('products')}
              className="text-xs font-semibold text-[#2B5938] hover:underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              Xem gian hàng →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
