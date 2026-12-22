import React, { useMemo } from "react";
import { Product, ProductionBatch } from "../types";
import {
  DEFAULT_PRODUCTION_ADDRESS,
  ProductTraceInfo,
  SAMPLE_TRACE_PRODUCTS,
} from "../data/qrProducts";
import { CONTACT_PHONE } from "../data/seedData";

function formatDateVN(raw?: string): string {
  if (!raw) return "Đang cập nhật";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString("vi-VN");
}

interface ProductTracePageProps {
  products?: Product[];
  batches?: ProductionBatch[];
  onBackToStore?: () => void;
}

export default function ProductTracePage({
  products = [],
  batches = [],
  onBackToStore,
}: ProductTracePageProps) {
  const { codeParam, lotParam } = useMemo(() => {
    if (typeof window === "undefined") {
      return { codeParam: "", lotParam: "" };
    }
    const params = new URLSearchParams(window.location.search);
    return {
      codeParam: (
        params.get("code") ||
        params.get("qr") ||
        params.get("lot") ||
        params.get("batch") ||
        ""
      ).trim(),
      lotParam: (params.get("lot") || params.get("batch") || "").trim(),
    };
  }, []);

  const resolvedProduct = useMemo(() => {
    const activeProds = products.filter((p) => p && p.isActive !== false);
    const liveTraces: ProductTraceInfo[] = activeProds.map((p) => {
      const fallbackCode = p.latestBatchCode || p.sku || p.id;
      const matchedBatch = batches.find(
        (b) =>
          b.batchCode.toUpperCase() === fallbackCode.toUpperCase() ||
          b.productId === p.id
      );
      const isSuaHat =
        p.category === 'sua-hat' ||
        p.id === 'sp-5' ||
        /^TX-SH-/i.test(fallbackCode) ||
        /sữa\s*hạt|sua\s*hat/i.test(p.name || '');
      return {
        id: p.id,
        code: p.sku || fallbackCode,
        name: p.name,
        batchCode: matchedBatch?.batchCode || fallbackCode,
        mfgDate: formatDateVN(matchedBatch?.roastedDate || p.latestRoastDate),
        expiryDate: isSuaHat
          ? "2 - 3 ngày trong ngăn mát tủ lạnh"
          : matchedBatch?.expiryDate
            ? formatDateVN(matchedBatch.expiryDate)
            : "6 tháng kể từ ngày sản xuất",
        price: Number(p.price) || 0,
        weight: p.packaging,
        origin:
          p.farmerHousehold ||
          matchedBatch?.originNote ||
          "Tràng Xá, Võ Nhai, Thái Nguyên",
        productionAddress: DEFAULT_PRODUCTION_ADDRESS,
        ingredients:
          p.ingredients ||
          "Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.",
        usage:
          p.usageGuide ||
          p.description ||
          "Dùng trực tiếp hoặc chế biến theo hướng dẫn trên bao bì sản phẩm Hạt Lành Tràng Xá.",
        storage: isSuaHat
          ? "Bảo quản chỉ 2 - 3 ngày trong ngăn mát tủ lạnh (2–5°C), không để nhiệt độ phòng quá lâu."
          : "Đậy kín sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.",
        hotline: CONTACT_PHONE,
        image: p.imageUrl || "",
      };
    });

    const targetCode = codeParam.toLowerCase();
    const targetLot = lotParam.toLowerCase();

    const findMatch = (list: ProductTraceInfo[]) =>
      list.find(
        (item) =>
          (targetCode &&
            (item.code.toLowerCase() === targetCode ||
              item.batchCode.toLowerCase() === targetCode ||
              item.id.toLowerCase() === targetCode)) ||
          (targetLot && item.batchCode.toLowerCase() === targetLot)
      );

    const matchedLive = findMatch(liveTraces);
    if (matchedLive) {
      return {
        ...matchedLive,
        batchCode: lotParam || matchedLive.batchCode,
      };
    }

    const matchedBatch = batches.find(
      (b) =>
        (targetCode && b.batchCode.toLowerCase() === targetCode) ||
        (targetLot && b.batchCode.toLowerCase() === targetLot)
    );
    if (matchedBatch) {
      const prod = products.find((p) => p.id === matchedBatch.productId);
      const isSuaHat =
        prod?.category === 'sua-hat' ||
        matchedBatch.productId === 'sp-5' ||
        /^TX-SH-/i.test(matchedBatch.batchCode || '') ||
        /sữa\s*hạt|sua\s*hat/i.test(prod?.name || matchedBatch.productName || '');
      return {
        id: prod?.id || matchedBatch.id,
        code: prod?.sku || matchedBatch.batchCode,
        name: prod?.name || matchedBatch.productName,
        batchCode: lotParam || matchedBatch.batchCode,
        mfgDate: formatDateVN(matchedBatch.roastedDate),
        expiryDate: isSuaHat
          ? "2 - 3 ngày trong ngăn mát tủ lạnh"
          : matchedBatch.expiryDate
            ? formatDateVN(matchedBatch.expiryDate)
            : "6 tháng kể từ ngày rang",
        price: Number(prod?.price) || 0,
        weight: prod?.packaging || matchedBatch.packaging,
        origin:
          prod?.farmerHousehold ||
          matchedBatch.originNote ||
          "Tràng Xá, Võ Nhai, Thái Nguyên",
        productionAddress: DEFAULT_PRODUCTION_ADDRESS,
        ingredients:
          prod?.ingredients ||
          "Hạt nông sản sạch bản địa Tràng Xá tuyển chọn, chế biến thủ công không chất bảo quản.",
        usage:
          prod?.usageGuide ||
          prod?.description ||
          "Dùng trực tiếp hoặc chế biến theo hướng dẫn trên bao bì.",
        storage: isSuaHat
          ? "Bảo quản chỉ 2 - 3 ngày trong ngăn mát tủ lạnh (2–5°C), không để nhiệt độ phòng quá lâu."
          : "Đậy kín nắp sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.",
        hotline: CONTACT_PHONE,
        image: prod?.imageUrl || "",
      };
    }

    const matchedSample = findMatch(SAMPLE_TRACE_PRODUCTS);
    const fallbackItem = matchedSample || liveTraces[0] || SAMPLE_TRACE_PRODUCTS[0];
    return {
      ...fallbackItem,
      batchCode: lotParam || fallbackItem.batchCode,
    };
  }, [products, batches, codeParam, lotParam]);

  const priceLabel =
    resolvedProduct.price > 0
      ? `${resolvedProduct.price.toLocaleString("vi-VN")}đ${
          resolvedProduct.weight ? ` / ${resolvedProduct.weight}` : ""
        }`
      : resolvedProduct.weight || "Liên hệ";

  const handleGoStore = () => {
    if (onBackToStore) {
      onBackToStore();
    } else if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  };

  return (
    <main className="min-h-screen bg-[#122618] text-stone-100 p-4 flex justify-center items-start sm:items-center">
      <div className="w-full max-w-md bg-[#1a3322] border border-white/10 rounded-2xl overflow-hidden shadow-2xl h-fit my-2">
        {/* Hình ảnh sản phẩm */}
        {resolvedProduct.image ? (
          <img
            src={resolvedProduct.image}
            alt={resolvedProduct.name}
            className="w-full h-56 object-cover bg-black/20"
          />
        ) : (
          <div className="w-full h-44 bg-gradient-to-br from-emerald-900 to-[#122618] flex flex-col items-center justify-center px-6 text-center border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
              Hạt Lành Tràng Xá
            </span>
            <p className="mt-1 text-base font-bold text-white">
              {resolvedProduct.name}
            </p>
          </div>
        )}

        <div className="p-5 space-y-3">
          <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/25">
            Xác thực truy xuất nguồn gốc
          </span>

          <h1 className="text-xl font-bold text-white leading-snug">
            {resolvedProduct.name}
          </h1>

          <div className="text-sm text-stone-300 space-y-1">
            <p>
              <strong className="text-white">Mã SP:</strong> {resolvedProduct.code} •{" "}
              <strong className="text-white">Lô:</strong> {resolvedProduct.batchCode}
            </p>
            <p>
              <strong className="text-white">Giá bán:</strong>{" "}
              <span className="text-amber-400 font-semibold">{priceLabel}</span> •{" "}
              <strong className="text-white">HSD:</strong> {resolvedProduct.expiryDate}
            </p>
            {resolvedProduct.mfgDate && (
              <p className="text-xs text-stone-400">
                Ngày sản xuất / rang: {resolvedProduct.mfgDate}
              </p>
            )}
          </div>

          <hr className="border-white/10" />

          <div className="text-sm text-stone-200 space-y-2 leading-relaxed">
            <p>
              <strong className="text-white">Nguồn gốc:</strong> {resolvedProduct.origin}
            </p>
            <p>
              <strong className="text-white">Thành phần:</strong>{" "}
              {resolvedProduct.ingredients}
            </p>
            <p>
              <strong className="text-white">Cách dùng:</strong> {resolvedProduct.usage}
            </p>
            <p>
              <strong className="text-white">Đơn vị sản xuất:</strong> Hạt Lành Tràng Xá –
              Gieo Giá Trị Vàng ({resolvedProduct.productionAddress})
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleGoStore}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition cursor-pointer"
            >
              ← Xem toàn bộ gian hàng Hạt Lành Tràng Xá
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
