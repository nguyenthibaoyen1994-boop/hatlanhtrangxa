import React, { useMemo, useState } from "react";
import { SAMPLE_TRACE_PRODUCTS, ProductTraceInfo } from "./data/qrProducts";
import {
  ProductQrBadgeCard,
  ProductQrTraceModal,
  useQrScanAutoOpen,
} from "./components/ProductQrVerifier";
import { QrEncodeMode } from "./components/common/QrVisual";

interface ProductQrSectionProps {
  products?: ProductTraceInfo[];
  extraProducts?: ProductTraceInfo[];
  qrMode?: QrEncodeMode;
  publicBaseUrl?: string;
}

export default function ProductQrSection({
  products,
  extraProducts = [],
  qrMode = "link",
  publicBaseUrl,
}: ProductQrSectionProps) {
  const displayProducts = useMemo(
    () => (products && products.length > 0 ? products : SAMPLE_TRACE_PRODUCTS),
    [products]
  );
  const [activeProduct, setActiveProduct] = useState<ProductTraceInfo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const searchableProducts = useMemo(
    () => [...displayProducts, ...extraProducts, ...SAMPLE_TRACE_PRODUCTS],
    [displayProducts, extraProducts]
  );

  useQrScanAutoOpen(searchableProducts, setActiveProduct, setModalOpen);

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
        {displayProducts.map((item) => (
          <ProductQrBadgeCard
            key={`${item.id}-${item.batchCode}`}
            product={item}
            qrMode={qrMode}
            publicBaseUrl={publicBaseUrl}
            onOpenDetails={() => {
              setActiveProduct(item);
              setModalOpen(true);
            }}
          />
        ))}
      </div>

      {activeProduct && (
        <ProductQrTraceModal
          product={activeProduct}
          isOpenModal={modalOpen}
          onCloseModal={() => setModalOpen(false)}
        />
      )}
    </section>
  );
}
