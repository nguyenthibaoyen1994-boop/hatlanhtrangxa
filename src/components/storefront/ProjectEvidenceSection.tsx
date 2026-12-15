import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Lock,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';
import { compressImageForCloud } from '../../utils/imageCompression';

const EVIDENCE_KEY = 'hltx_admin_evidence_photos_v1';

export interface EvidencePhotoItem {
  id: string;
  title: string;
  note: string;
  date: string;
  imageUrl: string;
  tag?: string;
  location?: string;
}

interface UploadFormState {
  title: string;
  note: string;
  date: string;
  previews: string[];
}

interface AdminEvidenceGalleryProps {
  isAuthenticated: boolean;
  showToast?: (msg: string) => void;
}

export function AdminEvidenceGallery({
  isAuthenticated,
  showToast = () => {},
}: AdminEvidenceGalleryProps) {
  const [photos, setPhotos] = useState<EvidencePhotoItem[]>(() => {
    const cached = getCachedSiteContent().evidencePhotos;
    if (Array.isArray(cached)) return cached;
    try {
      const saved = localStorage.getItem(EVIDENCE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  });

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<EvidencePhotoItem | null>(
    null
  );
  const [pendingDelete, setPendingDelete] = useState<EvidencePhotoItem | null>(
    null
  );
  const [isProcessing, setIsProcessing] = useState(false);

  const [uploadForm, setUploadForm] = useState<UploadFormState>({
    title: '',
    note: '',
    date: new Date().toLocaleDateString('vi-VN'),
    previews: [],
  });

  useEffect(() => {
    try {
      localStorage.setItem(EVIDENCE_KEY, JSON.stringify(photos));
    } catch {
      showToast(
        'Bộ nhớ trình duyệt gần đầy, hãy xóa bớt ảnh cũ hoặc chọn ảnh nhẹ hơn.'
      );
    }
  }, [photos, showToast]);

  // Đồng bộ Realtime từ Supabase site_content (id = 'main_config')
  useEffect(() => {
    const onRemoteContent = (ev: Event) => {
      const detail = (ev as CustomEvent<SiteContentData>).detail;
      if (Array.isArray(detail?.evidencePhotos)) {
        setPhotos(detail.evidencePhotos);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onRemoteContent);
    return () => window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onRemoteContent);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsUploadModalOpen(false);
        setLightboxPhoto(null);
        setPendingDelete(null);
      }
    };
    if (isUploadModalOpen || lightboxPhoto || pendingDelete) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isUploadModalOpen, lightboxPhoto, pendingDelete]);

  // Chặn tuyệt đối nếu không phải Admin
  const handleSelectFiles = async (fileList: FileList | null) => {
    if (!isAuthenticated || !fileList || fileList.length === 0) return;
    setIsProcessing(true);
    try {
      const files = Array.from(fileList);
      const compressed = await Promise.all(
        files.map((f) => compressImageForCloud(f, 800, 0.75))
      );
      setUploadForm((prev) => ({
        ...prev,
        previews: [...prev.previews, ...compressed],
      }));
    } catch {
      showToast('Lỗi khi đọc file ảnh, vui lòng thử lại.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Chỉ Admin mới được đẩy ảnh minh chứng lên danh sách
  const handlePushEvidence = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Chỉ tài khoản Admin mới được phép tải ảnh minh chứng!');
      return;
    }
    if (uploadForm.previews.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 ảnh minh chứng!');
      return;
    }

    const baseTitle =
      uploadForm.title.trim() || 'Minh chứng thực tế Hạt Lành Tràng Xá';
    const newRecords: EvidencePhotoItem[] = uploadForm.previews.map(
      (imgUrl, idx) => ({
        id: `ev-${Date.now()}-${idx}`,
        title:
          uploadForm.previews.length > 1
            ? `${baseTitle} (${idx + 1})`
            : baseTitle,
        note: uploadForm.note.trim(),
        date: uploadForm.date || new Date().toLocaleDateString('vi-VN'),
        imageUrl: imgUrl,
      })
    );

    const nextPhotos = [...newRecords, ...photos];
    setPhotos(nextPhotos);
    setUploadForm({
      title: '',
      note: '',
      date: new Date().toLocaleDateString('vi-VN'),
      previews: [],
    });
    setIsUploadModalOpen(false);
    const res = await upsertSiteContentPatch({ evidencePhotos: nextPhotos });
    showToast(res.ok ? CLOUD_SAVED_TOAST : `Đã đẩy ${newRecords.length} ảnh minh chứng lên cục bộ!`);
  };

  // Chỉ Admin mới được xóa ảnh minh chứng
  const handleConfirmDeletePhoto = async () => {
    if (!isAuthenticated || !pendingDelete) return;
    const nextPhotos = photos.filter((p) => p.id !== pendingDelete.id);
    setPhotos(nextPhotos);
    if (lightboxPhoto?.id === pendingDelete.id) setLightboxPhoto(null);
    setPendingDelete(null);
    const res = await upsertSiteContentPatch({ evidencePhotos: nextPhotos });
    showToast(res.ok ? CLOUD_SAVED_TOAST : 'Đã xóa ảnh minh chứng.');
  };

  return (
    <section
      id="minh-chung-du-an"
      aria-labelledby="evidence-gallery-heading"
      className="bg-white/90 backdrop-blur-sm rounded-3xl p-5 sm:p-8 border-2 border-emerald-400/60 shadow-sm space-y-6 scroll-mt-32"
    >
      {/* Tiêu đề & Nút đẩy minh chứng (chỉ hiện với Admin) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-100 pb-4">
        <div>
          <p className="text-[11px] font-black tracking-widest uppercase text-[#16A34A]">
            MINH CHỨNG DỰ ÁN (
            <span className="font-mono tabular-nums">{photos.length}</span> ẢNH)
          </p>
          <h2
            id="evidence-gallery-heading"
            className="font-display text-xl sm:text-2xl font-black text-[#14532D] mt-1 leading-snug"
          >
            MỘT LỜI NÓI KHÔNG BẰNG MỘT LẦN TRẢI NGHIỆM TUYỆT VỜI
          </h2>
        </div>

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-2 bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-2xl shadow-md shrink-0 whitespace-nowrap transition-colors cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            <span>Tải ảnh minh chứng lên</span>
          </button>
        )}
      </div>

      {/* Lưới ảnh minh chứng */}
      {photos.length === 0 ? (
        <div className="text-center py-12 bg-[#F0FDF4] rounded-2xl border border-dashed border-emerald-300 px-4">
          <Camera className="w-9 h-9 text-[#16A34A] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#14532D]">
            Chưa có ảnh minh chứng nào được tải lên.
          </p>
          {isAuthenticated && (
            <p className="text-xs text-[#16A34A] mt-1">
              Bấm nút <strong>&ldquo;Tải ảnh minh chứng lên&rdquo;</strong> ở góc trên để đẩy ảnh từ máy tính hoặc điện thoại.
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Khu vực Minh chứng thực tế - Lướt ngang (Mobile & Tablet) */}
          <div className="lg:hidden py-1 -mx-5 sm:-mx-8">
            <div className="flex items-center justify-between px-4 sm:px-8 mb-2">
              <h3 className="text-base font-bold text-emerald-900">
                Minh chứng thực tế
              </h3>
              <span className="text-xs text-emerald-600 font-medium whitespace-nowrap shrink-0">
                Vuốt sang ngang ({photos.length}) →
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 sm:px-8 pb-3 snap-x snap-mandatory">
              {photos.map((item, index) => (
                <article
                  key={item.id || index}
                  className="snap-center shrink-0 w-[260px] sm:w-[280px] bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="relative h-40 w-full bg-emerald-50 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onClick={() => setLightboxPhoto(item)}
                      className="w-full h-full object-cover cursor-zoom-in"
                    />
                    <span className="absolute top-2 left-2 bg-emerald-600/90 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      {item.tag || 'Minh chứng thực tế'}
                    </span>
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/95 hover:bg-rose-100 text-rose-700 shadow-sm cursor-pointer transition-colors"
                        title="Xóa minh chứng"
                        aria-label={`Xóa minh chứng ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3
                        onClick={() => setLightboxPhoto(item)}
                        className="font-bold text-gray-800 text-sm line-clamp-2 cursor-pointer hover:text-emerald-700"
                      >
                        {item.title}
                      </h3>
                      {item.note && (
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                          {item.note}
                        </p>
                      )}
                    </div>
                    {item.date && (
                      <span className="text-[11px] text-emerald-700 font-medium mt-2 block">
                        📍 {item.location || 'Tràng Xá'} • {item.date}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Lưới 3 cột đầy đủ trên Desktop (>= 1024px) */}
          <div className="hidden lg:grid lg:grid-cols-3 gap-5">
            {photos.map((item) => (
              <article
                key={item.id}
                className="group bg-[#F0FDF4] rounded-3xl border border-emerald-300/80 overflow-hidden shadow-2xs hover:shadow-md hover:border-[#16A34A] transition-all"
              >
                <div className="relative h-56 bg-[#DCFCE7] overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onClick={() => setLightboxPhoto(item)}
                    className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-300"
                  />

                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(item)}
                    className="absolute bottom-2.5 right-2.5 p-2 rounded-xl bg-black/55 hover:bg-black/75 text-white cursor-pointer transition-colors"
                    title="Phóng to"
                    aria-label={`Phóng to ảnh ${item.title}`}
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>

                  {/* Nút xóa chỉ hiện khi Admin đăng nhập */}
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      className="absolute top-2.5 right-2.5 p-2 rounded-xl bg-white/95 hover:bg-rose-100 text-rose-700 shadow-sm cursor-pointer transition-colors"
                      title="Xóa minh chứng"
                      aria-label={`Xóa minh chứng ${item.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="p-4 space-y-1">
                  <p className="font-mono tabular-nums text-[11px] font-bold text-[#16A34A]">
                    {item.date}
                  </p>
                  <h3 className="font-display font-extrabold text-sm sm:text-base text-[#14532D] leading-snug">
                    {item.title}
                  </h3>
                  {item.note && (
                    <p className="text-xs text-[#1E2E20] leading-relaxed">
                      {item.note}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* MODAL ĐẨY ẢNH MINH CHỨNG (CHỈ RENDER KHI LÀ ADMIN) */}
      {isAuthenticated && isUploadModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-upload-evidence-title"
          onClick={() => setIsUploadModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handlePushEvidence}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-sm my-auto border border-emerald-300"
          >
            <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
              <h3
                id="admin-upload-evidence-title"
                className="font-extrabold text-base text-[#14532D] flex items-center gap-2"
              >
                <Lock className="w-4 h-4 text-[#16A34A]" />
                <span>Admin Tải Ảnh Minh Chứng Lên</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                aria-label="Đóng cửa sổ"
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="cursor-pointer flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl border-2 border-dashed border-[#22C55E] bg-[#F0FDF4] hover:bg-[#DCFCE7] transition-colors text-center">
              <ImagePlus className="w-7 h-7 text-[#16A34A]" />
              <span className="font-bold text-sm text-[#14532D]">
                {isProcessing
                  ? 'Đang xử lý ảnh...'
                  : 'Chọn 1 hoặc nhiều ảnh từ máy tính / điện thoại'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleSelectFiles(e.target.files);
                  e.currentTarget.value = '';
                }}
              />
            </label>

            {uploadForm.previews.length > 0 && (
              <div className="grid grid-cols-4 gap-2 max-h-36 overflow-y-auto p-2 bg-[#F0FDF4] rounded-2xl">
                {uploadForm.previews.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative h-16 rounded-xl overflow-hidden border border-emerald-300"
                  >
                    <img
                      src={src}
                      alt={`Xem trước ảnh minh chứng ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setUploadForm((prev) => ({
                          ...prev,
                          previews: prev.previews.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label={`Bỏ ảnh ${idx + 1}`}
                      className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <input
              required
              placeholder="Tiêu đề minh chứng (VD: Khách hàng trải nghiệm muối vừng 500g) *"
              value={uploadForm.title}
              onChange={(e) =>
                setUploadForm({ ...uploadForm, title: e.target.value })
              }
              className="w-full p-2.5 rounded-xl border border-emerald-300 focus:outline-none focus:border-[#16A34A]"
            />

            <textarea
              rows={2}
              placeholder="Ghi chú ngắn (tùy chọn)..."
              value={uploadForm.note}
              onChange={(e) =>
                setUploadForm({ ...uploadForm, note: e.target.value })
              }
              className="w-full p-2.5 rounded-xl border border-emerald-300 focus:outline-none focus:border-[#16A34A]"
            />

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#16A34A] hover:bg-[#15803D] disabled:bg-stone-300 text-white font-bold py-3 rounded-xl transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Đẩy {uploadForm.previews.length || ''} Ảnh Minh Chứng Lên
              </span>
            </button>
          </form>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA ẢNH MINH CHỨNG (THAY THẾ WINDOW.CONFIRM) */}
      {isAuthenticated && pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-emerald-200 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-extrabold text-base text-[#14532D]">
                Xác nhận xóa ảnh minh chứng
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa ảnh{' '}
                <strong className="text-[#14532D]">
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
                onClick={handleConfirmDeletePhoto}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Xóa ảnh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PHÓNG TO ẢNH KHI KHÁCH BẤM VÀO */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl"
          >
            <div className="relative bg-black max-h-[75vh] flex items-center justify-center">
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Đóng xem ảnh lớn"
                className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <p className="font-mono tabular-nums text-xs font-bold text-[#16A34A]">
                {lightboxPhoto.date}
              </p>
              <h3 className="font-display font-extrabold text-base text-[#14532D] mt-0.5">
                {lightboxPhoto.title}
              </h3>
              {lightboxPhoto.note && (
                <p className="text-sm text-[#1E2E20] mt-1 leading-relaxed">
                  {lightboxPhoto.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export { AdminEvidenceGallery as ProjectEvidenceSection };
export default AdminEvidenceGallery;
