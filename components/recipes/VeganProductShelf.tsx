'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Plus,
  Minus,
  Leaf,
  ChevronRight,
  ChevronLeft,
  Sparkles,
} from 'lucide-react';
import { fetchCachedApi, setCachedData } from '@/lib/apiConfig';
import { ProductType } from '@/lib/types';
import { filterVeganProducts, matchVeganProductsForRecipe } from '@/lib/veganProducts';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import OptimizedImage from '@/components/OptimizedImage';
import ResponsiveSlidePaginatedGrid from '@/components/ResponsiveSlidePaginatedGrid';

interface VeganProductShelfProps {
  title?: string;
  subtitle?: string;
  matchCodes?: string[];
  matchKeywords?: string[];
  maxItems?: number;
  compact?: boolean;
  /** When false, appends complementary 100% vegan store items after exact recipe matches to populate grid pages cleanly. */
  onlyMatched?: boolean;
}

export default function VeganProductShelf({
  title = '100% Vegan Ingredients From Our Store',
  subtitle = 'Strictly filtered from our live backend—only pure vegan mock meats and vegan starters.',
  matchCodes = [],
  matchKeywords = [],
  maxItems = 8,
  compact = false,
  onlyMatched = false,
}: VeganProductShelfProps) {
  const [allProducts, setAllProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [desktopPage, setDesktopPage] = useState(1);
  const mobileScrollRef = useRef<HTMLDivElement>(null);

  const { cart, addToCart, updateQuantity } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    const loadVeganProducts = async () => {
      try {
        const res = await fetchCachedApi<ProductType[]>('/products?limit=100&vegan=true', {
          cacheKey: 'vegan_recipe_products_cache',
          ttlMs: 120000,
        });
        if (active && res.success && Array.isArray(res.data)) {
          setAllProducts(filterVeganProducts(res.data));
        }
      } catch (err) {
        console.error('Error loading vegan products for recipes:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadVeganProducts();
    return () => {
      active = false;
    };
  }, []);

  const { displayedProducts, matchedIdSet } = useMemo(() => {
    if (allProducts.length === 0) {
      return { displayedProducts: [] as ProductType[], matchedIdSet: new Set<string>() };
    }

    if (matchCodes.length > 0 || matchKeywords.length > 0) {
      const matched = matchVeganProductsForRecipe(allProducts, matchKeywords, matchCodes);
      const matchedIds = new Set(matched.map((p) => p.id || (p as unknown as { _id?: string })._id || p.code));

      if (onlyMatched && matched.length > 0) {
        return { displayedProducts: matched.slice(0, maxItems), matchedIdSet: matchedIds };
      }

      if (matched.length > 0) {
        const rest = allProducts.filter(
          (p) => !matchedIds.has(p.id || (p as unknown as { _id?: string })._id || p.code)
        );
        return {
          displayedProducts: [...matched, ...rest].slice(0, maxItems),
          matchedIdSet: matchedIds,
        };
      }
    }

    return {
      displayedProducts: allProducts.slice(0, maxItems),
      matchedIdSet: new Set<string>(),
    };
  }, [allProducts, matchCodes, matchKeywords, maxItems, onlyMatched]);

  const desktopPageSize = 4;
  const totalPages = Math.max(1, Math.ceil(displayedProducts.length / desktopPageSize));
  const safeDesktopPage = Math.min(desktopPage, totalPages);

  const handleHeaderNav = (direction: 'left' | 'right') => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      if (mobileScrollRef.current) {
        const step = Math.max(220, Math.round(mobileScrollRef.current.clientWidth * 0.78));
        mobileScrollRef.current.scrollBy({
          left: direction === 'left' ? -step : step,
          behavior: 'smooth',
        });
      }
      return;
    }
    setDesktopPage((prev) => {
      const current = Math.min(prev, totalPages);
      if (direction === 'left') return current > 1 ? current - 1 : totalPages;
      return current < totalPages ? current + 1 : 1;
    });
  };

  if (!loading && displayedProducts.length === 0) return null;

  return (
    <section className="bg-white rounded-3xl border border-[#D4DBC9] p-4 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#50563D] bg-[#EAF0E5] px-2.5 py-1 rounded-full mb-1.5">
            <Leaf className="w-3 h-3 text-[#656B4F]" />
            <span>100% Vegan Certified Packs</span>
          </span>
          <h3 className="text-lg sm:text-xl font-black text-[#1E201D] font-display">{title}</h3>
          {subtitle && <p className="text-xs text-[#61665D] mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 text-xs font-black text-[#50563D] hover:underline whitespace-nowrap"
          >
            <span>Explore Store</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>

          {displayedProducts.length > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleHeaderNav('left')}
                className="w-8 h-8 rounded-full border border-[#D4DBC9] bg-white hover:bg-[#EAF0E5] flex items-center justify-center text-[#1E201D] transition-colors shadow-2xs active:scale-95 cursor-pointer"
                aria-label="Previous vegan packs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="hidden lg:inline-block text-[11px] font-black text-[#50563D] px-1">
                {safeDesktopPage}/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => handleHeaderNav('right')}
                className="w-8 h-8 rounded-full border border-[#D4DBC9] bg-white hover:bg-[#EAF0E5] flex items-center justify-center text-[#1E201D] transition-colors shadow-2xs active:scale-95 cursor-pointer"
                aria-label="Next vegan packs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      <ResponsiveSlidePaginatedGrid
        items={displayedProducts}
        loading={loading}
        skeletonCount={4}
        desktopCols={4}
        desktopPageSize={desktopPageSize}
        mobileSlideClassName="w-[185px] xs:w-[205px] sm:w-[220px] shrink-0 snap-start"
        page={safeDesktopPage}
        onPageChange={setDesktopPage}
        mobileScrollRef={mobileScrollRef}
        showMobileNav={false}
        autoSlide={false}
        itemLabel="vegan packs"
        getKey={(product, idx) => product.id || product.code || `vp-${idx}`}
        renderSkeleton={() => (
          <div className="rounded-2xl border border-[#D4DBC9] bg-[#FAFAF5]/70 p-3 space-y-2.5 animate-pulse">
            <div className="w-full aspect-[4/3] rounded-xl bg-stone-200" />
            <div className="h-3.5 bg-stone-200 rounded w-3/4" />
            <div className="h-3 bg-stone-200 rounded w-1/2" />
            <div className="h-8 bg-stone-200 rounded-xl w-full" />
          </div>
        )}
        renderItem={(product) => {
          const weight = product.weight || '1 KG';
          const cartItem = cart.find(
            (item) => item.productId === product.id && (item.weight === weight || !item.weight)
          );
          const inCartQty = cartItem ? cartItem.quantity : 0;
          const mrp = product.mrp || Math.round(product.price * 1.25);
          const discount = mrp > product.price ? Math.round(((mrp - product.price) / mrp) * 100) : 0;
          const outOfStock =
            product.isAvailable === false || (product.isAvailable === undefined && product.stock <= 0);
          const isExactMatch = matchedIdSet.has(
            product.id || (product as unknown as { _id?: string })._id || product.code
          );

          return (
            <div className="rounded-2xl border border-[#D4DBC9] bg-[#FAFAF5]/70 hover:bg-white p-2.5 sm:p-3 flex flex-col justify-between transition-all hover:shadow-sm group h-full">
              <div>
                <Link
                  href={`/product/${product.id}`}
                  onClick={() => setCachedData(`product_detail_${product.id}`, product)}
                  className={`block relative ${
                    compact ? 'aspect-[4/3]' : 'aspect-[5/4]'
                  } rounded-xl overflow-hidden bg-[#EAF0E5] mb-2`}
                >
                  <OptimizedImage
                    src={product.image}
                    alt={product.name}
                    width={320}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span
                    className={`absolute top-1.5 left-1.5 text-white text-[9px] font-black px-2 py-0.5 rounded-md uppercase ${
                      isExactMatch ? 'bg-[#3A4D2A]' : 'bg-[#50563D]'
                    }`}
                  >
                    {isExactMatch ? 'Recipe Match' : 'Vegan'}
                  </span>
                  {discount > 0 && (
                    <span className="absolute top-1.5 right-1.5 bg-[#E06A26] text-white text-[9px] font-black px-1.5 py-0.5 rounded-md">
                      {discount}% OFF
                    </span>
                  )}
                </Link>

                <span className="text-[10px] font-bold text-[#656B4F] block truncate">
                  {product.category}
                </span>
                <Link
                  href={`/product/${product.id}`}
                  onClick={() => setCachedData(`product_detail_${product.id}`, product)}
                  className="font-extrabold text-xs sm:text-[13px] text-[#1E201D] hover:text-[#50563D] block truncate mt-0.5"
                >
                  {product.name}
                </Link>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EAF0E5] text-[#50563D]">
                    {weight}
                  </span>
                  {product.isPopular && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                      <Sparkles className="w-2.5 h-2.5" /> Popular
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2.5 pt-2 border-t border-stone-200/70 space-y-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-black text-[#1E201D]">₹{product.price}</span>
                  {mrp > product.price && (
                    <span className="text-[10px] text-[#818B7D] line-through">₹{mrp}</span>
                  )}
                </div>

                {outOfStock ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-1.5 rounded-xl bg-stone-200 text-stone-500 text-xs font-bold cursor-not-allowed"
                  >
                    Out of Stock
                  </button>
                ) : inCartQty > 0 ? (
                  <div className="flex items-center justify-between bg-[#50563D] text-white rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, weight, inCartQty - 1)}
                      className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white/20 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-[11px] font-black">{inCartQty} in cart</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, weight, inCartQty + 1)}
                      className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white/20 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      addToCart({ ...product, weight }, 1, false);
                      showToast(`Added ${product.name} (${weight}) to cart`, 'success');
                    }}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-[#656B4F] hover:bg-[#50563D] text-white text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add Pack</span>
                  </button>
                )}
              </div>
            </div>
          );
        }}
      />
    </section>
  );
}
