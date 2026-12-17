import { QRCodeSVG } from 'qrcode.react';

export const QR_PUBLIC_URL_STORAGE_KEY = 'hltx_qr_public_base_url_v1';

export type QrEncodeMode = 'link' | 'direct';

export function isPrivatePreviewHost(hostname?: string): boolean {
  const host = String(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  )
    .trim()
    .toLowerCase();
  if (!host) return false;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-')
  );
}

export function getConfiguredQrBaseUrl(overrideUrl?: string): string {
  const extractOrigin = (raw: string): string => {
    try {
      return new URL(raw).origin;
    } catch {
      return raw.replace(/\/+$/, '');
    }
  };
  const candidate = String(overrideUrl || '').trim();
  if (/^https?:\/\//i.test(candidate)) {
    return extractOrigin(candidate);
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = String(
        window.localStorage.getItem(QR_PUBLIC_URL_STORAGE_KEY) || ''
      ).trim();
      if (/^https?:\/\//i.test(saved)) {
        return extractOrigin(saved);
      }
    } catch {
      // Ignore storage access errors
    }
    if (
      window.location.protocol === 'http:' ||
      window.location.protocol === 'https:'
    ) {
      return window.location.origin;
    }
  }
  return 'https://hatlanhtrangxa.vn';
}

export function buildPassportVerifyUrl(
  code: string,
  overrideBaseUrl?: string,
  lot?: string
): string {
  const trimmed = String(code || '').trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const origin = getConfiguredQrBaseUrl(overrideBaseUrl);
  const safeCode = trimmed || 'TX-MV-021226';
  const safeLot = String(lot || '').trim() || safeCode;
  return `${origin}/truy-xuat?code=${encodeURIComponent(safeCode)}&lot=${encodeURIComponent(safeLot)}`;
}

export function formatDirectProductQrText(info: {
  name: string;
  batchCode: string;
  code?: string;
  price?: number;
  weight?: string;
  mfgDate?: string;
  expiryDate?: string;
  origin?: string;
  ingredients?: string;
  hotline?: string;
}): string {
  return buildPassportVerifyUrl(info.code || info.batchCode, undefined, info.batchCode);
}

interface QrVisualProps {
  code: string;
  lot?: string;
  size?: number;
  className?: string;
  mode?: QrEncodeMode;
  directText?: string;
  publicBaseUrl?: string;
}

/**
 * Renders a real, ISO-standard scannable QR code (via qrcode.react)
 * pointing directly to /truy-xuat?code=...&lot=... (never phone numbers).
 */
export function QrVisual({
  code,
  lot,
  size = 116,
  className = '',
  publicBaseUrl,
}: QrVisualProps) {
  const qrValue = buildPassportVerifyUrl(code, publicBaseUrl, lot);

  return (
    <div
      className={`inline-flex items-center justify-center bg-white border border-emerald-200 rounded-xl p-1.5 shadow-2xs ${className}`}
      role="img"
      aria-label={`Mã QR truy xuất ${code}`}
    >
      <QRCodeSVG
        value={qrValue}
        size={size}
        bgColor="#ffffff"
        fgColor="#0f5132"
        level="M"
        marginSize={2}
      />
    </div>
  );
}
