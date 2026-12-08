import React, { useEffect, useState } from 'react';
import { Sprout, X } from 'lucide-react';

interface ExpandedItem {
  images: string[];
  activeImage: string;
  imgAlt: string;
  title: string;
  detailLines: string[];
}

const IGNORED_CLOSEST_SELECTOR = [
  '#hl-center-modal-overlay',
  '[role="dialog"]',
  '[aria-modal="true"]',
  'button',
  'a',
  'input',
  'textarea',
  'select',
  'label',
  '[contenteditable="true"]',
  'nav',
  'header',
  'footer',
  'video',
  'iframe',
  '[data-hl-no-expand="true"]',
].join(', ');

const CARD_SELECTORS = [
  '[data-expandable]',
  'article',
  '[class*="card"]',
  '[class*="Card"]',
  '[class*="item"]',
  '[class*="Item"]',
  '[class*="product"]',
  '[class*="Product"]',
  '[class*="member"]',
  '[class*="evidence"]',
  '[class*="step"]',
  '.grid > div',
  '[class*="grid"] > div',
  'ol > li',
];

const INTERACTIVE_FORM_SELECTOR =
  'form, input:not([type="file"]):not([type="hidden"]), textarea, select';

function isReasonableCardSize(rect: DOMRect): boolean {
  return (
    rect.width > 90 &&
    rect.height > 60 &&
    rect.width < window.innerWidth * 0.94 &&
    rect.height < window.innerHeight * 0.9
  );
}

function findCardForImage(
  imgEl: HTMLElement,
  root: HTMLElement
): HTMLElement | null {
  let el = imgEl.parentElement;
  let bestCard: HTMLElement | null = null;

  while (el && el !== root && el !== document.body) {
    const rect = el.getBoundingClientRect();
    if (
      rect.width > window.innerWidth * 0.94 ||
      rect.height > window.innerHeight * 0.92
    ) {
      break;
    }

    if (!el.querySelector(INTERACTIVE_FORM_SELECTOR)) {
      const textLen = (el.textContent || '').trim().length;
      if (rect.width >= 120 && rect.height >= 90 && textLen >= 8) {
        bestCard = el;
        for (let i = 0; i < CARD_SELECTORS.length; i++) {
          if (el.matches(CARD_SELECTORS[i])) {
            return el;
          }
        }
      }
    }

    el = el.parentElement;
  }

  return bestCard;
}

function findExpandableTarget(
  target: HTMLElement,
  root: HTMLElement
): { element: HTMLElement; clickedImageSrc: string } | null {
  if (!root.contains(target)) return null;
  if (target.closest(IGNORED_CLOSEST_SELECTOR)) return null;

  // Nếu nhấp trực tiếp vào ảnh -> ưu tiên tìm thẻ thông tin bao quanh ảnh để phóng to CẢ ẢNH VÀ NỘI DUNG
  const clickedImg =
    target.tagName === 'IMG'
      ? (target as HTMLImageElement)
      : (target.closest('img') as HTMLImageElement | null);

  if (clickedImg) {
    const clickedSrc = clickedImg.currentSrc || clickedImg.src || '';
    const card = findCardForImage(clickedImg, root);
    if (card) {
      return { element: card, clickedImageSrc: clickedSrc };
    }
    const rect = clickedImg.getBoundingClientRect();
    if (rect.width >= 36 && rect.height >= 36) {
      return { element: clickedImg, clickedImageSrc: clickedSrc };
    }
  }

  let el: HTMLElement | null = target;
  while (el && el !== root && el !== document.body) {
    for (let i = 0; i < CARD_SELECTORS.length; i++) {
      if (el.matches(CARD_SELECTORS[i])) {
        if (el.querySelector(INTERACTIVE_FORM_SELECTOR)) {
          break;
        }
        const rect = el.getBoundingClientRect();
        if (isReasonableCardSize(rect)) {
          return { element: el, clickedImageSrc: '' };
        }
      }
    }
    el = el.parentElement;
  }

  return null;
}

function extractExpandedData(
  el: HTMLElement,
  clickedImageSrc: string
): ExpandedItem | null {
  if (el.tagName === 'IMG') {
    const img = el as HTMLImageElement;
    const src = clickedImageSrc || img.currentSrc || img.src || '';
    if (!src) return null;
    const caption = (img.alt || img.title || '').trim();
    return {
      images: [src],
      activeImage: src,
      imgAlt: caption || 'Hình ảnh chi tiết',
      title: caption,
      detailLines: [],
    };
  }

  // Lấy toàn bộ ảnh hợp lệ trong thẻ (VD: ảnh chân dung + ảnh minh chứng)
  const imgs = Array.from(el.querySelectorAll('img')).filter((img) => {
    const r = img.getBoundingClientRect();
    return Boolean(img.currentSrc || img.src) && (r.width >= 24 || img.naturalWidth >= 24);
  });

  const uniqueSrcs: string[] = [];
  imgs.forEach((img) => {
    const s = img.currentSrc || img.src;
    if (s && !uniqueSrcs.includes(s)) {
      uniqueSrcs.push(s);
    }
  });
  if (clickedImageSrc && !uniqueSrcs.includes(clickedImageSrc)) {
    uniqueSrcs.unshift(clickedImageSrc);
  }

  const activeImage = clickedImageSrc || uniqueSrcs[0] || '';

  // Ưu tiên lấy thẻ tiêu đề h1-h5 trước, chỉ dùng strong nếu không có tiêu đề
  const headingEl =
    el.querySelector('h1, h2, h3, h4, h5') || el.querySelector('strong');
  const titleText = headingEl ? headingEl.textContent?.trim() || '' : '';

  const clone = el.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll('button, label, input, textarea, select, script, style, svg')
    .forEach((node) => node.remove());

  if (headingEl && titleText) {
    const clonedHeading =
      clone.querySelector('h1, h2, h3, h4, h5') || clone.querySelector('strong');
    if (clonedHeading && clonedHeading.textContent?.trim() === titleText) {
      clonedHeading.remove();
    }
  }

  const rawLines = (clone.innerText || clone.textContent || '')
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0 && line !== titleText);

  const detailLines: string[] = [];
  for (const line of rawLines) {
    if (!detailLines.includes(line)) {
      detailLines.push(line);
    }
  }

  if (uniqueSrcs.length === 0 && !titleText && detailLines.length === 0) {
    return null;
  }

  return {
    images: uniqueSrcs,
    activeImage,
    imgAlt: titleText || imgs[0]?.alt || 'Hình ảnh chi tiết',
    title: titleText,
    detailLines,
  };
}

export function ContentExpandModal() {
  const [expanded, setExpanded] = useState<ExpandedItem | null>(null);

  useEffect(() => {
    const root = document.getElementById('dau-trang');
    if (!root) return;

    const markExpandableElements = () => {
      const cards = root.querySelectorAll<HTMLElement>(
        'article, [class*="card"], [class*="Card"], .grid > div, [class*="grid"] > div, ol > li'
      );
      cards.forEach((card) => {
        if (
          card.closest(
            'nav, header, footer, [role="dialog"], [aria-modal="true"], [data-hl-no-expand="true"]'
          )
        ) {
          return;
        }
        if (card.querySelector(INTERACTIVE_FORM_SELECTOR)) {
          return;
        }
        const rect = card.getBoundingClientRect();
        if (
          rect.width > 100 &&
          rect.height > 70 &&
          rect.width < window.innerWidth * 0.94 &&
          rect.height < window.innerHeight * 0.9
        ) {
          card.setAttribute('data-hl-expandable', 'true');
        }
      });

      root.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        if (
          img.closest(
            'nav, header, footer, button, [role="dialog"], [aria-modal="true"], [data-hl-no-expand="true"]'
          )
        ) {
          return;
        }
        const rect = img.getBoundingClientRect();
        if (rect.width >= 36 && rect.height >= 36) {
          img.setAttribute('data-hl-zoom-photo', 'true');
        }
      });
    };

    markExpandableElements();
    const observer = new MutationObserver(markExpandableElements);
    observer.observe(root, { childList: true, subtree: true });

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const match = findExpandableTarget(target, root);
      if (!match) return;
      const data = extractExpandedData(match.element, match.clickedImageSrc);
      if (data) {
        setExpanded(data);
      }
    };

    root.addEventListener('click', handleClick);

    return () => {
      observer.disconnect();
      root.removeEventListener('click', handleClick);
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [expanded]);

  if (!expanded) return null;

  const hasImage = Boolean(expanded.activeImage);
  const hasText = Boolean(expanded.title || expanded.detailLines.length > 0);
  const isDualLayout = hasImage && hasText;

  return (
    <div
      id="hl-center-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={expanded.title || 'Thông tin chi tiết Hạt Lành Tràng Xá'}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setExpanded(null);
        }
      }}
      className="fixed inset-0 z-[999] bg-slate-900/78 backdrop-blur-[6px] flex items-center justify-center p-2.5 sm:p-5"
    >
      <div
        className={`bg-white w-full ${
          isDualLayout ? 'max-w-[880px]' : 'max-w-[740px]'
        } max-h-[92vh] sm:max-h-[90vh] rounded-[18px] sm:rounded-[24px] border-[2.5px] border-[#22C55E] shadow-[0_25px_65px_rgba(0,0,0,0.38)] relative flex flex-col overflow-hidden`}
      >
        {/* Thanh tiêu đề trên cùng */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#F0FDF4] to-[#FEFCE8] border-b border-[#DCFCE7] shrink-0">
          <span className="inline-flex items-center gap-2 text-xs sm:text-[13.5px] font-extrabold text-[#15803D] tracking-wide uppercase">
            <Sprout className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>Hạt Lành Tràng Xá • Thông tin chi tiết</span>
          </span>

          <button
            type="button"
            onClick={() => setExpanded(null)}
            title="Đóng lại (Esc)"
            aria-label="Đóng khung chi tiết"
            className="w-9 h-9 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] flex items-center justify-center cursor-pointer transition-all duration-200 hover:rotate-90 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thân khung: chia 2 cột trên máy tính (Ảnh lớn bên trái - Nội dung chi tiết bên phải), xếp dọc trên điện thoại */}
        <div
          className={`p-4 sm:p-6 overflow-y-auto grid gap-4 sm:gap-6 items-start ${
            isDualLayout ? 'grid-cols-1 md:grid-cols-[1.05fr_1fr]' : 'grid-cols-1'
          }`}
        >
          {hasImage && (
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-[18px] p-3 flex flex-col items-center gap-3">
              <div className="w-full min-h-[200px] sm:min-h-[240px] max-h-[42vh] md:max-h-[54vh] flex items-center justify-center overflow-hidden rounded-xl bg-white">
                <img
                  src={expanded.activeImage}
                  alt={expanded.imgAlt}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[42vh] md:max-h-[54vh] w-auto h-auto object-contain rounded-[10px] block"
                />
              </div>

              {expanded.images.length > 1 && (
                <div className="flex flex-wrap gap-2 justify-center w-full">
                  {expanded.images.map((src, idx) => {
                    const isActive = src === expanded.activeImage;
                    return (
                      <button
                        key={`${src.slice(0, 32)}-${idx}`}
                        type="button"
                        onClick={() =>
                          setExpanded((prev) =>
                            prev ? { ...prev, activeImage: src } : prev
                          )
                        }
                        aria-label={`Xem ảnh ${idx + 1}`}
                        className={`w-[54px] h-[54px] p-0.5 rounded-[10px] border-2 bg-white cursor-pointer overflow-hidden transition-all ${
                          isActive
                            ? 'border-[#16A34A] scale-105 shadow-xs'
                            : 'border-slate-300 hover:border-emerald-400'
                        }`}
                      >
                        <img
                          src={src}
                          alt={`Ảnh chi tiết ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover rounded-[7px] block"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {hasText && (
            <div className="flex flex-col gap-3 text-left min-w-0">
              {expanded.title && (
                <h3 className="font-display text-lg sm:text-[22px] font-extrabold text-[#14532D] leading-snug">
                  {expanded.title}
                </h3>
              )}

              <div className="flex flex-col gap-2.5 text-[14.5px] sm:text-[15.5px] text-[#1F2937] leading-relaxed">
                {expanded.detailLines.length > 0 ? (
                  expanded.detailLines.map((line, idx) => (
                    <div
                      key={idx}
                      className={`px-3.5 py-2.5 rounded-r-[10px] border-l-[3.5px] break-words whitespace-pre-line ${
                        idx === 0
                          ? 'bg-[#FEFCE8] border-l-[#EAB308] font-semibold text-[#854D0E]'
                          : 'bg-[#F0FDF4] border-l-[#22C55E] text-[#1F2937]'
                      }`}
                    >
                      {line}
                    </div>
                  ))
                ) : (
                  <div className="px-3.5 py-2.5 rounded-r-[10px] border-l-[3.5px] bg-[#FEFCE8] border-l-[#EAB308] font-semibold text-[#854D0E]">
                    Thành viên đồng hành cùng dự án Hạt Lành Tràng Xá.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ContentExpandModal;
