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
  const candidate = String(overrideUrl || '').trim();
  if (/^https?:\/\//i.test(candidate)) {
    return candidate.split('?')[0].split('#')[0];
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = String(
        window.localStorage.getItem(QR_PUBLIC_URL_STORAGE_KEY) || ''
      ).trim();
      if (/^https?:\/\//i.test(saved)) {
        return saved.split('?')[0].split('#')[0];
      }
    } catch {
      // Ignore storage access errors
    }
    if (
      window.location.protocol === 'http:' ||
      window.location.protocol === 'https:'
    ) {
      return `${window.location.origin}${window.location.pathname}`;
    }
  }
  return 'https://hatlanhtrangxa.vn/';
}

export function buildPassportVerifyUrl(
  code: string,
  overrideBaseUrl?: string
): string {
  const trimmed = String(code || '').trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const baseUrl = getConfiguredQrBaseUrl(overrideBaseUrl);
  const params = new URLSearchParams({
    qr: trimmed || 'TX-MV-021226',
    batch: trimmed || 'TX-MV-021226',
  });
  return `${baseUrl}?${params.toString()}`;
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
  const lines = [
    'HAT LANH TRANG XA - GIEO GIA TRI VANG',
    `San pham: ${info.name}`,
    `Ma lo: ${info.batchCode}${info.code && info.code !== info.batchCode ? ` (${info.code})` : ''}`,
  ];
  if (info.price && info.price > 0) {
    lines.push(
      `Gia: ${info.price.toLocaleString('vi-VN')}d${info.weight ? ` / ${info.weight}` : ''}`
    );
  } else if (info.weight) {
    lines.push(`Quy cach: ${info.weight}`);
  }
  if (info.mfgDate || info.expiryDate) {
    lines.push(
      `NSX: ${info.mfgDate || 'Moi rang'} | HSD: ${info.expiryDate || '6 thang'}`
    );
  }
  if (info.ingredients) {
    const shortIng =
      info.ingredients.length > 90
        ? `${info.ingredients.slice(0, 87)}...`
        : info.ingredients;
    lines.push(`Thanh phan: ${shortIng}`);
  }
  lines.push(
    `SX: Truong THCS Trang Xa - Phan hieu Dong Bo, Thai Nguyen`
  );
  lines.push(`SDT: ${info.hotline || '0817822301'}`);
  return lines.join('\n');
}

interface QrVisualProps {
  code: string;
  size?: number;
  className?: string;
  mode?: QrEncodeMode;
  directText?: string;
  publicBaseUrl?: string;
}

/**
 * Renders a real, ISO-standard scannable QR code (via qrcode.react)
 * supporting both public https:// verification links and direct offline product text.
 */
export function QrVisual({
  code,
  size = 116,
  className = '',
  mode = 'link',
  directText,
  publicBaseUrl,
}: QrVisualProps) {
  const qrValue =
    mode === 'direct' && directText
      ? directText
      : buildPassportVerifyUrl(code, publicBaseUrl);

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
        fgColor="#065f46"
        level={mode === 'direct' ? 'L' : 'M'}
        marginSize={2}
      />
    </div>
  );
}
