import React, { useEffect, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Edit3,
  Lock,
  Plus,
  Quote,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { SeedSowerMember } from '../../types';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';
import { compressImageForCloud } from '../../utils/imageCompression';

const MEMBERS_STORAGE_KEY = 'hltx_seed_sower_members_v1';

const MEMBER_GROUPS = [
  'Tất cả',
  'Nhóm dự án',
  'Giáo viên hướng dẫn',
  'Chuyên gia cố vấn',
  'Người làm ra nguyên liệu',
] as const;

export const INITIAL_SEED_SOWER_MEMBERS: SeedSowerMember[] = [
  {
    id: 'bao-yen',
    group: 'Giáo viên hướng dẫn',
    badge: 'Giáo viên hướng dẫn & Chuyển đổi số',
    name: 'Nguyễn Thị Bảo Yến',
    role: 'Giáo viên môn Toán – Trường THCS Tràng Xá (Phân hiệu Đông Bo)',
    classOrUnit: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, Thái Nguyên',
    quote:
      'Mỗi hạt lạc đỏ quê hương đều mang trong mình câu chuyện về sự bền bỉ. Công nghệ số sẽ giúp câu chuyện ấy vươn xa hơn.',
    tasks: [
      'Định hướng ý tưởng khởi nghiệp gắn với thế mạnh nông sản bản địa xã Tràng Xá.',
      'Trực tiếp hướng dẫn học sinh ứng dụng công nghệ số: xây dựng website thương mại điện tử, hệ thống truy xuất nguồn gốc QR (Hạt Passport), bản đồ vùng nguyên liệu (Hạt Map).',
      'Đồng hành cùng học sinh trong việc tính toán bài toán kinh tế, chi phí sản xuất và chiến lược truyền thông số.',
    ].join('\n'),
    photoUrl: '',
  },
  {
    id: 'tuong-vi',
    group: 'Chuyên gia cố vấn',
    badge: 'Cố vấn chiến lược & Kết nối cộng đồng',
    name: 'Lê Thị Tường Vi',
    role: 'Phó Hiệu trưởng – Trường THCS Tràng Xá',
    classOrUnit: 'Ban Giám hiệu Trường THCS Tràng Xá, Thái Nguyên',
    quote:
      'Khởi nghiệp học đường không chỉ tạo ra sản phẩm, mà còn gieo vào lòng các em tình yêu quê hương và tư duy làm chủ.',
    tasks: [
      'Cố vấn định hướng phát triển dự án, kết nối nguồn lực giữa nhà trường, phụ huynh và địa phương.',
      'Hỗ trợ kiểm định chất lượng, đảm bảo quy trình chế biến nông sản sạch, an toàn vệ sinh thực phẩm.',
      'Định hướng lan tỏa mô hình giáo dục STEM và khởi nghiệp sáng tạo tới học sinh toàn trường.',
    ].join('\n'),
    photoUrl: '',
  },
  {
    id: 'nhom-hoc-sinh',
    group: 'Nhóm dự án',
    badge: 'Đội ngũ sáng tạo & Chế biến trực tiếp',
    name: 'Nhóm Học Sinh Khởi Nghiệp Trẻ',
    role: 'Học sinh Trường THCS Tràng Xá – Phân hiệu Đông Bo',
    classOrUnit: 'Đội thi SV_STARTUP – Trường THCS Tràng Xá',
    quote:
      'Từ những hạt lạc đỏ trên nương rẫy Tràng Xá, chúng em tự tay rang, giã và gói ghém tâm huyết vào từng hộp quà.',
    tasks: [
      'Khảo sát vùng nguyên liệu lạc đỏ, vừng, đỗ xanh, đỗ đen tại các hộ nông dân xã Tràng Xá.',
      'Trực tiếp tham gia chế biến thử nghiệm và hoàn thiện 4 dòng sản phẩm: Muối vừng lạc đỏ, Kẹo lạc truyền thống, Bột ngũ cốc dinh dưỡng và Sữa hạt.',
      'Thiết kế bao bì, dán tem QR truy xuất và giới thiệu sản phẩm tại phiên chợ đêm Tràng Xá cùng các hội thi.',
    ].join('\n'),
    photoUrl: '',
  },
];

interface MemberModalState extends SeedSowerMember {
  isNew: boolean;
}

interface SeedSowersSectionProps {
  isAuthenticated: boolean;
  onOpenFullAdmin?: () => void;
  showToast?: (msg: string) => void;
}

function parseResponsibilities(tasks: string): string[] {
  const byLines = tasks
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
  if (byLines.length > 1) return byLines;

  // Nếu trước đó lưu thành một đoạn dài, tách gọn theo dấu chấm câu để hiển thị từng gạch đầu dòng rõ ràng
  const single = byLines[0] || '';
  if (!single) return [];
  const sentences = single
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return sentences.length > 0 ? sentences : [single];
}

export function SeedSowersSection({
  isAuthenticated,
  onOpenFullAdmin,
  showToast = () => {},
}: SeedSowersSectionProps) {
  const [members, setMembers] = useState<SeedSowerMember[]>(() => {
    const cached = getCachedSiteContent().seedSowerMembers;
    if (Array.isArray(cached) && cached.length > 0) return cached;
    try {
      const saved = localStorage.getItem(MEMBERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return INITIAL_SEED_SOWER_MEMBERS;
    } catch {
      return INITIAL_SEED_SOWER_MEMBERS;
    }
  });

  const [selectedGroup, setSelectedGroup] = useState<string>('Tất cả');
  const [selectedPerson, setSelectedPerson] = useState<SeedSowerMember | null>(
    null
  );
  const [memberModal, setMemberModal] = useState<MemberModalState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SeedSowerMember | null>(
    null
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(members));
    } catch {
      showToast('Bộ nhớ trình duyệt gần đầy, hãy dùng ảnh dung lượng vừa phải.');
    }
  }, [members, showToast]);

  // Đồng bộ Realtime từ Supabase site_content (id = 'main_config')
  useEffect(() => {
    const onRemoteContent = (ev: Event) => {
      const detail = (ev as CustomEvent<SiteContentData>).detail;
      if (Array.isArray(detail?.seedSowerMembers) && detail.seedSowerMembers.length > 0) {
        setMembers(detail.seedSowerMembers);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onRemoteContent);
    return () => window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onRemoteContent);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPerson(null);
        setMemberModal(null);
        setPendingDelete(null);
      }
    };
    if (selectedPerson || memberModal || pendingDelete) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPerson, memberModal, pendingDelete]);

  // Khóa cuộn nền khi đang mở modal hồ sơ chi tiết
  useEffect(() => {
    if (!selectedPerson) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedPerson]);

  const filteredMembers =
    selectedGroup === 'Tất cả'
      ? members
      : members.filter((m) => m.group === selectedGroup);

  const handleOpenAddMember = () => {
    if (!isAuthenticated) {
      showToast('Chỉ tài khoản Admin mới có quyền thêm thành viên!');
      return;
    }
    setMemberModal({
      isNew: true,
      id: `mem-${Date.now()}`,
      group: selectedGroup === 'Tất cả' ? 'Nhóm dự án' : selectedGroup,
      badge: '',
      role: '',
      name: '',
      classOrUnit: 'Trường THCS Tràng Xá – Phân hiệu Đông Bo, Thái Nguyên',
      quote: '',
      tasks: '',
      photoUrl: '',
    });
  };

  const persistMembersToCloud = async (nextMembers: SeedSowerMember[]) => {
    setMembers(nextMembers);
    const res = await upsertSiteContentPatch({ seedSowerMembers: nextMembers });
    showToast(res.ok ? CLOUD_SAVED_TOAST : 'Đã lưu cục bộ (đang chờ kết nối đám mây).');
  };

  const handleSaveMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated || !memberModal) return;

    const { isNew, ...cleanData } = memberModal;
    const normalized: SeedSowerMember = {
      ...cleanData,
      badge: (cleanData.badge || '').trim(),
      role: cleanData.role.trim(),
      name: cleanData.name.trim(),
      classOrUnit: cleanData.classOrUnit.trim(),
      quote: (cleanData.quote || '').trim(),
      tasks: cleanData.tasks.trim(),
      photoUrl: cleanData.photoUrl.trim(),
    };

    setBrokenImages((prev) => ({ ...prev, [normalized.id]: false }));
    const nextMembers = isNew
      ? [...members, normalized]
      : members.map((m) => (m.id === normalized.id ? normalized : m));
    if (!isNew) {
      setSelectedPerson((curr) =>
        curr && curr.id === normalized.id ? normalized : curr
      );
    }
    setMemberModal(null);
    await persistMembersToCloud(nextMembers);
  };

  const handleQuickPhotoUpload = async (memberId: string, file?: File) => {
    if (!isAuthenticated || !file) return;
    try {
      const dataUrl = await compressImageForCloud(file, 800, 0.75);
      setBrokenImages((prev) => ({ ...prev, [memberId]: false }));
      const nextMembers = members.map((m) =>
        m.id === memberId ? { ...m, photoUrl: dataUrl } : m
      );
      setSelectedPerson((curr) =>
        curr && curr.id === memberId ? { ...curr, photoUrl: dataUrl } : curr
      );
      await persistMembersToCloud(nextMembers);
    } catch {
      showToast('Không thể đọc file ảnh, vui lòng thử lại.');
    }
  };

  const handleModalPhotoUpload = async (file?: File) => {
    if (!isAuthenticated || !file) return;
    try {
      const dataUrl = await compressImageForCloud(file, 800, 0.75);
      setMemberModal((prev) => (prev ? { ...prev, photoUrl: dataUrl } : prev));
    } catch {
      showToast('Không thể đọc file ảnh, vui lòng thử lại.');
    }
  };

  const handleConfirmDeleteMember = async () => {
    if (!isAuthenticated || !pendingDelete) return;
    const nextMembers = members.filter((m) => m.id !== pendingDelete.id);
    setSelectedPerson((curr) =>
      curr && curr.id === pendingDelete.id ? null : curr
    );
    setPendingDelete(null);
    await persistMembersToCloud(nextMembers);
  };

  return (
    <section
      id="nguoi-gieo-hat"
      aria-labelledby="seed-sowers-heading"
      className="bg-[#FDFBF5]/90 backdrop-blur-sm rounded-3xl p-5 sm:p-8 border border-[#EAE5D9] shadow-2xs space-y-6 scroll-mt-32 font-sans"
    >
      {/* Tiêu đề & Bộ lọc nhóm */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-[#1E5631]">
            ĐỘI NGŨ ĐỒNG HÀNH ·{' '}
            <span className="font-mono tabular-nums">{members.length}</span>{' '}
            THÀNH VIÊN
          </p>
          <h2
            id="seed-sowers-heading"
            className="font-display text-2xl sm:text-4xl font-extrabold text-[#1A3321] mt-1 leading-tight"
          >
            Những Người Gieo Hạt
          </h2>
        </div>

        <div
          className="flex flex-nowrap md:flex-wrap gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar max-w-full pb-1 md:pb-0"
          role="tablist"
          aria-label="Lọc đội ngũ người gieo hạt theo nhóm"
        >
          {MEMBER_GROUPS.map((grp) => {
            const active = selectedGroup === grp;
            return (
              <button
                key={grp}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedGroup(grp)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E5631] text-white shadow-2xs'
                    : 'bg-white text-[#1A3321] border border-[#EAE5D9] hover:bg-emerald-50'
                }`}
              >
                {grp}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lưới hiển thị các thẻ Người gieo hạt */}
      {filteredMembers.length === 0 ? (
        <div className="py-12 text-center rounded-2xl bg-white border border-dashed border-emerald-300 space-y-2">
          <Users className="w-8 h-8 text-[#1E5631]/70 mx-auto" />
          <p className="text-sm font-bold text-[#1A3321]">
            Chưa có hồ sơ thành viên nào trong nhóm &ldquo;{selectedGroup}&rdquo;.
          </p>
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleOpenAddMember}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E5631] hover:bg-[#143D22] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm hồ sơ vào nhóm này</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Khu vực Người gieo hạt - Lướt ngang (Mobile & Tablet) */}
          <div className="lg:hidden py-1 -mx-5 sm:-mx-8">
            <div className="flex items-center justify-between px-4 sm:px-8 mb-2">
              <h3 className="text-base font-bold text-emerald-900">
                Người gieo hạt
              </h3>
              <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                Vuốt sang ngang ({filteredMembers.length}) →
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-8 pb-3 snap-x snap-mandatory">
              {filteredMembers.map((person, index) => {
                const hasValidPhoto =
                  Boolean(person.photoUrl?.trim()) && !brokenImages[person.id];
                const displayRole = person.badge?.trim() || person.group || person.role;

                return (
                  <article
                    key={person.id || index}
                    data-hl-no-expand="true"
                    onClick={() => setSelectedPerson(person)}
                    className="snap-center shrink-0 w-[210px] sm:w-[230px] bg-white rounded-2xl border border-amber-100 shadow-sm p-3.5 flex flex-col items-center text-center cursor-pointer relative hover:border-emerald-300 transition-colors"
                  >
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDelete(person);
                        }}
                        title="Xóa thành viên"
                        aria-label={`Xóa thành viên ${person.name}`}
                        className="absolute top-2 right-2 p-1 rounded-full bg-white/95 hover:bg-rose-100 text-stone-500 hover:text-rose-700 shadow-2xs cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}

                    {hasValidPhoto ? (
                      <img
                        src={person.photoUrl}
                        alt={person.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [person.id]: true,
                          }))
                        }
                        className="w-16 h-16 rounded-full object-cover object-top border-2 border-emerald-500 mb-2.5 shadow-sm"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-500 mb-2.5 shadow-sm flex items-center justify-center">
                        <Users className="w-7 h-7 text-emerald-700" />
                      </div>
                    )}

                    <h3 className="font-bold text-gray-800 text-sm line-clamp-1">
                      {person.name}
                    </h3>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full mt-1 max-w-full truncate">
                      {displayRole}
                    </span>
                    <p className="text-xs text-gray-600 mt-2 line-clamp-2 leading-relaxed">
                      {person.quote || person.role}
                    </p>

                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMemberModal({ ...person, isNew: false });
                        }}
                        className="mt-2.5 w-full py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                      >
                        Sửa hồ sơ (Admin)
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {/* Lưới 3 cột đầy đủ trên Desktop (>= 1024px) */}
          <div className="hidden lg:grid lg:grid-cols-3 gap-6">
          {filteredMembers.map((member) => {
            const hasValidPhoto =
              Boolean(member.photoUrl?.trim()) && !brokenImages[member.id];
            const displayBadge = member.badge?.trim() || member.group;

            return (
              <article
                key={member.id}
                data-hl-no-expand="true"
                onClick={() => setSelectedPerson(member)}
                className="bg-white border border-[#EAE5D9] rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:border-[#D4A853] transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  {/* Khung ảnh chân dung phía trên */}
                  <div className="w-full h-64 bg-[#F5F2EB] overflow-hidden relative flex items-center justify-center">
                    {hasValidPhoto ? (
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [member.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="text-center text-[#1E5631]/70 px-4 space-y-2">
                        <div className="w-16 h-16 rounded-full bg-white/90 border-2 border-[#D4A853]/50 shadow-xs flex items-center justify-center mx-auto">
                          <Users className="w-8 h-8 text-[#1E5631]" />
                        </div>
                        <p className="text-xs font-bold text-[#1A3321]">
                          {member.name}
                        </p>
                      </div>
                    )}

                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDelete(member);
                        }}
                        title="Xóa thành viên"
                        aria-label={`Xóa thành viên ${member.name}`}
                        className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/95 hover:bg-rose-100 text-stone-600 hover:text-rose-700 shadow-sm transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Nội dung tóm tắt thẻ */}
                  <div className="p-5 flex flex-col justify-between">
                    <div>
                      <span className="inline-block px-3 py-1 rounded-full bg-[#FAF5E6] text-[#9A6B16] text-xs font-bold mb-2">
                        {displayBadge}
                      </span>
                      <h3 className="font-display text-lg font-extrabold text-[#1A3321] group-hover:text-[#1E5631] transition-colors">
                        {member.name}
                      </h3>
                      <p className="text-sm text-[#4A5550] mt-1 line-clamp-2 leading-relaxed">
                        {member.role}
                      </p>
                    </div>
                    <p className="text-xs font-bold text-[#1E5631] mt-4 flex items-center gap-1">
                      Nhấp để xem hồ sơ chi tiết →
                    </p>
                  </div>
                </div>

                {/* Nút chỉnh sửa hồ sơ & thay ảnh — CHỈ HIỆN KHI LÀ ADMIN */}
                {isAuthenticated && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="px-5 pb-5 pt-0 grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setMemberModal({ ...member, isNew: false })}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#1E5631] hover:bg-[#143D22] text-white text-xs font-bold transition-colors shadow-2xs cursor-pointer whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa hồ sơ</span>
                    </button>

                    <label className="cursor-pointer flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-stone-50 text-[#1E3A24] border border-stone-200 text-xs font-bold transition-colors whitespace-nowrap">
                      <Camera className="w-3.5 h-3.5 text-[#1E5631]" />
                      <span>Thay ảnh</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleQuickPhotoUpload(member.id, file);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                  </div>
                )}
              </article>
            );
          })}
        </div>
        </>
      )}

      {/* Thanh nút góc dưới bên phải — CHỈ HIỆN KHI LÀ ADMIN */}
      {isAuthenticated && (
        <div className="pt-4 border-t border-[#EAE5D9] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleOpenAddMember}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1E5631] hover:bg-[#143D22] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm hồ sơ</span>
          </button>

          {onOpenFullAdmin && (
            <button
              type="button"
              onClick={onOpenFullAdmin}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white hover:bg-stone-50 text-[#1E3A24] border border-[#EAE5D9] text-sm font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Mở quản trị đầy đủ</span>
            </button>
          )}
        </div>
      )}

      {/* MODAL CHI TIẾT HỒ SƠ: ẢNH BÊN TRÁI - ĐẦY ĐỦ NỘI DUNG BÊN PHẢI */}
      {selectedPerson && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sower-detail-name"
          onClick={() => setSelectedPerson(null)}
          className="fixed inset-0 z-[999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl relative my-auto"
          >
            {/* Nút đóng góc phải trên */}
            <button
              type="button"
              onClick={() => setSelectedPerson(null)}
              aria-label="Đóng"
              className="absolute top-3.5 right-3.5 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-red-50 text-gray-600 hover:text-red-600 flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Bố cục 2 cột: Trái là Ảnh, Phải là Toàn bộ Nội dung */}
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* CỘT TRÁI: Khung ảnh chân dung cố định, không bị lệch/cắt */}
              <div className="md:col-span-5 bg-[#EFECE3] p-5 sm:p-6 flex flex-col justify-center items-center">
                <div className="w-full aspect-[4/5] max-h-[380px] rounded-2xl overflow-hidden border-4 border-white shadow-md bg-white flex items-center justify-center">
                  {selectedPerson.photoUrl?.trim() &&
                  !brokenImages[selectedPerson.id] ? (
                    <img
                      src={selectedPerson.photoUrl}
                      alt={selectedPerson.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [selectedPerson.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="text-center p-6 space-y-2 text-[#1E5631]/75">
                      <Users className="w-14 h-14 mx-auto" />
                      <p className="text-sm font-bold text-[#1A3321]">
                        {selectedPerson.name}
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        Chưa cập nhật ảnh chân dung
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 text-center">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1E5631] text-white text-xs font-bold">
                    <Award className="w-3.5 h-3.5 text-[#D4A853] shrink-0" />
                    <span>
                      {selectedPerson.badge?.trim() || selectedPerson.group}
                    </span>
                  </span>
                </div>
              </div>

              {/* CỘT PHẢI: Hiển thị đầy đủ tất cả thông tin chi tiết */}
              <div className="md:col-span-7 p-6 sm:p-8 bg-white flex flex-col justify-between max-h-[85vh] overflow-y-auto">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#D4A853] mb-1">
                    HỒ SƠ NGƯỜI GIEO HẠT • HẠT LÀNH TRÀNG XÁ
                  </p>
                  <h3
                    id="sower-detail-name"
                    className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E5631] leading-snug"
                  >
                    {selectedPerson.name}
                  </h3>
                  <p className="text-sm sm:text-base font-semibold text-[#374151] mt-1">
                    {selectedPerson.role}
                  </p>

                  {/* Khung trích dẫn / Thông điệp */}
                  {selectedPerson.quote?.trim() && (
                    <div className="mt-4 bg-[#FAF5E6] border-l-4 border-[#D4A853] rounded-r-xl p-4">
                      <p className="text-sm text-[#7A5210] italic leading-relaxed flex gap-2">
                        <Quote className="w-4 h-4 shrink-0 text-[#D4A853] mt-0.5" />
                        <span>“{selectedPerson.quote}”</span>
                      </p>
                    </div>
                  )}

                  {/* Danh sách nhiệm vụ & đóng góp chi tiết */}
                  <div className="mt-5">
                    <h4 className="text-sm font-extrabold uppercase tracking-wide text-[#1A3321] mb-2.5 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#D4A853] shrink-0" />
                      <span>Vai trò &amp; Đóng góp trong dự án</span>
                    </h4>
                    <ul className="space-y-2.5">
                      {parseResponsibilities(selectedPerson.tasks).map(
                        (item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm text-[#374151] leading-relaxed"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#1E5631] shrink-0 mt-1" />
                            <span>{item}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>

                {/* Đơn vị công tác / học tập dưới cùng */}
                {selectedPerson.classOrUnit?.trim() && (
                  <div className="mt-6 pt-4 border-t border-[#EAE5D9] text-xs text-[#6B7280] font-medium">
                    Đơn vị:{' '}
                    <span className="text-[#1A3321] font-bold">
                      {selectedPerson.classOrUnit}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA HỒ SƠ THÀNH VIÊN (CHỈ MỞ KHI LÀ ADMIN) */}
      {isAuthenticated && memberModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-modal-heading"
          onClick={() => setMemberModal(null)}
          className="fixed inset-0 z-[1000] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveMember}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-3.5 text-sm my-auto border border-emerald-200"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3
                id="member-modal-heading"
                className="font-extrabold text-base text-[#1E3A24] flex items-center gap-2"
              >
                <Lock className="w-4 h-4 text-[#1E5631]" />
                <span>
                  {memberModal.isNew
                    ? 'Thêm Hồ Sơ Thành Viên Mới'
                    : 'Chỉnh Sửa Hồ Sơ Thành Viên'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setMemberModal(null)}
                aria-label="Đóng cửa sổ"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Thuộc nhóm
                </label>
                <select
                  value={memberModal.group}
                  onChange={(e) =>
                    setMemberModal({ ...memberModal, group: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-[#1E5631]"
                >
                  {MEMBER_GROUPS.filter((g) => g !== 'Tất cả').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Nhãn nổi bật
                </label>
                <input
                  placeholder="VD: Cố vấn chiến lược"
                  value={memberModal.badge || ''}
                  onChange={(e) =>
                    setMemberModal({ ...memberModal, badge: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#1E5631]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Vai trò / Chức danh *
              </label>
              <input
                required
                placeholder="VD: Giáo viên môn Toán – Trường THCS Tràng Xá"
                value={memberModal.role}
                onChange={(e) =>
                  setMemberModal({ ...memberModal, role: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#1E5631]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Họ và tên *
                </label>
                <input
                  required
                  placeholder="VD: Nguyễn Thị Bảo Yến"
                  value={memberModal.name}
                  onChange={(e) =>
                    setMemberModal({ ...memberModal, name: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#1E5631]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Lớp / Đơn vị
                </label>
                <input
                  placeholder="VD: Trường THCS Tràng Xá – Phân hiệu Đông Bo"
                  value={memberModal.classOrUnit}
                  onChange={(e) =>
                    setMemberModal({
                      ...memberModal,
                      classOrUnit: e.target.value,
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#1E5631]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Thông điệp / Trích dẫn (tùy chọn)
              </label>
              <input
                placeholder="VD: Mỗi hạt lạc đỏ quê hương đều mang câu chuyện về sự bền bỉ..."
                value={memberModal.quote || ''}
                onChange={(e) =>
                  setMemberModal({ ...memberModal, quote: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#1E5631]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Vai trò &amp; Đóng góp (mỗi ý 1 dòng) *
              </label>
              <textarea
                required
                rows={4}
                placeholder="Mỗi dòng là một đóng góp nổi bật trong dự án..."
                value={memberModal.tasks}
                onChange={(e) =>
                  setMemberModal({ ...memberModal, tasks: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-[#1E5631]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-600">
                Ảnh thành viên
              </label>
              <div className="flex gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EEF5EE] hover:bg-[#DCE8DC] text-[#1E5631] text-xs font-bold shrink-0 whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Chọn ảnh</span>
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
                <input
                  type="text"
                  placeholder="Hoặc dán link ảnh (URL)..."
                  value={memberModal.photoUrl}
                  onChange={(e) =>
                    setMemberModal({ ...memberModal, photoUrl: e.target.value })
                  }
                  className="flex-1 p-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#1E5631]"
                />
              </div>
              {memberModal.photoUrl && (
                <div className="flex items-center justify-between bg-[#F0FDF4] p-2 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={memberModal.photoUrl}
                      alt="Xem trước ảnh thành viên"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover object-top shrink-0 border border-emerald-200"
                    />
                    <span className="text-[11px] font-semibold text-[#15803D] truncate">
                      Đã chọn ảnh đại diện
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMemberModal({ ...memberModal, photoUrl: '' })
                    }
                    className="text-[11px] font-bold text-rose-700 hover:underline px-2 py-1 cursor-pointer shrink-0"
                  >
                    Xóa ảnh
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 bg-[#1E5631] hover:bg-[#143D22] text-white font-bold py-3 rounded-xl text-sm transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {memberModal.isNew
                  ? 'Lưu Thành Viên Mới'
                  : 'Lưu Thay Đổi Hồ Sơ'}
              </span>
            </button>
          </form>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA THÀNH VIÊN */}
      {isAuthenticated && pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
          className="fixed inset-0 z-[1000] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-stone-200 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-extrabold text-base text-[#1E3A24]">
                Xác nhận xóa hồ sơ
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa hồ sơ thành viên{' '}
                <strong className="text-[#14532D]">{pendingDelete.name}</strong>?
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
                onClick={handleConfirmDeleteMember}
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

export default SeedSowersSection;
