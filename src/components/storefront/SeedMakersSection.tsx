import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Camera,
  CheckCircle2,
  Edit3,
  Lock,
  Plus,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';

const MAKERS_STORAGE_KEY = 'hltx_seed_makers_cards_v3';

export interface SeedMakerCardItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  summary: string;
  strengths: string[];
  tasks: string[];
  photoUrl: string;
}

const INITIAL_MAKERS: SeedMakerCardItem[] = [
  {
    id: 'maker-1',
    badge: 'Nhóm dự án',
    title: 'Nhóm dự án Hạt Lành',
    subtitle: '5 thành viên chủ lực',
    summary:
      'Nghiên cứu sản phẩm, khảo sát, nội dung, công nghệ và vận hành dự án.',
    strengths: [
      'Năng động, sáng tạo, làm việc nhóm gắn kết',
      'Thành thạo ứng dụng công nghệ số và thiết kế truyền thông',
    ],
    tasks: [
      'Khảo sát nhu cầu muối vừng ngũ cốc 500g, kẹo lạc và bột ngũ cốc',
      'Thiết kế bao bì, câu chuyện hạt và hệ thống truy xuất QR',
      'Vận hành gian hàng và theo dõi đơn hàng thực tế',
    ],
    photoUrl: '',
  },
  {
    id: 'maker-2',
    badge: 'Giáo viên',
    title: 'Giáo viên hướng dẫn',
    subtitle: 'Người đồng hành',
    summary: 'Hướng dẫn phương pháp, phản biện và kết nối nguồn lực.',
    strengths: [
      'Giàu kinh nghiệm hướng dẫn nghiên cứu khoa học và khởi nghiệp',
      'Tận tâm đồng hành, kết nối nguồn lực hỗ trợ học sinh',
    ],
    tasks: [
      'Định hướng phương pháp nghiên cứu và chuẩn hóa hồ sơ dự án',
      'Hướng dẫn tích hợp STEM, công nghệ web và quản lý tài chính',
      'Đồng hành phản biện và rèn kỹ năng thuyết trình',
    ],
    photoUrl: '',
  },
  {
    id: 'maker-3',
    badge: 'Chuyên gia',
    title: 'Chuyên gia cố vấn',
    subtitle: 'Chuyên môn & phản biện',
    summary:
      'Bổ sung góc nhìn chuyên môn, thị trường và khả năng phát triển thực tế.',
    strengths: [
      'Am hiểu thị trường nông sản và tiêu chuẩn an toàn thực phẩm',
      'Tư duy thực tế, phản biện sắc bén',
    ],
    tasks: [
      'Tư vấn quy trình chế biến, bảo quản và an toàn thực phẩm',
      'Đóng góp góc nhìn thị trường, định giá và phát triển bền vững',
    ],
    photoUrl: '',
  },
  {
    id: 'maker-4',
    badge: 'Vùng nguyên liệu',
    title: 'Người làm ra nguyên liệu',
    subtitle: 'Người gieo hạt',
    summary:
      'Cung cấp tri thức bản địa, vùng nguyên liệu và câu chuyện thực tế.',
    strengths: [
      'Kinh nghiệm canh tác nông sản sạch lâu năm tại Tràng Xá',
      'Tỉ mỉ trong khâu chọn hạt, phơi nắng và rang thủ công',
    ],
    tasks: [
      'Canh tác lạc đỏ, vừng vàng, đỗ quê sạch tại xã Tràng Xá, tỉnh Thái Nguyên',
      'Chia sẻ tri thức bản địa và minh bạch nguồn gốc từng mẻ hạt',
    ],
    photoUrl: '',
  },
];

interface MakerFormState {
  isNew: boolean;
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  summary: string;
  strengthsText: string;
  tasksText: string;
  photoUrl: string;
}

interface SeedMakersCardsProps {
  isAuthenticated: boolean;
  showToast?: (msg: string) => void;
}

// Tự động nén nhẹ ảnh tải từ điện thoại/máy tính để lưu mượt trong localStorage
const compressImage = (
  file: File,
  maxWidth = 800,
  quality = 0.8
): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(e.target?.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(e.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export function SeedMakersCards({
  isAuthenticated,
  showToast = () => {},
}: SeedMakersCardsProps) {
  const [makers, setMakers] = useState<SeedMakerCardItem[]>(() => {
    try {
      const saved = localStorage.getItem(MAKERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return INITIAL_MAKERS;
    } catch {
      return INITIAL_MAKERS;
    }
  });

  const [formModal, setFormModal] = useState<MakerFormState | null>(null);
  const [detailModal, setDetailModal] = useState<SeedMakerCardItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SeedMakerCardItem | null>(
    null
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem(MAKERS_STORAGE_KEY, JSON.stringify(makers));
    } catch {
      showToast('Bộ nhớ trình duyệt gần đầy, hãy chọn ảnh dung lượng vừa phải.');
    }
  }, [makers, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFormModal(null);
        setDetailModal(null);
        setPendingDelete(null);
      }
    };
    if (formModal || detailModal || pendingDelete) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formModal, detailModal, pendingDelete]);

  const handleOpenAdd = () => {
    if (!isAuthenticated) {
      showToast('Chỉ tài khoản Admin mới có quyền thêm người gieo hạt!');
      return;
    }
    setFormModal({
      isNew: true,
      id: `maker-${Date.now()}`,
      badge: '',
      title: '',
      subtitle: '',
      summary: '',
      strengthsText: '',
      tasksText: '',
      photoUrl: '',
    });
  };

  const handleOpenEdit = (maker: SeedMakerCardItem) => {
    if (!isAuthenticated) return;
    setFormModal({
      isNew: false,
      id: maker.id,
      badge: maker.badge,
      title: maker.title,
      subtitle: maker.subtitle,
      summary: maker.summary,
      strengthsText: (maker.strengths || []).join('\n'),
      tasksText: (maker.tasks || []).join('\n'),
      photoUrl: maker.photoUrl || '',
    });
  };

  // Tải ảnh trực tiếp từ máy tính hoặc điện thoại trong Modal
  const handleModalPhotoUpload = async (file?: File) => {
    if (!isAuthenticated || !file) return;
    try {
      const compressed = await compressImage(file);
      setFormModal((prev) => (prev ? { ...prev, photoUrl: compressed } : prev));
    } catch {
      showToast('Không thể đọc file ảnh, vui lòng thử lại.');
    }
  };

  // Thay ảnh nhanh trực tiếp trên thẻ (chỉ Admin)
  const handleQuickPhotoUpload = async (makerId: string, file?: File) => {
    if (!isAuthenticated || !file) return;
    try {
      const compressed = await compressImage(file);
      setBrokenImages((prev) => ({ ...prev, [makerId]: false }));
      setMakers((prev) =>
        prev.map((m) => (m.id === makerId ? { ...m, photoUrl: compressed } : m))
      );
      showToast('Đã cập nhật ảnh từ thiết bị!');
    } catch {
      showToast('Không thể đọc file ảnh, vui lòng thử lại.');
    }
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated || !formModal) return;

    const strengths = formModal.strengthsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const tasks = formModal.tasksText
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean);

    const record: SeedMakerCardItem = {
      id: formModal.id,
      badge: formModal.badge.trim(),
      title: formModal.title.trim(),
      subtitle: formModal.subtitle.trim(),
      summary: formModal.summary.trim(),
      strengths,
      tasks,
      photoUrl: formModal.photoUrl.trim(),
    };

    setBrokenImages((prev) => ({ ...prev, [record.id]: false }));
    if (formModal.isNew) {
      setMakers((prev) => [...prev, record]);
      showToast(`Đã thêm "${record.title}"!`);
    } else {
      setMakers((prev) =>
        prev.map((item) => (item.id === record.id ? record : item))
      );
      if (detailModal?.id === record.id) {
        setDetailModal(record);
      }
      showToast(`Đã cập nhật "${record.title}"!`);
    }
    setFormModal(null);
  };

  const handleConfirmDelete = () => {
    if (!isAuthenticated || !pendingDelete) return;
    setMakers((prev) => prev.filter((item) => item.id !== pendingDelete.id));
    if (detailModal?.id === pendingDelete.id) setDetailModal(null);
    showToast(`Đã xóa hồ sơ "${pendingDelete.title}".`);
    setPendingDelete(null);
  };

  return (
    <section
      id="nhom-dong-hanh"
      aria-labelledby="seed-makers-cards-heading"
      className="bg-[#F8FAF5] rounded-3xl p-6 sm:p-8 border border-emerald-900/10 shadow-2xs space-y-6 scroll-mt-24"
    >
      {/* Tiêu đề & Nút Thêm (chỉ Admin thấy) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-black tracking-widest uppercase text-[#2E6B3E]">
            NHỮNG NGƯỜI GIEO HẠT
          </p>
          <h2
            id="seed-makers-cards-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[#163020] mt-1 leading-tight"
          >
            Sản phẩm được nối lại với con người.
          </h2>
        </div>

        {isAuthenticated && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 bg-[#2B5938] hover:bg-[#1F4229] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-2xl shadow-sm shrink-0 whitespace-nowrap transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm người gieo hạt</span>
          </button>
        )}
      </div>

      {/* Lưới thẻ thành viên */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {makers.map((maker) => {
          const hasValidPhoto =
            Boolean(maker.photoUrl?.trim()) && !brokenImages[maker.id];

          return (
            <article
              key={maker.id}
              className="relative bg-white rounded-3xl border border-stone-200/80 p-5 shadow-xs hover:shadow-md hover:border-emerald-400 transition-all flex flex-col justify-between gap-4"
            >
              {/* Nút Sửa / Xóa góc trên phải (chỉ Admin) */}
              {isAuthenticated && (
                <div className="absolute top-4 right-4 flex items-center gap-1 z-10">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(maker)}
                    title="Sửa thông tin"
                    aria-label={`Sửa thông tin ${maker.title}`}
                    className="p-1.5 rounded-lg bg-[#EEF5EE] hover:bg-[#DCE8DC] text-[#2B5938] transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(maker)}
                    title="Xóa"
                    aria-label={`Xóa hồ sơ ${maker.title}`}
                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="space-y-3">
                {/* Ảnh đại diện + nút tải ảnh nhanh cho Admin */}
                <div className="flex items-center gap-3 pr-14">
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-[#EEF5EE] border border-emerald-900/10 flex items-center justify-center shrink-0">
                    {hasValidPhoto ? (
                      <img
                        src={maker.photoUrl}
                        alt={maker.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [maker.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Users className="w-7 h-7 text-[#2B5938]" />
                    )}

                    {isAuthenticated && (
                      <label
                        title="Tải ảnh từ máy tính / điện thoại"
                        className="cursor-pointer absolute inset-0 bg-black/45 opacity-0 hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                      >
                        <Camera className="w-4 h-4" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleQuickPhotoUpload(maker.id, file);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2B5938] leading-snug">
                    {maker.badge}
                  </p>
                </div>

                {/* Tên & Vai trò */}
                <div className="space-y-0.5">
                  <h3 className="font-display font-extrabold text-lg text-[#163020] leading-snug">
                    {maker.title}
                  </h3>
                  {maker.subtitle && (
                    <p className="text-xs font-bold text-[#7C5A3B]">
                      {maker.subtitle}
                    </p>
                  )}
                </div>

                {/* Mô tả ngắn */}
                {maker.summary && (
                  <p className="text-xs sm:text-sm text-[#4A5B4E] leading-relaxed">
                    {maker.summary}
                  </p>
                )}

                {/* Một số ưu điểm nổi bật */}
                {maker.strengths?.length > 0 && (
                  <div className="bg-[#FFFDF5] border border-amber-200/70 rounded-2xl p-3 space-y-1">
                    <p className="text-[11px] font-extrabold uppercase text-amber-800 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
                      <span>Ưu điểm nổi bật</span>
                    </p>
                    <ul className="space-y-1 text-xs text-[#374739]">
                      {maker.strengths.slice(0, 2).map((st, i) => (
                        <li key={i} className="leading-snug">
                          • {st}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Công việc chính */}
                {maker.tasks?.length > 0 && (
                  <div className="bg-[#F4FAF4] border border-emerald-900/10 rounded-2xl p-3 space-y-1">
                    <p className="text-[11px] font-extrabold uppercase text-[#2B5938] flex items-center gap-1">
                      <Briefcase className="w-3 h-3 shrink-0" />
                      <span>Công việc chính</span>
                    </p>
                    <ul className="space-y-1 text-xs text-[#374739]">
                      {maker.tasks.slice(0, 2).map((tk, i) => (
                        <li key={i} className="leading-snug">
                          • {tk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDetailModal(maker)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#163020] hover:text-[#2B5938] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Xem chi tiết</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {isAuthenticated && (
                  <label className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold text-[#2B5938] hover:underline whitespace-nowrap">
                    <Camera className="w-3 h-3" />
                    <span>Đổi ảnh</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleQuickPhotoUpload(maker.id, file);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* MODAL THÊM / SỬA THÔNG TIN, ƯU ĐIỂM, CÔNG VIỆC & TẢI ẢNH (CHỈ ADMIN) */}
      {isAuthenticated && formModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="maker-form-modal-title"
          onClick={() => setFormModal(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-3.5 text-sm my-auto border border-emerald-200"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3
                id="maker-form-modal-title"
                className="font-extrabold text-base text-[#163020] flex items-center gap-2"
              >
                <Lock className="w-4 h-4 text-[#2B5938]" />
                <span>
                  {formModal.isNew
                    ? 'Thêm Người Gieo Hạt Mới'
                    : 'Chỉnh Sửa Hồ Sơ Người Gieo Hạt'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setFormModal(null)}
                aria-label="Đóng cửa sổ"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* TẢI ẢNH TỪ MÁY TÍNH / ĐIỆN THOẠI */}
            <div className="flex items-center gap-4 bg-[#F8FAF5] p-3 rounded-2xl border border-emerald-900/10">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white border border-stone-200 flex items-center justify-center shrink-0">
                {formModal.photoUrl ? (
                  <img
                    src={formModal.photoUrl}
                    alt="Xem trước"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Users className="w-6 h-6 text-stone-400" />
                )}
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2B5938] hover:bg-[#1F4229] text-white text-xs font-bold transition-colors whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải ảnh từ máy tính / điện thoại</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleModalPhotoUpload(file);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                  {formModal.photoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormModal({ ...formModal, photoUrl: '' })
                      }
                      className="text-[11px] font-bold text-rose-700 hover:underline px-2 py-1 cursor-pointer"
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-stone-500">
                  Hỗ trợ ảnh JPG, PNG từ thư viện điện thoại hoặc máy tính.
                </p>
              </div>
            </div>

            {/* THÔNG TIN CƠ BẢN */}
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Nhãn nhóm *
                </label>
                <input
                  required
                  placeholder="VD: Nhóm dự án / Giáo viên"
                  value={formModal.badge}
                  onChange={(e) =>
                    setFormModal({ ...formModal, badge: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#2B5938]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Vai trò / Lớp / Đơn vị *
                </label>
                <input
                  required
                  placeholder="VD: Lớp 9A4 / 5 thành viên"
                  value={formModal.subtitle}
                  onChange={(e) =>
                    setFormModal({ ...formModal, subtitle: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#2B5938]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Họ tên hoặc Tên nhóm *
              </label>
              <input
                required
                placeholder="VD: Nguyễn Minh Anh"
                value={formModal.title}
                onChange={(e) =>
                  setFormModal({ ...formModal, title: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-stone-200 font-semibold focus:outline-none focus:border-[#2B5938]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Giới thiệu ngắn
              </label>
              <input
                placeholder="VD: Phụ trách thiết kế bao bì và truyền thông sản phẩm..."
                value={formModal.summary}
                onChange={(e) =>
                  setFormModal({ ...formModal, summary: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#2B5938]"
              />
            </div>

            {/* MỘT SỐ ƯU ĐIỂM */}
            <div>
              <label className="block text-xs font-bold text-amber-800 mb-1">
                Một số ưu điểm nổi bật (mỗi dòng 1 ưu điểm) *
              </label>
              <textarea
                required
                rows={3}
                placeholder={
                  'VD:\nCẩn thận, trách nhiệm cao\nGiao tiếp tốt, sáng tạo nội dung nhanh'
                }
                value={formModal.strengthsText}
                onChange={(e) =>
                  setFormModal({ ...formModal, strengthsText: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-amber-300/80 bg-[#FFFDF5] text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* CÔNG VIỆC ĐẢM NHIỆM */}
            <div>
              <label className="block text-xs font-bold text-[#2B5938] mb-1">
                Công việc đảm nhiệm (mỗi dòng 1 công việc) *
              </label>
              <textarea
                required
                rows={3}
                placeholder={
                  'VD:\nKhảo sát khách hàng và ghi nhận phản hồi\nQuay dựng video giới thiệu Hạt Lành Tràng Xá'
                }
                value={formModal.tasksText}
                onChange={(e) =>
                  setFormModal({ ...formModal, tasksText: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-emerald-300/80 bg-[#F4FAF4] text-xs focus:outline-none focus:border-[#2B5938]"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#2B5938] hover:bg-[#1F4229] text-white font-bold py-3 rounded-xl text-sm transition-colors cursor-pointer"
            >
              {formModal.isNew ? 'Lưu Hồ Sơ Mới' : 'Lưu Thay Đổi'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT ĐẦY ĐỦ */}
      {detailModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="maker-detail-modal-title"
          onClick={() => setDetailModal(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-auto border border-emerald-200"
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#EEF5EE] flex items-center justify-center shrink-0">
                  {detailModal.photoUrl?.trim() &&
                  !brokenImages[detailModal.id] ? (
                    <img
                      src={detailModal.photoUrl}
                      alt={detailModal.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [detailModal.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Users className="w-6 h-6 text-[#2B5938]" />
                  )}
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[#2B5938] uppercase">
                    {detailModal.badge}
                  </span>
                  <h3
                    id="maker-detail-modal-title"
                    className="font-display font-extrabold text-lg text-[#163020]"
                  >
                    {detailModal.title}
                  </h3>
                  <p className="text-xs font-bold text-[#7C5A3B]">
                    {detailModal.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                aria-label="Đóng cửa sổ chi tiết"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailModal.summary && (
              <p className="text-sm text-[#4A5B4E] leading-relaxed">
                {detailModal.summary}
              </p>
            )}

            {detailModal.strengths?.length > 0 && (
              <div className="bg-[#FFFDF5] border border-amber-200/70 p-4 rounded-2xl space-y-2">
                <p className="text-xs font-extrabold uppercase text-amber-800 flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
                  <span>Ưu điểm nổi bật</span>
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#1E2E20]">
                  {detailModal.strengths.map((st, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{st}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detailModal.tasks?.length > 0 && (
              <div className="bg-[#F4FAF4] border border-emerald-900/10 p-4 rounded-2xl space-y-2">
                <p className="text-xs font-extrabold uppercase text-[#2B5938] flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 shrink-0" />
                  <span>Công việc đảm nhiệm</span>
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#1E2E20]">
                  {detailModal.tasks.map((task, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2B5938] shrink-0 mt-0.5" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    const target = detailModal;
                    setDetailModal(null);
                    handleOpenEdit(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-300 text-[#14532D] hover:bg-[#F0FDF4] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="flex-1 sm:flex-none px-6 bg-[#2B5938] hover:bg-[#1F4229] text-white font-bold py-2.5 rounded-xl text-sm transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA HỒ SƠ (THAY THẾ WINDOW.CONFIRM) */}
      {isAuthenticated && pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-stone-200 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-extrabold text-base text-[#163020]">
                Xác nhận xóa hồ sơ
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa hồ sơ{' '}
                <strong className="text-[#163020]">
                  &ldquo;{pendingDelete.title}&rdquo;
                </strong>
                ?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Xóa hồ sơ
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export { SeedMakersCards as SeedMakersSection };
export default SeedMakersCards;
