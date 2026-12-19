import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  JourneyStepItem,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';

const STORAGE_KEY_JOURNEY = 'hltx_startup_journey_v1';

export const INITIAL_JOURNEY_STEPS: JourneyStepItem[] = [
  {
    step: 1,
    title: 'Ý tưởng',
    description:
      'Xác định giá trị nông sản bản địa Tràng Xá (lạc đỏ, vừng, các loại đỗ) có thể phát triển thành sản phẩm.',
  },
  {
    step: 2,
    title: 'Khảo sát vấn đề',
    description:
      'Tìm hiểu khó khăn trong kể câu chuyện, truy xuất nguồn gốc và nâng cao giá trị nông sản địa phương.',
  },
  {
    step: 3,
    title: 'Khảo sát khách hàng',
    description:
      'Tìm hiểu nhu cầu tiêu dùng sản phẩm sạch, dinh dưỡng và hành vi mua sắm thực tế.',
  },
  {
    step: 4,
    title: 'Nghiên cứu nguyên liệu',
    description:
      'Tập trung vào đặc sản lạc đỏ Tràng Xá kết hợp vừng, hạt sen, đỗ xanh, đỗ đen giàu dinh dưỡng.',
  },
  {
    step: 5,
    title: 'Thử nghiệm',
    description:
      'Chế biến thử các dòng sản phẩm (muối vừng, kẹo lạc, ngũ cốc, sữa hạt), ghi chép phản hồi và cải tiến công thức.',
  },
  {
    step: 6,
    title: 'Xây dựng thương hiệu',
    description:
      'Phát triển định vị Local × Modern × Natural × Technology × Storytelling cho Hạt Lành Tràng Xá.',
  },
  {
    step: 7,
    title: 'Chuyển đổi số',
    description:
      'Xây dựng Hạt Passport, Hạt Map, Hạt Story và hệ thống truy xuất nguồn gốc QR số.',
  },
  {
    step: 8,
    title: 'Thử nghiệm thị trường',
    description:
      'Đưa sản phẩm tiếp cận người tiêu dùng, đo lường phản ứng thị trường và tối ưu hóa quy trình.',
  },
];

interface StartupJourneySectionProps {
  isAuthenticated?: boolean;
  showToast?: (msg: string) => void;
}

interface StepFormState {
  isOpen: boolean;
  mode: 'add' | 'edit';
  stepIndex: number | null;
  title: string;
  description: string;
}

export function StartupJourneySection({
  isAuthenticated = false,
  showToast = () => {},
}: StartupJourneySectionProps) {
  const [steps, setSteps] = useState<JourneyStepItem[]>(() => {
    const cached = getCachedSiteContent().startupJourney;
    if (Array.isArray(cached) && cached.length > 0) return cached;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_JOURNEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_JOURNEY_STEPS;
  });

  const [formState, setFormState] = useState<StepFormState>({
    isOpen: false,
    mode: 'add',
    stepIndex: null,
    title: '',
    description: '',
  });

  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);
  const [activeStepDetail, setActiveStepDetail] = useState<JourneyStepItem | null>(null);

  useEffect(() => {
    const onSiteContentUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentData>).detail;
      if (detail && Array.isArray(detail.startupJourney) && detail.startupJourney.length > 0) {
        setSteps(detail.startupJourney);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_JOURNEY, JSON.stringify(steps));
    } catch {
      // ignore quota errors
    }
  }, [steps]);

  const persistSteps = async (next: JourneyStepItem[]) => {
    const renumbered = next.map((item, idx) => ({ ...item, step: idx + 1 }));
    setSteps(renumbered);
    const res = await upsertSiteContentPatch({ startupJourney: renumbered });
    if (res.ok) {
      showToast(CLOUD_SAVED_TOAST);
    } else {
      showToast('Đã lưu cục bộ — chưa đồng bộ được lên đám mây.');
    }
  };

  const openAddModal = () => {
    if (!isAuthenticated) return;
    setFormState({
      isOpen: true,
      mode: 'add',
      stepIndex: null,
      title: '',
      description: '',
    });
  };

  const openEditModal = (index: number) => {
    if (!isAuthenticated) return;
    const target = steps[index];
    if (!target) return;
    setFormState({
      isOpen: true,
      mode: 'edit',
      stepIndex: index,
      title: target.title,
      description: target.description,
    });
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    const cleanTitle = formState.title.trim();
    const cleanDesc = formState.description.trim();
    if (!cleanTitle) return;

    const next =
      formState.mode === 'add' || formState.stepIndex === null
        ? [...steps, { step: steps.length + 1, title: cleanTitle, description: cleanDesc }]
        : steps.map((item, idx) =>
            idx === formState.stepIndex
              ? { ...item, title: cleanTitle, description: cleanDesc }
              : item
          );

    setFormState((prev) => ({ ...prev, isOpen: false }));
    await persistSteps(next);
  };

  const handleConfirmDelete = async () => {
    if (!isAuthenticated || pendingDeleteIndex === null) return;
    const next = steps.filter((_, idx) => idx !== pendingDeleteIndex);
    setPendingDeleteIndex(null);
    await persistSteps(next);
  };

  return (
    <section
      id="hanh-trinh-khoi-nghiep"
      aria-labelledby="startup-journey-heading"
      className="w-full rounded-3xl bg-[#FAF8F2]/90 backdrop-blur-sm border border-[#EAE5D9] py-10 px-5 sm:py-12 sm:px-8 shadow-2xs scroll-mt-24"
    >
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            {/* Tiêu đề phụ */}
            <p className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#1E5631] mb-2">
              HÀNH TRÌNH KHỞI NGHIỆP ({steps.length} BƯỚC)
            </p>

            {/* Tiêu đề chính */}
            <h2
              id="startup-journey-heading"
              className="font-display text-2xl sm:text-4xl font-extrabold text-[#1A3321] leading-snug"
            >
              Ý tưởng <span className="text-[#D4A853] mx-1">→</span> thử nghiệm{' '}
              <span className="text-[#D4A853] mx-1">→</span> cải tiến{' '}
              <span className="text-[#D4A853] mx-1">→</span> phát triển.
            </h2>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E5631] hover:bg-[#164024] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm bước mới</span>
            </button>
          )}
        </div>

        {/* Hành trình khởi nghiệp 8 bước - Thanh trượt ngang trên Mobile & Tablet */}
        <div className="lg:hidden py-1 -mx-5 sm:-mx-8">
          <div className="flex items-center justify-between px-4 sm:px-6 mb-2">
            <h3 className="text-base font-bold text-emerald-900">
              Hành trình {steps.length} bước
            </h3>
            <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
              Vuốt sang ngang ({steps.length}) →
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto px-4 sm:px-6 pb-3.5 snap-x snap-mandatory [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-emerald-100 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-500/70">
            {steps.map((item, idx) => (
              <div
                key={`mobile-${item.step}-${item.title}`}
                className="snap-center shrink-0 w-[265px] sm:w-[290px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div className="p-3.5">
                  <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1.5">
                    Bước {item.step || idx + 1}
                  </span>
                  <h4 className="font-bold text-gray-800 text-sm line-clamp-2">
                    {item.title}
                  </h4>
                  <p className="text-xs text-gray-600 mt-1.5 line-clamp-3 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="px-3.5 pb-3 pt-0 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveStepDetail(item)}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    Đọc chi tiết →
                  </button>
                  {isAuthenticated && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(idx)}
                        className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteIndex(idx)}
                        className="rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Danh sách các bước (Desktop) */}
        <ol className="hidden lg:block space-y-4">
          {steps.map((item, idx) => (
            <li key={`${item.step}-${item.title}`} className="flex items-start gap-4">
              {/* Ô số thứ tự bo góc màu vàng đất */}
              <div className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#D4A853] text-[#1A3321] font-mono tabular-nums font-extrabold text-base sm:text-lg flex items-center justify-center shadow-sm mt-1">
                {item.step}
              </div>

              {/* Thẻ nội dung nền trắng viền mảnh */}
              <div className="flex-1 bg-white border border-[#EAE5D9] rounded-2xl px-5 py-4 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:border-[#D4A853] transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#1A3321]">
                    {item.title}
                  </h3>
                  {isAuthenticated && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(idx)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteIndex(idx)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  )}
                </div>
                {item.description && (
                  <p className="text-sm sm:text-base text-[#4A5550] mt-1 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Modal Thêm / Sửa Bước Hành Trình (Chỉ Admin) */}
      {isAuthenticated && formState.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setFormState((prev) => ({ ...prev, isOpen: false }))}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#EAE5D9] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-display text-lg font-bold text-[#1A3321]">
                {formState.mode === 'add'
                  ? 'Thêm bước hành trình khởi nghiệp'
                  : `Chỉnh sửa bước ${(formState.stepIndex ?? 0) + 1}`}
              </h3>
              <button
                type="button"
                onClick={() => setFormState((prev) => ({ ...prev, isOpen: false }))}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#1A3321] mb-1">
                  Tên bước *
                </label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="VD: Ý tưởng"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#1E5631] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1A3321] mb-1">
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={4}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Nhập mô tả cho bước khởi nghiệp..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#1E5631] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormState((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1E5631] hover:bg-[#164024] text-white text-xs font-bold cursor-pointer"
                >
                  Lưu lên đám mây
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác Nhận Xóa */}
      {isAuthenticated && pendingDeleteIndex !== null && steps[pendingDeleteIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDeleteIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-stone-200 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-extrabold text-base text-[#1A3321]">
                Xác nhận xóa bước khởi nghiệp
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa bước{' '}
                <strong className="text-[#1A3321]">
                  &ldquo;{steps[pendingDeleteIndex].title}&rdquo;
                </strong>
                ?
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteIndex(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Xóa bước
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Đọc Chi Tiết Bước Hành Trình */}
      {activeStepDetail && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveStepDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-emerald-200 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-emerald-100 pb-3">
              <div>
                <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1">
                  Bước {activeStepDetail.step} · Hạt Story – Hành trình gieo hạt
                </span>
                <h3 className="font-display text-lg font-bold text-[#1A3321]">
                  {activeStepDetail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStepDetail(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#4A5550] leading-relaxed">
              {activeStepDetail.description}
            </p>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setActiveStepDetail(null)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default StartupJourneySection;
