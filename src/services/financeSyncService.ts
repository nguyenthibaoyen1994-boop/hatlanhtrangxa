import { Product } from '../types';
import { upsertSiteContentPatch } from './siteContentService';
import { getSupabaseClient } from './supabaseClient';

export interface ProjectFinanceSettings {
  initialCapital: number;
  extraCost: number;
  capitalNote: string;
  updatedAt?: string;
}

export interface ProductPricingRecord {
  product_id: string;
  product_name: string;
  sell_price: number;
  cost_price: number;
  stock_qty: number;
  sold_count?: number;
  updated_at: string;
}

const LOCAL_INITIAL_CAPITAL_KEY = 'hltx_initial_capital_v1';
const LOCAL_FINANCE_SETTINGS_KEY = 'hltx_finance_settings_v1';
const LOCAL_PRODUCT_PRICING_KEY = 'hltx_product_pricing_v1';

export function readLocalFinanceSettings(): ProjectFinanceSettings {
  if (typeof window === 'undefined') {
    return { initialCapital: 0, extraCost: 0, capitalNote: '' };
  }
  try {
    const rawSettings = window.localStorage.getItem(LOCAL_FINANCE_SETTINGS_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as Partial<ProjectFinanceSettings>;
      return {
        initialCapital: Math.max(0, Math.round(Number(parsed.initialCapital) || 0)),
        extraCost: Math.max(0, Math.round(Number(parsed.extraCost) || 0)),
        capitalNote: String(parsed.capitalNote || ''),
        updatedAt: parsed.updatedAt,
      };
    }
    const legacyCap = Number(window.localStorage.getItem(LOCAL_INITIAL_CAPITAL_KEY));
    return {
      initialCapital: Number.isFinite(legacyCap) && legacyCap >= 0 ? Math.round(legacyCap) : 0,
      extraCost: 0,
      capitalNote: '',
    };
  } catch {
    return { initialCapital: 0, extraCost: 0, capitalNote: '' };
  }
}

export function writeLocalFinanceSettings(settings: ProjectFinanceSettings): void {
  if (typeof window === 'undefined') return;
  try {
    const clean: ProjectFinanceSettings = {
      initialCapital: Math.max(0, Math.round(Number(settings.initialCapital) || 0)),
      extraCost: Math.max(0, Math.round(Number(settings.extraCost) || 0)),
      capitalNote: String(settings.capitalNote || '').trim(),
      updatedAt: settings.updatedAt || new Date().toISOString(),
    };
    window.localStorage.setItem(LOCAL_FINANCE_SETTINGS_KEY, JSON.stringify(clean));
    window.localStorage.setItem(LOCAL_INITIAL_CAPITAL_KEY, String(clean.initialCapital));
  } catch {
    // ignore storage errors
  }
}

export function readLocalInitialCapital(): number {
  return readLocalFinanceSettings().initialCapital;
}

export function readLocalProductPricing(): ProductPricingRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_PRODUCT_PRICING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProductPricingRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalProductPricing(rows: ProductPricingRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_PRODUCT_PRICING_KEY, JSON.stringify(rows));
  } catch {
    // ignore storage errors
  }
}

export async function fetchProjectFinance(): Promise<{
  settings: ProjectFinanceSettings;
  fromCloud: boolean;
}> {
  const local = readLocalFinanceSettings();
  const supabase = getSupabaseClient();
  if (!supabase) return { settings: local, fromCloud: false };

  try {
    const { data, error } = await supabase
      .from('project_finance')
      .select('id, initial_capital, updated_at')
      .eq('id', 'main')
      .maybeSingle();

    if (error || !data) {
      return { settings: local, fromCloud: false };
    }
    const merged: ProjectFinanceSettings = {
      ...local,
      initialCapital: Math.max(0, Math.round(Number(data.initial_capital) || 0)),
      updatedAt: String(data.updated_at || local.updatedAt || new Date().toISOString()),
    };
    writeLocalFinanceSettings(merged);
    return { settings: merged, fromCloud: true };
  } catch {
    return { settings: local, fromCloud: false };
  }
}

export async function upsertProjectFinance(
  input: ProjectFinanceSettings
): Promise<{
  ok: boolean;
  settings: ProjectFinanceSettings;
  error?: string;
}> {
  const nowIso = new Date().toISOString();
  const clean: ProjectFinanceSettings = {
    initialCapital: Math.max(0, Math.round(Number(input.initialCapital) || 0)),
    extraCost: Math.max(0, Math.round(Number(input.extraCost) || 0)),
    capitalNote: String(input.capitalNote || '').trim(),
    updatedAt: nowIso,
  };
  writeLocalFinanceSettings(clean);

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, settings: clean, error: 'Chưa kết nối Supabase.' };
  }

  let financeTableOk = false;
  let lastError = '';

  try {
    const { error } = await supabase
      .from('project_finance')
      .upsert(
        {
          id: 'main',
          initial_capital: clean.initialCapital,
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      );

    if (!error) {
      financeTableOk = true;
    } else {
      lastError = error.message;
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : 'Lỗi lưu project_finance.';
  }

  // Luôn lưu đồng bộ đủ 3 trường (initialCapital, extraCost, capitalNote) vào site_content làm lớp lưu trữ dự phòng vĩnh viễn
  const siteRes = await upsertSiteContentPatch({
    projectFinance: clean,
    initialCapital: clean.initialCapital,
  } as Record<string, unknown>);

  return {
    ok: financeTableOk || siteRes.ok,
    settings: clean,
    error: financeTableOk || siteRes.ok ? undefined : lastError,
  };
}

export async function fetchProductPricing(): Promise<{
  rows: ProductPricingRecord[];
  fromCloud: boolean;
}> {
  const localRows = readLocalProductPricing();
  const supabase = getSupabaseClient();
  if (!supabase) return { rows: localRows, fromCloud: false };

  try {
    const { data, error } = await supabase
      .from('product_pricing')
      .select('product_id, product_name, sell_price, cost_price, stock_qty, updated_at');

    if (error || !Array.isArray(data)) {
      return { rows: localRows, fromCloud: false };
    }

    const normalized: ProductPricingRecord[] = data.map((row) => ({
      product_id: String(row.product_id),
      product_name: String(row.product_name || ''),
      sell_price: Math.max(0, Number(row.sell_price) || 0),
      cost_price: Math.max(0, Number(row.cost_price) || 0),
      stock_qty: Math.max(0, Math.round(Number(row.stock_qty) || 0)),
      updated_at: String(row.updated_at || new Date().toISOString()),
    }));

    if (normalized.length > 0) {
      writeLocalProductPricing(normalized);
    }
    return { rows: normalized, fromCloud: true };
  } catch {
    return { rows: localRows, fromCloud: false };
  }
}

export async function upsertProductPricingRows(
  products: Product[]
): Promise<{ ok: boolean; error?: string }> {
  const nowIso = new Date().toISOString();
  const rows: ProductPricingRecord[] = products.map((p) => {
    const safeStock = Math.max(0, Math.round(Number(p.stock) || 0));
    const safeSold = Math.max(
      0,
      Math.round(Number(p.soldCount !== undefined ? p.soldCount : p.sold_count) || 0)
    );
    return {
      product_id: p.id,
      product_name: p.name,
      sell_price: Math.max(0, Number(p.price) || 0),
      cost_price: Math.max(0, Number(p.costPrice) || 0),
      stock_qty: safeStock,
      sold_count: safeSold,
      updated_at: nowIso,
    };
  });

  writeLocalProductPricing(rows);

  const supabase = getSupabaseClient();
  if (!supabase || rows.length === 0) {
    return { ok: false, error: 'Chưa kết nối Supabase.' };
  }

  try {
    const { error } = await supabase
      .from('product_pricing')
      .upsert(rows, { onConflict: 'product_id' });

    if (!error) return { ok: true };

    // Tương thích ngược nếu cột sold_count chưa được ALTER vào bảng product_pricing
    const fallbackRows = rows.map(({ sold_count: _ignored, ...rest }) => rest);
    const { error: fallbackError } = await supabase
      .from('product_pricing')
      .upsert(fallbackRows, { onConflict: 'product_id' });

    if (fallbackError) {
      return { ok: false, error: fallbackError.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Lỗi đồng bộ product_pricing.',
    };
  }
}

export async function deleteProductPricingRow(productId: string): Promise<void> {
  const current = readLocalProductPricing().filter((r) => r.product_id !== productId);
  writeLocalProductPricing(current);

  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('product_pricing').delete().eq('product_id', productId);
  } catch {
    // ignore if table not yet created
  }
}

export function mergePricingIntoProducts(
  products: Product[],
  rows: ProductPricingRecord[]
): Product[] {
  if (!Array.isArray(rows) || rows.length === 0) return products;
  const map = new Map<string, ProductPricingRecord>();
  rows.forEach((r) => map.set(r.product_id, r));

  return products.map((p) => {
    const matched = map.get(p.id);
    if (!matched) return p;
    const safeStock = Math.max(0, Math.round(Number(matched.stock_qty) || 0));
    const safeSold =
      matched.sold_count !== undefined
        ? Math.max(0, Math.round(Number(matched.sold_count) || 0))
        : Math.max(
            0,
            Math.round(Number(p.soldCount !== undefined ? p.soldCount : p.sold_count) || 0)
          );
    return {
      ...p,
      name: matched.product_name || p.name,
      price: matched.sell_price,
      costPrice: matched.cost_price,
      stock: safeStock,
      inStock: safeStock > 0,
      soldCount: safeSold,
      sold_count: safeSold,
      priceSetByAdmin: true,
    };
  });
}

export function subscribeFinanceAndPricingRealtime(
  onFinanceUpdate: (settings: ProjectFinanceSettings) => void,
  onPricingUpdate: () => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase
    .channel('hltx_finance_pricing_realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'project_finance', filter: 'id=eq.main' },
      (payload) => {
        const nextRow = payload.new as { initial_capital?: number; updated_at?: string } | null;
        if (nextRow && nextRow.initial_capital !== undefined) {
          const current = readLocalFinanceSettings();
          const merged: ProjectFinanceSettings = {
            ...current,
            initialCapital: Math.max(0, Math.round(Number(nextRow.initial_capital) || 0)),
            updatedAt: nextRow.updated_at || new Date().toISOString(),
          };
          writeLocalFinanceSettings(merged);
          onFinanceUpdate(merged);
        }
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'product_pricing' },
      () => {
        onPricingUpdate();
      }
    )
    .subscribe();

  return () => {
    try {
      supabase.removeChannel(channel);
    } catch {
      // ignore cleanup error
    }
  };
}
