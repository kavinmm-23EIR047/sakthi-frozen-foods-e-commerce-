'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, ArrowLeft, Leaf, ChefHat, Info } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RecipeTopFilterBar from './RecipeTopFilterBar';
import RecipeShopGrid from './RecipeShopGrid';
import VeganProductShelf from './VeganProductShelf';
import {
  RecipeCategoryMeta,
  RecipeProteinMeta,
  RecipeItem,
} from '@/lib/recipesData';

interface RecipeProteinViewProps {
  category?: RecipeCategoryMeta;
  protein: RecipeProteinMeta;
  recipes: RecipeItem[];
}

export default function RecipeProteinView({
  category,
  protein,
  recipes,
}: RecipeProteinViewProps) {
  const [styleFilter, setStyleFilter] = useState<'all' | 'cooking' | 'fry'>('all');
  const [recipePage, setRecipePage] = useState(1);

  const cookingCount = recipes.filter((r) => r.category === 'cooking').length;
  const fryCount = recipes.filter((r) => r.category === 'fry').length;
  const showStyleTabs = !category && cookingCount > 0 && fryCount > 0;

  const visibleRecipes =
    category || styleFilter === 'all'
      ? recipes
      : recipes.filter((r) => r.category === styleFilter);

  return (
    <div className="min-h-screen bg-[#F7F8F4] text-[#1E201D] flex flex-col font-sans">
      <Navbar />

      <main className="site-shell py-4 sm:py-6 flex-1">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#767E72]">
            <Link href="/" className="hover:text-[#50563D]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/recipes" className="hover:text-[#50563D]">
              Recipes
            </Link>
            {category && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <Link href={`/recipes/${category.id}`} className="hover:text-[#50563D]">
                  {category.title}
                </Link>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#1E201D]">{protein.title}</span>
          </nav>

          <Link
            href={category ? `/recipes/${category.id}` : '/recipes'}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#656B4F] hover:text-[#50563D]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {category ? category.title : 'All Recipe Categories'}</span>
          </Link>
        </div>

        <div className="space-y-5 sm:space-y-6">
          {/* Top Horizontal Slide Filter Bar (Shop Style) */}
          <RecipeTopFilterBar
            activeCategory={category?.id || 'all'}
            activeProtein={protein.id}
          />

          {/* Protein Header + Cooking Prep Guide */}
          <div className="bg-white rounded-2xl sm:rounded-[28px] border border-[#D4DBC9] p-4 sm:p-6 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF0E5] text-[#50563D] text-[11px] font-black uppercase tracking-wider">
                  <Leaf className="w-3.5 h-3.5 text-[#656B4F]" />
                  {category ? `${category.shortTitle} • ${protein.title}` : `100% Vegan • ${protein.title}`}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#1E201D] font-display">
                {category ? `${protein.title} — ${category.title}` : `${protein.title} Recipes (${recipes.length})`}
              </h1>

              <p className="text-sm text-[#555C52] leading-relaxed">{protein.description}</p>

              {/* Tailored Prep Advice */}
              <div className="p-4 rounded-2xl bg-[#EAF3E7] border border-[#656B4F]/25 flex items-start gap-3">
                <Info className="w-4 h-4 text-[#50563D] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-[#2D3823] leading-relaxed">
                  <strong className="font-extrabold">How to Prep {protein.title}:</strong> {protein.prepGuide}
                </div>
              </div>
            </div>

            {/* Recipes in this Sub-folder */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl sm:text-2xl font-black text-[#1E201D] font-display flex items-center gap-2">
                  <ChefHat className="w-5 h-5 text-[#656B4F]" />
                  <span>Step-by-Step {protein.shortLabel} Recipes ({visibleRecipes.length})</span>
                </h2>

                {showStyleTabs && (
                  <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#D4DBC9] shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setStyleFilter('all');
                        setRecipePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                        styleFilter === 'all'
                          ? 'bg-[#50563D] text-white'
                          : 'text-[#50563D] hover:bg-[#EAF0E5]'
                      }`}
                    >
                      All ({recipes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStyleFilter('cooking');
                        setRecipePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                        styleFilter === 'cooking'
                          ? 'bg-[#50563D] text-white'
                          : 'text-[#50563D] hover:bg-[#EAF0E5]'
                      }`}
                    >
                      Cooking ({cookingCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStyleFilter('fry');
                        setRecipePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                        styleFilter === 'fry'
                          ? 'bg-[#50563D] text-white'
                          : 'text-[#50563D] hover:bg-[#EAF0E5]'
                      }`}
                    >
                      Fry &amp; Chukka ({fryCount})
                    </button>
                  </div>
                )}
              </div>

              <RecipeShopGrid
                recipes={visibleRecipes}
                page={recipePage}
                onPageChange={setRecipePage}
                pageSize={12}
                itemLabel="recipes"
              />
            </div>

            {/* Matching Live Vegan Backend Product Shelf */}
            <VeganProductShelf
              title={`Buy Authentic ${protein.title} Packs`}
              subtitle="Strictly filtered 100% vegan packs from Sakthi Frozen Foods backend."
              matchCodes={protein.matchCodes}
              matchKeywords={protein.matchKeywords}
              maxItems={6}
            />
        </div>
      </main>

      <Footer />
    </div>
  );
}
