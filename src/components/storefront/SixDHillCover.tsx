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
      className="relative overflow-hidden -mx-3 sm:mx-0 rounded-b-[24px] sm:rounded-[28px] border-b-2 sm:border-2 border-[#16A34A]/60 shadow-lg sm:shadow-xl flex flex-col justify-between gap-2 sm:gap-3.5 px-3 pt-2.5 pb-3 sm:p-6 md:p-7 select-none"
      style={{
        background:
          'linear-gradient(180deg, #86EFAC 0%, #4ADE80 34%, #22C55E 68%, #15803D 100%)',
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
          className="absolute -top-16 right-8 w-64 h-64 rounded-full bg-emerald-200/45 blur-2xl transition-transform duration-200"
        />

        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          style={{
            transform: `translate3d(${parallax.x * -10}px, ${parallax.y * -6}px, 0)`,
          }}
          className="absolute inset-x-0 bottom-10 w-full h-[76%] transition-transform duration-200"
        >
          <path
            d="M0,250 Q210,110 430,220 T880,185 T1220,145 L1440,210 L1440,520 L0,520 Z"
            fill="#16A34A"
            opacity="0.45"
          />
        </svg>

        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          style={{
            transform: `translate3d(${parallax.x * -16}px, ${parallax.y * -10}px, 0)`,
          }}
          className="absolute inset-x-0 bottom-4 w-full h-[64%] transition-transform duration-200"
        >
          <path
            d="M0,290 Q280,165 560,275 T1120,210 Q1290,180 1440,250 L1440,520 L0,520 Z"
            fill="#15803D"
            opacity="0.65"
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
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="55%" stopColor="#166534" />
              <stop offset="100%" stopColor="#14532D" />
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
            opacity="0.6"
          />
          <path
            d="M0,375 C310,320 520,415 840,340 C1100,280 1280,350 1440,325"
            fill="none"
            stroke="#BEF264"
            strokeWidth="2.5"
            opacity="0.45"
          />
        </svg>

        <div
          style={{
            transform: `translate3d(${parallax.x * 18}px, ${parallax.y * 12}px, 0)`,
          }}
          className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full bg-[#22C55E]/40 blur-xl transition-transform duration-200"
        />
        <div
          style={{
            transform: `translate3d(${parallax.x * 22}px, ${parallax.y * 14}px, 0)`,
          }}
          className="absolute -bottom-10 right-6 w-44 h-44 rounded-full bg-[#4ADE80]/35 blur-xl transition-transform duration-200"
        />
      </div>

      {/* LOGO TRÒN BÊN TRÁI + CHỮ NỔI TRỘI MÀU XANH LÁ ĐẬM GỌN GÀNG */}
      <div className="relative z-10 text-center space-y-2 sm:space-y-2.5 w-full">
        <div className="w-full sm:w-auto inline-flex items-center justify-center px-3 sm:px-6 py-2 sm:py-3 rounded-2xl sm:rounded-[22px] bg-gradient-to-br from-[#DCFCE7]/95 via-[#EBFDF2]/95 to-[#BBF7D0]/95 backdrop-blur-md border-[1.5px] border-[#16A34A]/75 shadow-lg max-w-full">
          <div className="flex items-center justify-center gap-2.5 sm:gap-4 max-w-full">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              title="Logo chính thức Hạt Lành Tràng Xá (bấm nếu muốn đổi ảnh)"
              aria-label="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
              className="group relative w-[48px] h-[48px] sm:w-[74px] sm:h-[74px] rounded-full overflow-hidden bg-white p-[3px] sm:p-[5px] border-2 border-[#F59E0B]/80 shadow-[0_4px_14px_rgba(20,83,45,0.22)] shrink-0 cursor-pointer transition-transform duration-200 hover:scale-[1.05] inline-flex items-center justify-center"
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
                <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </button>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleBannerLogoUpload}
            />

            <div className="flex flex-col items-start text-left min-w-0">
              <h1
                className="font-display text-[21px] sm:text-4xl md:text-5xl font-black tracking-tight text-[#14532D] leading-tight sm:leading-none sm:whitespace-nowrap"
                style={{
                  textShadow: '0 2px 0 rgba(22, 163, 74, 0.2)',
                }}
              >
                Hạt Lành Tràng Xá
              </h1>
              <p className="mt-0.5 sm:mt-1 text-[10.5px] sm:text-xs md:text-sm font-bold tracking-wide text-[#166534] leading-snug">
                Trường THCS Tràng Xá – Phân hiệu Đông Bo{' '}
                <span className="text-[#D97706] mx-0.5">•</span>{' '}
                <span className="text-[#B45309]">Dự án khởi nghiệp 2026</span>
              </p>
            </div>
          </div>
        </div>

        <div className="w-full flex justify-center">
          <p className="inline-block text-[10px] sm:text-xs font-extrabold tracking-wide sm:tracking-widest uppercase text-[#ECFDF5] bg-[#14532D]/85 px-3 sm:px-4 py-1 rounded-full border border-[#86EFAC]/55 leading-snug text-center shadow-sm">
            TỪ HẠT TRÀNG XÁ – GIEO GIÁ TRỊ VÀNG • SĐT: {CONTACT_PHONE}
          </p>
        </div>
      </div>

      {/* NÚT HÀNH ĐỘNG GỌN GÀNG */}
      <div className="relative z-10 w-full space-y-2 pt-0.5">
        <div className="w-full grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between gap-1.5 sm:gap-2.5">
          <div className="contents sm:flex sm:flex-wrap sm:items-center sm:justify-start sm:gap-2">
            <button
              type="button"
              onClick={() => onExploreProducts('all')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#15803D] hover:bg-[#166534] text-white font-extrabold text-[11.5px] sm:text-xs px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-xl shadow-md border border-[#86EFAC]/80 transition-colors text-center leading-tight whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Khám phá &amp; Đặt hàng</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenStory}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-white/95 hover:bg-[#ECFDF5] text-[#14532D] font-bold text-[11.5px] sm:text-xs px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl shadow-sm border border-[#22C55E]/50 transition-colors text-center leading-tight whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sprout className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
              <span>Sự tích các loại hạt</span>
            </button>

            <button
              type="button"
              onClick={onOpenPassport}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#DCFCE7]/95 hover:bg-[#BBF7D0] text-[#14532D] font-bold text-[11.5px] sm:text-xs px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl shadow-sm border border-[#22C55E]/50 transition-colors text-center leading-tight whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
              <span>Passport QR</span>
            </button>
          </div>

          <a
            href={`tel:${CONTACT_PHONE}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#14532D] hover:bg-[#052E16] text-[#FEF08A] font-extrabold text-[11.5px] sm:text-xs px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl shadow-md transition-colors text-center leading-tight whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>SĐT: {CONTACT_PHONE}</span>
          </a>
        </div>

        {/* NÚT THEO DÕI ĐƠN HÀNG NGAY DƯỚI HÀNG NÚT HÀNH ĐỘNG */}
        {onOpenOrderLookup && (
          <div className="w-full flex justify-center sm:justify-start">
            <button
              type="button"
              onClick={onOpenOrderLookup}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-[#14532D] font-extrabold text-xs sm:text-[13px] px-4 py-2 sm:py-2.5 rounded-xl shadow-md border border-amber-200 transition-colors cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Theo dõi đơn hàng</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
