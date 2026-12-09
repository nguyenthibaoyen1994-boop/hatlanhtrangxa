import React, { useEffect, useState } from 'react';

const COUNTER_NAMESPACE = 'hat-lanh-trang-xa-thai-nguyen';
const COUNTER_KEY = 'tong-luot-truy-cap';
const SESSION_FLAG_KEY = 'hlt_session_counted';
const OFFLINE_COUNT_KEY = 'hlt_offline_count';

let inFlightVisitPromise: Promise<number> | null = null;

function fetchVisitCountOnce(): Promise<number> {
  if (!inFlightVisitPromise) {
    let hasVisited = false;
    try {
      hasVisited = Boolean(window.sessionStorage.getItem(SESSION_FLAG_KEY));
    } catch {
      hasVisited = false;
    }

    const apiUrl = hasVisited
      ? `https://api.counterapi.dev/v1/${COUNTER_NAMESPACE}/${COUNTER_KEY}`
      : `https://api.counterapi.dev/v1/${COUNTER_NAMESPACE}/${COUNTER_KEY}/up`;

    inFlightVisitPromise = fetch(apiUrl)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json() as Promise<{ count?: unknown }>;
      })
      .then((data) => {
        const count = Number(data?.count);
        if (!Number.isFinite(count) || count < 0) {
          throw new Error('Invalid count payload');
        }
        const cleanCount = Math.floor(count);
        try {
          window.localStorage.setItem(OFFLINE_COUNT_KEY, String(cleanCount));
          if (!hasVisited) {
            window.sessionStorage.setItem(SESSION_FLAG_KEY, 'true');
          }
        } catch {
          // ignore storage errors
        }
        return cleanCount;
      })
      .catch(() => {
        let fallbackCount = 1;
        try {
          const raw = window.localStorage.getItem(OFFLINE_COUNT_KEY) || '1';
          const parsed = parseInt(raw, 10);
          fallbackCount = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
          if (!hasVisited) {
            fallbackCount += 1;
            window.localStorage.setItem(OFFLINE_COUNT_KEY, String(fallbackCount));
            window.sessionStorage.setItem(SESSION_FLAG_KEY, 'true');
          }
        } catch {
          fallbackCount = hasVisited ? 1 : 2;
        }
        return fallbackCount;
      });
  }
  return inFlightVisitPromise;
}

export const VisitorCounter: React.FC = () => {
  const [visitCount, setVisitCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void fetchVisitCountOnce().then((count) => {
      if (active) {
        setVisitCount(count);
      }
    });
    return () => {
      active = false;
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
