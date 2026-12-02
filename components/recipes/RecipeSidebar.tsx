'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Flame, UtensilsCrossed, Sparkles, Leaf } from 'lucide-react';
import {
  ALL_RECIPES,
  RECIPE_PROTEINS,
  getProteinsForCategory,
  getRecipesByCategoryAndProtein,
  getRecipeUrl,
  RecipeCategoryId,
  RecipeProteinId,
} from '@/lib/recipesData';

interface RecipeSidebarProps {
  activeCategory?: RecipeCategoryId;
  activeProtein?: RecipeProteinId;
  activeSlug?: string;
}

export default function RecipeSidebar({
  activeCategory,
  activeProtein,
  activeSlug,
}: RecipeSidebarProps) {
  const cookingProteins = getProteinsForCategory('cooking');
  const fryProteins = getProteinsForCategory('fry');
  const featuredRecipes = ALL_RECIPES.filter((r) => r.isFeatured).slice(0, 5);

  return (
    <aside className="space-y-6">
      {/* 1. Cooking Recipe Sub-folders */}
      <div className="bg-white rounded-3xl border border-[#D4DBC9] p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E7ECE0] pb-3">
          <Link
            href="/recipes/cooking"
            className="flex items-center gap-2 text-sm font-black text-[#1E201D] hover:text-[#50563D] transition-colors font-display"
          >
            <UtensilsCrossed className="w-4 h-4 text-[#656B4F]" />
            <span>Cooking Recipes</span>
          </Link>
          <Link
            href="/recipes/cooking"
            className="text-[11px] font-bold text-[#656B4F] hover:underline"
          >
            All
          </Link>
        </div>

        <div className="space-y-2">
          {cookingProteins.map((prot) => {
            const count = getRecipesByCategoryAndProtein('cooking', prot.id).length;
            const isActive = activeCategory === 'cooking' && activeProtein === prot.id;
            return (
              <Link
                key={`cooking-${prot.id}`}
                href={`/recipes/cooking/${prot.id}`}
                className={`flex items-center gap-3 p-2 rounded-2xl border transition-all group ${
                  isActive
                    ? 'bg-[#EAF0E5] border-[#656B4F]/40 shadow-2xs'
                    : 'bg-[#FAFAF5]/60 border-transparent hover:bg-[#F3F6EF] hover:border-[#D4DBC9]'
                }`}
              >
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#EAF0E5] shrink-0 border border-[#D4DBC9]/60">
                  <img
                    src={prot.image}
                    alt={prot.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-extrabold text-[#1E201D] group-hover:text-[#50563D] truncate">
                    {prot.shortLabel}
                  </h4>
                  <p className="text-[11px] text-[#61665D] font-medium">
                    {count} {count === 1 ? 'recipe' : 'recipes'}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#656B4F] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* 2. Fry & Chukka Recipe Sub-folders */}
      <div className="bg-white rounded-3xl border border-[#D4DBC9] p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E7ECE0] pb-3">
          <Link
            href="/recipes/fry"
            className="flex items-center gap-2 text-sm font-black text-[#1E201D] hover:text-[#50563D] transition-colors font-display"
          >
            <Flame className="w-4 h-4 text-[#E06A26]" />
            <span>Fry &amp; Chukka Recipes</span>
          </Link>
          <Link
            href="/recipes/fry"
            className="text-[11px] font-bold text-[#656B4F] hover:underline"
          >
            All
          </Link>
        </div>

        <div className="space-y-2">
          {fryProteins.map((prot) => {
            const count = getRecipesByCategoryAndProtein('fry', prot.id).length;
            const isActive = activeCategory === 'fry' && activeProtein === prot.id;
            return (
              <Link
                key={`fry-${prot.id}`}
                href={`/recipes/fry/${prot.id}`}
                className={`flex items-center gap-3 p-2 rounded-2xl border transition-all group ${
                  isActive
                    ? 'bg-[#EAF0E5] border-[#656B4F]/40 shadow-2xs'
                    : 'bg-[#FAFAF5]/60 border-transparent hover:bg-[#F3F6EF] hover:border-[#D4DBC9]'
                }`}
              >
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#EAF0E5] shrink-0 border border-[#D4DBC9]/60">
                  <img
                    src={prot.image}
                    alt={prot.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-extrabold text-[#1E201D] group-hover:text-[#50563D] truncate">
                    {prot.shortLabel}
                  </h4>
                  <p className="text-[11px] text-[#61665D] font-medium">
                    {count} {count === 1 ? 'recipe' : 'recipes'}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#656B4F] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* 3. Signature Must-Try Recipes */}
      <div className="bg-white rounded-3xl border border-[#D4DBC9] p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E7ECE0] pb-3">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-black text-[#1E201D] font-display">Popular Vegan Picks</h3>
        </div>

        <div className="space-y-2.5">
          {featuredRecipes.map((rec) => {
            const isCurrent = activeSlug === rec.slug;
            return (
              <Link
                key={rec.slug}
                href={getRecipeUrl(rec)}
                className={`flex items-center gap-3 p-2 rounded-2xl transition-all group ${
                  isCurrent
                    ? 'bg-[#EAF0E5] border border-[#656B4F]/30'
                    : 'hover:bg-[#FAFAF5]'
                }`}
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#EAF0E5] shrink-0 border border-[#D4DBC9]/60">
                  <img
                    src={rec.image}
                    alt={rec.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#656B4F] block">
                    {rec.category === 'cooking' ? 'Cooking' : 'Fry'} • {RECIPE_PROTEINS.find((p) => p.id === rec.protein)?.shortLabel}
                  </span>
                  <h4 className="text-xs font-extrabold text-[#1E201D] group-hover:text-[#50563D] line-clamp-2 leading-snug">
                    {rec.title}
                  </h4>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 4. 100% Pure Plant Promise Card */}
      <div className="bg-[#50563D] text-white rounded-3xl p-5 space-y-3 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[#A9F2B7] text-[10px] font-black uppercase tracking-wider">
          <Leaf className="w-3 h-3" />
          <span>100% Vegan Kitchen</span>
        </div>
        <h4 className="text-base font-black font-display leading-snug">
          Cook Authentic South Indian Dishes Without Compromising Values
        </h4>
        <p className="text-xs text-white/85 leading-relaxed">
          All recipes here use only Sakthi 100% vegan mock meats &amp; starters—high protein, zero cholesterol, zero dairy, and zero animal products.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl bg-white text-[#50563D] hover:bg-[#EAF0E5] text-xs font-black transition-colors"
        >
          <span>Shop Vegan Mock Meats</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </aside>
  );
}
