/**
 * Admin Authentication Service (LocalStorage-backed, Supabase Auth-ready)
 *
 * Khi chuyển sang Supabase, chỉ cần thay hàm login & getSession
 * bằng supabase.auth.signInWithPassword() và supabase.auth.getSession().
 */

const AUTH_STORAGE_KEY = 'hltx_admin_auth';
const AUTH_USER_KEY = 'hltx_admin_user';

const ALLOWED_USERNAMES = ['hạt lành tràng xá', 'hat lanh trang xa', 'admin', 'baoyen'];
const ADMIN_PASSCODE = 'giatrivang';
const ADMIN_DISPLAY_NAME = 'HẠT LÀNH TRÀNG XÁ';

const normalizeUsername = (str = '') =>
  str
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

export interface AdminSession {
  authenticated: boolean;
  displayName: string;
  username: string;
}

export const authService = {
  getSession(): AdminSession {
    if (typeof window === 'undefined') {
      return { authenticated: false, displayName: '', username: '' };
    }
    const isAuth = window.localStorage.getItem(AUTH_STORAGE_KEY) === 'true';
    const username = window.localStorage.getItem(AUTH_USER_KEY) || 'hạt lành tràng xá';
    return {
      authenticated: isAuth,
      displayName: ADMIN_DISPLAY_NAME,
      username,
    };
  },

  async login(usernameInput: string, passwordInput: string): Promise<AdminSession> {
    const cleanUser = normalizeUsername(usernameInput || 'Hạt Lành Tràng Xá');
    const cleanPass = passwordInput.trim().toLowerCase();
    if (!ALLOWED_USERNAMES.includes(cleanUser) || cleanPass !== ADMIN_PASSCODE) {
      throw new Error('Mật khẩu chưa chính xác. Vui lòng nhập: giatrivang');
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(AUTH_STORAGE_KEY, 'true');
      window.localStorage.setItem(AUTH_USER_KEY, cleanUser);
    }
    return {
      authenticated: true,
      displayName: ADMIN_DISPLAY_NAME,
      username: cleanUser,
    };
  },

  async logout(): Promise<void> {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
    }
  },
};
