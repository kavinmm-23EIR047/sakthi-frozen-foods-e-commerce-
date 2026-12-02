'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  UtensilsCrossed,
  ChefHat,
  Sparkles,
  Clock,
} from 'lucide-react';
import {
  ALL_RECIPES,
  RECIPE_PROTEINS,
  getProteinsForCategory,
  getRecipesByCategory,
  getRecipesByCategoryAndProtein,
  getRecipesByProtein,
  RecipeCategoryId,
  RecipeProteinId,
  RecipeItem,
} from '@/lib/recipesData';

export type RecipeQuickFilterId =
  | 'all'
  | 'biryani'
  | 'chukka-pepper'
  | 'kulambu'
  | 'quick'
  | 'spicy'
  | 'easy';

export const RECIPE_QUICK_FILTERS: {
  id: Exclude<RecipeQuickFilterId, 'all'>;
  label: string;
}[] = [
  { id: 'biryani', label: 'Biryani' },
  { id: 'chukka-pepper', label: 'Chukka & Pepper' },
  { id: 'kulambu', label: 'Kulambu & Curry' },
  { id: 'quick', label: 'Quick ≤35m' },
  { id: 'spicy', label: 'Spicy' },
  { id: 'easy', label: 'Easy' },
];

export function matchesRecipeQuickFilter(
  recipe: RecipeItem,
  quickFilter: RecipeQuickFilterId
): boolean {
  if (!quickFilter || quickFilter === 'all') return true;
  const text = `${recipe.title} ${recipe.subtitle} ${recipe.slug}`.toLowerCase();
  switch (quickFilter) {
    case 'biryani':
      return text.includes('biryani');
    case 'chukka-pepper':
      return text.includes('chukka') || text.includes('sukka') || text.includes('pepper');
    case 'kulambu':
      return (
        text.includes('kulambu') ||
        text.includes('kuzhambu') ||
        text.includes('curry') ||
        text.includes('gravy')
      );
    case 'quick': {
      const m = recipe.totalTime.match(/(\d+)\s*min/i);
      const hasHr = /hr/i.test(recipe.totalTime);
      return !hasHr && !!m && parseInt(m[1], 10) <= 35;
    }
    case 'spicy':
      return recipe.spiceLevel === 'Spicy';
    case 'easy':
      return recipe.difficulty === 'Easy';
    default:
      return true;
  }
}

interface RecipeTopFilterBarProps {
  activeCategory?: RecipeCategoryId | 'all';
  activeProtein?: RecipeProteinId | 'all';
  activeQuickFilter?: RecipeQuickFilterId;
  onCategoryChange?: (cat: 'all' | RecipeCategoryId) => void;
  onProteinChange?: (prot: 'all' | RecipeProteinId) => void;
  onQuickFilterChange?: (quick: RecipeQuickFilterId) => void;
  /** Optional count per category inside selected protein when on Hub tab mode. */
  showStyleSubTabs?: boolean;
}

export default function RecipeTopFilterBar({
  activeCategory = 'all',
  activeProtein = 'all',
  activeQuickFilter = 'all',
  onCategoryChange,
  onProteinChange,
  onQuickFilterChange,
  showStyleSubTabs = true,
}: RecipeTopFilterBarProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const proteinsForBar =
    onProteinChange || activeCategory === 'all'
      ? RECIPE_PROTEINS
      : getProteinsForCategory(activeCategory);

  const scopedRecipes =
    activeProtein === 'all' ? ALL_RECIPES : getRecipesByProtein(activeProtein);
  const totalScopedCount = scopedRecipes.length;
  const cookingScopedCount = scopedRecipes.filter((r) => r.category === 'cooking').length;
  const fryScopedCount = scopedRecipes.filter((r) => r.category === 'fry').length;

  const updateScrollArrows = () => {
    const el = sliderRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 6);
  };

  useEffect(() => {
    updateScrollArrows();
    window.addEventListener('resize', updateScrollArrows);
    return () => window.removeEventListener('resize', updateScrollArrows);
  }, [activeCategory, proteinsForBar.length]);

  const scrollSlider = (direction: 'left' | 'right') => {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientWidth * 0.7));
    el.scrollBy({ left: direction === 'left' ? -step : step, behavior: 'smooth' });
  };

  const allTabHref =
    activeCategory === 'all' || onProteinChange ? '/recipes' : `/recipes/${activeCategory}`;
  const isAllProteinsActive = activeProtein === 'all';

  return (
    <section
      aria-label="Vegan protein and cooking style tabs"
      className="bg-white rounded-2xl sm:rounded-3xl border border-[#D4DBC9] p-2.5 sm:p-3.5 shadow-2xs space-y-2.5"
    >
      {/* STEP 1: CLEAR PROTEIN TABS (All | Chicken | Mutton | Fish | Prawn | Liver | Starters) */}
      <div className="relative">
        <button
          type="button"
          onClick={() => scrollSlider('left')}
          aria-label="Scroll tabs left"
          className={`lg:hidden absolute -left-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-white/95 shadow-md border border-stone-200 text-[#50563D] flex items-center justify-center transition-opacity cursor-pointer ${
            canScrollLeft ? 'opacity-95' : 'opacity-0 pointer-events-none'
          }`}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => scrollSlider('right')}
          aria-label="Scroll tabs right"
          className={`lg:hidden absolute -right-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-white/95 shadow-md border border-stone-200 text-[#50563D] flex items-center justify-center transition-opacity cursor-pointer ${
            canScrollRight ? 'opacity-95' : 'opacity-0 pointer-events-none'
          }`}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <div
          ref={sliderRef}
          onScroll={updateScrollArrows}
          className="flex lg:grid lg:grid-cols-7 gap-2 overflow-x-auto lg:overflow-visible py-0.5 scrollbar-none scrollbar-hide no-scrollbar"
          role="tablist"
          aria-label="Select vegan mock meat variety"
        >
          {/* ALL RECIPES TAB */}
          {onProteinChange ? (
            <button
              type="button"
              role="tab"
              aria-selected={isAllProteinsActive}
              onClick={() => onProteinChange('all')}
              className={`shrink-0 lg:shrink flex items-center gap-2 p-2 pr-3 lg:px-2.5 lg:py-2 rounded-2xl border transition-all cursor-pointer min-w-max lg:min-w-0 ${
                isAllProteinsActive
                  ? 'bg-[#50563D] text-white border-[#50563D] shadow-sm'
                  : 'bg-[#FAFBF7] text-[#4F534C] hover:bg-[#EAF0E5]/75 border-[#D4DBC9]'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isAllProteinsActive ? 'bg-white/20 text-white' : 'bg-[#EAF0E5] text-[#50563D]'
                }`}
              >
                <ChefHat className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <span className="font-extrabold text-xs block truncate">All Recipes</span>
                <span
                  className={`text-[10px] block truncate ${
                    isAllProteinsActive ? 'text-white/80' : 'text-[#61665D]'
                  }`}
                >
                  {ALL_RECIPES.length} dishes
                </span>
              </div>
            </button>
          ) : (
            <Link
              href={allTabHref}
              className={`shrink-0 lg:shrink flex items-center gap-2 p-2 pr-3 lg:px-2.5 lg:py-2 rounded-2xl border transition-all min-w-max lg:min-w-0 ${
                isAllProteinsActive
                  ? 'bg-[#50563D] text-white border-[#50563D] shadow-sm'
                  : 'bg-[#FAFBF7] text-[#4F534C] hover:bg-[#EAF0E5]/75 border-[#D4DBC9]'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isAllProteinsActive ? 'bg-white/20 text-white' : 'bg-[#EAF0E5] text-[#50563D]'
                }`}
              >
                <ChefHat className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <span className="font-extrabold text-xs block truncate">
                  {activeCategory === 'cooking'
                    ? 'All Cooking'
                    : activeCategory === 'fry'
                    ? 'All Fry'
                    : 'All Recipes'}
                </span>
                <span
                  className={`text-[10px] block truncate ${
                    isAllProteinsActive ? 'text-white/80' : 'text-[#61665D]'
                  }`}
                >
                  {activeCategory === 'all'
                    ? ALL_RECIPES.length
                    : getRecipesByCategory(activeCategory).length}{' '}
                  dishes
                </span>
              </div>
            </Link>
          )}

          {/* PROTEIN TABS (Chicken, Mutton, Fish, Prawn, Liver, Starters) */}
          {proteinsForBar.map((prot) => {
            const count =
              onProteinChange || activeCategory === 'all'
                ? getRecipesByProtein(prot.id).length
                : getRecipesByCategoryAndProtein(activeCategory, prot.id).length;
            const isSelected = activeProtein === prot.id;
            const targetHref =
              activeCategory === 'all'
                ? `/recipes/${prot.id}`
                : `/recipes/${activeCategory}/${prot.id}`;

            const innerContent = (
              <>
                <div className="w-8 h-8 rounded-xl overflow-hidden bg-[#EAF0E5] shrink-0 border border-[#D4DBC9]/50">
                  <img
                    src={prot.image}
                    alt={prot.shortLabel}
                    className="w-full h-full object-cover"
                    draggable={false}
                  />
                </div>
                <div className="text-left min-w-0">
                  <span className="font-extrabold text-xs block truncate">{prot.shortLabel}</span>
                  <span
                    className={`text-[10px] block truncate ${
                      isSelected ? 'text-white/80' : 'text-[#61665D]'
                    }`}
                  >
                    {count} {count === 1 ? 'recipe' : 'recipes'}
                  </span>
                </div>
              </>
            );

            if (onProteinChange) {
              return (
                <button
                  key={prot.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onProteinChange(prot.id)}
                  className={`shrink-0 lg:shrink flex items-center gap-2 p-2 pr-3 lg:px-2.5 lg:py-2 rounded-2xl border transition-all cursor-pointer min-w-max lg:min-w-0 ${
                    isSelected
                      ? 'bg-[#50563D] text-white border-[#50563D] shadow-sm'
                      : 'bg-[#FAFBF7] text-[#4F534C] hover:bg-[#EAF0E5]/75 border-[#D4DBC9]'
                  }`}
                >
                  {innerContent}
                </button>
              );
            }

            return (
              <Link
                key={prot.id}
                href={targetHref}
                className={`shrink-0 lg:shrink flex items-center gap-2 p-2 pr-3 lg:px-2.5 lg:py-2 rounded-2xl border transition-all min-w-max lg:min-w-0 ${
                  isSelected
                    ? 'bg-[#50563D] text-white border-[#50563D] shadow-sm'
                    : 'bg-[#FAFBF7] text-[#4F534C] hover:bg-[#EAF0E5]/75 border-[#D4DBC9]'
                }`}
              >
                {innerContent}
              </Link>
            );
          })}
        </div>
      </div>

      {/* STEP 2 SUB-FILTER ROW: Cooking / Fry Tabs + Extra Dish & Trait Quick Filters */}
      {showStyleSubTabs && (
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-[#E7ECE0] scrollbar-none scrollbar-hide no-scrollbar">
          {onCategoryChange ? (
            <>
              <button
                type="button"
                onClick={() => onCategoryChange('all')}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black transition-all cursor-pointer whitespace-nowrap ${
                  activeCategory === 'all' && activeQuickFilter === 'all'
                    ? 'bg-[#50563D] text-white shadow-2xs'
                    : 'bg-[#F5F7F2] text-[#4F534C] hover:bg-[#EAF0E5]'
                }`}
              >
                <span>All Styles ({totalScopedCount})</span>
              </button>
              {cookingScopedCount > 0 && (
                <button
                  type="button"
                  onClick={() => onCategoryChange('cooking')}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black transition-all cursor-pointer whitespace-nowrap ${
                    activeCategory === 'cooking'
                      ? 'bg-[#50563D] text-white shadow-2xs'
                      : 'bg-[#F5F7F2] text-[#4F534C] hover:bg-[#EAF0E5]'
                  }`}
                >
                  <UtensilsCrossed className="w-3 h-3" />
                  <span>Cooking ({cookingScopedCount})</span>
                </button>
              )}
              {fryScopedCount > 0 && (
                <button
                  type="button"
                  onClick={() => onCategoryChange('fry')}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black transition-all cursor-pointer whitespace-nowrap ${
                    activeCategory === 'fry'
                      ? 'bg-[#50563D] text-white shadow-2xs'
                      : 'bg-[#F5F7F2] text-[#4F534C] hover:bg-[#EAF0E5]'
                  }`}
                >
                  <Flame className="w-3 h-3 text-amber-500" />
                  <span>Fry &amp; Chukka ({fryScopedCount})</span>
                </button>
              )}
            </>
          ) : (
            <>
              <Link
                href="/recipes/cooking"
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black transition-all whitespace-nowrap ${
                  activeCategory === 'cooking'
                    ? 'bg-[#50563D] text-white shadow-2xs'
                    : 'bg-[#F5F7F2] text-[#4F534C] hover:bg-[#EAF0E5]'
                }`}
              >
                <UtensilsCrossed className="w-3 h-3" />
                <span>Cooking ({getRecipesByCategory('cooking').length})</span>
              </Link>
              <Link
                href="/recipes/fry"
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black transition-all whitespace-nowrap ${
                  activeCategory === 'fry'
                    ? 'bg-[#50563D] text-white shadow-2xs'
                    : 'bg-[#F5F7F2] text-[#4F534C] hover:bg-[#EAF0E5]'
                }`}
              >
                <Flame className="w-3 h-3 text-amber-500" />
                <span>Fry &amp; Chukka ({getRecipesByCategory('fry').length})</span>
              </Link>
            </>
          )}

          <span className="w-px h-4 bg-[#D4DBC9] shrink-0 mx-0.5" aria-hidden="true" />

          {RECIPE_QUICK_FILTERS.map((qf) => {
            const isActive = activeQuickFilter === qf.id;
            const Icon = qf.id === 'quick' ? Clock : qf.id === 'spicy' ? Flame : Sparkles;

            if (onQuickFilterChange) {
              return (
                <button
                  key={qf.id}
                  type="button"
                  onClick={() => onQuickFilterChange(isActive ? 'all' : qf.id)}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E06A26] text-white border-[#E06A26] shadow-2xs'
                      : 'bg-white text-[#50563D] border-[#D4DBC9] hover:bg-[#EAF0E5]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{qf.label}</span>
                </button>
              );
            }

            return (
              <Link
                key={qf.id}
                href={`/recipes?quick=${qf.id}`}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-white text-[#50563D] border-[#D4DBC9] hover:bg-[#EAF0E5] transition-all whitespace-nowrap"
              >
                <Icon className="w-3 h-3" />
                <span>{qf.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
