import React, { useState } from "react";
import { SAMPLE_TRACE_PRODUCTS, ProductTraceInfo } from "./data/qrProducts";
import {
  ProductQrBadgeCard,
  ProductQrTraceModal,
  useQrScanAutoOpen,
} from "./components/ProductQrVerifier";

export default function ProductQrSection() {
  const [products] = useState<ProductTraceInfo[]>(SAMPLE_TRACE_PRODUCTS);
  const [activeProduct, setActiveProduct] = useState<ProductTraceInfo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useQrScanAutoOpen(products, setActiveProduct, setModalOpen);

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {products.map((item) => (
          <ProductQrBadgeCard
            key={item.id}
            product={item}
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
