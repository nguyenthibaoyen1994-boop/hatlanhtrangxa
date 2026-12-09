import React from 'react';
import { CONTACT_PHONE } from '../../data/seedData';
import { useOfficialBrandLogo } from './BrandLogo';
import { VisitorCounter } from './VisitorCounter';

interface FooterProps {
  onNavigate?: (id: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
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
    <footer className="relative z-20 w-full bg-[#182B1E] text-[#F5F2EB] pt-14 pb-8 px-6 sm:px-10 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Phần 3 cột chính */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12">
          {/* Cột 1: Giới thiệu dự án (chiếm 5 phần) */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white p-[4px] border-2 border-[#D4A853]/85 shadow-md shrink-0 overflow-hidden flex items-center justify-center">
                <img
                  src={logoSrc}
                  alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
                  className="w-full h-full object-contain block"
                />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                  Hạt Lành Tràng Xá
                </h3>
                <p className="text-xs font-bold uppercase tracking-widest text-[#D4A853] mt-0.5">
                  Gieo Giá Trị Vàng • Khởi nghiệp 2026
                </p>
              </div>
            </div>
            <p className="text-sm text-[#D1D8D3] leading-relaxed pt-1">
              Dự án khởi nghiệp của học sinh Trường THCS Tràng Xá – Phân hiệu Đông Bo.
              Nâng tầm giá trị nông sản bản địa (lạc đỏ Tràng Xá, vừng, đỗ xanh, đỗ đen, hạt sen)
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
                  className="hover:text-[#D4A853] transition-colors cursor-pointer text-left"
                >
                  Trang dành cho giám khảo
                </button>
              </li>
            </ul>
          </div>

          {/* Cột 3: Kết nối (chiếm 4 phần) */}
          <div className="md:col-span-4 space-y-3.5">
            <h4 className="text-base font-bold text-white">Kết nối</h4>
            <ul className="space-y-2.5 text-sm text-[#E5E9E6]">
              <li>
                <a
                  href="mailto:hatlanhtrangxa@gmail.com"
                  className="hover:text-[#D4A853] transition-colors"
                >
                  hatlanhtrangxa@gmail.com
                </a>
              </li>
              <li>
                <a
                  href={`tel:${CONTACT_PHONE}`}
                  className="font-extrabold text-white text-base hover:text-[#D4A853] transition-colors"
                >
                  {CONTACT_PHONE}
                </a>
              </li>
              <li>Xã Tràng Xá, tỉnh Thái Nguyên</li>
              <li className="text-[#8F9E94] pt-0.5">
                Trường THCS Tràng Xá – Phân hiệu Đông Bo
              </li>
            </ul>
          </div>
        </div>

        {/* Đường kẻ phân cách & Dòng bản quyền dưới cùng */}
        <div className="border-t border-[#2A4031] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9AA89F]">
          <p>© 2026 Hạt Lành Tràng Xá – Gieo Giá Trị Vàng.</p>
          <VisitorCounter />
          <p className="tracking-wide text-[#B4C2B9]">
            Local × Modern × Natural × Technology × Storytelling
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
