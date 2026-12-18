import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';
import { ProductCategory, SeedStory } from '../../types';
import { SeedStoryIllustration } from './SeedStoryIllustration';

const STORAGE_KEY_STORIES = 'hltx_seed_stories_v1';
const STORAGE_KEY_DISMISSED_STORIES = 'hltx_dismissed_seed_stories_v1';

export const MACADAMIA_SEED_STORY: SeedStory = {
  id: 'story-mac-ca',
  seedName: 'Hạt Mắc Ca Đồi Tràng Xá',
  tag: 'Nữ hoàng các loại hạt',
  title: 'Hạt mắc ca vỏ cứng ôm trọn nhân bơ ngọt lành',
  legendOrigin:
    'Được mệnh danh là "nữ hoàng của các loại hạt", cây mắc ca vươn tán xanh bền bỉ trên những triền đồi thoáng gió, chắt chiu nắng sương nhiều năm mới kết nên từng chùm quả tròn căng. Dưới lớp vỏ nâu cứng cáp như chiếc áo giáp tự nhiên là phần nhân trắng kem béo ngậy, biểu tượng cho thành quả ngọt lành dành cho sự kiên trì.',
  meaning:
    'Tại các vườn mắc ca sạch ở xóm Là Bo, xã Tràng Xá, tỉnh Thái Nguyên, quả mắc ca được thu hái khi chín già tự nhiên, phơi sấy cẩn thận rồi nứt vỏ vừa tầm. Nhân hạt giòn tan, thơm dịu vị bơ sữa tự nhiên — dùng ăn trực tiếp hay xay nấu sữa hạt mắc ca đều béo ngậy, giàu Omega và dưỡng chất tốt cho trí não, tim mạch mỗi ngày.',
  linkedCategory: 'sua-hat',
  linkedCategoryLabel: 'Sữa hạt',
};

export const SEED_STORIES: SeedStory[] = [
  {
    id: 'story-lac',
    seedName: 'Lạc Đỏ Quê Nhà',
    tag: 'Sự tích & Hồn cốt hạt đất',
    title: 'Câu chuyện củ lạc đỏ vùi mình trong đất ấm',
    legendOrigin:
      'Dân gian vẫn nhắc đến nét đặc biệt của cây lạc: sau khi hoa nở vàng tươi trên giàn lá xanh, cuống hoa lại khéo léo cúi gập xuống, chui sâu vào lòng đất tơi xốp để kết trái. Người xưa ví đức tính ấy như sự khiêm nhường, âm thầm vun đắp ngọt bùi cho đời.',
    meaning:
      'Trên triền đồi và bãi đất ven chân núi Tràng Xá, hạt lạc đỏ có lớp vỏ lụa tím hồng mỏng, nhân chắc và đậm vị. Khi rang chín tới rồi giã cùng vừng hoặc nấu kẹo mạch nha, hương lạc lan tỏa ấm áp như tình người vùng cao.',
    linkedCategory: 'muoi-vung',
    linkedCategoryLabel: 'Muối vừng',
  },
  {
    id: 'story-vung',
    seedName: 'Hạt Vừng (Mè Vàng & Mè Đen)',
    tag: 'Truyền thuyết hạt nhỏ sức lớn',
    title: 'Hạt vừng nhỏ bé và lời nhắc về sự chắt chiu',
    legendOrigin:
      'Trong kho tàng truyện kể dân gian, hạt vừng vốn nhỏ xíu, nằm gọn trong những quả nang mảnh mai nhưng lại chứa nguồn dầu thơm ngát. Người xưa dùng hình ảnh "hạt vừng" để nói về những điều tưởng nhỏ bé mà lại mở ra kho báu của sự kiên nhẫn và tỉ mỉ.',
    meaning:
      'Làm nên mẻ muối vừng ngon phải qua nhiều công đoạn: đãi sạch sạn cát, phơi nắng giòn rồi đảo đều tay trên lửa nhỏ cho hạt nổ lách tách, dậy mùi thơm thanh tao mà không bị cháy đắng.',
    linkedCategory: 'muoi-vung',
    linkedCategoryLabel: 'Muối vừng',
  },
  {
    id: 'story-do-den',
    seedName: 'Đỗ Đen Xanh Lòng',
    tag: 'Văn hóa ẩm thực & Sức khỏe',
    title: 'Hạt đỗ đen mang "lòng ngọc xanh" mát lành',
    legendOrigin:
      'Theo quan niệm dân gian, sắc đen bên ngoài tượng trưng cho sự vững chãi của đất mẹ, còn lõi xanh ngọc bích bên trong gợi lên sức sống tươi mát, thanh khiết. Từ bao đời, hạt đỗ đen xanh lòng hiện diện trong những thức quà giải nhiệt, bồi bổ cho gia đình.',
    meaning:
      'Khi rang chín, hạ thổ và phối trộn cùng các loại hạt ngũ cốc, đỗ đen xanh lòng tạo nên vị bùi sâu, thanh mát, góp phần làm phong phú thêm giá trị dinh dưỡng của từng thìa bột ngũ cốc.',
    linkedCategory: 'bot-ngu-coc',
    linkedCategoryLabel: 'Ngũ cốc',
  },
  {
    id: 'story-gao-nep',
    seedName: 'Gạo Lứt & Nếp Quê',
    tag: 'Hạt ngọc của đất trời',
    title: 'Hạt lúa nếp dẻo thơm và mạch nha ngọt lành',
    legendOrigin:
      'Hạt lúa từ ngàn đời là "hạt ngọc" nuôi lớn bao thế hệ. Khi hạt nếp cái hòa quyện cùng mầm lúa mạch lên men tự nhiên tạo thành giọt mạch nha vàng óng, trong trẻo, người làm kẹo lạc có thêm chất kết dính thanh dịu mà không cần đường hóa học.',
    meaning:
      'Sự kết hợp giữa hạt lạc giòn rụm, vừng thơm và mạch nha dẻo quánh gợi nhắc những phiên chợ quê, những món quà vặt tuổi thơ mộc mạc mà khó quên.',
    linkedCategory: 'keo-lac',
    linkedCategoryLabel: 'Kẹo lạc',
  },
  {
    id: 'story-hat-sen',
    seedName: 'Hạt Sen & Đỗ Tương',
    tag: 'Tinh hoa ngũ cốc',
    title: 'Hạt sen thanh tịnh và đỗ tương đậm đà',
    legendOrigin:
      'Nếu đỗ tương (đậu nành) mang vẻ mộc mạc, giàu đạm nuôi dưỡng sức bền bỉ thì hạt sen lại gắn với sự an yên, thanh nhã của đầm quê. Hai nguồn hạt tưởng khác biệt khi hòa quyện trong ngũ cốc lại bổ trợ nhau trọn vẹn.',
    meaning:
      'Mỗi hũ bột ngũ cốc Hạt Lành Tràng Xá là sự giao thoa của nhiều loại hạt quê, hướng tới bữa sáng nhanh gọn, lành mạnh cho người bận rộn, học sinh và người lớn tuổi.',
    linkedCategory: 'bot-ngu-coc',
    linkedCategoryLabel: 'Ngũ cốc',
  },
  MACADAMIA_SEED_STORY,
];

function getDismissedDefaultStoryIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_DISMISSED_STORIES);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function ensureDefaultSeedStories(list: SeedStory[]): SeedStory[] {
  const base = Array.isArray(list) && list.length > 0 ? list : SEED_STORIES;
  const dismissed = getDismissedDefaultStoryIds();
  if (dismissed.includes(MACADAMIA_SEED_STORY.id)) {
    return base;
  }
  const migrated = base.map((s) => {
    if (
      s.id === MACADAMIA_SEED_STORY.id &&
      s.linkedCategory === 'bot-ngu-coc' &&
      s.linkedCategoryLabel === 'Ngũ cốc'
    ) {
      return {
        ...s,
        meaning: MACADAMIA_SEED_STORY.meaning,
        linkedCategory: MACADAMIA_SEED_STORY.linkedCategory,
        linkedCategoryLabel: MACADAMIA_SEED_STORY.linkedCategoryLabel,
      };
    }
    return s;
  });
  const hasMacadamia = migrated.some((s) => {
    const text = `${s.id || ''} ${s.seedName || ''} ${s.title || ''}`.toLowerCase();
    return (
      s.id === MACADAMIA_SEED_STORY.id ||
      text.includes('mắc ca') ||
      text.includes('mac ca') ||
      text.includes('macca') ||
      text.includes('macadamia')
    );
  });
  return hasMacadamia ? migrated : [...migrated, MACADAMIA_SEED_STORY];
}

const CATEGORY_LABEL_MAP: Record<ProductCategory, string> = {
  'muoi-vung': 'Muối vừng',
  'keo-lac': 'Kẹo lạc',
  'bot-ngu-coc': 'Ngũ cốc',
  'sua-hat': 'Sữa hạt',
  combo: 'Combo',
};

interface SeedStoriesSectionProps {
  onExploreCategory: (category: ProductCategory) => void;
  isAuthenticated?: boolean;
  showToast?: (msg: string) => void;
}

interface StoryFormState {
  isOpen: boolean;
  mode: 'add' | 'edit';
  id: string | null;
  seedName: string;
  tag: string;
  title: string;
  legendOrigin: string;
  meaning: string;
  linkedCategory: ProductCategory;
}

export function SeedStoriesSection({
  onExploreCategory,
  isAuthenticated = false,
  showToast = () => {},
}: SeedStoriesSectionProps) {
  const [stories, setStories] = useState<SeedStory[]>(() => {
    const cached = getCachedSiteContent().seedStories;
    if (Array.isArray(cached) && cached.length > 0) return ensureDefaultSeedStories(cached);
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_STORIES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return ensureDefaultSeedStories(parsed);
      }
    } catch {
      // ignore storage errors
    }
    return SEED_STORIES;
  });

  const [selectedSeed, setSelectedSeed] = useState<string>('Tất cả');
  const [pendingDelete, setPendingDelete] = useState<SeedStory | null>(null);
  const [activeStoryDetail, setActiveStoryDetail] = useState<SeedStory | null>(null);
  const [formState, setFormState] = useState<StoryFormState>({
    isOpen: false,
    mode: 'add',
    id: null,
    seedName: '',
    tag: 'Sự tích & Hồn cốt hạt đất',
    title: '',
    legendOrigin: '',
    meaning: '',
    linkedCategory: 'muoi-vung',
  });

  useEffect(() => {
    const onSiteContentUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentData>).detail;
      if (detail && Array.isArray(detail.seedStories) && detail.seedStories.length > 0) {
        setStories(ensureDefaultSeedStories(detail.seedStories));
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_STORIES, JSON.stringify(stories));
    } catch {
      // ignore storage quota errors
    }
  }, [stories]);

  const filterOptions = useMemo(
    () => ['Tất cả', ...stories.map((s) => s.seedName)],
    [stories]
  );

  const filteredStories = useMemo(() => {
    if (selectedSeed === 'Tất cả') return stories;
    return stories.filter((s) => s.seedName === selectedSeed);
  }, [selectedSeed, stories]);

  const persistStories = async (next: SeedStory[]) => {
    setStories(next);
    const res = await upsertSiteContentPatch({ seedStories: next });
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
      id: null,
      seedName: '',
      tag: 'Câu chuyện hạt quê',
      title: '',
      legendOrigin: '',
      meaning: '',
      linkedCategory: 'muoi-vung',
    });
  };

  const openEditModal = (story: SeedStory) => {
    if (!isAuthenticated) return;
    setFormState({
      isOpen: true,
      mode: 'edit',
      id: story.id,
      seedName: story.seedName,
      tag: story.tag,
      title: story.title,
      legendOrigin: story.legendOrigin,
      meaning: story.meaning,
      linkedCategory: story.linkedCategory,
    });
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    if (!formState.seedName.trim() || !formState.title.trim()) return;

    const record: SeedStory = {
      id:
        formState.mode === 'add' || !formState.id
          ? `story-${Date.now()}`
          : formState.id,
      seedName: formState.seedName.trim(),
      tag: formState.tag.trim() || 'Câu chuyện hạt quê',
      title: formState.title.trim(),
      legendOrigin: formState.legendOrigin.trim(),
      meaning: formState.meaning.trim(),
      linkedCategory: formState.linkedCategory,
      linkedCategoryLabel: CATEGORY_LABEL_MAP[formState.linkedCategory],
    };

    const next =
      formState.mode === 'add'
        ? [...stories, record]
        : stories.map((s) => (s.id === record.id ? record : s));

    setFormState((prev) => ({ ...prev, isOpen: false }));
    await persistStories(next);
  };

  const handleConfirmDelete = async () => {
    if (!isAuthenticated || !pendingDelete) return;
    if (pendingDelete.id === MACADAMIA_SEED_STORY.id) {
      try {
        const dismissed = getDismissedDefaultStoryIds();
        if (!dismissed.includes(pendingDelete.id)) {
          window.localStorage.setItem(
            STORAGE_KEY_DISMISSED_STORIES,
            JSON.stringify([...dismissed, pendingDelete.id])
          );
        }
      } catch {
        // ignore storage errors
      }
    }
    const next = stories.filter((s) => s.id !== pendingDelete.id);
    if (selectedSeed === pendingDelete.seedName) {
      setSelectedSeed('Tất cả');
    }
    setPendingDelete(null);
    await persistStories(next);
  };

  return (
    <section
      aria-labelledby="seed-stories-heading"
      className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 sm:p-8 border border-emerald-300/80 space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#16A34A]">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>HẠT STORY · SỰ TÍCH & CÂU CHUYỆN CÁC LOẠI HẠT</span>
          </p>
          <h2
            id="seed-stories-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-[#14532D]"
          >
            Câu Chuyện Đặc Sắc Phía Sau Mỗi Loại Hạt
          </h2>
          <p className="text-sm text-[#15803D] max-w-2xl">
            Khám phá nét đẹp văn hóa dân gian, sự tích và giá trị quê hương của từng hạt làm nên đặc sản Hạt Lành Tràng Xá.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAuthenticated && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm câu chuyện</span>
            </button>
          )}

          {/* Interactive Seed Filter Buttons */}
          <div
            className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 md:pb-0"
            role="tablist"
            aria-label="Lọc câu chuyện theo loại hạt"
          >
            {filterOptions.map((seed) => {
              const active = selectedSeed === seed;
              return (
                <button
                  key={seed}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSeed(seed)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#F0FDF4] text-[#14532D] border border-emerald-300 hover:bg-[#DCFCE7]'
                  }`}
                >
                  {seed}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Khu vực Hạt Story - Trượt ngang trên Mobile & Tablet */}
      <div className="lg:hidden py-1 -mx-6 sm:-mx-8">
        <div className="flex items-center justify-between px-4 sm:px-6 mb-2">
          <h3 className="text-base font-bold text-emerald-900">
            Hạt Story – Câu chuyện từng loại hạt
          </h3>
          <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
            Vuốt sang ngang →
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-6 pb-3 snap-x snap-mandatory">
          {filteredStories.map((story, index) => (
            <article
              key={story.id}
              className="snap-center shrink-0 w-[265px] sm:w-[290px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Ảnh minh họa từng câu chuyện */}
                <div className="relative h-36 w-full bg-emerald-50 overflow-hidden [&>div]:h-full [&>div]:rounded-none [&>div]:border-0">
                  <SeedStoryIllustration seedName={story.seedName} tag={story.tag} />
                  <span className="absolute top-2 left-2 z-10 bg-amber-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow">
                    Câu chuyện {index + 1}
                  </span>
                </div>

                {/* Nội dung câu chuyện */}
                <div className="p-3.5">
                  <span className="inline-block bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2 py-0.5 rounded-full mb-1.5">
                    {story.seedName}
                  </span>
                  <h4 className="font-bold text-gray-800 text-sm line-clamp-2">
                    {story.title}
                  </h4>
                  <p className="text-xs text-gray-600 mt-1.5 line-clamp-3 leading-relaxed">
                    {story.legendOrigin || story.meaning}
                  </p>
                </div>
              </div>

              <div className="px-3.5 pb-3 pt-0 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveStoryDetail(story)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  Đọc chi tiết →
                </button>
                <div className="flex items-center gap-1.5">
                  {isAuthenticated && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(story)}
                        className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(story)}
                        className="rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 cursor-pointer"
                      >
                        Xóa
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Stories Editorial Grid (Desktop) */}
      <div className="hidden lg:grid lg:grid-cols-3 gap-5">
        {filteredStories.map((story) => (
          <article
            key={story.id}
            className="group rounded-2xl bg-[#F0FDF4] border border-emerald-300/80 p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[#16A34A]"
          >
            <div className="space-y-3">
              <SeedStoryIllustration seedName={story.seedName} tag={story.tag} />

              <div className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className="font-extrabold text-[#15803D]">{story.seedName}</span>
                <span className="font-bold text-[#16A34A] text-right">{story.tag}</span>
              </div>

              <h3 className="font-display text-lg font-bold text-[#14532D] leading-snug">
                {story.title}
              </h3>

              <div className="space-y-2.5 text-xs sm:text-sm text-[#1E2E20] leading-relaxed">
                <p>
                  <strong className="text-[#14532D]">Sự tích & truyền kể:</strong>{' '}
                  {story.legendOrigin}
                </p>
                <p>
                  <strong className="text-[#14532D]">Hương vị Tràng Xá:</strong>{' '}
                  {story.meaning}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#2B5938]/12 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-medium text-[#526355]">
                Nhóm: {story.linkedCategoryLabel}
              </span>
              <div className="flex items-center gap-2">
                {isAuthenticated && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditModal(story)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-200 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(story)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onExploreCategory(story.linkedCategory)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2B5938] hover:text-[#D97706] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Xem sản phẩm</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Modal Thêm / Sửa Câu Chuyện Hạt (Chỉ Admin) */}
      {isAuthenticated && formState.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setFormState((prev) => ({ ...prev, isOpen: false }))}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-emerald-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
              <h3 className="font-display text-lg font-bold text-[#14532D]">
                {formState.mode === 'add'
                  ? 'Thêm câu chuyện hạt mới'
                  : 'Chỉnh sửa câu chuyện hạt'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14532D] mb-1">
                    Tên loại hạt *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.seedName}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, seedName: e.target.value }))
                    }
                    placeholder="VD: Lạc Đỏ Quê Nhà"
                    className="w-full rounded-xl border border-emerald-300 px-3 py-2 text-sm focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14532D] mb-1">
                    Nhãn ngắn
                  </label>
                  <input
                    type="text"
                    value={formState.tag}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, tag: e.target.value }))
                    }
                    placeholder="VD: Sự tích & Hồn cốt hạt đất"
                    className="w-full rounded-xl border border-emerald-300 px-3 py-2 text-sm focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">
                  Tiêu đề câu chuyện *
                </label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="VD: Câu chuyện củ lạc đỏ vùi mình trong đất ấm"
                  className="w-full rounded-xl border border-emerald-300 px-3 py-2 text-sm focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">
                  Sự tích & truyền kể *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formState.legendOrigin}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, legendOrigin: e.target.value }))
                  }
                  className="w-full rounded-xl border border-emerald-300 px-3 py-2 text-sm focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">
                  Hương vị Tràng Xá *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formState.meaning}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, meaning: e.target.value }))
                  }
                  className="w-full rounded-xl border border-emerald-300 px-3 py-2 text-sm focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">
                  Nhóm sản phẩm liên kết
                </label>
                <select
                  value={formState.linkedCategory}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      linkedCategory: e.target.value as ProductCategory,
                    }))
                  }
                  className="w-full rounded-xl border border-emerald-300 px-3 py-2 text-sm focus:outline-none focus:border-[#16A34A]"
                >
                  <option value="muoi-vung">Muối vừng</option>
                  <option value="keo-lac">Kẹo lạc</option>
                  <option value="bot-ngu-coc">Ngũ cốc</option>
                  <option value="sua-hat">Sữa hạt</option>
                  <option value="combo">Combo</option>
                </select>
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
                  className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                >
                  Lưu lên đám mây
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác Nhận Xóa */}
      {isAuthenticated && pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-stone-200 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-extrabold text-base text-[#14532D]">
                Xác nhận xóa câu chuyện
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa câu chuyện{' '}
                <strong className="text-[#14532D]">&ldquo;{pendingDelete.title}&rdquo;</strong>?
              </p>
            </div>
            <div className="flex justify-end gap-2">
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
                Xóa câu chuyện
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Đọc Chi Tiết Câu Chuyện Hạt */}
      {activeStoryDetail && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveStoryDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-emerald-200 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-emerald-100 pb-3">
              <div>
                <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1">
                  {activeStoryDetail.seedName} · {activeStoryDetail.tag}
                </span>
                <h3 className="font-display text-lg font-bold text-[#14532D] leading-snug">
                  {activeStoryDetail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStoryDetail(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <SeedStoryIllustration
              seedName={activeStoryDetail.seedName}
              tag={activeStoryDetail.tag}
            />

            <div className="space-y-3 text-sm text-[#1E2E20] leading-relaxed">
              <p>
                <strong className="text-[#14532D]">Sự tích &amp; truyền kể:</strong>{' '}
                {activeStoryDetail.legendOrigin}
              </p>
              <p>
                <strong className="text-[#14532D]">Hương vị Tràng Xá:</strong>{' '}
                {activeStoryDetail.meaning}
              </p>
            </div>

            <div className="pt-3 border-t border-emerald-100 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#526355]">
                Nhóm: {activeStoryDetail.linkedCategoryLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  const cat = activeStoryDetail.linkedCategory;
                  setActiveStoryDetail(null);
                  onExploreCategory(cat);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <span>Xem sản phẩm</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
