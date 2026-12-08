import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { QrVisual } from '../common/QrVisual';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';

const STORAGE_KEY_LINK_QR = 'hatlanh_link_qr_evidences_v1';

export interface LinkQrEvidenceItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  date: string;
  url: string;
  actionLabel: string;
}

interface PlayerModalState {
  title: string;
  url: string;
  type: 'iframe' | 'video';
  src: string;
}

interface LinkQrFormModalState {
  isOpen: boolean;
  mode: 'add' | 'edit';
  id: string | null;
  badge: string;
  title: string;
  description: string;
  date: string;
  url: string;
  actionLabel: string;
}

const DEFAULT_EVIDENCES: LinkQrEvidenceItem[] = [
  {
    id: 'qr-1',
    badge: 'Video quy trình',
    title: 'Video quá trình làm các sản phẩm của dự án Hạt Lành Tràng Xá',
    description:
      'Quá trình tạo nên thương hiệu Hạt Lành Tràng Xá – Gieo Giá Trị Vàng',
    date: '2026-12-03',
    url: 'https://www.youtube.com/watch?v=wWI2mv77Azg',
    actionLabel: 'Xem video',
  },
];

// Chỉ chấp nhận đường dẫn http/https hợp lệ
function sanitizeExternalUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return 'https://hatlanhtrangxa.vn';
}

// Tạo ảnh mã QR tự động từ đường dẫn URL
function getQrImageUrl(targetUrl: string): string {
  const safeUrl = sanitizeExternalUrl(targetUrl);
  return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&data=${encodeURIComponent(
    safeUrl
  )}`;
}

// Nhận diện link YouTube / Google Drive / MP4 để mở trình phát trực tiếp
function getEmbedVideoInfo(
  url: string
): { type: 'iframe' | 'video'; src: string } | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`,
    };
  }

  const driveMatch = trimmed.match(
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/
  );
  if (driveMatch && driveMatch[1]) {
    return {
      type: 'iframe',
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
    };
  }

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return { type: 'video', src: trimmed };
  }

  return null;
}

interface LinkQrEvidenceSectionProps {
  isAdminProp?: boolean;
  showToast?: (msg: string) => void;
}

export function LinkQrEvidenceSection({
  isAdminProp,
  showToast = () => {},
}: LinkQrEvidenceSectionProps) {
  const isAdmin = Boolean(isAdminProp);

  const [evidences, setEvidences] = useState<LinkQrEvidenceItem[]>(() => {
    const cached = getCachedSiteContent().linkQrItems;
    if (Array.isArray(cached) && cached.length > 0) {
      return cached as LinkQrEvidenceItem[];
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LINK_QR);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return DEFAULT_EVIDENCES;
    } catch {
      return DEFAULT_EVIDENCES;
    }
  });

  useEffect(() => {
    const onSiteContentUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentData>).detail;
      if (detail && Array.isArray(detail.linkQrItems)) {
        setEvidences(detail.linkQrItems as LinkQrEvidenceItem[]);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LINK_QR, JSON.stringify(evidences));
    } catch {
      // Ignore quota errors
    }
  }, [evidences]);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playerModal, setPlayerModal] = useState<PlayerModalState | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<LinkQrEvidenceItem | null>(null);
  const [qrFallbackIds, setQrFallbackIds] = useState<Record<string, boolean>>(
    {}
  );

  const [formModal, setFormModal] = useState<LinkQrFormModalState>({
    isOpen: false,
    mode: 'add',
    id: null,
    badge: 'Video quy trình',
    title: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    url: '',
    actionLabel: 'Xem video',
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPlayerModal(null);
        setFormModal((prev) => ({ ...prev, isOpen: false }));
        setPendingDelete(null);
      }
    };
    if (playerModal || formModal.isOpen || pendingDelete) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playerModal, formModal.isOpen, pendingDelete]);

  const handleCopyUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    showToast('Đã sao chép đường dẫn minh chứng!');
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const openAddModal = () => {
    if (!isAdmin) return;
    setFormModal({
      isOpen: true,
      mode: 'add',
      id: null,
      badge: 'Video quy trình',
      title: '',
      description: '',
      date: new Date().toISOString().slice(0, 10),
      url: '',
      actionLabel: 'Xem video',
    });
  };

  const openEditModal = (item: LinkQrEvidenceItem) => {
    if (!isAdmin) return;
    setFormModal({
      isOpen: true,
      mode: 'edit',
      id: item.id,
      badge: item.badge || 'Video quy trình',
      title: item.title || '',
      description: item.description || '',
      date: item.date || new Date().toISOString().slice(0, 10),
      url: item.url || '',
      actionLabel: item.actionLabel || 'Xem video',
    });
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!formModal.title.trim() || !formModal.url.trim()) return;

    const payload: LinkQrEvidenceItem = {
      id:
        formModal.mode === 'add' || !formModal.id
          ? `qr-${Date.now()}`
          : formModal.id,
      badge: formModal.badge.trim() || 'Minh chứng dự án',
      title: formModal.title.trim(),
      description: formModal.description.trim(),
      date: formModal.date,
      url: sanitizeExternalUrl(formModal.url),
      actionLabel: formModal.actionLabel.trim() || 'Xem video',
    };

    setQrFallbackIds((prev) => ({ ...prev, [payload.id]: false }));
    const next =
      formModal.mode === 'add'
        ? [...evidences, payload]
        : evidences.map((item) => (item.id === payload.id ? payload : item));
    setEvidences(next);
    setFormModal((prev) => ({ ...prev, isOpen: false }));
    upsertSiteContentPatch({ linkQrItems: next }).then((res) => {
      showToast(res.ok ? CLOUD_SAVED_TOAST : `Đã lưu minh chứng "${payload.title}".`);
    });
  };

  const handleConfirmDelete = () => {
    if (!isAdmin || !pendingDelete) return;
    const next = evidences.filter((item) => item.id !== pendingDelete.id);
    setEvidences(next);
    setPendingDelete(null);
    upsertSiteContentPatch({ linkQrItems: next }).then((res) => {
      showToast(res.ok ? CLOUD_SAVED_TOAST : 'Đã xóa minh chứng.');
    });
  };

  return (
    <section
      id="link-qr-minh-chung"
      aria-labelledby="link-qr-evidence-heading"
      className="w-full rounded-[28px] border border-emerald-900/12 bg-[#FAF9F5] p-6 shadow-2xs sm:p-8 scroll-mt-24"
    >
      {/* Tiêu đề & Bộ đếm minh chứng */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2E5A40]">
            LINK &amp; QR
          </p>
          <h2
            id="link-qr-evidence-heading"
            className="font-display text-2xl font-extrabold tracking-tight text-[#1A2E22] sm:text-3xl"
          >
            <span className="font-mono tabular-nums">{evidences.length}</span>{' '}
            minh chứng
          </h2>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#274734] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#1D3627] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Link &amp; QR</span>
          </button>
        )}
      </div>

      {/* Danh sách thẻ Link & QR */}
      <div className="space-y-4">
        {evidences.map((item) => {
          const safeUrl = sanitizeExternalUrl(item.url);
          const embedInfo = getEmbedVideoInfo(safeUrl);
          const useLocalQr = Boolean(qrFallbackIds[item.id]);

          return (
            <article
              key={item.id}
              className="flex flex-col gap-5 rounded-[22px] border border-stone-200/80 bg-white p-5 shadow-2xs transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:p-6"
            >
              {/* Cột trái: Khung mã QR & dòng "Quét để mở" */}
              <div className="flex shrink-0 flex-col items-center justify-center self-center rounded-2xl border border-stone-200/90 bg-white px-4 py-3.5 sm:self-stretch">
                {useLocalQr ? (
                  <QrVisual code={safeUrl} size={120} />
                ) : (
                  <img
                    src={getQrImageUrl(safeUrl)}
                    alt={`Mã QR - ${item.title}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setQrFallbackIds((prev) => ({
                        ...prev,
                        [item.id]: true,
                      }))
                    }
                    className="h-28 w-28 object-contain sm:h-32 sm:w-32"
                  />
                )}
                <span className="mt-2 text-xs font-bold text-[#234A34]">
                  Quét để mở
                </span>
              </div>

              {/* Cột phải: Nội dung chi tiết & nút thao tác */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2B543D]">
                    {item.badge}
                  </span>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="font-display mt-2 text-lg font-bold leading-snug text-[#1D3B2A] sm:text-xl">
                  {item.title}
                </h3>

                {item.description && (
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4E5D54] sm:text-[15px]">
                    {item.description}
                  </p>
                )}

                {item.date && (
                  <p className="mt-2 font-mono tabular-nums text-xs font-medium text-stone-500">
                    {item.date}
                  </p>
                )}

                {/* Ô hiển thị đường dẫn URL nền xám nhạt */}
                <div className="mt-2.5 w-full overflow-hidden rounded-xl bg-[#F1F3F2] px-3.5 py-2.5">
                  <p className="truncate font-mono text-xs font-medium text-[#3B5947] sm:text-sm">
                    {safeUrl}
                  </p>
                </div>

                {/* Hai nút hành động: Xem video / Mở liên kết & Sao chép */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                  {embedInfo ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerModal({
                          title: item.title,
                          url: safeUrl,
                          type: embedInfo.type,
                          src: embedInfo.src,
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-[#274734] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1D3627] cursor-pointer whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                      <span>{item.actionLabel || 'Xem video'}</span>
                    </button>
                  ) : (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#274734] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1D3627] whitespace-nowrap"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.actionLabel || 'Mở liên kết'}</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item.id, safeUrl)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-[#1D3B2A] transition-colors hover:bg-stone-50 cursor-pointer whitespace-nowrap"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-700" />
                        <span className="text-emerald-700">Đã sao chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-[#274734]" />
                        <span>Sao chép</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* MODAL XEM VIDEO TRỰC TIẾP */}
      {playerModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-qr-player-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setPlayerModal(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-3xl bg-[#1A2E22] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
              <h3
                id="link-qr-player-title"
                className="truncate pr-2 text-base font-bold sm:text-lg"
              >
                {playerModal.title}
              </h3>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={playerModal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600/85 px-3 py-1 text-xs font-semibold hover:bg-emerald-600 whitespace-nowrap"
                >
                  <span>Mở tab mới</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setPlayerModal(null)}
                  aria-label="Đóng trình phát video"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold hover:bg-white/20 cursor-pointer"
                >
                  <span>Đóng</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="aspect-video w-full bg-black">
              {playerModal.type === 'iframe' ? (
                <iframe
                  src={playerModal.src}
                  title={playerModal.title}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={playerModal.src}
                  controls
                  autoPlay
                  className="h-full w-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA LINK & QR (CHỈ DÀNH CHO ADMIN) */}
      {isAdmin && formModal.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-qr-form-title"
          onClick={() => setFormModal((prev) => ({ ...prev, isOpen: false }))}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-emerald-200"
          >
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <h3
                id="link-qr-form-title"
                className="text-lg font-bold text-[#1A2E22]"
              >
                {formModal.mode === 'add'
                  ? 'Thêm minh chứng Link & QR'
                  : 'Chỉnh sửa minh chứng Link & QR'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setFormModal((prev) => ({ ...prev, isOpen: false }))
                }
                aria-label="Đóng cửa sổ"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-stone-700">
                    Nhãn phân loại
                  </label>
                  <input
                    type="text"
                    value={formModal.badge}
                    onChange={(e) =>
                      setFormModal((prev) => ({
                        ...prev,
                        badge: e.target.value,
                      }))
                    }
                    placeholder="VD: Video quy trình, Video phỏng vấn..."
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-stone-700">
                    Ngày cập nhật
                  </label>
                  <input
                    type="date"
                    value={formModal.date}
                    onChange={(e) =>
                      setFormModal((prev) => ({
                        ...prev,
                        date: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Tiêu đề minh chứng
                </label>
                <input
                  type="text"
                  required
                  value={formModal.title}
                  onChange={(e) =>
                    setFormModal((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="VD: Video quá trình làm các sản phẩm của dự án Hạt Lành Tràng Xá"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Mô tả ngắn
                </label>
                <textarea
                  rows={2}
                  value={formModal.description}
                  onChange={(e) =>
                    setFormModal((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="VD: Quá trình tạo nên thương hiệu Hạt Lành Tràng Xá"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Đường dẫn URL (YouTube, Google Drive hoặc Link sản phẩm)
                </label>
                <input
                  type="url"
                  required
                  value={formModal.url}
                  onChange={(e) =>
                    setFormModal((prev) => ({ ...prev, url: e.target.value }))
                  }
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50 p-3">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold text-stone-700">
                    Chữ hiển thị trên nút bấm
                  </label>
                  <input
                    type="text"
                    value={formModal.actionLabel}
                    onChange={(e) =>
                      setFormModal((prev) => ({
                        ...prev,
                        actionLabel: e.target.value,
                      }))
                    }
                    placeholder="VD: Xem video hoặc Mở liên kết"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                {/* Xem trước mã QR tự sinh */}
                <div className="flex flex-col items-center rounded-xl border border-stone-200 bg-white p-2">
                  <img
                    src={getQrImageUrl(formModal.url)}
                    alt="Xem trước mã QR"
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 object-contain"
                  />
                  <span className="mt-1 text-[10px] font-bold text-[#234A34]">
                    QR tự động
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormModal((prev) => ({ ...prev, isOpen: false }))
                  }
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#274734] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D3627] cursor-pointer"
                >
                  Lưu minh chứng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA MINH CHỨNG LINK & QR */}
      {isAdmin && pendingDelete && (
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
              <h3 className="font-extrabold text-base text-[#1A2E22]">
                Xác nhận xóa Link &amp; QR
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa minh chứng{' '}
                <strong className="text-[#1A2E22]">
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
                Xóa minh chứng
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default LinkQrEvidenceSection;
