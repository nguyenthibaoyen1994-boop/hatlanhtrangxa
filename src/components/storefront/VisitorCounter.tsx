import React, { useEffect, useState } from 'react';

const COUNTER_NAMESPACE = 'hat-lanh-trang-xa-2026';
const COUNTER_KEY = 'luot-truy-cap';
const FALLBACK_STORAGE_KEY = 'hlt_visits';
const FALLBACK_BASE_COUNT = 128;

let inFlightVisitPromise: Promise<number> | null = null;

function fetchVisitCountOnce(): Promise<number> {
  if (!inFlightVisitPromise) {
    inFlightVisitPromise = fetch(
      `https://api.counterapi.dev/v1/${COUNTER_NAMESPACE}/${COUNTER_KEY}/up`
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json() as Promise<{ count?: unknown }>;
      })
      .then((data) => {
        const count = Number(data?.count);
        if (!Number.isFinite(count) || count < 0) {
          throw new Error('Invalid count payload');
        }
        try {
          window.localStorage.setItem(FALLBACK_STORAGE_KEY, String(count));
        } catch {
          // ignore storage errors
        }
        return Math.floor(count);
      })
      .catch(() => {
        let localCount = FALLBACK_BASE_COUNT;
        try {
          const saved = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
          const parsed = parseInt(saved || String(FALLBACK_BASE_COUNT), 10);
          localCount = (Number.isFinite(parsed) ? parsed : FALLBACK_BASE_COUNT) + 1;
          window.localStorage.setItem(FALLBACK_STORAGE_KEY, String(localCount));
        } catch {
          localCount = FALLBACK_BASE_COUNT + 1;
        }
        return localCount;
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
