import { BOT_NGU_COC_IMAGE_DATA_URL } from '../data/botNguCocImageBase64';
import { KEO_LAC_IMAGE_DATA_URL } from '../data/keoLacImageBase64';
import { CONTACT_PHONE } from '../data/seedData';
import { Product, ProductionBatch, SeedSowerMember, SeedStory } from '../types';
import { ProductReview } from '../utils/productReviewsEngine';
import { getSupabaseClient } from './supabaseClient';

export const SITE_CONTENT_TABLE = 'site_content';
export const SITE_CONTENT_ROW_ID = 'main_config';
export const SITE_CONTENT_UPDATED_EVENT = 'hltx-site-content-updated';
export const CLOUD_SAVED_TOAST = '✅ Đã lưu vĩnh viễn lên đám mây!';

const CACHE_KEY = 'hltx_site_content_cache_v1';
const KEO_LAC_TOKEN = '__HLTX_EMBEDDED_KEO_LAC__';
const BOT_NGU_COC_TOKEN = '__HLTX_EMBEDDED_BOT_NGU_COC__';

export interface JourneyStepItem {
  step: number;
  title: string;
  description: string;
}

export interface SiteEvidencePhoto {
  id: string;
  title: string;
  note: string;
  date: string;
  imageUrl: string;
}

export interface OrderStatusMutation {
  orderId: string;
  orderCode?: string;
  status: string;
  tracking_code?: string | null;
  shipping_carrier?: string | null;
  deleted?: boolean;
  updated_at: string;
}

export interface RawMaterialZoneItem {
  id: string;
  code: string;
  title: string;
  address: string;
  mapInput?: string;
  mapQuery?: string;
  mapUrl?: string;
  lat?: number;
  lng?: number;
  coords: string;
  altitude: string;
  harvest: string;
  summary: string;
  products: string;
  cx: number;
  cy: number;
}

export interface SiteContentData {
  hotline?: string;
  products?: Product[];
  batches?: ProductionBatch[];
  seedStories?: SeedStory[];
  seedSowerMembers?: SeedSowerMember[];
  evidencePhotos?: SiteEvidencePhoto[];
  startupJourney?: JourneyStepItem[];
  linkQrItems?: unknown[];
  videos?: unknown[];
  circularItems?: unknown[];
  impactItems?: unknown[];
  projectMessages?: unknown[];
  hat_map_zones?: RawMaterialZoneItem[];
  productReviews?: ProductReview[];
  orderStatuses?: Record<string, OrderStatusMutation>;
  updatedAt?: string;
}

function mergeOrderStatusMaps(
  ...maps: Array<Record<string, OrderStatusMutation> | undefined>
): Record<string, OrderStatusMutation> {
  const result: Record<string, OrderStatusMutation> = {};
  maps.forEach((m) => {
    if (!m || typeof m !== 'object') return;
    Object.entries(m).forEach(([key, entry]) => {
      if (!entry || typeof entry !== 'object') return;
      const existing = result[key];
      const nextTime = new Date(entry.updated_at || 0).getTime();
      const prevTime = existing ? new Date(existing.updated_at || 0).getTime() : -1;
      if (!existing || nextTime >= prevTime) {
        result[key] = {
          ...(existing || {}),
          ...entry,
          tracking_code:
            entry.tracking_code !== undefined
              ? entry.tracking_code
              : existing?.tracking_code ?? null,
          shipping_carrier:
            entry.shipping_carrier !== undefined
              ? entry.shipping_carrier
              : existing?.shipping_carrier ?? null,
        };
      }
    });
  });
  return result;
}

let inMemorySiteContent: SiteContentData | null = null;

function compactProductsForCloud(products?: Product[]): Product[] | undefined {
  if (!Array.isArray(products)) return products;
  return products.map((p) => {
    if (p.imageUrl === KEO_LAC_IMAGE_DATA_URL) {
      return { ...p, imageUrl: KEO_LAC_TOKEN };
    }
    if (p.imageUrl === BOT_NGU_COC_IMAGE_DATA_URL) {
      return { ...p, imageUrl: BOT_NGU_COC_TOKEN };
    }
    return p;
  });
}

function hydrateProductsFromCloud(products?: Product[]): Product[] | undefined {
  if (!Array.isArray(products)) return products;
  return products.map((p) => {
    if (p.imageUrl === KEO_LAC_TOKEN) {
      return { ...p, imageUrl: KEO_LAC_IMAGE_DATA_URL };
    }
    if (p.imageUrl === BOT_NGU_COC_TOKEN) {
      return { ...p, imageUrl: BOT_NGU_COC_IMAGE_DATA_URL };
    }
    return p;
  });
}

function compactSiteContent(data: SiteContentData): SiteContentData {
  return {
    ...data,
    products: compactProductsForCloud(data.products),
  };
}

function hydrateSiteContent(data: SiteContentData): SiteContentData {
  return {
    ...data,
    hotline: data.hotline || CONTACT_PHONE,
    products: hydrateProductsFromCloud(data.products),
  };
}

function readLocalSiteContentCache(): SiteContentData {
  if (inMemorySiteContent) return inMemorySiteContent;
  try {
    const raw =
      typeof window !== 'undefined' ? window.localStorage.getItem(CACHE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as SiteContentData;
      if (parsed && typeof parsed === 'object') {
        inMemorySiteContent = hydrateSiteContent(parsed);
        return inMemorySiteContent;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function writeLocalSiteContentCache(data: SiteContentData): void {
  const hydrated = hydrateSiteContent(data);
  inMemorySiteContent = hydrated;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(compactSiteContent(hydrated)));
    }
  } catch {
    // keep in-memory cache if quota exceeded
  }
}

function mirrorToSectionLocalStorage(data: SiteContentData): void {
  if (typeof window === 'undefined') return;
  const safeSet = (key: string, val: unknown) => {
    if (val === undefined) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore quota errors
    }
  };
  if (Array.isArray(data.seedSowerMembers)) {
    safeSet('hltx_seed_sower_members_v1', data.seedSowerMembers);
  }
  if (Array.isArray(data.evidencePhotos)) {
    safeSet('hltx_admin_evidence_photos_v1', data.evidencePhotos);
  }
  if (Array.isArray(data.seedStories)) {
    safeSet('hltx_seed_stories_v1', data.seedStories);
  }
  if (Array.isArray(data.startupJourney)) {
    safeSet('hltx_startup_journey_v1', data.startupJourney);
  }
  if (Array.isArray(data.linkQrItems)) {
    safeSet('hatlanh_link_qr_evidences_v1', data.linkQrItems);
  }
  if (Array.isArray(data.videos)) {
    safeSet('hatlanh_videos_metadata_v1', data.videos);
  }
  if (Array.isArray(data.circularItems)) {
    safeSet('hatlanh_circular_items_v1', data.circularItems);
  }
  if (Array.isArray(data.impactItems)) {
    safeSet('hatlanh_impact_items_v1', data.impactItems);
  }
  if (Array.isArray(data.projectMessages)) {
    safeSet('hltx_project_messages_v1', data.projectMessages);
  }
  if (Array.isArray(data.hat_map_zones) && data.hat_map_zones.length > 0) {
    safeSet('hltx_hat_map_zones_v1', data.hat_map_zones);
  }
}

export function broadcastSiteContentUpdate(data: SiteContentData): void {
  const hydrated = hydrateSiteContent(data);
  writeLocalSiteContentCache(hydrated);
  mirrorToSectionLocalStorage(hydrated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<SiteContentData>(SITE_CONTENT_UPDATED_EVENT, {
        detail: hydrated,
      })
    );
  }
}

export function getCachedSiteContent(): SiteContentData {
  return readLocalSiteContentCache();
}

export function isSiteContentEmpty(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return true;
  return Object.keys(raw as Record<string, unknown>).length === 0;
}

/**
 * Tải nội dung trang web từ bảng `site_content` (id = 'main_config').
 * Nếu trên Supabase còn trống ({}), tự động lưu dữ liệu mặc định hiện tại lên làm bản gốc.
 */
export async function loadOrSeedSiteContent(
  baselineBuilder: () => SiteContentData
): Promise<SiteContentData> {
  const supabase = getSupabaseClient();
  const baseline = baselineBuilder();

  if (!supabase) {
    const cached = readLocalSiteContentCache();
    const merged = { ...baseline, ...cached };
    broadcastSiteContentUpdate(merged);
    return merged;
  }

  try {
    const { data, error } = await supabase
      .from(SITE_CONTENT_TABLE)
      .select('id, content_data, updated_at')
      .eq('id', SITE_CONTENT_ROW_ID)
      .maybeSingle();

    if (!error && data && !isSiteContentEmpty(data.content_data)) {
      const remoteHydrated = hydrateSiteContent(data.content_data as SiteContentData);
      const merged: SiteContentData = {
        ...baseline,
        ...remoteHydrated,
        updatedAt: data.updated_at || remoteHydrated.updatedAt,
      };
      broadcastSiteContentUpdate(merged);
      return merged;
    }

    // Lần đầu mở mà content_data còn trống -> tự động đẩy bản gốc hiện tại lên Supabase
    const now = new Date().toISOString();
    const seededPayload: SiteContentData = {
      ...baseline,
      hotline: baseline.hotline || CONTACT_PHONE,
      updatedAt: now,
    };
    const { error: seedError } = await supabase.from(SITE_CONTENT_TABLE).upsert(
      {
        id: SITE_CONTENT_ROW_ID,
        content_data: compactSiteContent(seededPayload),
        updated_at: now,
      },
      { onConflict: 'id' }
    );
    if (!seedError) {
      broadcastSiteContentUpdate(seededPayload);
      return seededPayload;
    }
  } catch {
    // fallback to local baseline/cache when offline
  }

  const fallback = { ...baseline, ...readLocalSiteContentCache() };
  broadcastSiteContentUpdate(fallback);
  return fallback;
}

/**
 * Cập nhật 1 hoặc nhiều trường của `content_data` và lưu vĩnh viễn lên Supabase bằng lệnh upsert.
 */
export async function upsertSiteContentPatch(
  patch: Partial<SiteContentData>
): Promise<{ ok: boolean; error?: string; data: SiteContentData }> {
  const now = new Date().toISOString();
  const current = readLocalSiteContentCache();
  const merged: SiteContentData = hydrateSiteContent({
    ...current,
    ...patch,
    updatedAt: now,
  });

  // Cập nhật ngay bộ nhớ cục bộ + phát sự kiện nội bộ
  broadcastSiteContentUpdate(merged);

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Chưa kết nối Supabase.', data: merged };
  }

  try {
    // Đọc nhanh bản mới nhất từ Supabase trước khi merge để tránh ghi đè chéo nếu có trường khác mới hơn
    let remoteBase: SiteContentData = {};
    const { data: existingRow } = await supabase
      .from(SITE_CONTENT_TABLE)
      .select('content_data')
      .eq('id', SITE_CONTENT_ROW_ID)
      .maybeSingle();

    if (existingRow && !isSiteContentEmpty(existingRow.content_data)) {
      remoteBase = hydrateSiteContent(existingRow.content_data as SiteContentData);
    }

    const finalOrderStatuses = mergeOrderStatusMaps(
      remoteBase.orderStatuses,
      current.orderStatuses,
      patch.orderStatuses
    );

    const finalPayload: SiteContentData = hydrateSiteContent({
      ...remoteBase,
      ...current,
      ...patch,
      orderStatuses: finalOrderStatuses,
      updatedAt: now,
    });

    const { error } = await supabase.from(SITE_CONTENT_TABLE).upsert(
      {
        id: SITE_CONTENT_ROW_ID,
        content_data: compactSiteContent(finalPayload),
        updated_at: now,
      },
      { onConflict: 'id' }
    );

    if (error) {
      return { ok: false, error: error.message, data: finalPayload };
    }

    broadcastSiteContentUpdate(finalPayload);
    return { ok: true, data: finalPayload };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Lỗi kết nối đám mây.',
      data: merged,
    };
  }
}

/**
 * Đọc trực tiếp bản đồ trạng thái đơn hàng vĩnh viễn từ Supabase `site_content` (id = 'main_config').
 */
export async function fetchRemoteOrderStatuses(): Promise<
  Record<string, OrderStatusMutation>
> {
  const cached = readLocalSiteContentCache().orderStatuses || {};
  const supabase = getSupabaseClient();
  if (!supabase) return cached;

  try {
    const { data, error } = await supabase
      .from(SITE_CONTENT_TABLE)
      .select('content_data')
      .eq('id', SITE_CONTENT_ROW_ID)
      .maybeSingle();

    if (!error && data && !isSiteContentEmpty(data.content_data)) {
      const remoteData = data.content_data as SiteContentData;
      const merged = mergeOrderStatusMaps(cached, remoteData.orderStatuses);
      writeLocalSiteContentCache({
        ...readLocalSiteContentCache(),
        orderStatuses: merged,
      });
      return merged;
    }
  } catch {
    // ignore transient network errors
  }
  return cached;
}

/**
 * Lưu vĩnh viễn thay đổi trạng thái / mã vận đơn của Admin vào Supabase `site_content` (id = 'main_config')
 * để đảm bảo không bao giờ bị nhảy ngược về "Chờ xác nhận" trên mọi thiết bị.
 */
export async function upsertRemoteOrderStatusMutation(
  orderId: string,
  mutation: OrderStatusMutation
): Promise<boolean> {
  const res = await upsertSiteContentPatch({
    orderStatuses: {
      [orderId]: mutation,
    },
  });
  return res.ok;
}

/**
 * Lắng nghe thay đổi Realtime của bảng `site_content` (id = 'main_config')
 * để khách hàng trên toàn quốc tự động cập nhật nội dung mới tức thì không cần F5.
 */
export function subscribeSiteContentRealtime(
  onRemoteUpdate: (data: SiteContentData) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase
    .channel('hltx-site-content-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: SITE_CONTENT_TABLE,
        filter: `id=eq.${SITE_CONTENT_ROW_ID}`,
      },
      (payload) => {
        const nextRow = payload.new as
          | { content_data?: SiteContentData; updated_at?: string }
          | undefined;
        if (!nextRow || isSiteContentEmpty(nextRow.content_data)) return;
        const currentCached = readLocalSiteContentCache();
        const remoteContent = nextRow.content_data as SiteContentData;
        const hydrated = hydrateSiteContent({
          ...remoteContent,
          orderStatuses: mergeOrderStatusMaps(
            currentCached.orderStatuses,
            remoteContent.orderStatuses
          ),
          updatedAt: nextRow.updated_at || remoteContent?.updatedAt,
        });
        broadcastSiteContentUpdate(hydrated);
        onRemoteUpdate(hydrated);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
