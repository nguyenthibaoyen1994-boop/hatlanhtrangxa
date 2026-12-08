import {
  ArrowUpRight,
  BookOpen,
  Leaf,
  MapPin,
  QrCode,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { StorefrontNav } from '../../types';

interface OneTouchStoriesBannerProps {
  onSelectSection: (section: StorefrontNav) => void;
}

const STORY_DOORS: {
  id: StorefrontNav;
  badge: string;
  title: string;
  subtitle: string;
  icon: typeof ShoppingBag;
}[] = [
  {
    id: 'products',
    badge: 'SẢN PHẨM 500G',
    title: 'Muối vừng, kẹo lạc & ngũ cốc',
    subtitle: 'Hương vị rang xay thủ công quy cách 500g từ hạt sạch Tràng Xá',
    icon: ShoppingBag,
  },
  {
    id: 'makers',
    badge: 'NGƯỜI GIEO HẠT',
    title: 'Sản phẩm nối với con người',
    subtitle: 'Nhóm dự án, giáo viên hướng dẫn, chuyên gia & người làm nguyên liệu',
    icon: Users,
  },
  {
    id: 'map',
    badge: 'VÙNG NGUYÊN LIỆU',
    title: 'Đất & người Tràng Xá',
    subtitle: 'Lạc đỏ, vừng vàng, đỗ quê từ vùng đất Thái Nguyên',
    icon: MapPin,
  },
  {
    id: 'story',
    badge: 'SỰ TÍCH CÁC HẠT',
    title: 'Câu chuyện sau mỗi hạt',
    subtitle: 'Sự tích, truyền kể dân gian và tâm huyết giữ nghề',
    icon: BookOpen,
  },
  {
    id: 'passport',
    badge: 'TRUY XUẤT QR',
    title: 'Hộ chiếu số từng mẻ',
    subtitle: 'Minh bạch mã mẻ, ngày rang và nguồn gốc nguyên liệu',
    icon: QrCode,
  },
  {
    id: 'pitch',
    badge: 'GIÁ TRỊ XANH',
    title: 'Khởi nghiệp bền vững',
    subtitle: '3 không, bao bì gọn nhẹ và lan tỏa giá trị địa phương',
    icon: Leaf,
  },
];

export function OneTouchStoriesBanner({
  onSelectSection,
}: OneTouchStoriesBannerProps) {
  return (
    <section
      aria-labelledby="one-touch-stories-heading"
      className="rounded-3xl bg-[#F0FDF4] border border-emerald-300/80 p-6 sm:p-10 space-y-8"
    >
      {/* Editorial Section Heading */}
      <div className="space-y-2.5 max-w-4xl">
        <p className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] uppercase text-[#16A34A]">
          MỘT CHẠM · NHIỀU CÂU CHUYỆN
        </p>

        <h2
          id="one-touch-stories-heading"
          className="font-display text-3xl sm:text-5xl font-bold text-[#14532D] tracking-tight leading-[1.12]"
          style={{ textWrap: 'balance' }}
        >
          Mở một ô cửa, gặp một câu chuyện.
        </h2>

        <p className="text-sm sm:text-lg text-[#15803D] leading-relaxed">
          Khám phá sản phẩm, vùng nguyên liệu, con người, truy xuất và những giá trị xanh trong một hệ sinh thái số duy nhất.
        </p>
      </div>

      {/* Interactive Story Doors Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {STORY_DOORS.map((door) => {
          const Icon = door.icon;
          return (
            <button
              key={door.id}
              type="button"
              onClick={() => onSelectSection(door.id)}
              className="group text-left bg-white/95 hover:bg-white rounded-2xl p-5 border border-emerald-300/80 hover:border-[#16A34A] transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="font-mono text-[10px] font-bold tracking-[0.14em] uppercase text-[#16A34A]">
                  {door.badge}
                </span>
              </div>

              <div>
                <h3 className="font-bold text-base text-[#14532D] flex items-center justify-between gap-2">
                  <span>{door.title}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#16A34A] opacity-80 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </h3>
                <p className="text-xs sm:text-sm text-[#1E2E20]/80 mt-1 leading-relaxed">
                  {door.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default OneTouchStoriesBanner;
