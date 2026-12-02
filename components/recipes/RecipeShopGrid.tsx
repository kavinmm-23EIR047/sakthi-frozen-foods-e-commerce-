'use client';

import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { RecipeItem } from '@/lib/recipesData';
import RecipeCard from './RecipeCard';

interface RecipeShopGridProps {
  recipes: RecipeItem[];
  page?: number;
  onPageChange?: (nextPage: number) => void;
  pageSize?: number;
  itemLabel?: string;
  emptyState?: React.ReactNode;
}

export default function RecipeShopGrid({
  recipes,
  page: controlledPage,
  onPageChange,
  pageSize = 12,
  itemLabel = 'recipes',
  emptyState,
}: RecipeShopGridProps) {
  const gridTopRef = useRef<HTMLDivElement>(null);
  const [internalPage, setInternalPage] = useState(1);

  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(recipes.length / safePageSize));
  const rawPage = controlledPage !== undefined ? controlledPage : internalPage;
  const activePage = Math.min(Math.max(1, rawPage), totalPages);

  const startIndex = (activePage - 1) * safePageSize;
  const visibleRecipes = recipes.slice(startIndex, startIndex + safePageSize);

  const handlePageSelect = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (onPageChange) {
      onPageChange(clamped);
    } else {
      setInternalPage(clamped);
    }
    if (gridTopRef.current) {
      gridTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (recipes.length === 0) {
    return <>{emptyState || null}</>;
  }

  return (
    <div ref={gridTopRef} className="space-y-4 sm:space-y-5 scroll-mt-24">
      {/* Shop-Page Style Responsive Grid (2-col mobile, 3-col md/lg, 4-col xl — zero horizontal slider) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
        {visibleRecipes.map((recipe) => (
          <RecipeCard key={recipe.slug} recipe={recipe} />
        ))}
      </div>

      {/* Shop-Page Style Numbered Pagination Bar */}
      {totalPages > 1 && (
        <div className="pt-4 border-t border-[#E7ECE0] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#61665D]">
            Showing {startIndex + 1}–{Math.min(startIndex + safePageSize, recipes.length)} of{' '}
            {recipes.length} {itemLabel}
          </span>

          <div className="flex items-center justify-center gap-1.5 sm:gap-2" role="navigation" aria-label="Recipe grid pagination">
            <button
              type="button"
              onClick={() => handlePageSelect(activePage - 1)}
              disabled={activePage === 1}
              className="p-2 rounded-xl bg-white border border-stone-200 text-[#1E201D] disabled:opacity-40 hover:bg-[#EAF0E5] transition-all cursor-pointer disabled:cursor-not-allowed"
              aria-label="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handlePageSelect(num)}
                aria-current={activePage === num ? 'page' : undefined}
                className={`w-9 h-9 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activePage === num
                    ? 'bg-[#50563D] text-white shadow-xs'
                    : 'bg-white text-[#4F534C] border border-stone-200 hover:bg-[#EAF0E5]'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handlePageSelect(activePage + 1)}
              disabled={activePage === totalPages}
              className="p-2 rounded-xl bg-white border border-stone-200 text-[#1E201D] disabled:opacity-40 hover:bg-[#EAF0E5] transition-all cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
