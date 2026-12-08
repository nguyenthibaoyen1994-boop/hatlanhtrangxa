import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, X } from 'lucide-react';
import { OFFICIAL_BRAND_LOGO_DATA_URL } from '../../data/brandLogoBase64';

interface AdminLoginViewProps {
  mode: 'page' | 'modal';
  onLogin: (username: string, password: string) => Promise<void>;
  onCancel: () => void;
}

export function AdminLoginView({ mode, onLogin, onCancel }: AdminLoginViewProps) {
  const [username, setUsername] = useState('');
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
      setUsername('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setSubmitting(false);
    }
  };

  const formCard = (
    <form
      onSubmit={handleSubmit}
      className="bg-[#FFFDF7] rounded-2xl border border-[#2E7D32]/20 shadow-xl p-6 sm:p-7 w-full max-w-md space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="w-14 h-14 rounded-full bg-white p-[3px] border-2 border-[#F59E0B]/75 shadow-sm flex items-center justify-center mb-2 overflow-hidden">
            <img
              src={OFFICIAL_BRAND_LOGO_DATA_URL}
              alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
              className="w-full h-full object-contain block"
            />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1C2A1E]">
            Đăng Nhập Quản Trị Viên
          </h2>
          <p className="text-xs text-[#526355]">
            Khu vực dành riêng cho tài khoản <strong className="text-[#1C2A1E]">HẠT LÀNH TRÀNG XÁ</strong>
          </p>
        </div>
        {mode === 'modal' && (
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526355] hover:bg-[#E8F5E9] cursor-pointer"
            aria-label="Đóng cửa sổ đăng nhập"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <div className="space-y-3.5">
        <div>
          <label htmlFor="admin-username" className="block text-xs font-semibold text-[#1C2A1E] mb-1">
            Tên Admin
          </label>
          <input
            id="admin-username"
            type="text"
            required
            autoComplete="username"
            placeholder="Nhập: HẠT LÀNH TRÀNG XÁ"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#2E7D32]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32]"
          />
        </div>

        <div>
          <label htmlFor="admin-password" className="block text-xs font-semibold text-[#1C2A1E] mb-1">
            Mật khẩu đăng nhập
          </label>
          <div className="relative">
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu đăng nhập"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-[#2E7D32]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#526355] hover:text-[#1C2A1E] cursor-pointer"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3 px-4 rounded-lg bg-[#2E7D32] hover:bg-[#1E5622] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
      >
        {submitting ? 'Đang xác thực...' : 'Đăng Nhập Hệ Thống'}
      </button>

      {mode === 'page' && (
        <button
          type="button"
          onClick={onCancel}
          className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#526355] hover:text-[#2E7D32] pt-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Gian hàng khách xem</span>
        </button>
      )}
    </form>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A1E]/50 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-label="Đăng nhập Quản trị viên"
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
