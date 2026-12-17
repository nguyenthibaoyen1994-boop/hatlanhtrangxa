import React, { useMemo, useState } from "react";
import { SAMPLE_TRACE_PRODUCTS, ProductTraceInfo } from "./data/qrProducts";
import {
  ProductQrBadgeCard,
  ProductQrTraceModal,
  useQrScanAutoOpen,
} from "./components/ProductQrVerifier";
import { QrEncodeMode } from "./components/common/QrVisual";

interface ProductQrSectionProps {
  extraProducts?: ProductTraceInfo[];
  qrMode?: QrEncodeMode;
  publicBaseUrl?: string;
}

export default function ProductQrSection({
  extraProducts = [],
  qrMode = "link",
  publicBaseUrl,
}: ProductQrSectionProps) {
  const [products] = useState<ProductTraceInfo[]>(SAMPLE_TRACE_PRODUCTS);
  const [activeProduct, setActiveProduct] = useState<ProductTraceInfo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const searchableProducts = useMemo(
    () => [...products, ...extraProducts],
    [products, extraProducts]
  );

  useQrScanAutoOpen(searchableProducts, setActiveProduct, setModalOpen);

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {products.map((item) => (
          <ProductQrBadgeCard
            key={item.id}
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
