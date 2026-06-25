'use client';

import type { Product } from '@srkr/shared';
import { ProductCard } from './product-card';

/** Horizontally scrolling rail of products (used for Trending, Specials, etc.). */
export function ProductRail({ products }: { products: Product[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
      {products.map((p, i) => (
        <div key={p.id} className="w-[44vw] shrink-0 snap-start sm:w-52">
          <ProductCard product={p} index={i} />
        </div>
      ))}
    </div>
  );
}
