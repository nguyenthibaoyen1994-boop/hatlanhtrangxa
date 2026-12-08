import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseSyncConfig {
  url: string;
  anonKey: string;
}

// URL dự án Supabase (chuẩn hóa bỏ /rest/v1/ để @supabase/supabase-js hoạt động cả REST lẫn Realtime)
export const DEFAULT_SUPABASE_URL = 'https://aaelfroovfjbveebwevc.supabase.co';
// Scoped public browser publishable key cho bảng công khai có RLS (site_content, orders, project_orders)
export const DEFAULT_SUPABASE_ANON_KEY =
  'sb_publishable_pvjmLuB-ies7JzTmOUUczA_y24ahCAK';

const SUPABASE_CFG_KEY = 'hltx_supabase_sync_cfg_v1';

export function normalizeSupabaseProjectUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return DEFAULT_SUPABASE_URL;
  return trimmed.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

export function readSupabaseConfig(): SupabaseSyncConfig {
  const envUrl =
    (typeof import.meta !== 'undefined' &&
      import.meta.env &&
      String(import.meta.env.VITE_SUPABASE_URL || '').trim()) ||
    '';
  const envKey =
    (typeof import.meta !== 'undefined' &&
      import.meta.env &&
      String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()) ||
    '';

  if (envKey) {
    return {
      url: normalizeSupabaseProjectUrl(envUrl || DEFAULT_SUPABASE_URL),
      anonKey: envKey,
    };
  }

  try {
    const raw =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(SUPABASE_CFG_KEY)
        : null;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseSyncConfig>;
      if (parsed?.anonKey) {
        return {
          url: normalizeSupabaseProjectUrl(parsed.url || DEFAULT_SUPABASE_URL),
          anonKey: String(parsed.anonKey).trim(),
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return {
    url: normalizeSupabaseProjectUrl(envUrl || DEFAULT_SUPABASE_URL),
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = readSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) {
    cachedClient = null;
    cachedSignature = '';
    return null;
  }

  const signature = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      realtime: {
        params: {
          eventsPerSecond: 5,
        },
      },
    });
    cachedSignature = signature;
    return cachedClient;
  } catch {
    return null;
  }
}
