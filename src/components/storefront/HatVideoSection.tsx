import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';
import { compressImageForCloud } from '../../utils/imageCompression';

const STORAGE_KEY_VIDEOS = 'hatlanh_videos_metadata_v1';
const DB_NAME = 'HatLanhVideoStorage';
const STORE_NAME = 'videoFiles';

export interface HatVideoItem {
  id: string;
  title: string;
  caption: string;
  description?: string;
  badge?: string;
  sourceType: 'url' | 'file';
  videoUrl: string;
  url?: string;
  thumbnailUrl: string;
  thumbnail_url?: string;
  thumbnail?: string;
  fileName?: string;
}

interface ActivePlayerState {
  title: string;
  caption: string;
  type: 'iframe' | 'video' | 'empty';
  src: string | null;
  isBlobUrl?: boolean;
}

interface VideoFormModalState {
  isOpen: boolean;
  mode: 'add' | 'edit';
  id: string | null;
  title: string;
  caption: string;
  sourceType: 'url' | 'file';
  videoUrl: string;
  thumbnailUrl: string;
  selectedFile: File | null;
  fileName: string;
}

// Hỗ trợ lưu tệp video tải từ máy tính vào IndexedDB để không giới hạn dung lượng
function openVideoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveVideoBlob(id: string, file: File): Promise<void> {
  const db = await openVideoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getVideoBlobUrl(id: string): Promise<string | null> {
  try {
    const db = await openVideoDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        if (req.result instanceof Blob) {
          resolve(URL.createObjectURL(req.result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function deleteVideoBlob(id: string): Promise<void> {
  try {
    const db = await openVideoDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore IndexedDB unavailability
  }
}

// Nén nhẹ ảnh bìa thumbnail để tránh vượt giới hạn localStorage
function compressThumbnail(
  file: File,
  maxWidth = 800,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(event.target?.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(event.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Chuyển đổi link YouTube hoặc Google Drive sang link nhúng phát trực tiếp (chỉ chấp nhận http/https)
function parseEmbedUrl(
  url: string
): { type: 'iframe' | 'video'; src: string } | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;

  // YouTube (watch, youtu.be, shorts, embed)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`,
    };
  }

  // Google Drive (/file/d/ID/view)
  const driveMatch = trimmed.match(
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/
  );
  if (driveMatch && driveMatch[1]) {
    return {
      type: 'iframe',
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
    };
  }

  // Link video MP4 / WebM trực tiếp
  return { type: 'video', src: trimmed };
}

function resolveVideoThumbnailUrl(item: Partial<HatVideoItem>): string {
  const direct = String(
    item.thumbnail_url || item.thumbnailUrl || item.thumbnail || ''
  ).trim();
  if (direct) return direct;

  const rawUrl = String(item.videoUrl || item.url || '').trim();
  if (!rawUrl) return '';

  const ytMatch = rawUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return `https://i.ytimg.com/vi/${ytMatch[1]}/hqdefault.jpg`;
  }

  const driveMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w800`;
  }

  return '';
}

const DEFAULT_VIDEOS: HatVideoItem[] = [
  {
    id: 'vid-1',
    title: 'Tuyển chọn & sơ chế lạc đỏ, vừng đen Tràng Xá',
    caption:
      'Quy trình làm sạch và phơi sấy tự nhiên giữ trọn vị bùi nguyên bản.',
    sourceType: 'url',
    videoUrl: '',
    thumbnailUrl: '',
  },
  {
    id: 'vid-2',
    title: 'Rang thủ công & phối trộn tỷ lệ chuẩn',
    caption:
      'Kiểm soát nhiệt độ đều tay cho muối vừng, bột ngũ cốc và kẹo lạc.',
    sourceType: 'url',
    videoUrl: '',
    thumbnailUrl: '',
  },
  {
    id: 'vid-3',
    title: 'Đóng gói & dán tem QR truy xuất nguồn gốc',
    caption:
      'Minh bạch thông tin lô sản xuất trước khi trao tới tay khách hàng.',
    sourceType: 'url',
    videoUrl: '',
    thumbnailUrl: '',
  },
];

interface HatVideoSectionProps {
  isAdminProp?: boolean;
  showToast?: (msg: string) => void;
}

export function HatVideoSection({
  isAdminProp,
  showToast = () => {},
}: HatVideoSectionProps) {
  const isAdmin = Boolean(isAdminProp);

  const [videos, setVideos] = useState<HatVideoItem[]>(() => {
    const cached = getCachedSiteContent().videos;
    if (Array.isArray(cached) && cached.length > 0) {
      return cached as HatVideoItem[];
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VIDEOS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return DEFAULT_VIDEOS;
    } catch {
      return DEFAULT_VIDEOS;
    }
  });

  useEffect(() => {
    const onSiteContentUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentData>).detail;
      if (detail && Array.isArray(detail.videos)) {
        setVideos(detail.videos as HatVideoItem[]);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VIDEOS, JSON.stringify(videos));
    } catch {
      showToast('Bộ nhớ trình duyệt gần đầy, hãy dùng ảnh nền video nhẹ hơn.');
    }
  }, [videos, showToast]);

  const [activePlayer, setActivePlayer] = useState<ActivePlayerState | null>(
    null
  );
  const [pendingDelete, setPendingDelete] = useState<HatVideoItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [formModal, setFormModal] = useState<VideoFormModalState>({
    isOpen: false,
    mode: 'add',
    id: null,
    title: '',
    caption: '',
    sourceType: 'url',
    videoUrl: '',
    thumbnailUrl: '',
    selectedFile: null,
    fileName: '',
  });

  const closePlayer = () => {
    setActivePlayer((prev) => {
      if (prev?.isBlobUrl && prev.src) {
        URL.revokeObjectURL(prev.src);
      }
      return null;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePlayer();
        setFormModal((prev) => ({ ...prev, isOpen: false }));
        setPendingDelete(null);
      }
    };
    if (activePlayer || formModal.isOpen || pendingDelete) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePlayer, formModal.isOpen, pendingDelete]);

  const handleOpenVideo = async (item: HatVideoItem) => {
    if (item.sourceType === 'file') {
      const blobUrl = await getVideoBlobUrl(item.id);
      if (blobUrl) {
        setActivePlayer({
          title: item.title,
          caption: item.caption,
          type: 'video',
          src: blobUrl,
          isBlobUrl: true,
        });
        return;
      }
    }

    const resolvedUrl = item.videoUrl || item.url || '';
    const resolvedCaption = item.caption || item.description || '';

    if (resolvedUrl) {
      const parsed = parseEmbedUrl(resolvedUrl);
      if (parsed) {
        setActivePlayer({
          title: item.title,
          caption: resolvedCaption,
          type: parsed.type,
          src: parsed.src,
        });
        return;
      }
    }

    setActivePlayer({
      title: item.title || 'Video quá trình sản xuất',
      caption: resolvedCaption,
      type: 'empty',
      src: null,
    });
  };

  const openAddModal = () => {
    if (!isAdmin) return;
    setFormModal({
      isOpen: true,
      mode: 'add',
      id: null,
      title: '',
      caption: '',
      sourceType: 'url',
      videoUrl: '',
      thumbnailUrl: '',
      selectedFile: null,
      fileName: '',
    });
  };

  const openEditModal = (item: HatVideoItem) => {
    if (!isAdmin) return;
    setFormModal({
      isOpen: true,
      mode: 'edit',
      id: item.id,
      title: item.title || '',
      caption: item.caption || item.description || '',
      sourceType: item.sourceType || 'url',
      videoUrl: item.videoUrl || item.url || '',
      thumbnailUrl: item.thumbnail_url || item.thumbnailUrl || item.thumbnail || '',
      selectedFile: null,
      fileName: item.fileName || '',
    });
  };

  const handleThumbnailUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageForCloud(file, 800, 0.75);
      setFormModal((prev) => ({ ...prev, thumbnailUrl: compressed }));
    } catch {
      try {
        const fallback = await compressThumbnail(file, 800, 0.75);
        setFormModal((prev) => ({ ...prev, thumbnailUrl: fallback }));
      } catch {
        showToast('Không thể đọc ảnh bìa video, vui lòng thử lại.');
      }
    }
    e.currentTarget.value = '';
  };

  const handleSaveVideo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin) return;

    const recordId =
      formModal.mode === 'add' || !formModal.id
        ? `vid-${Date.now()}`
        : formModal.id;

    setIsSaving(true);
    try {
      if (formModal.sourceType === 'file' && formModal.selectedFile) {
        await saveVideoBlob(recordId, formModal.selectedFile);
      }

      const cleanUrl = formModal.sourceType === 'url' ? formModal.videoUrl.trim() : '';
      const resolvedThumb =
        formModal.thumbnailUrl.trim() ||
        resolveVideoThumbnailUrl({ videoUrl: cleanUrl });

      const newRecord: HatVideoItem = {
        id: recordId,
        title: formModal.title.trim(),
        caption: formModal.caption.trim(),
        description: formModal.caption.trim(),
        sourceType: formModal.sourceType,
        videoUrl: cleanUrl,
        url: cleanUrl,
        thumbnailUrl: resolvedThumb,
        thumbnail_url: resolvedThumb,
        thumbnail: resolvedThumb,
        fileName:
          formModal.sourceType === 'file'
            ? formModal.selectedFile?.name || formModal.fileName
            : '',
      };

      const next =
        formModal.mode === 'add'
          ? [...videos, newRecord]
          : videos.map((v) => (v.id === recordId ? newRecord : v));

      setVideos(next);
      setFormModal((prev) => ({ ...prev, isOpen: false }));
      const res = await upsertSiteContentPatch({ videos: next });
      showToast(res.ok ? CLOUD_SAVED_TOAST : `Đã lưu video "${newRecord.title}".`);
    } catch {
      showToast('Lỗi lưu tệp video vào trình duyệt, vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isAdmin || !pendingDelete) return;
    await deleteVideoBlob(pendingDelete.id);
    const next = videos.filter((v) => v.id !== pendingDelete.id);
    setVideos(next);
    setPendingDelete(null);
    const res = await upsertSiteContentPatch({ videos: next });
    showToast(res.ok ? CLOUD_SAVED_TOAST : 'Đã xóa thẻ video.');
  };

  return (
    <section
      id="hat-video"
      aria-labelledby="hat-video-heading"
      className="w-full rounded-3xl bg-[#F7F6F0]/90 backdrop-blur-sm px-5 py-10 sm:px-8 lg:px-10 border border-emerald-900/10 shadow-2xs scroll-mt-24"
    >
      {/* Tiêu đề mục */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#2E5A40]">
            HẠT VIDEO
          </p>
          <h2
            id="hat-video-heading"
            className="font-display text-2xl font-extrabold tracking-tight text-[#1A2E22] sm:text-3xl lg:text-[36px] lg:leading-tight"
          >
            Nhìn thấy quá trình, không chỉ đọc mô tả.
          </h2>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#23382B] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#19291F] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm video mới</span>
          </button>
        )}
      </div>

      {/* Hàng thẻ video cuộn ngang trên mobile / lưới 3 cột trên desktop */}
      <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
        {videos.map((item) => {
          const resolvedUrl = item.videoUrl || item.url || '';
          const resolvedThumb = resolveVideoThumbnailUrl(item);
          const resolvedCaption = item.caption || item.description || '';
          const hasVideo =
            Boolean(resolvedUrl) ||
            (item.sourceType === 'file' && Boolean(item.fileName));

          return (
            <article
              key={item.id}
              className="flex min-w-[290px] flex-1 snap-start flex-col justify-between rounded-[28px] border border-stone-200/80 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:min-w-[340px] md:min-w-0"
            >
              <div>
                {/* Khung hiển thị ảnh bìa video + lớp phủ tối nhẹ + nút Play vàng */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenVideo(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      void handleOpenVideo(item);
                    }
                  }}
                  className="relative h-56 w-full rounded-[20px] bg-[#165B33] overflow-hidden group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  {/* 1. Hiển thị ảnh đại diện nếu có */}
                  {resolvedThumb && (
                    <img
                      src={resolvedThumb}
                      alt={item.title || 'Video dự án'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}

                  {/* 2. Lớp phủ tối nhẹ để nút Play luôn nổi bật */}
                  <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center">
                    {/* Nhãn "Video dự án" góc trên trái */}
                    <span className="absolute top-3 left-3 bg-white/95 text-[#165B33] text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                      {item.badge || 'Video dự án'}
                    </span>

                    {/* Nút Play tròn màu vàng */}
                    <div className="w-12 h-12 rounded-full border-2 border-[#EAB308] flex items-center justify-center bg-black/20 group-hover:scale-110 transition-transform">
                      <svg
                        className="w-5 h-5 text-[#EAB308] fill-current ml-0.5"
                        viewBox="0 0 24 24"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                    <span className="text-white text-sm font-medium mt-2 drop-shadow">
                      Bấm để phát video
                    </span>
                  </div>
                </div>

                {/* Tiêu đề & mô tả ngắn dưới khung video */}
                {(item.title || resolvedCaption) && (
                  <div className="mt-4 px-1">
                    {item.title && (
                      <h3 className="font-display text-base font-bold text-[#1A2E22] leading-snug">
                        {item.title}
                      </h3>
                    )}
                    {resolvedCaption && (
                      <p className="mt-1 text-sm leading-relaxed text-[#4A5550]">
                        {resolvedCaption}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Thanh công cụ Admin */}
              {isAdmin && (
                <div className="mt-4 flex items-center justify-between border-t border-stone-100 px-1 pt-3">
                  <span className="text-xs font-medium text-stone-500">
                    {hasVideo ? 'Đã gắn video' : 'Chưa gắn video'}
                  </span>
                  <div className="flex items-center gap-2">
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
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* MODAL TRÌNH PHÁT VIDEO KHI BẤM "MỞ VIDEO" */}
      {activePlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hat-video-player-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={closePlayer}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-3xl bg-[#1A2E22] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
              <h3
                id="hat-video-player-title"
                className="text-base font-bold sm:text-lg"
              >
                {activePlayer.title}
              </h3>
              <button
                type="button"
                onClick={closePlayer}
                aria-label="Đóng trình phát video"
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold hover:bg-white/20 cursor-pointer shrink-0"
              >
                <span>Đóng</span>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              {activePlayer.type === 'iframe' && activePlayer.src && (
                <iframe
                  src={activePlayer.src}
                  title={activePlayer.title}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}

              {activePlayer.type === 'video' && activePlayer.src && (
                <video
                  src={activePlayer.src}
                  controls
                  autoPlay
                  className="h-full w-full object-contain"
                />
              )}

              {activePlayer.type === 'empty' && (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center text-white/85">
                  <p className="text-base font-semibold">
                    Video minh chứng quá trình đang được nhóm dự án cập nhật.
                  </p>
                  {isAdmin && (
                    <p className="mt-2 text-xs text-emerald-300">
                      Quản trị viên có thể bấm nút &ldquo;Sửa&rdquo; ở thẻ video để tải tệp từ máy hoặc dán link YouTube/Drive.
                    </p>
                  )}
                </div>
              )}
            </div>

            {activePlayer.caption && (
              <div className="px-6 py-4 text-sm text-white/85 leading-relaxed">
                {activePlayer.caption}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA VIDEO (CHỈ DÀNH CHO ADMIN) */}
      {isAdmin && formModal.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hat-video-form-title"
          onClick={() => setFormModal((prev) => ({ ...prev, isOpen: false }))}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-emerald-200"
          >
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <h3
                id="hat-video-form-title"
                className="text-lg font-bold text-[#1A2E22]"
              >
                {formModal.mode === 'add'
                  ? 'Thêm video quá trình mới'
                  : 'Chỉnh sửa thẻ video'}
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

            <form onSubmit={handleSaveVideo} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Tiêu đề video
                </label>
                <input
                  type="text"
                  required
                  value={formModal.title}
                  onChange={(e) =>
                    setFormModal((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Ví dụ: Quy trình rang vừng thủ công tại Tràng Xá"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Mô tả ngắn (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={formModal.caption}
                  onChange={(e) =>
                    setFormModal((prev) => ({
                      ...prev,
                      caption: e.target.value,
                    }))
                  }
                  placeholder="Mô tả ngắn gọn công đoạn sản xuất..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {/* Chọn nguồn video */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-700">
                  Nguồn video
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormModal((prev) => ({ ...prev, sourceType: 'url' }))
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      formModal.sourceType === 'url'
                        ? 'border-[#23382B] bg-[#23382B] text-white'
                        : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    Dán link YouTube / Drive
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormModal((prev) => ({ ...prev, sourceType: 'file' }))
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      formModal.sourceType === 'file'
                        ? 'border-[#23382B] bg-[#23382B] text-white'
                        : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    Tải video từ máy tính
                  </button>
                </div>
              </div>

              {formModal.sourceType === 'url' ? (
                <div>
                  <label className="mb-1 block text-sm font-semibold text-stone-700">
                    Đường dẫn video (YouTube, Google Drive hoặc MP4)
                  </label>
                  <input
                    type="url"
                    value={formModal.videoUrl}
                    onChange={(e) =>
                      setFormModal((prev) => ({
                        ...prev,
                        videoUrl: e.target.value,
                      }))
                    }
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-sm font-semibold text-stone-700">
                    Chọn tệp video từ thiết bị (.mp4, .mov, .webm)
                  </label>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setFormModal((prev) => ({
                          ...prev,
                          selectedFile: file,
                          fileName: file.name,
                        }));
                      }
                    }}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-800"
                  />
                  {formModal.fileName && (
                    <p className="mt-1 text-xs text-emerald-700 font-medium">
                      Tệp đã chọn: {formModal.fileName}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-semibold text-stone-700">
                  Ảnh nền đại diện khung video (tùy chọn)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailUpload}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-stone-700"
                />
                {formModal.thumbnailUrl && (
                  <div className="mt-2 flex items-center justify-between bg-[#F0FDF4] p-2 rounded-xl border border-emerald-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={formModal.thumbnailUrl}
                        alt="Xem trước ảnh bìa video"
                        referrerPolicy="no-referrer"
                        className="w-12 h-9 rounded-lg object-cover shrink-0 border border-emerald-200"
                      />
                      <span className="text-xs font-semibold text-emerald-800 truncate">
                        Đã chọn ảnh bìa video
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFormModal((prev) => ({ ...prev, thumbnailUrl: '' }))
                      }
                      className="text-xs font-bold text-rose-700 hover:underline px-2 py-1 cursor-pointer shrink-0"
                    >
                      Xóa ảnh
                    </button>
                  </div>
                )}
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
                  disabled={isSaving}
                  className="rounded-xl bg-[#23382B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#18271E] disabled:bg-stone-300 cursor-pointer"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA THẺ VIDEO (THAY THẾ WINDOW.CONFIRM) */}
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
                Xác nhận xóa thẻ video
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa thẻ video{' '}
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
                Xóa video
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default HatVideoSection;
