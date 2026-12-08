import React, { useEffect, useState } from 'react';
import { OFFICIAL_BRAND_LOGO_DATA_URL } from '../../data/brandLogoBase64';

export { OFFICIAL_BRAND_LOGO_DATA_URL };

// Đổi sang khóa v3 để tự động áp dụng logo chính thức mới (nhúng Base64 vĩnh viễn) thay cho logo cũ
export const BRAND_LOGO_STORAGE_KEY = 'hl_trang_xa_official_logo_v3';
export const BRAND_LOGO_UPDATED_EVENT = 'hltx-brand-logo-updated';

export function readSavedBrandLogo(): string {
  try {
    const saved = localStorage.getItem(BRAND_LOGO_STORAGE_KEY);
    if (saved && saved.startsWith('data:image/')) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return OFFICIAL_BRAND_LOGO_DATA_URL;
}

export function saveBrandLogo(dataUrl: string): void {
  try {
    if (dataUrl && dataUrl.startsWith('data:image/')) {
      localStorage.setItem(BRAND_LOGO_STORAGE_KEY, dataUrl);
    } else {
      localStorage.removeItem(BRAND_LOGO_STORAGE_KEY);
    }
    window.dispatchEvent(
      new CustomEvent<string>(BRAND_LOGO_UPDATED_EVENT, {
        detail: dataUrl || OFFICIAL_BRAND_LOGO_DATA_URL,
      })
    );
  } catch {
    // Ignore quota errors
  }
}

export function useOfficialBrandLogo() {
  const [logoSrc, setLogoSrc] = useState<string>(() => readSavedBrandLogo());
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setLogoError(false);
      const next =
        typeof custom.detail === 'string' && custom.detail.startsWith('data:image/')
          ? custom.detail
          : readSavedBrandLogo();
      setLogoSrc(next || OFFICIAL_BRAND_LOGO_DATA_URL);
    };

    window.addEventListener(BRAND_LOGO_UPDATED_EVENT, handleSync);
    return () => {
      window.removeEventListener(BRAND_LOGO_UPDATED_EVENT, handleSync);
    };
  }, []);

  const resolvedSrc = !logoError && logoSrc ? logoSrc : OFFICIAL_BRAND_LOGO_DATA_URL;

  return {
    logoSrc: resolvedSrc,
    setLogoSrc,
    logoError,
    setLogoError,
    hasCustomLogo: true,
  };
}

export function compressLogoImage(
  file: File,
  maxSize = 512,
  quality = 0.9
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(event.target?.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(event.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function DefaultBrandLogoSvg({
  className = 'w-full h-full',
}: {
  className?: string;
  idSuffix?: string;
}) {
  return (
    <img
      src={OFFICIAL_BRAND_LOGO_DATA_URL}
      alt="Logo Hạt Lành Tràng Xá – Gieo Giá Trị Vàng"
      className={`${className} object-contain`}
    />
  );
}
