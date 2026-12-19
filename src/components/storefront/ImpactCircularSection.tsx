import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';

const STORAGE_KEY_CIRCULAR = 'hatlanh_circular_items_v1';
const STORAGE_KEY_IMPACT = 'hatlanh_impact_items_v1';

export interface CircularImpactItem {
  id: string;
  title: string;
  description: string;
}

const DEFAULT_CIRCULAR_ITEMS: CircularImpactItem[] = [
  {
    id: 'cir-1',
    title: 'Thu hồi',
    description:
      'Khuyến khích khách hàng đưa chai thủy tinh và bao bì quay lại hệ thống khi dự án triển khai thực tế.',
  },
  {
    id: 'cir-2',
    title: 'Tái sử dụng',
    description:
      'Ưu tiên giảm lãng phí, vệ sinh tiệt trùng đạt chuẩn và kéo dài vòng đời bao bì phù hợp.',
  },
  {
    id: 'cir-3',
    title: 'Tận dụng phụ phẩm',
    description:
      'Tận dụng vỏ lạc, bã đậu và phụ phẩm rang xay làm phân bón hữu cơ hoặc thức ăn chăn nuôi tại địa phương.',
  },
];

const DEFAULT_IMPACT_ITEMS: CircularImpactItem[] = [
  {
    id: 'imp-1',
    title: 'Kinh tế',
    description: 'Nâng giá trị nguyên liệu nông sản bản địa xã Tràng Xá.',
  },
  {
    id: 'imp-2',
    title: 'Xã hội',
    description:
      'Kết nối người trẻ với hộ nông dân sản xuất, trích quỹ hỗ trợ học sinh khó khăn.',
  },
  {
    id: 'imp-3',
    title: 'Văn hóa',
    description:
      'Kể câu chuyện nông sản sạch và nét đẹp quê hương Tràng Xá – Thái Nguyên.',
  },
  {
    id: 'imp-4',
    title: 'Môi trường',
    description:
      'Thu hồi, tái sử dụng chai lọ bao bì, giảm rác thải nhựa và lãng phí.',
  },
  {
    id: 'imp-5',
    title: 'Giáo dục',
    description:
      'Học sinh học khởi nghiệp, công nghệ số, nghiên cứu thị trường và kỹ năng quản lý dự án.',
  },
];

type SectionType = 'circular' | 'impact';

interface ModalConfigState {
  isOpen: boolean;
  section: SectionType;
  mode: 'add' | 'edit';
  itemId: string | null;
  title: string;
  description: string;
}

interface PendingDeleteState {
  section: SectionType;
  item: CircularImpactItem;
}

interface ImpactCircularSectionProps {
  isAdminProp?: boolean;
  showToast?: (msg: string) => void;
}

export function ImpactCircularSection({
  isAdminProp,
  showToast = () => {},
}: ImpactCircularSectionProps) {
  const isAdmin = Boolean(isAdminProp);

  const [circularItems, setCircularItems] = useState<CircularImpactItem[]>(
    () => {
      const cached = getCachedSiteContent().circularItems;
      if (Array.isArray(cached) && cached.length > 0) {
        return cached as CircularImpactItem[];
      }
      try {
        const saved = localStorage.getItem(STORAGE_KEY_CIRCULAR);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
        return DEFAULT_CIRCULAR_ITEMS;
      } catch {
        return DEFAULT_CIRCULAR_ITEMS;
      }
    }
  );

  const [impactItems, setImpactItems] = useState<CircularImpactItem[]>(() => {
    const cached = getCachedSiteContent().impactItems;
    if (Array.isArray(cached) && cached.length > 0) {
      return cached as CircularImpactItem[];
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY_IMPACT);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return DEFAULT_IMPACT_ITEMS;
    } catch {
      return DEFAULT_IMPACT_ITEMS;
    }
  });

  useEffect(() => {
    const onSiteContentUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentData>).detail;
      if (detail && Array.isArray(detail.circularItems)) {
        setCircularItems(detail.circularItems as CircularImpactItem[]);
      }
      if (detail && Array.isArray(detail.impactItems)) {
        setImpactItems(detail.impactItems as CircularImpactItem[]);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CIRCULAR, JSON.stringify(circularItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [circularItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_IMPACT, JSON.stringify(impactItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [impactItems]);

  const [modalConfig, setModalConfig] = useState<ModalConfigState>({
    isOpen: false,
    section: 'circular',
    mode: 'add',
    itemId: null,
    title: '',
    description: '',
  });

  const [pendingDelete, setPendingDelete] = useState<PendingDeleteState | null>(
    null
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        setPendingDelete(null);
      }
    };
    if (modalConfig.isOpen || pendingDelete) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalConfig.isOpen, pendingDelete]);

  const openAddModal = (section: SectionType) => {
    if (!isAdmin) return;
    setModalConfig({
      isOpen: true,
      section,
      mode: 'add',
      itemId: null,
      title: '',
      description: '',
    });
  };

  const openEditModal = (section: SectionType, item: CircularImpactItem) => {
    if (!isAdmin) return;
    setModalConfig({
      isOpen: true,
      section,
      mode: 'edit',
      itemId: item.id,
      title: item.title,
      description: item.description,
    });
  };

  const closeModal = () => {
    setModalConfig((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSaveItem = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin) return;

    const trimmedTitle = modalConfig.title.trim();
    const trimmedDesc = modalConfig.description.trim();
    if (!trimmedTitle || !trimmedDesc) return;

    if (modalConfig.section === 'circular') {
      const next =
        modalConfig.mode === 'add'
          ? [
              ...circularItems,
              {
                id: `cir-${Date.now()}`,
                title: trimmedTitle,
                description: trimmedDesc,
              },
            ]
          : circularItems.map((item) =>
              item.id === modalConfig.itemId
                ? { ...item, title: trimmedTitle, description: trimmedDesc }
                : item
            );
      setCircularItems(next);
      closeModal();
      upsertSiteContentPatch({ circularItems: next }).then((res) => {
        showToast(res.ok ? CLOUD_SAVED_TOAST : `Đã lưu thẻ "${trimmedTitle}".`);
      });
    } else {
      const next =
        modalConfig.mode === 'add'
          ? [
              ...impactItems,
              {
                id: `imp-${Date.now()}`,
                title: trimmedTitle,
                description: trimmedDesc,
              },
            ]
          : impactItems.map((item) =>
              item.id === modalConfig.itemId
                ? { ...item, title: trimmedTitle, description: trimmedDesc }
                : item
            );
      setImpactItems(next);
      closeModal();
      upsertSiteContentPatch({ impactItems: next }).then((res) => {
        showToast(res.ok ? CLOUD_SAVED_TOAST : `Đã lưu mục "${trimmedTitle}".`);
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!isAdmin || !pendingDelete) return;
    if (pendingDelete.section === 'circular') {
      const next = circularItems.filter((item) => item.id !== pendingDelete.item.id);
      setCircularItems(next);
      setPendingDelete(null);
      upsertSiteContentPatch({ circularItems: next }).then((res) => {
        showToast(res.ok ? CLOUD_SAVED_TOAST : 'Đã xóa mục.');
      });
    } else {
      const next = impactItems.filter((item) => item.id !== pendingDelete.item.id);
      setImpactItems(next);
      setPendingDelete(null);
      upsertSiteContentPatch({ impactItems: next }).then((res) => {
        showToast(res.ok ? CLOUD_SAVED_TOAST : 'Đã xóa mục.');
      });
    }
  };

  return (
    <div
      id="tuan-hoan-tac-dong"
      className="w-full rounded-3xl overflow-hidden border border-emerald-900/15 shadow-sm scroll-mt-24"
    >
      <div className="grid grid-cols-2 items-stretch">
        {/* CỘT 1: TRẢ 01 CHAI -> NHẬN 01 ĐIỂM HẠT LÀNH */}
        <section
          aria-label="Mô hình tuần hoàn bao bì và phụ phẩm Hạt Lành Tràng Xá"
          className="bg-[#23382B] p-3 sm:p-6 lg:p-7 flex flex-col"
        >
          <div className="mb-3 sm:mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="mb-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                TUẦN HOÀN BAO BÌ
              </p>
              <h2 className="font-sans lining-nums text-xs sm:text-base lg:text-lg font-extrabold text-white leading-snug">
                Trả 01 chai → Nhận 01 điểm Hạt Lành
              </h2>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => openAddModal('circular')}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-600 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm thẻ</span>
              </button>
            )}
          </div>

          <div className="space-y-2 sm:space-y-3 flex-1">
            {circularItems.map((item) => (
              <article
                key={item.id}
                className="group relative flex flex-col justify-between rounded-xl sm:rounded-2xl bg-[#E6E8E7] p-2.5 sm:p-4 text-[#1E2E24] shadow-2xs transition-shadow hover:shadow-md"
              >
                <div>
                  <h3 className="font-display mb-1 text-xs sm:text-base font-bold text-[#1B2B21] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs lg:text-sm leading-relaxed text-[#38493F]">
                    {item.description}
                  </p>
                </div>

                {isAdmin && (
                  <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-black/10 pt-2">
                    <button
                      type="button"
                      onClick={() => openEditModal('circular', item)}
                      className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-emerald-800 shadow-2xs hover:bg-emerald-50 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({ section: 'circular', item })
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* CỘT 2: TÁC ĐỘNG DỰ ÁN */}
        <section
          aria-labelledby="project-impact-heading"
          className="bg-[#F7F6F0] p-3 sm:p-6 lg:p-7 flex flex-col border-l border-emerald-900/10"
        >
          <div className="mb-3 sm:mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="mb-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#2E5A40]">
                TÁC ĐỘNG DỰ ÁN
              </p>
              <h2
                id="project-impact-heading"
                className="font-display text-xs sm:text-lg lg:text-2xl font-extrabold tracking-tight text-[#1A2E22] leading-snug"
              >
                Đo giá trị, không tự tạo thành tích.
              </h2>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => openAddModal('impact')}
                className="inline-flex items-center gap-1 rounded-lg bg-[#23382B] px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#19291F] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm mục</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-2.5 flex-1 content-start">
            {impactItems.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200/80 bg-white p-2.5 sm:p-3.5 shadow-2xs transition-colors hover:bg-emerald-50/35"
              >
                <div>
                  <h3 className="mb-0.5 sm:mb-1 text-xs sm:text-sm font-bold text-[#1E5636] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs leading-relaxed text-[#4A5550]">
                    {item.description}
                  </p>
                </div>

                {isAdmin && (
                  <div className="mt-2.5 flex items-center gap-1.5 border-t border-stone-100 pt-2">
                    <button
                      type="button"
                      onClick={() => openEditModal('impact', item)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({ section: 'impact', item })
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* MODAL THÊM / SỬA NỘI DUNG (CHỈ HIỂN THỊ KHI ADMIN THAO TÁC) */}
      {isAdmin && modalConfig.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="circular-impact-modal-title"
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-emerald-200"
          >
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <h3
                id="circular-impact-modal-title"
                className="text-lg font-bold text-[#1A2E22]"
              >
                {modalConfig.mode === 'add'
                  ? 'Thêm nội dung mới'
                  : 'Chỉnh sửa nội dung'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Đóng cửa sổ"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Tiêu đề mục
                </label>
                <input
                  type="text"
                  required
                  value={modalConfig.title}
                  onChange={(e) =>
                    setModalConfig((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  placeholder={
                    modalConfig.section === 'circular'
                      ? 'Ví dụ: Đổi vỏ nhận quà'
                      : 'Ví dụ: Cộng đồng'
                  }
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Nội dung mô tả chi tiết
                </label>
                <textarea
                  rows={4}
                  required
                  value={modalConfig.description}
                  onChange={(e) =>
                    setModalConfig((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Nhập nội dung mô tả hiển thị trên thẻ..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#23382B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#18271E] cursor-pointer"
                >
                  Lưu nội dung
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA NỘI DUNG (THAY THẾ WINDOW.CONFIRM) */}
      {isAdmin && pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-stone-200 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-extrabold text-base text-[#1A2E22]">
                Xác nhận xóa nội dung
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa mục{' '}
                <strong className="text-[#1A2E22]">
                  &ldquo;{pendingDelete.item.title}&rdquo;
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
                Xóa mục
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ImpactCircularSection;
