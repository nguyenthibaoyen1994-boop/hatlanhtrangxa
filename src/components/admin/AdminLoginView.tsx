import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';

interface AdminLoginViewProps {
  mode: 'page' | 'modal';
  onLogin: (username: string, password: string) => Promise<void>;
  onCancel: () => void;
}

export function AdminLoginView({ mode, onLogin, onCancel }: AdminLoginViewProps) {
  const [username, setUsername] = useState('Hạt Lành Tràng Xá');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onLogin(username, password);
      setPassword('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Mật khẩu chưa chính xác. Vui lòng nhập: giatrivang'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formCard = (
    <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-emerald-100 overflow-hidden">
      {/* Header */}
      <div className="bg-emerald-800 px-5 py-4 text-white flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base">Cổng Đăng Nhập Quản Trị (Admin)</h3>
          <p className="text-xs text-emerald-100 mt-0.5">
            Dự án khởi nghiệp Hạt Lành Tràng Xá – SV_STARTUP 2026
          </p>
        </div>
        {mode === 'modal' && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Đóng cửa sổ đăng nhập"
            className="text-emerald-200 hover:text-white text-xl font-bold leading-none px-1 cursor-pointer"
          >
            ×
          </button>
        )}
      </div>

      {/* Form đăng nhập */}
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div>
          <label
            htmlFor="admin-username"
            className="block text-xs font-bold text-gray-700 uppercase mb-1"
          >
            Tên đăng nhập
          </label>
          <input
            id="admin-username"
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-emerald-50/50 text-emerald-950 font-semibold text-sm focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-bold text-gray-700 uppercase mb-1"
          >
            Mật khẩu
          </label>
          <div className="relative">
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-emerald-600"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-emerald-800 cursor-pointer"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Dòng thông tin Demo mật khẩu cho giám khảo */}
          <div className="mt-2 flex items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <span className="text-xs text-amber-900">
              Demo mật khẩu là:{' '}
              <strong className="font-mono text-emerald-800">giatrivang</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setPassword('giatrivang');
                setError('');
              }}
              className="text-[11px] font-bold bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1 rounded-lg transition cursor-pointer shrink-0"
            >
              Điền nhanh
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-600 font-medium">
            {error}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
          >
            {submitting ? 'Đang xác thực...' : 'Đăng nhập Admin'}
          </button>
        </div>

        {mode === 'page' && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#526355] hover:text-emerald-800 pt-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Gian hàng khách xem</span>
          </button>
        )}
      </form>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Cổng Đăng Nhập Quản Trị (Admin)"
      >
        <div className="absolute inset-0" onClick={onCancel} aria-hidden="true" />
        <div className="relative z-10 w-full max-w-md">{formCard}</div>
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#FFFDF7]">
      {formCard}
    </main>
  );
}
