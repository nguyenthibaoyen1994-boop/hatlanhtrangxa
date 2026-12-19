import React from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { CONTACT_PHONE } from '../../data/seedData';
import { useOfficialBrandLogo } from './BrandLogo';
import { VisitorCounter } from './VisitorCounter';

interface FooterProps {
  onNavigate?: (id: string) => void;
  isAuthenticated?: boolean;
  onRequestAdminAccess?: () => void;
  onExitMobile?: () => void;
}

export function Footer({
  onNavigate,
  isAuthenticated = false,
  onRequestAdminAccess,
  onExitMobile,
}: FooterProps) {
  const { logoSrc } = useOfficialBrandLogo();

  const scrollToSection = (id: string) => {
    if (onNavigate) {
      onNavigate(id);
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="relative z-20 w-full bg-[#182B1E] text-[#F5F2EB] pt-4 md:pt-14 pb-20 md:pb-8 px-4 sm:px-6 md:px-10 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Phần chính: Mobile gọn 2 cột (~2/5 màn hình), Desktop 3 cột rộng rãi */}
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-3 gap-y-3 md:gap-10 pb-3.5 md:pb-12">
          {/* Cột 1: Giới thiệu dự án (full-width trên mobile, 5 phần trên desktop) */}
          <div className="col-span-2 md:col-span-5 space-y-1.5 md:space-y-3">
            <div className="flex items-center gap-2.5 md:gap-3.5">
              <div className="w-9 h-9 md:w-16 md:h-16 rounded-full bg-white p-[3px] md:p-[4px] border-2 border-[#D4A853]/85 shadow-md shrink-0 overflow-hidden flex items-center justify-center">
                <img
                  src={logoSrc}
                  alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
                  className="w-full h-full object-contain block"
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm md:text-2xl font-extrabold text-white tracking-tight leading-tight">
                  Hạt Lành Tràng Xá
                </h3>
                <p className="text-[10px] md:text-xs font-bold uppercase tracking-wider md:tracking-widest text-[#D4A853] mt-0.5 flex flex-wrap items-center gap-x-1">
                  <span className="whitespace-nowrap">Gieo Giá Trị Vàng</span>
                  <span>•</span>
                  <span className="whitespace-nowrap">Khởi nghiệp 2026</span>
                </p>
              </div>
            </div>
            <p className="text-[11px] md:text-sm text-[#D1D8D3] leading-snug md:leading-relaxed">
              Dự án khởi nghiệp của học sinh Trường THCS Tràng Xá – Phân hiệu Đông Bo.
              Nâng tầm giá trị nông sản bản địa (lạc đỏ Tràng Xá, vừng, đỗ xanh, đỗ đen, mắc ca)
              kết hợp công nghệ số và truy xuất nguồn gốc QR minh bạch.
            </p>
          </div>

          {/* Cột 2: Khám phá (trái trên mobile, 3 phần trên desktop) */}
          <div className="col-span-1 md:col-span-3 space-y-1.5 md:space-y-3.5">
            <h4 className="text-xs md:text-base font-bold text-white">Khám phá</h4>
            <ul className="space-y-1 md:space-y-2.5 text-[11px] md:text-sm text-[#E5E9E6]">
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('hanh-trinh')}
                  className="hover:text-[#D4A853] transition-colors cursor-pointer text-left"
                >
                  Hành trình của hạt
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('hat-map')}
                  className="hover:text-[#D4A853] transition-colors cursor-pointer text-left"
                >
                  Hạt Map
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('hat-story')}
                  className="hover:text-[#D4A853] transition-colors cursor-pointer text-left"
                >
                  Hạt Story
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('giam-khao')}
                  className="mt-0.5 md:mt-1 px-2 py-1 md:px-3.5 md:py-2 bg-[#162b1e] hover:bg-emerald-900 border border-emerald-500/40 text-white text-[11px] md:text-sm font-medium rounded-lg transition cursor-pointer text-left leading-tight"
                >
                  Trang dành cho giám khảo
                </button>
              </li>
            </ul>
          </div>

          {/* Cột 3: Kết nối (phải trên mobile, 4 phần trên desktop) */}
          <div className="col-span-1 md:col-span-4">
            <h4 className="text-white font-bold text-xs md:text-lg mb-1.5 md:mb-4">Kết nối</h4>
            <div className="space-y-1 md:space-y-3 text-emerald-100/90 text-[11px] md:text-sm">
              {/* Email */}
              <p className="break-all">
                <a
                  href="mailto:hatlanhtrangxa@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  hatlanhtrangxa@gmail.com
                </a>
              </p>

              {/* Số điện thoại + Biểu tượng Facebook & Zalo nằm ngang hàng */}
              <div className="flex items-center gap-1.5 md:gap-3 flex-wrap">
                <a
                  href={`tel:${CONTACT_PHONE}`}
                  className="text-white font-bold text-xs md:text-lg tracking-wide hover:text-amber-300 transition-colors"
                >
                  {CONTACT_PHONE}
                </a>

                <div className="flex items-center gap-1.5 md:gap-2">
                  {/* Nút Facebook */}
                  <a
                    href="https://www.facebook.com/share/1R2xTq4BQM/?mibextid=wwXIfr"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Facebook Hạt Lành Tràng Xá"
                    aria-label="Facebook Hạt Lành Tràng Xá"
                    className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:scale-110 transition-transform shadow-sm"
                  >
                    <svg className="w-3 h-3 md:w-4 md:h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                    </svg>
                  </a>

                  {/* Nút Zalo (Mở thẳng Zalo SĐT 0817822301) */}
                  <a
                    href={`https://zalo.me/${CONTACT_PHONE.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Chat Zalo: ${CONTACT_PHONE}`}
                    aria-label={`Chat Zalo: ${CONTACT_PHONE}`}
                    className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-[#0068FF] text-white flex items-center justify-center hover:scale-110 transition-transform shadow-sm font-bold text-[9px] md:text-[11px] tracking-tighter"
                  >
                    Zalo
                  </a>
                </div>
              </div>

              {/* Địa chỉ */}
              <p className="text-white font-semibold leading-tight">
                Trường THCS Tràng Xá – Phân hiệu Đông Bo
              </p>
              <p className="text-white font-semibold leading-tight">
                Xã Tràng Xá, tỉnh Thái Nguyên
              </p>
            </div>
          </div>
        </div>

        {/* Đường kẻ phân cách & Dòng bản quyền dưới cùng */}
        <div className="border-t border-[#2A4031] pt-2.5 md:pt-6 flex flex-wrap items-center justify-between gap-2 md:gap-4 text-[10px] md:text-xs text-[#9AA89F]">
          <p className="text-stone-300">© 2026 Hạt Lành Tràng Xá – Gieo Giá Trị Vàng.</p>
          <div className="scale-90 origin-left md:scale-100">
            <VisitorCounter />
          </div>
          <p className="tracking-wide text-[#B4C2B9]">
            Local × Modern × Natural × Technology × Storytelling
          </p>
          {onRequestAdminAccess && (
            <div className="inline-flex items-center gap-1 p-0.5 md:p-1 rounded-full bg-black/25 border border-white/10">
              <button
                type="button"
                onClick={onRequestAdminAccess}
                className={`inline-flex items-center gap-1 md:gap-1.5 px-2.5 md:px-3 py-0.5 md:py-1 rounded-full text-[11px] md:text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                  isAuthenticated
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30'
                    : 'bg-white text-emerald-900 hover:bg-stone-100'
                }`}
                title={isAuthenticated ? 'Mở trang Quản trị Admin' : 'Đăng nhập Quản trị viên (Admin)'}
              >
                <ShieldCheck className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
                <span>{isAuthenticated ? 'Đang là Admin' : 'Admin'}</span>
              </button>

              {isAuthenticated && onExitMobile && (
                <button
                  type="button"
                  onClick={onExitMobile}
                  className="inline-flex items-center gap-1 px-2.5 md:px-3 py-0.5 md:py-1 rounded-full text-[11px] md:text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer whitespace-nowrap"
                  title="Thoát chế độ Quản trị (Admin)"
                >
                  <LogOut className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
                  <span>Thoát</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}

export default Footer;
