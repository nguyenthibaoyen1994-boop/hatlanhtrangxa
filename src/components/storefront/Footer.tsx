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
    <footer className="relative z-20 w-full bg-[#182B1E] text-[#F5F2EB] pt-10 sm:pt-14 pb-24 md:pb-8 px-5 sm:px-10 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Phần 3 cột chính */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 pb-10 sm:pb-12">
          {/* Cột 1: Giới thiệu dự án (chiếm 5 phần) */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white p-[4px] border-2 border-[#D4A853]/85 shadow-md shrink-0 overflow-hidden flex items-center justify-center">
                <img
                  src={logoSrc}
                  alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
                  className="w-full h-full object-contain block"
                />
              </div>
              <div>
                <h3 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                  Hạt Lành Tràng Xá
                </h3>
                <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#D4A853] mt-0.5 flex flex-wrap items-center gap-x-1.5">
                  <span className="whitespace-nowrap">Gieo Giá Trị Vàng</span>
                  <span>•</span>
                  <span className="whitespace-nowrap">Khởi nghiệp 2026</span>
                </p>
              </div>
            </div>
            <p className="text-[13px] sm:text-sm text-[#D1D8D3] leading-relaxed pt-1">
              Dự án khởi nghiệp của học sinh Trường THCS Tràng Xá – Phân hiệu Đông Bo.
              Nâng tầm giá trị nông sản bản địa (lạc đỏ Tràng Xá, vừng, đỗ xanh, đỗ đen, mắc ca)
              kết hợp công nghệ số và truy xuất nguồn gốc QR minh bạch.
            </p>
          </div>

          {/* Cột 2: Khám phá (chiếm 3 phần) */}
          <div className="md:col-span-3 space-y-3.5">
            <h4 className="text-base font-bold text-white">Khám phá</h4>
            <ul className="space-y-2.5 text-sm text-[#E5E9E6]">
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
                  className="mt-1 px-3.5 py-2 bg-[#162b1e] hover:bg-emerald-900 border border-emerald-500/40 text-white text-sm font-medium rounded-lg transition cursor-pointer text-left"
                >
                  Trang dành cho giám khảo
                </button>
              </li>
            </ul>
          </div>

          {/* Cột 3: Kết nối (chiếm 4 phần) */}
          <div className="md:col-span-4">
            <h4 className="text-white font-bold text-lg mb-4">Kết nối</h4>
            <div className="space-y-3 text-emerald-100/90 text-sm">
              {/* Email */}
              <p>
                <a
                  href="mailto:hatlanhtrangxa@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  hatlanhtrangxa@gmail.com
                </a>
              </p>

              {/* Số điện thoại + Biểu tượng Facebook & Zalo nằm ngang hàng */}
              <div className="flex items-center gap-3 flex-wrap">
                <a
                  href={`tel:${CONTACT_PHONE}`}
                  className="text-white font-bold text-lg tracking-wide hover:text-amber-300 transition-colors"
                >
                  {CONTACT_PHONE}
                </a>

                <div className="flex items-center gap-2">
                  {/* Nút Facebook */}
                  <a
                    href="https://www.facebook.com/share/1R2xTq4BQM/?mibextid=wwXIfr"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Facebook Hạt Lành Tràng Xá"
                    aria-label="Facebook Hạt Lành Tràng Xá"
                    className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:scale-110 transition-transform shadow-sm"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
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
                    className="w-8 h-8 rounded-full bg-[#0068FF] text-white flex items-center justify-center hover:scale-110 transition-transform shadow-sm font-bold text-[11px] tracking-tighter"
                  >
                    Zalo
                  </a>
                </div>
              </div>

              {/* Địa chỉ */}
              <p className="text-[#E5E9E6] font-medium">
                Trường THCS Tràng Xá – Phân hiệu Đông Bo
              </p>
              <p className="text-[#9AA89F] pt-0.5">Xã Tràng Xá, tỉnh Thái Nguyên</p>
            </div>
          </div>
        </div>

        {/* Đường kẻ phân cách & Dòng bản quyền dưới cùng */}
        <div className="border-t border-[#2A4031] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3.5 sm:gap-4 text-xs text-[#9AA89F] text-center sm:text-left">
          <p>© 2026 Hạt Lành Tràng Xá – Gieo Giá Trị Vàng.</p>
          <VisitorCounter />
          <p className="tracking-wide text-[#B4C2B9]">
            Local × Modern × Natural × Technology × Storytelling
          </p>
          {(onRequestAdminAccess || onExitMobile) && (
            <div className="flex md:hidden items-center justify-center gap-2 pt-1">
              {onRequestAdminAccess && (
                <button
                  type="button"
                  onClick={onRequestAdminAccess}
                  className={`inline-flex items-center justify-center gap-1.5 font-extrabold text-xs px-3.5 py-1.5 rounded-full shadow-sm border transition-colors cursor-pointer whitespace-nowrap ${
                    isAuthenticated
                      ? 'bg-[#14532D] hover:bg-[#052E16] text-[#FEF08A] border-[#86EFAC]/75'
                      : 'bg-white hover:bg-[#ECFDF5] text-[#14532D] border-[#22C55E]/60'
                  }`}
                  title={isAuthenticated ? 'Mở trang Quản trị Admin' : 'Đăng nhập Quản trị viên (Admin)'}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Admin</span>
                </button>
              )}
              {onExitMobile && (
                <button
                  type="button"
                  onClick={onExitMobile}
                  className="inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-full shadow-sm border border-rose-300/70 transition-colors cursor-pointer whitespace-nowrap"
                  title={isAuthenticated ? 'Thoát chế độ Quản trị (Admin)' : 'Thoát về trang chủ'}
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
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
