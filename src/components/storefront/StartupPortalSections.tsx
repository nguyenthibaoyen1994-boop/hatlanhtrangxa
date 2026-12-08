import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  Navigation,
  Palette,
  QrCode,
  Sprout,
} from 'lucide-react';
import { BRAND_IMAGES, SCHOOL_ORIGIN } from '../../data/seedData';
import { StorefrontNav } from '../../types';
import { SafeImage } from '../common/SafeImage';
import { useOfficialBrandLogo } from './BrandLogo';

interface PortalSectionNavProps {
  onSelectNav: (nav: StorefrontNav) => void;
}

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Tuyển hạt đất đồi Tràng Xá',
    desc: 'Thu mua trực tiếp lạc nhân đỏ, vừng vàng và đậu bản địa từ các hộ nông dân xã Tràng Xá, tỉnh Thái Nguyên; loại bỏ toàn bộ hạt lép, hạt ẩm mốc bằng tay.',
  },
  {
    num: '02',
    title: 'Rửa sạch & Phơi nắng tự nhiên',
    desc: 'Hạt được đãi sạch bụi đất qua nước giếng trong, để ráo và phơi đều dưới nắng gió trung du để giữ trọn độ giòn bùi nguyên bản.',
  },
  {
    num: '03',
    title: 'Rang thủ công lửa nhỏ từng mẻ',
    desc: 'Rang từng loại hạt riêng biệt trên chảo gang dày, đảo đều tay đến khi chín vàng thấu nhân, tuyệt đối không dùng dầu công nghiệp hay hương liệu.',
  },
  {
    num: '04',
    title: 'Đóng hũ kín khí & Dán mã QR mẻ rang',
    desc: 'Thành phẩm để nguội tự nhiên, đóng hũ thủy tinh hoặc túi kraft zip hút ẩm ngay trong ngày và dán tem QR truy xuất ngày rang cụ thể.',
  },
];

const MAP_ZONES = [
  {
    id: 'dong-bo',
    code: 'VÙNG 01 · XÓM ĐÔNG BO',
    title: 'Vùng lạc đỏ & vừng vàng',
    address: 'Xóm Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    lat: 21.682,
    lng: 106.038,
    coords: '21.682°N · 106.038°E',
    altitude: 'Đồi đất pha cát · 180m',
    harvest: 'Vụ Xuân (Tháng 5–6) & Vụ Thu (Tháng 10–11)',
    summary: `Canh tác theo hướng an toàn tại ${SCHOOL_ORIGIN}, cho hạt lạc đỏ chắc mẩy, giàu dầu bùi và vừng vàng thơm đậm.`,
    products: 'Muối vừng truyền thống Tràng Xá, Kẹo Lạc Giòn Tan Truyền Thống',
    cx: 135,
    cy: 118,
  },
  {
    id: 'dau-que',
    code: 'VÙNG 02 · NƯƠNG ĐẬU TRÀNG XÁ',
    title: 'Vùng đậu quê & ngũ cốc',
    address: 'Xã Tràng Xá, tỉnh Thái Nguyên',
    lat: 21.694,
    lng: 106.056,
    coords: '21.694°N · 106.056°E',
    altitude: 'Triền đồi trung du · 215m',
    harvest: 'Thu hoạch luân canh quanh năm',
    summary:
      'Đậu đen xanh lòng, đậu đỏ, đậu xanh và gạo lứt bản địa được tuyển chọn kỹ lưỡng trước khi rang hạ thổ và xay mịn từng mẻ nhỏ.',
    products: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
    cx: 285,
    cy: 86,
  },
  {
    id: 'xuong-rang',
    code: 'TRUNG TÂM · XƯỞNG BẾP HẠT LÀNH',
    title: 'Xưởng rang thủ công & đóng gói QR',
    address: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
    lat: 21.675,
    lng: 106.049,
    coords: '21.675°N · 106.049°E',
    altitude: 'Phân hiệu Đông Bo · Xã Tràng Xá',
    harvest: 'Rang mới hàng tuần theo đơn',
    summary:
      'Kiểm soát nhiệt độ rang từng mẻ nhỏ trên chảo gang, đóng hũ/túi kín khí ngay trong ngày và dán mã Hạt Passport QR truy xuất minh bạch.',
    products: 'Toàn bộ dòng sản phẩm & Combo Quà Quê',
    cx: 215,
    cy: 185,
  },
];

function buildGoogleMapsEmbedUrl(query: string): string {
  const safeQuery = query.trim() || 'Trường THCS Tràng Xá, Thái Nguyên';
  return `https://maps.google.com/maps?q=${encodeURIComponent(safeQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
}

function buildDirectionsUrl(query: string): string {
  const safeQuery = query.trim() || 'Trường THCS Tràng Xá, Thái Nguyên';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(safeQuery)}`;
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

export function HatMapSection({ onSelectNav }: PortalSectionNavProps) {
  const [selectedZoneId, setSelectedZoneId] = useState<string>(MAP_ZONES[0].id);
  const [mapMode, setMapMode] = useState<'live' | 'diagram'>('live');
  const activeZone = MAP_ZONES.find((z) => z.id === selectedZoneId) || MAP_ZONES[0];

  return (
    <section id="hat-map" className="space-y-6 scroll-mt-24">
      <div className="bg-white rounded-2xl p-5 sm:p-8 border border-[#2B5938]/12 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
              <Compass className="w-4 h-4" />
              <span>Hạt Map · Vùng nguyên liệu Tràng Xá</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A24]">
              {SCHOOL_ORIGIN}
            </h2>
            <p className="text-sm text-[#526355] max-w-2xl">
              Chọn từng điểm vùng trên bản đồ thực tế hoặc sơ đồ minh họa để xem vị trí canh tác, mùa vụ và chỉ đường tới vùng nguyên liệu Hạt Lành.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectNav('passport')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2B5938]/20 text-xs font-semibold text-[#2B5938] hover:bg-[#E8F5E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>Tra cứu Hạt Passport</span>
          </button>
        </div>

        {/* Interactive Map Panel (Live OpenStreetMap + Schematic Terrain Diagram) + Active Zone Dossier */}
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
                  key={activeZone.id}
                  title={`Bản đồ vùng nguyên liệu Hạt Lành Tràng Xá - ${activeZone.title}`}
                  src={buildGoogleMapsEmbedUrl(
                    activeZone.id === 'dong-bo'
                      ? 'Trường THCS Tràng Xá, Thái Nguyên'
                      : activeZone.address
                  )}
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
                  aria-label="Sơ đồ 3 vùng nguyên liệu và xưởng rang Hạt Lành Tràng Xá"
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
                  <path
                    d="M135,118 Q175,155 215,185"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                  <path
                    d="M285,86 Q255,140 215,185"
                    fill="none"
                    stroke="#2B5938"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />

                  {/* Clickable Zone Pins */}
                  {MAP_ZONES.map((zone, idx) => {
                    const isActive = zone.id === activeZone.id;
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
                          0{idx + 1}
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
                  href={buildDirectionsUrl(
                    activeZone.id === 'dong-bo'
                      ? 'Trường THCS Tràng Xá, Thái Nguyên'
                      : activeZone.address
                  )}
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
              Nhấp vào từng thẻ vùng hạt bên dưới hoặc các điểm 01, 02, 03 trên sơ đồ để định vị nhanh trên bản đồ thực tế.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#2B5938]/15 bg-[#FFFDF7] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <p className="font-mono text-xs font-semibold text-[#D97706]">{activeZone.code}</p>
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
                href={buildDirectionsUrl(
                  activeZone.id === 'dong-bo'
                    ? 'Trường THCS Tràng Xá, Thái Nguyên'
                    : activeZone.address
                )}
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

        {/* 3 Clickable Zone Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MAP_ZONES.map((zone, idx) => {
            const selected = zone.id === activeZone.id;
            return (
              <div
                key={zone.id}
                data-hl-no-expand="true"
                onClick={() => {
                  setSelectedZoneId(zone.id);
                  setMapMode('live');
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  selected
                    ? 'bg-[#F0FDF4] border-[#16A34A] shadow-[0_8px_24px_rgba(22,163,74,0.16)]'
                    : 'bg-[#F8FAF4] border-[#2B5938]/12 hover:border-[#2B5938]/35'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="font-semibold text-[#D97706]">0{idx + 1}</span>
                    <MapPin className="w-3.5 h-3.5 text-[#16A34A]" />
                  </div>
                  <p className="font-bold text-sm text-[#1E3A24]">{zone.title}</p>
                  <p className="text-[11.5px] font-medium text-[#15803D] mt-0.5">{zone.address}</p>
                  <p className="text-xs text-[#526355] mt-1.5 leading-relaxed">{zone.summary}</p>
                </div>

                <a
                  href={buildDirectionsUrl(
                    zone.id === 'dong-bo'
                      ? 'Trường THCS Tràng Xá, Thái Nguyên'
                      : zone.address
                  )}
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
    </section>
  );
}

export function HatStorySection({ onSelectNav }: PortalSectionNavProps) {
  return (
    <section className="space-y-8">
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#2B5938]/12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-[#2B5938]/12 bg-[#F7F4EA]">
            <SafeImage
              src={BRAND_IMAGES.roasting}
              alt="Quy trình rang lạc đỏ và vừng thủ công trên chảo gang tại Tràng Xá, Thái Nguyên"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B5938]">
              <BookOpen className="w-4 h-4" />
              <span>Hạt Story · Câu chuyện phía sau mỗi hạt</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A24] leading-tight">
              Từ hạt quê mộc mạc đến mâm cơm ấm áp
            </h2>
            <p className="text-sm sm:text-base text-[#4B5B4D] leading-relaxed">
              Một sản phẩm nông nghiệp không chỉ bắt đầu khi đặt lên kệ. Phía sau mỗi hũ muối vừng, túi kẹo lạc hay hũ bột ngũ cốc của{' '}
              <strong className="text-[#1E3A24]">Hạt Lành Tràng Xá</strong> là đất đai, nắng gió, mùa vụ và sự tận tâm gìn giữ hương vị quê nhà để mỗi bữa ăn đều lành mạnh, gần gũi và đáng tin cậy.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#2B5938]/12">
            {PROCESS_STEPS.map((step) => (
              <div key={step.num} className="space-y-1">
                <p className="font-mono text-xs font-semibold text-[#D97706]">Bước {step.num}</p>
                <h3 className="text-sm font-bold text-[#1E3A24]">{step.title}</h3>
                <p className="text-xs text-[#526355] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onSelectNav('products')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2B5938] hover:bg-[#1E462A] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Đặt mua nông sản sạch</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectNav('map')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2B5938]/20 text-xs font-semibold text-[#2B5938] hover:bg-[#E8F5E9] transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Xem bản đồ vùng nguyên liệu</span>
            </button>
          </div>
        </div>
      </div>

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
