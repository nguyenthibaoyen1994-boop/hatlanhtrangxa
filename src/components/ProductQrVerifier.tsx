import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { QRCodeCanvas } from "qrcode.react";
import { ProductTraceInfo } from "../data/qrProducts";
import {
  getConfiguredQrBaseUrl,
  QrEncodeMode,
} from "./common/QrVisual";
import {
  cleanNutMilkText,
  isKeoLacTarget,
  isMuoiVungTarget,
  isSuaHatTarget,
  KEO_LAC_HSD_TEXT,
  KEO_LAC_INGREDIENTS_TEXT,
  KEO_LAC_MFG_VN,
  MUOI_VUNG_HSD_TEXT,
  MUOI_VUNG_INGREDIENTS_TEXT,
  MUOI_VUNG_MFG_VN,
  MUOI_VUNG_PRICE,
  SUA_HAT_HSD_TEXT,
  SUA_HAT_STORAGE_TEXT,
} from "../utils/nutMilkHelpers";

interface ProductQrVerifierProps {
  product: ProductTraceInfo;
  isOpenModal: boolean;
  onCloseModal: () => void;
}

export const buildProductVerifyUrl = (
  product: Pick<ProductTraceInfo, "code" | "batchCode"> & { lot?: string },
  customBaseUrl?: string
): string => {
  const origin = getConfiguredQrBaseUrl(customBaseUrl);
  const code = product.code || product.batchCode || "";
  const lot = product.lot || product.batchCode || code;
  return `${origin}/truy-xuat?code=${encodeURIComponent(code)}&lot=${encodeURIComponent(lot)}`;
};

export const ProductQrCard: React.FC<{
  product: { code: string; lot?: string; batchCode?: string };
  publicBaseUrl?: string;
}> = ({ product, publicBaseUrl }) => {
  const qrUrl = buildProductVerifyUrl(
    { code: product.code, batchCode: product.lot || product.batchCode || product.code },
    publicBaseUrl
  );

  return (
    <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
      {/* Truyền đúng qrUrl (KHÔNG truyền số điện thoại) */}
      <QRCodeCanvas
        value={qrUrl}
        size={168}
        bgColor="#ffffff"
        fgColor="#0f5132"
        level="M"
      />
      <span className="text-xs text-emerald-800 break-all text-center">
        {qrUrl}
      </span>
    </div>
  );
};

export const ProductQrBadgeCard: React.FC<{
  product: ProductTraceInfo;
  onOpenDetails: () => void;
  qrMode?: QrEncodeMode;
  publicBaseUrl?: string;
}> = ({ product, onOpenDetails, publicBaseUrl }) => {
  const qrCanvasRef = useRef<HTMLDivElement>(null);
  const qrUrl = buildProductVerifyUrl(product, publicBaseUrl);

  const handleDownloadQrPng = () => {
    const canvas = qrCanvasRef.current?.querySelector("canvas");
    if (!canvas) return;
    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `QR-${product.code}-${product.batchCode}.png`;
    link.click();
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        <div className="flex flex-col items-center gap-1.5 w-full sm:w-[164px] shrink-0 rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
          <div ref={qrCanvasRef} className="bg-white rounded-lg p-1 shadow-2xs">
            <QRCodeCanvas
              value={qrUrl}
              size={136}
              bgColor="#ffffff"
              fgColor="#0f5132"
              level="M"
              marginSize={2}
            />
          </div>
          <span className="text-[10px] leading-tight text-emerald-800 break-all text-center">
            {qrUrl}
          </span>
        </div>

        <div className="flex-1 text-left space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            <span>QR Truy xuất nguồn gốc</span>
          </div>
          <h4 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug">{product.name}</h4>
          <p className="text-xs sm:text-[13px] text-slate-600">
            Mã SP: <strong className="text-slate-800">{product.code}</strong> • Lô:{" "}
            <strong className="text-slate-800">{product.batchCode}</strong>
          </p>
          <p className="text-xs sm:text-[13px] text-slate-600">
            Giá bán:{" "}
            <strong className="text-emerald-700 text-sm">
              {(isMuoiVungTarget(product) && (product.price === 95000 || product.price <= 0)
                ? MUOI_VUNG_PRICE
                : product.price
              ).toLocaleString("vi-VN")}đ
            </strong>{" "}
            • HSD:{" "}
            <strong className="text-slate-800">
              {isSuaHatTarget(product)
                ? SUA_HAT_HSD_TEXT
                : isKeoLacTarget(product)
                  ? KEO_LAC_HSD_TEXT
                  : isMuoiVungTarget(product)
                    ? MUOI_VUNG_HSD_TEXT
                    : product.expiryDate}
            </strong>
          </p>
          <p className="text-xs leading-relaxed text-slate-500">
            Quét mã QR để xem đầy đủ nguồn gốc, thành phần, cách dùng và địa chỉ sản xuất.
          </p>

          <div className="flex flex-wrap gap-2 pt-1.5">
            <button
              type="button"
              onClick={onOpenDetails}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
            >
              Xem thông tin QR
            </button>
            <button
              type="button"
              onClick={handleDownloadQrPng}
              className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition cursor-pointer"
            >
              Tải QR in tem
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProductQrTraceModal: React.FC<ProductQrVerifierProps> = ({
  product,
  isOpenModal,
  onCloseModal,
}) => {
  if (!isOpenModal) return null;

  const handleClose = () => {
    if (typeof window !== "undefined") {
      try {
        const url = new URL(window.location.href);
        if (
          url.searchParams.has("code") ||
          url.searchParams.has("lot") ||
          url.searchParams.has("qr") ||
          url.searchParams.has("batch") ||
          url.pathname === "/truy-xuat"
        ) {
          url.searchParams.delete("code");
          url.searchParams.delete("lot");
          url.searchParams.delete("qr");
          url.searchParams.delete("batch");
          const cleanPath = url.pathname === "/truy-xuat" ? "/" : url.pathname;
          window.history.replaceState({}, "", cleanPath + url.search + url.hash);
        }
      } catch {
        // Ignore URL cleanup errors
      }
    }
    onCloseModal();
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-trace-title"
      onClick={handleClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl border border-emerald-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
              HẠT LÀNH TRÀNG XÁ • XÁC THỰC SẢN PHẨM CHÍNH HÃNG
            </span>
            <h3
              id="qr-trace-title"
              className="mt-1.5 text-[17px] sm:text-lg font-bold text-emerald-950 leading-snug"
            >
              {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm text-slate-700">
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-emerald-50/70 p-3.5 border border-emerald-100">
            <div>
              <span className="block text-xs text-slate-500">Mã sản phẩm</span>
              <span className="font-bold text-slate-900 text-sm">{product.code}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Lô sản xuất</span>
              <span className="font-bold text-slate-900 text-sm">{product.batchCode}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Giá niêm yết</span>
              <span className="font-bold text-emerald-700 text-sm">
                {(() => {
                  const displayPrice =
                    isMuoiVungTarget(product) && (product.price === 95000 || product.price <= 0)
                      ? MUOI_VUNG_PRICE
                      : product.price;
                  return displayPrice > 0
                    ? `${displayPrice.toLocaleString("vi-VN")}đ${product.weight ? ` / ${product.weight}` : ""}`
                    : product.weight || "Liên hệ";
                })()}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Hạn sử dụng</span>
              <span className="font-bold text-rose-700 text-sm">
                {isSuaHatTarget(product)
                  ? SUA_HAT_HSD_TEXT
                  : isKeoLacTarget(product)
                    ? KEO_LAC_HSD_TEXT
                    : isMuoiVungTarget(product)
                      ? MUOI_VUNG_HSD_TEXT
                      : product.expiryDate}{" "}
                <span className="font-normal text-xs text-slate-600">
                  (NSX:{" "}
                  {isMuoiVungTarget(product)
                    ? MUOI_VUNG_MFG_VN
                    : isKeoLacTarget(product)
                      ? KEO_LAC_MFG_VN
                      : product.mfgDate}
                  )
                </span>
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              Địa chỉ sản xuất &amp; Nguồn gốc
            </div>
            <p className="font-semibold text-slate-900 text-[13.5px] sm:text-sm leading-snug">{product.productionAddress}</p>
            <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed">{product.origin}</p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              Thành phần đầy đủ
            </div>
            <p className="text-[13px] sm:text-sm text-slate-700 leading-relaxed">
              {isMuoiVungTarget(product)
                ? MUOI_VUNG_INGREDIENTS_TEXT
                : isKeoLacTarget(product)
                  ? KEO_LAC_INGREDIENTS_TEXT
                  : isSuaHatTarget(product)
                    ? cleanNutMilkText(product.ingredients)
                    : product.ingredients}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              Cách dùng &amp; Bảo quản
            </div>
            <p className="text-[13px] sm:text-sm text-slate-700 leading-relaxed">
              <strong>Cách dùng:</strong> {product.usage}
            </p>
            {(isSuaHatTarget(product) ? SUA_HAT_STORAGE_TEXT : product.storage) && (
              <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed mt-1">
                <strong>Bảo quản:</strong>{" "}
                {isSuaHatTarget(product) ? SUA_HAT_STORAGE_TEXT : product.storage}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[13px] text-amber-950 leading-relaxed">
            Cần hỗ trợ hoặc đối chiếu thông tin lô hàng, vui lòng liên hệ trực tiếp:{" "}
            <a
              href={`tel:${product.hotline}`}
              className="font-bold text-emerald-900 underline"
            >
              {product.hotline}
            </a>{" "}
            (Dự án Hạt Lành Tràng Xá – Gieo Giá Trị Vàng).
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
          >
            Xem toàn bộ gian hàng
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(modalNode, document.body)
    : modalNode;
};

/**
 * Hook tự động mở modal truy xuất nguồn gốc khi khách quét QR có tham số ?qr=MÃ_SP hoặc ?batch=MÃ_LÔ
 */
export const useQrScanAutoOpen = (
  products: ProductTraceInfo[],
  setSelectedProduct: (p: ProductTraceInfo) => void,
  setIsOpen: (open: boolean) => void
) => {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const scannedCode = (
      params.get("code") ||
      params.get("qr") ||
      params.get("lot") ||
      params.get("batch") ||
      ""
    ).trim();
    const scannedBatch = (params.get("lot") || params.get("batch") || "").trim();
    if (!scannedCode) return;

    const target = scannedCode.toLowerCase();
    const batchTarget = scannedBatch.toLowerCase();
    const matched = products.find(
      (item) =>
        item.code.toLowerCase() === target ||
        item.batchCode.toLowerCase() === target ||
        (batchTarget && item.batchCode.toLowerCase() === batchTarget) ||
        item.id.toLowerCase() === target
    );
    if (matched) {
      setSelectedProduct(
        scannedBatch ? { ...matched, batchCode: scannedBatch } : matched
      );
      setIsOpen(true);
    }
  }, [products, setSelectedProduct, setIsOpen]);
};
