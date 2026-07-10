'use client';

import type { Product } from '@srkr/shared';
import { ProductCard } from './product-card';

/** Horizontally scrolling rail of product cards (Trending, Recommended, etc.). */
export function ProductRail({ products }: { products: Product[] }) {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1">
      {products.map((p, i) => (
        <div key={p.id} className="w-[42vw] shrink-0 snap-start sm:w-48">
          <ProductCard product={p} index={i} />
        </div>
      ))}
    </div>
  );
}
