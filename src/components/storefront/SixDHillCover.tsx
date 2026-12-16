import React, { useRef, useState } from 'react';
import { ArrowRight, Camera, Phone, QrCode, Sprout, Truck } from 'lucide-react';
import { CONTACT_PHONE } from '../../data/seedData';
import { ProductCategory } from '../../types';
import {
  compressLogoImage,
  DefaultBrandLogoSvg,
  saveBrandLogo,
  useOfficialBrandLogo,
} from './BrandLogo';

interface SixDHillCoverProps {
  onExploreProducts: (category?: 'all' | ProductCategory) => void;
  onOpenStory: () => void;
  onOpenPassport: () => void;
  onOpenOrderLookup?: () => void;
}

export function SixDHillCover({
  onExploreProducts,
  onOpenStory,
  onOpenPassport,
  onOpenOrderLookup,
}: SixDHillCoverProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const { logoSrc, setLogoSrc, setLogoError, hasCustomLogo } =
    useOfficialBrandLogo();
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  const handleBannerLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressLogoImage(file);
      setLogoError(false);
      setLogoSrc(compressed);
      saveBrandLogo(compressed);
    } catch {
      // Ignore unreadable file
    }
    e.currentTarget.value = '';
  };

  return (
    <section
      aria-label="Trang bìa đồi núi Hạt Lành Tràng Xá"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="relative overflow-hidden rounded-[22px] sm:rounded-[2rem] border-2 border-[#22C55E]/40 shadow-2xl min-h-[300px] sm:min-h-[380px] flex flex-col justify-between p-4 sm:p-10 select-none"
      style={{
        background:
          'linear-gradient(180deg, #DCFCE7 0%, #BBF7D0 32%, #86EFAC 62%, #4ADE80 100%)',
      }}
    >
      {/* NỀN ĐỒI NÚI ĐA TẦNG ĐẰNG SAU CHỮ */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          style={{
            transform: `translate3d(${parallax.x * -6}px, ${parallax.y * -4}px, 0)`,
          }}
          className="absolute -top-20 right-10 w-80 h-80 rounded-full bg-lime-200/75 blur-2xl transition-transform duration-200"
        />

        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          style={{
            transform: `translate3d(${parallax.x * -10}px, ${parallax.y * -6}px, 0)`,
          }}
          className="absolute inset-x-0 bottom-14 w-full h-[72%] transition-transform duration-200"
        >
          <path
            d="M0,250 Q210,110 430,220 T880,185 T1220,145 L1440,210 L1440,520 L0,520 Z"
            fill="#34D399"
            opacity="0.55"
          />
        </svg>

        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          style={{
            transform: `translate3d(${parallax.x * -16}px, ${parallax.y * -10}px, 0)`,
          }}
          className="absolute inset-x-0 bottom-6 w-full h-[62%] transition-transform duration-200"
        >
          <path
            d="M0,290 Q280,165 560,275 T1120,210 Q1290,180 1440,250 L1440,520 L0,520 Z"
            fill="#22C55E"
            opacity="0.72"
          />
        </svg>

        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          style={{
            transform: `translate3d(${parallax.x * -24}px, ${parallax.y * -14}px, 0)`,
          }}
          className="absolute inset-x-0 bottom-0 w-full h-[52%] transition-transform duration-200"
        >
          <defs>
            <linearGradient id="hill6DGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#16A34A" />
              <stop offset="55%" stopColor="#15803D" />
              <stop offset="100%" stopColor="#166534" />
            </linearGradient>
          </defs>
          <path
            d="M0,260 C240,180 420,310 720,220 C1010,135 1230,255 1440,195 L1440,520 L0,520 Z"
            fill="url(#hill6DGrad)"
          />
          <path
            d="M0,315 C260,245 470,355 760,275 C1030,200 1250,295 1440,255"
            fill="none"
            stroke="#86EFAC"
            strokeWidth="3"
            opacity="0.65"
          />
          <path
            d="M0,375 C310,320 520,415 840,340 C1100,280 1280,350 1440,325"
            fill="none"
            stroke="#BEF264"
            strokeWidth="2.5"
            opacity="0.5"
          />
        </svg>

        <div
          style={{
            transform: `translate3d(${parallax.x * 18}px, ${parallax.y * 12}px, 0)`,
          }}
          className="absolute -bottom-8 -left-8 w-44 h-44 rounded-full bg-[#4ADE80]/45 blur-xl transition-transform duration-200"
        />
        <div
          style={{
            transform: `translate3d(${parallax.x * 22}px, ${parallax.y * 14}px, 0)`,
          }}
          className="absolute -bottom-10 right-6 w-52 h-52 rounded-full bg-[#A3E635]/40 blur-xl transition-transform duration-200"
        />
      </div>

      {/* LOGO TRÒN BÊN TRÁI + CHỮ TO NỔI TRỘI MÀU XANH LÁ MẠ */}
      <div className="relative z-10 my-3 sm:my-8 text-center space-y-3 sm:space-y-4 w-full">
        <div className="w-full sm:w-auto inline-flex items-center justify-center px-3.5 sm:px-8 py-3 sm:py-3.5 rounded-[22px] sm:rounded-3xl bg-white/88 backdrop-blur-md border-2 border-[#22C55E] shadow-xl max-w-full">
          <div className="inline-flex flex-wrap min-[360px]:flex-nowrap items-center justify-center gap-2.5 sm:gap-4 align-middle max-w-full">
            {/* Khung tròn chứa Logo chính thức ngay bên trái tiêu đề (giữ trọn dải ruy băng không bị cắt viền) */}
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              title="Logo chính thức Hạt Lành Tràng Xá (bấm nếu muốn đổi ảnh)"
              aria-label="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
              className="group relative w-[64px] h-[64px] sm:w-[96px] sm:h-[96px] rounded-full overflow-hidden bg-white p-[4px] sm:p-[6px] border-2 border-[#F59E0B]/75 shadow-[0_6px_18px_rgba(22,101,52,0.22)] shrink-0 cursor-pointer transition-transform duration-250 hover:scale-[1.05] inline-flex items-center justify-center"
            >
              {hasCustomLogo ? (
                <img
                  src={logoSrc}
                  alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain block"
                />
              ) : (
                <DefaultBrandLogoSvg
                  className="w-full h-full block"
                  idSuffix="banner"
                />
              )}
              <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity rounded-full">
                <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
            </button>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleBannerLogoUpload}
            />

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left min-w-0">
              <h1
                className="font-display text-[clamp(20px,5.6vw,32px)] sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight text-[#15803D] leading-tight sm:leading-none sm:whitespace-nowrap break-words"
                style={{
                  textShadow: '0 3px 0 rgba(20, 83, 45, 0.16)',
                }}
              >
                Hạt Lành Tràng Xá
              </h1>
              <p className="mt-1 sm:mt-2 text-[11.5px] sm:text-sm md:text-base font-bold tracking-wide text-[#0A5C4B] leading-snug text-balance">
                Trường THCS Tràng Xá - Phân hiệu Đông Bo{' '}
                <span className="text-[#D97706] mx-0.5">•</span>{' '}
                <span className="text-[#B45309]">Dự án khởi nghiệp 2026</span>
              </p>
            </div>
          </div>
        </div>

        <div className="w-full flex justify-center">
          <p className="w-full sm:w-auto inline-block text-[clamp(11px,3vw,13.5px)] sm:text-base font-extrabold tracking-wide sm:tracking-widest uppercase text-[#14532D] bg-[#DCFCE7]/90 px-3.5 sm:px-4 py-2 sm:py-1.5 rounded-2xl sm:rounded-full border border-[#4ADE80] leading-snug text-center whitespace-normal">
            TỪ HẠT TRÀNG XÁ – GIEO GIÁ TRỊ VÀNG • SĐT: {CONTACT_PHONE}
          </p>
        </div>
      </div>

      {/* NÚT HÀNH ĐỘNG */}
      <div className="relative z-10 w-full grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between gap-2 sm:gap-3 pt-2">
        <div className="contents sm:flex sm:flex-wrap sm:items-center sm:justify-start sm:gap-2.5">
          <button
            type="button"
            onClick={() => onExploreProducts('all')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-[12.5px] sm:text-sm px-3 sm:px-5 py-2.5 sm:py-3 rounded-full sm:rounded-2xl shadow-lg border border-lime-300 transition-colors text-center leading-tight sm:whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] sm:min-h-[44px]"
          >
            <span>Khám phá &amp; Đặt hàng</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenStory}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white hover:bg-[#ECFDF5] text-[#14532D] font-bold text-[12.5px] sm:text-sm px-3 sm:px-4 py-2.5 sm:py-3 rounded-full sm:rounded-2xl shadow-md border border-emerald-500/40 transition-colors text-center leading-tight sm:whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] sm:min-h-[44px]"
          >
            <Sprout className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#16A34A] shrink-0" />
            <span>Sự tích các loại hạt</span>
          </button>

          <button
            type="button"
            onClick={onOpenPassport}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#14532D] font-bold text-[12.5px] sm:text-sm px-3 sm:px-4 py-2.5 sm:py-3 rounded-full sm:rounded-2xl shadow-md border border-emerald-500/40 transition-colors text-center leading-tight sm:whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] sm:min-h-[44px]"
          >
            <QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#15803D] shrink-0" />
            <span>Passport QR</span>
          </button>
        </div>

        <a
          href={`tel:${CONTACT_PHONE}`}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#14532D] hover:bg-[#052E16] text-[#FEF08A] font-extrabold text-[12.5px] sm:text-sm px-3 sm:px-4 py-2.5 sm:py-3 rounded-full sm:rounded-2xl shadow-md transition-colors text-center leading-tight sm:whitespace-nowrap shrink-0 min-h-[42px] sm:min-h-[44px]"
        >
          <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>SĐT: {CONTACT_PHONE}</span>
        </a>
      </div>

      {/* NÚT THEO DÕI ĐƠN HÀNG NGAY DƯỚI HÀNG NÚT HÀNH ĐỘNG */}
      {onOpenOrderLookup && (
        <div className="relative z-10 w-full flex justify-center sm:justify-start pt-2.5">
          <button
            type="button"
            onClick={onOpenOrderLookup}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-[#14532D] font-extrabold text-[13px] sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3 rounded-full sm:rounded-2xl shadow-lg border border-amber-200 transition-colors cursor-pointer min-h-[42px] sm:min-h-[44px]"
          >
            <Truck className="w-4 h-4 shrink-0" />
            <span>Theo dõi đơn hàng</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      )}
    </section>
  );
}
