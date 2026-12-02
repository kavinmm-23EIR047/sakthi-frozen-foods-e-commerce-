'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  ChefHat,
  Search,
  Leaf,
  X,
  ArrowRight,
  UtensilsCrossed,
  Flame,
  Sparkles,
  Clock,
  ArrowLeft,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  RecipeQuickFilterId,
  matchesRecipeQuickFilter,
  RECIPE_QUICK_FILTERS,
} from './RecipeTopFilterBar';
import RecipeShopGrid from './RecipeShopGrid';
import VeganProductShelf from './VeganProductShelf';
import {
  ALL_RECIPES,
  RECIPE_PROTEINS,
  RecipeCategoryId,
  RecipeProteinId,
  getRecipesByCategory,
  getRecipesByProtein,
} from '@/lib/recipesData';

export default function RecipeHubView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStyle, setActiveStyle] = useState<'all' | RecipeCategoryId>('all');
  const [quickFilter, setQuickFilter] = useState<RecipeQuickFilterId>('all');
  const [recipesPage, setRecipesPage] = useState(1);

  useEffect(() => {
    let active = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('quick') as RecipeQuickFilterId | null;

      Promise.resolve().then(() => {
        if (!active) return;
        if (q && RECIPE_QUICK_FILTERS.some((f) => f.id === q)) {
          setQuickFilter(q);
          setRecipesPage(1);
        }
      });
    } catch {
      // Ignore query parse failures
    }
    return () => {
      active = false;
    };
  }, []);

  const isFilteredView =
    searchQuery.trim().length > 0 || activeStyle !== 'all' || quickFilter !== 'all';

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_RECIPES.filter((recipe) => {
      if (activeStyle !== 'all' && recipe.category !== activeStyle) return false;
      if (!matchesRecipeQuickFilter(recipe, quickFilter)) return false;
      if (!q) return true;
      return (
        recipe.title.toLowerCase().includes(q) ||
        recipe.subtitle.toLowerCase().includes(q) ||
        recipe.protein.toLowerCase().includes(q) ||
        recipe.shortTip.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeStyle, quickFilter]);

  const resetToCategories = () => {
    setSearchQuery('');
    setActiveStyle('all');
    setQuickFilter('all');
    setRecipesPage(1);
  };

  const cookingCount = useMemo(() => getRecipesByCategory('cooking').length, []);
  const fryCount = useMemo(() => getRecipesByCategory('fry').length, []);

  return (
    <div className="min-h-screen bg-[#F7F8F4] text-[#1E201D] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1">
        {/* COMPACT HEADER + SEARCH */}
        <section className="bg-gradient-to-b from-[#EAF2E3] to-[#F7F8F4] border-b border-[#D4DBC9]/70 py-4 sm:py-6">
          <div className="site-shell flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#50563D] text-white text-[10px] font-black uppercase tracking-wider">
                <Leaf className="w-3 h-3 text-[#A9F2B7]" />
                <span>100% Pure Vegan Recipes</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#1E201D] tracking-tight font-display leading-tight">
                South Indian Mock Meat Recipes
              </h1>
              <p className="text-xs sm:text-sm text-[#52574E] leading-relaxed">
                Select a category below to see all its recipes in English &amp; தமிழ்.
              </p>
            </div>

            {/* Clean Inline Recipe Search */}
            <div className="w-full md:w-80 lg:w-96 shrink-0">
              <div className="relative flex items-center bg-white rounded-full border border-[#C6D1BC] focus-within:border-[#50563D] focus-within:ring-2 focus-within:ring-[#50563D]/15 px-3.5 py-2 shadow-2xs">
                <Search className="w-4 h-4 text-[#656B4F] shrink-0 mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setRecipesPage(1);
                  }}
                  placeholder="Search biryani, chukka, 65, fish..."
                  className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-[#1E201D] placeholder-[#767E72] font-medium border-0 outline-none focus:ring-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setRecipesPage(1);
                    }}
                    className="p-1 rounded-full text-[#767E72] hover:text-[#1E201D] hover:bg-[#EAF0E5] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="site-shell py-4 sm:py-6 space-y-6">
          {/* QUICK STYLE / FILTER STRIP (Returns to Clean Category Grid on 'All Categories') */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none scrollbar-hide no-scrollbar">
            <button
              type="button"
              onClick={resetToCategories}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                !isFilteredView
                  ? 'bg-[#50563D] text-white shadow-2xs'
                  : 'bg-white text-[#4F534C] border border-[#D4DBC9] hover:bg-[#EAF0E5]'
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>All Categories ({RECIPE_PROTEINS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveStyle(activeStyle === 'cooking' ? 'all' : 'cooking');
                setRecipesPage(1);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                activeStyle === 'cooking'
                  ? 'bg-[#50563D] text-white shadow-2xs'
                  : 'bg-white text-[#4F534C] border border-[#D4DBC9] hover:bg-[#EAF0E5]'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Cooking ({cookingCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveStyle(activeStyle === 'fry' ? 'all' : 'fry');
                setRecipesPage(1);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                activeStyle === 'fry'
                  ? 'bg-[#50563D] text-white shadow-2xs'
                  : 'bg-white text-[#4F534C] border border-[#D4DBC9] hover:bg-[#EAF0E5]'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>Fry &amp; Chukka ({fryCount})</span>
            </button>

            <span className="w-px h-4 bg-[#D4DBC9] shrink-0 mx-0.5" aria-hidden="true" />

            {RECIPE_QUICK_FILTERS.map((qf) => {
              const isActive = quickFilter === qf.id;
              const Icon = qf.id === 'quick' ? Clock : qf.id === 'spicy' ? Flame : Sparkles;
              return (
                <button
                  key={qf.id}
                  type="button"
                  onClick={() => {
                    setQuickFilter(isActive ? 'all' : qf.id);
                    setRecipesPage(1);
                  }}
                  className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E06A26] text-white border-[#E06A26] shadow-2xs'
                      : 'bg-white text-[#50563D] border-[#D4DBC9] hover:bg-[#EAF0E5]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{qf.label}</span>
                </button>
              );
            })}
          </div>

          {!isFilteredView ? (
            /* MAIN SHOWCASE: SHOP-STYLE CATEGORY NAMES GRID (Veg Chicken, Veg Mutton, Veg Fish, Veg Prawn, etc.) */
            <div className="space-y-4">
              <div className="flex items-end justify-between gap-3 pb-1 border-b border-[#E2E8D8]">
                <div>
                  <h2 className="text-lg sm:text-2xl font-black text-[#1E201D] font-display flex items-center gap-2">
                    <ChefHat className="w-5 h-5 text-[#656B4F]" />
                    <span>Recipe Categories ({RECIPE_PROTEINS.length})</span>
                  </h2>
                  <p className="text-xs text-[#61665D] mt-0.5">
                    Tap any mock meat category to browse its sub-recipes inside.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#656B4F] whitespace-nowrap">
                  {ALL_RECIPES.length} Total Recipes
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                {RECIPE_PROTEINS.map((prot) => {
                  const protRecipes = getRecipesByProtein(prot.id as RecipeProteinId);
                  const cookSubCount = protRecipes.filter((r) => r.category === 'cooking').length;
                  const frySubCount = protRecipes.filter((r) => r.category === 'fry').length;
                  const breakdownParts: string[] = [];
                  if (cookSubCount > 0) breakdownParts.push(`${cookSubCount} Cooking`);
                  if (frySubCount > 0) breakdownParts.push(`${frySubCount} Fry`);

                  return (
                    <Link
                      key={prot.id}
                      href={`/recipes/${prot.id}`}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white border border-[#4F534C]/15 hover:border-[#656B4F]/50 shadow-2xs hover:shadow-md active:scale-[0.99] transition-all duration-200 overflow-hidden"
                    >
                      <div className="relative aspect-[4/3] bg-[#EAF0E5] overflow-hidden">
                        <img
                          src={prot.image}
                          alt={prot.shortLabel}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                        <span className="absolute top-2 left-2 sm:top-3 sm:left-3 inline-flex items-center px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-full bg-[#50563D]/95 text-white text-[10px] sm:text-[11px] font-black tracking-wide shadow-xs">
                          {protRecipes.length} {protRecipes.length === 1 ? 'Recipe' : 'Recipes'}
                        </span>
                      </div>

                      <div className="p-3 sm:p-4 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-black text-sm sm:text-lg text-[#1E201D] group-hover:text-[#50563D] transition-colors truncate font-display">
                            {prot.shortLabel}
                          </h3>
                          {breakdownParts.length > 0 && (
                            <p className="text-[11px] sm:text-xs font-bold text-[#61665D] mt-0.5 truncate">
                              {breakdownParts.join(' • ')}
                            </p>
                          )}
                        </div>

                        <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#EAF0E5] group-hover:bg-[#50563D] text-[#50563D] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            /* FILTERED / SEARCH RESULTS IN SHOP-PAGE STYLE GRID (NO SLIDER) */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-[#E2E8D8]">
                <div>
                  <h2 className="text-lg sm:text-2xl font-black text-[#1E201D] font-display flex items-center gap-2">
                    <ChefHat className="w-5 h-5 text-[#656B4F]" />
                    <span>Matching Recipes ({filteredRecipes.length})</span>
                  </h2>
                  <p className="text-xs text-[#61665D] mt-0.5">
                    Click any dish card to open ingredients, English / தமிழ் instructions &amp; print sheet.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetToCategories}
                  className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF0E5] hover:bg-[#DCE7D4] text-[#50563D] text-xs font-black transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Categories</span>
                </button>
              </div>

              <RecipeShopGrid
                recipes={filteredRecipes}
                page={recipesPage}
                onPageChange={setRecipesPage}
                pageSize={12}
                itemLabel="recipes"
                emptyState={
                  <div className="bg-white rounded-3xl border border-[#D4DBC9] p-8 text-center space-y-3">
                    <p className="text-sm font-bold text-[#1E201D]">
                      No recipes matched your search or filter.
                    </p>
                    <button
                      type="button"
                      onClick={resetToCategories}
                      className="px-4 py-2 rounded-xl bg-[#50563D] text-white text-xs font-black cursor-pointer"
                    >
                      Show All Recipe Categories
                    </button>
                  </div>
                }
              />
            </div>
          )}

          {/* SIMILAR / MATCHED 100% VEGAN PACKS SHELF (NORMAL SLIDE) */}
          <VeganProductShelf
            title="Shop 100% Vegan Packs From Our Store"
            subtitle="Strictly filtered from our live backend—100% vegan mock meats & vegan starters only."
            maxItems={8}
          />
        </section>
      </main>

      <Footer />
    </div>
  );
}
