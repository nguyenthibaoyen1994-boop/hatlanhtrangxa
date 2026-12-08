import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  MessageSquareHeart,
  Phone,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import {
  CLOUD_SAVED_TOAST,
  getCachedSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
  SiteContentData,
  upsertSiteContentPatch,
} from '../../services/siteContentService';

const STORAGE_KEY_MESSAGES = 'hltx_project_messages_v1';

export interface ProjectMessage {
  id: string;
  sender_name: string;
  sender_role: string;
  phone?: string;
  content: string;
  created_at: string;
}

const DEFAULT_ROLE = 'Khách hàng yêu nông sản sạch';

const ROLE_SUGGESTIONS = [
  'Khách hàng yêu nông sản sạch',
  'Phụ huynh / Giáo viên',
  'Học sinh / Bạn trẻ',
  'Đối tác & Người đồng hành',
];

const INITIAL_MESSAGES: ProjectMessage[] = [
  {
    id: 'msg-seed-1',
    sender_name: 'Chị Nguyễn Lan Hương',
    sender_role: 'Khách hàng yêu nông sản sạch',
    phone: '',
    content:
      'Muối vừng truyền thống Tràng Xá 500g rất thơm và bùi, hạt lạc đỏ Tràng Xá giòn ngọt tự nhiên. Ủng hộ dự án khởi nghiệp xanh của các em học sinh!',
    created_at: '2026-12-03T08:30:00.000Z',
  },
  {
    id: 'msg-seed-2',
    sender_name: 'Thầy Phạm Minh Tuấn',
    sender_role: 'Phụ huynh / Giáo viên',
    phone: '',
    content:
      'Rất ấn tượng với mã QR truy xuất từng mẻ rang và câu chuyện nông sản quê hương. Chúc nhóm dự án Hạt Lành Tràng Xá ngày càng lan tỏa giá trị vàng!',
    created_at: '2026-12-04T02:15:00.000Z',
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface ProjectMessagesSectionProps {
  isAuthenticated: boolean;
  showToast?: (msg: string) => void;
}

export function ProjectMessagesSection({
  isAuthenticated,
  showToast = () => {},
}: ProjectMessagesSectionProps) {
  const [messages, setMessages] = useState<ProjectMessage[]>(() => {
    const cached = getCachedSiteContent().projectMessages;
    if (Array.isArray(cached) && cached.length > 0) {
      return cached as ProjectMessage[];
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MESSAGES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return INITIAL_MESSAGES;
    } catch {
      return INITIAL_MESSAGES;
    }
  });

  const [senderName, setSenderName] = useState('');
  const [senderRole, setSenderRole] = useState(DEFAULT_ROLE);
  const [phone, setPhone] = useState('');
  const [content, setContent] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProjectMessage | null>(
    null
  );

  useEffect(() => {
    const onSiteContentUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentData>).detail;
      if (detail && Array.isArray(detail.projectMessages)) {
        setMessages(detail.projectMessages as ProjectMessage[]);
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onSiteContentUpdated);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingDelete(null);
    };
    if (pendingDelete) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanName = senderName.trim();
    const cleanContent = content.trim();
    if (!cleanName || !cleanContent) return;

    const newMessage: ProjectMessage = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `msg-${Date.now()}`,
      sender_name: cleanName,
      sender_role: senderRole.trim() || DEFAULT_ROLE,
      phone: phone.trim() || undefined,
      content: cleanContent,
      created_at: new Date().toISOString(),
    };

    const next = [newMessage, ...messages];
    setMessages(next);
    setSenderName('');
    setSenderRole(DEFAULT_ROLE);
    setPhone('');
    setContent('');
    setSubmittedNotice(true);
    upsertSiteContentPatch({ projectMessages: next }).catch(() => {});
    showToast('Cảm ơn bạn đã gửi lời nhắn tới dự án Hạt Lành Tràng Xá!');
    window.setTimeout(() => setSubmittedNotice(false), 3000);
  };

  const handleConfirmDelete = () => {
    if (!isAuthenticated || !pendingDelete) return;
    const next = messages.filter((m) => m.id !== pendingDelete.id);
    setMessages(next);
    setPendingDelete(null);
    upsertSiteContentPatch({ projectMessages: next }).then((res) => {
      showToast(res.ok ? CLOUD_SAVED_TOAST : 'Đã xóa lời nhắn.');
    });
  };

  return (
    <section
      id="loi-nhan-du-an"
      aria-labelledby="project-messages-heading"
      className="rounded-3xl bg-white/90 backdrop-blur-sm border border-emerald-300/80 shadow-xs p-6 sm:p-8 space-y-6 scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-100 pb-5">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#16A34A]">
            <MessageSquareHeart className="w-4 h-4 shrink-0" />
            <span>
              GÓC LỜI NHẮN &amp; CẢM NHẬN (
              <span className="font-mono tabular-nums">{messages.length}</span>{' '}
              LỜI NHẮN)
            </span>
          </p>
          <h2
            id="project-messages-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[#14532D] leading-tight"
          >
            Gửi Lời Nhắn Tới Dự Án Hạt Lành Tràng Xá
          </h2>
          <p className="text-sm text-[#15803D] max-w-2xl leading-relaxed">
            Chia sẻ cảm nhận về hương vị sản phẩm, góp ý cải tiến hoặc lời chúc động viên dành cho nhóm khởi nghiệp Tràng Xá.
          </p>
        </div>
      </div>

      {/* Main 2-Column Layout: Form + Public Message Wall */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Gửi Lời Nhắn */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-[#F0FDF4] border border-emerald-300/80 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[#14532D]">
              Viết lời nhắn của bạn
            </h3>
            {submittedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Đã gửi!</span>
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="msg-sender-name"
              className="block text-xs font-bold text-[#14532D] mb-1"
            >
              Họ và tên *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="msg-sender-name"
                type="text"
                required
                maxLength={80}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="VD: Nguyễn Thị Minh..."
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-white border border-emerald-300 text-sm text-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/25 focus:border-[#16A34A]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="msg-sender-role"
              className="block text-xs font-bold text-[#14532D] mb-1"
            >
              Vai trò / Danh xưng
            </label>
            <input
              id="msg-sender-role"
              type="text"
              maxLength={80}
              value={senderRole}
              onChange={(e) => setSenderRole(e.target.value)}
              placeholder={DEFAULT_ROLE}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-emerald-300 text-sm text-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/25 focus:border-[#16A34A]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {ROLE_SUGGESTIONS.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSenderRole(role)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    senderRole === role
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-white text-[#14532D] border border-emerald-200 hover:bg-[#DCFCE7]'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="msg-phone"
              className="block text-xs font-bold text-[#14532D] mb-1"
            >
              Số điện thoại (tùy chọn — chỉ hiển thị với Admin)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="msg-phone"
                type="tel"
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="VD: 0912 xxx xxx"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-white border border-emerald-300 text-sm font-mono text-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/25 focus:border-[#16A34A]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="msg-content"
              className="block text-xs font-bold text-[#14532D] mb-1"
            >
              Nội dung lời nhắn *
            </label>
            <textarea
              id="msg-content"
              required
              rows={4}
              maxLength={600}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Chia sẻ trải nghiệm sản phẩm hoặc lời nhắn gửi tới nhóm dự án Hạt Lành Tràng Xá..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-emerald-300 text-sm text-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/25 focus:border-[#16A34A]"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-sm py-3 px-5 rounded-xl shadow-sm transition-colors cursor-pointer min-h-[44px]"
          >
            <Send className="w-4 h-4" />
            <span>Gửi lời nhắn công khai</span>
          </button>
        </form>

        {/* Bảng Lời Nhắn Công Khai */}
        <div className="lg:col-span-7 space-y-3.5">
          {messages.length === 0 ? (
            <div className="py-12 text-center rounded-2xl bg-[#F0FDF4] border border-dashed border-emerald-300 px-4 space-y-2">
              <Heart className="w-8 h-8 text-[#16A34A] mx-auto" />
              <p className="text-sm font-bold text-[#14532D]">
                Chưa có lời nhắn nào. Hãy là người đầu tiên gửi lời chúc tới dự án!
              </p>
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[560px] overflow-y-auto pr-1">
              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className="rounded-2xl bg-[#FAF9F5] border border-stone-200/80 p-4 sm:p-5 space-y-3 hover:border-emerald-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#DCFCE7] border border-emerald-300 text-[#15803D] font-extrabold text-xs flex items-center justify-center shrink-0">
                        {getInitials(msg.sender_name)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm sm:text-base text-[#14532D] truncate">
                          {msg.sender_name}
                        </h3>
                        <p className="text-xs font-semibold text-[#16A34A] truncate">
                          {msg.sender_role || DEFAULT_ROLE}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[11px] text-stone-500">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{formatMessageTime(msg.created_at)}</span>
                      </span>

                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={() => setPendingDelete(msg)}
                          title="Xóa lời nhắn"
                          aria-label={`Xóa lời nhắn của ${msg.sender_name}`}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#1E2E20] leading-relaxed whitespace-pre-line">
                    {msg.content}
                  </p>

                  {isAuthenticated && msg.phone && (
                    <p className="text-xs font-mono text-[#15803D] pt-2 border-t border-stone-200/70 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>SĐT người gửi (chỉ Admin thấy): {msg.phone}</span>
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Xác Nhận Xóa Lời Nhắn (Chỉ Admin) */}
      {isAuthenticated && pendingDelete && (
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
              <h3 className="font-extrabold text-base text-[#14532D]">
                Xác nhận xóa lời nhắn
              </h3>
              <p className="text-sm text-stone-600">
                Bạn có chắc muốn xóa lời nhắn của{' '}
                <strong className="text-[#14532D]">
                  {pendingDelete.sender_name}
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
                Xóa lời nhắn
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ProjectMessagesSection;
