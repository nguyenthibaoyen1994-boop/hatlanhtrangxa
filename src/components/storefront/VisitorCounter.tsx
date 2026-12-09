import React, { useEffect, useState } from 'react';
import { getSupabaseClient, readSupabaseConfig } from '../../services/supabaseClient';

const VISITOR_ROW_ID = 'visitor_counter';
const SESSION_FLAG_KEY = 'hlt_session_counted_v2';
const CACHE_COUNT_KEY = 'hlt_global_visit_cache_v2';
const MAX_CAS_RETRIES = 6;

interface VisitorCounterRow {
  id: string;
  content_data?: {
    count?: unknown;
    baseOffset?: unknown;
    totalVisits?: unknown;
    lastVisitedAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
  };
  updated_at?: string | null;
}

let inFlightVisitPromise: Promise<number> | null = null;

function extractTotalFromContentData(contentData?: VisitorCounterRow['content_data']): {
  count: number;
  baseOffset: number;
  total: number;
} {
  const rawCount = Number(contentData?.count ?? contentData?.totalVisits ?? 0);
  const rawOffset = Number(contentData?.baseOffset ?? 0);
  const count = Number.isFinite(rawCount) && rawCount > 0 ? Math.floor(rawCount) : 0;
  const baseOffset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;
  return { count, baseOffset, total: count + baseOffset };
}

function readCachedVisitCount(): number | null {
  try {
    const raw = window.localStorage.getItem(CACHE_COUNT_KEY);
    if (!raw) return null;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveCachedVisitCount(total: number): void {
  if (!Number.isFinite(total) || total <= 0) return;
  try {
    window.localStorage.setItem(CACHE_COUNT_KEY, String(Math.floor(total)));
  } catch {
    // ignore storage quota errors
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function syncGlobalVisitCountOnSupabase(): Promise<number> {
  const { url, anonKey } = readSupabaseConfig();
  if (!url || !anonKey) {
    throw new Error('Missing Supabase configuration');
  }

  let hasCountedSession = false;
  try {
    hasCountedSession = window.sessionStorage.getItem(SESSION_FLAG_KEY) === '1';
  } catch {
    hasCountedSession = false;
  }

  const baseRestUrl = `${url}/rest/v1/site_content`;
  const headers: Record<string, string> = {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
    'Content-Type': 'application/json',
  };

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt += 1) {
    const readRes = await fetch(
      `${baseRestUrl}?id=eq.${VISITOR_ROW_ID}&select=id,content_data,updated_at`,
      { headers, cache: 'no-store' }
    );
    if (!readRes.ok) {
      throw new Error(`HTTP ${readRes.status}`);
    }
    const rows = (await readRes.json()) as VisitorCounterRow[];
    const row = Array.isArray(rows) ? rows[0] : undefined;

    // Trường hợp chưa có dòng visitor_counter trên Supabase -> khởi tạo vĩnh viễn
    if (!row) {
      const nowIso = new Date().toISOString();
      const createRes = await fetch(baseRestUrl, {
        method: 'POST',
        headers: {
          ...headers,
          Prefer: 'resolution=ignore-duplicates,return=representation',
        },
        body: JSON.stringify({
          id: VISITOR_ROW_ID,
          content_data: {
            count: 1,
            baseOffset: 0,
            totalVisits: 1,
            lastVisitedAt: nowIso,
            updatedAt: nowIso,
          },
          updated_at: nowIso,
        }),
      });

      if (createRes.ok) {
        const created = (await createRes.json()) as VisitorCounterRow[];
        if (Array.isArray(created) && created.length > 0) {
          try {
            window.sessionStorage.setItem(SESSION_FLAG_KEY, '1');
          } catch {
            // ignore
          }
          saveCachedVisitCount(1);
          return 1;
        }
      }
      // Nếu khách khác vừa tạo cùng lúc -> lặp lại để đọc và cộng dồn +1
      await sleep(50 + Math.floor(Math.random() * 90));
      continue;
    }

    const { count, baseOffset, total } = extractTotalFromContentData(row.content_data);

    // Đã cộng lượt trong phiên mở tab hiện tại -> trả về tổng toàn cầu mới nhất từ Supabase
    if (hasCountedSession) {
      const displayTotal = Math.max(1, total);
      saveCachedVisitCount(displayTotal);
      return displayTotal;
    }

    // Cộng +1 bằng Optimistic CAS theo updated_at để không bao giờ mất lượt khi nhiều khách vào cùng lúc
    const nextCount = count + 1;
    const nextTotal = nextCount + baseOffset;
    const prevUpdatedAt = row.updated_at || '';
    let nextIso = new Date().toISOString();
    if (nextIso === prevUpdatedAt) {
      nextIso = new Date(Date.now() + 1).toISOString();
    }

    const nextContentData = {
      ...(row.content_data || {}),
      count: nextCount,
      baseOffset,
      totalVisits: nextTotal,
      lastVisitedAt: nextIso,
      updatedAt: nextIso,
    };

    const patchUrl = prevUpdatedAt
      ? `${baseRestUrl}?id=eq.${VISITOR_ROW_ID}&updated_at=eq.${encodeURIComponent(prevUpdatedAt)}`
      : `${baseRestUrl}?id=eq.${VISITOR_ROW_ID}`;

    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        ...headers,
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        content_data: nextContentData,
        updated_at: nextIso,
      }),
    });

    if (!patchRes.ok) {
      throw new Error(`PATCH HTTP ${patchRes.status}`);
    }

    const updatedRows = (await patchRes.json()) as VisitorCounterRow[];
    if (Array.isArray(updatedRows) && updatedRows.length > 0) {
      try {
        window.sessionStorage.setItem(SESSION_FLAG_KEY, '1');
      } catch {
        // ignore
      }
      saveCachedVisitCount(nextTotal);
      return nextTotal;
    }

    // Xung đột do có khách khác vừa truy cập cùng thời điểm -> chờ nhẹ rồi đọc lại và cộng tiếp
    await sleep(45 + Math.floor(Math.random() * 95));
  }

  // Đọc lại tổng mới nhất sau khi thử hết vòng retry
  const finalRead = await fetch(
    `${baseRestUrl}?id=eq.${VISITOR_ROW_ID}&select=id,content_data,updated_at`,
    { headers, cache: 'no-store' }
  );
  if (finalRead.ok) {
    const finalRows = (await finalRead.json()) as VisitorCounterRow[];
    if (Array.isArray(finalRows) && finalRows[0]) {
      const { total } = extractTotalFromContentData(finalRows[0].content_data);
      const clean = Math.max(1, total);
      saveCachedVisitCount(clean);
      return clean;
    }
  }
  throw new Error('Failed to sync visitor count');
}

function fetchGlobalVisitCountOnce(): Promise<number> {
  if (!inFlightVisitPromise) {
    inFlightVisitPromise = syncGlobalVisitCountOnSupabase().catch(() => {
      const cached = readCachedVisitCount();
      return cached ?? 1;
    });
  }
  return inFlightVisitPromise;
}

export const VisitorCounter: React.FC = () => {
  const [visitCount, setVisitCount] = useState<number | null>(() => readCachedVisitCount());

  useEffect(() => {
    let active = true;

    void fetchGlobalVisitCountOnce().then((count) => {
      if (active) {
        setVisitCount(count);
      }
    });

    // Đồng bộ trực tiếp thời gian thực khi có khách hàng ở bất cứ đâu truy cập thêm
    const supabase = getSupabaseClient();
    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const channel = supabase
      .channel('hltx-global-visitor-counter')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'site_content',
          filter: `id=eq.${VISITOR_ROW_ID}`,
        },
        (payload) => {
          const nextRow = payload.new as VisitorCounterRow | undefined;
          if (!nextRow || !active) return;
          const { total } = extractTotalFromContentData(nextRow.content_data);
          if (total > 0) {
            saveCachedVisitCount(total);
            setVisitCount((prev) => (prev === null || total > prev ? total : prev));
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div
      className="visitor-counter inline-flex items-center gap-2 bg-white/[0.08] border border-[#D4AF37]/35 px-3.5 py-1.5 rounded-[20px] text-sm text-[#d1d5db]"
      aria-live="polite"
    >
      <span
        className="pulse-dot w-2 h-2 bg-[#22c55e] rounded-full inline-block shrink-0"
        aria-hidden="true"
      />
      <span>Lượt truy cập:</span>
      <strong
        id="visit-count"
        className="text-[#eab308] font-bold tracking-[0.5px] font-mono tabular-nums"
      >
        {visitCount !== null ? visitCount.toLocaleString('vi-VN') : 'Đang tải...'}
      </strong>
    </div>
  );
};

export default VisitorCounter;
