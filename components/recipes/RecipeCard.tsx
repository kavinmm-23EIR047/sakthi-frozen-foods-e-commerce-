'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, ChefHat, Flame, ArrowRight, Users } from 'lucide-react';
import { RecipeItem, RECIPE_PROTEINS, getRecipeUrl } from '@/lib/recipesData';

interface RecipeCardProps {
  recipe: RecipeItem;
}

export default function RecipeCard({ recipe }: RecipeCardProps) {
  const proteinMeta = RECIPE_PROTEINS.find((p) => p.id === recipe.protein);

  return (
    <Link
      href={getRecipeUrl(recipe)}
      className="bg-white rounded-2xl sm:rounded-3xl border border-[#D4DBC9] hover:border-[#656B4F]/60 shadow-2xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col group active:scale-[0.99] h-full"
    >
      <div className="relative aspect-[4/3] bg-[#EAF0E5] overflow-hidden">
        <img
          src={recipe.image}
          alt={recipe.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60" />

        {/* Top Left Category + Protein Tag */}
        <div className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 flex flex-wrap items-center gap-1 sm:gap-1.5">
          <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-full bg-[#50563D]/95 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-wider backdrop-blur-xs truncate max-w-full">
            {recipe.category === 'cooking' ? 'Cooking' : 'Fry'} • {proteinMeta?.shortLabel || recipe.protein}
          </span>
          {recipe.badge && (
            <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-[#E06A26] text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
              {recipe.badge}
            </span>
          )}
        </div>

        {/* Bottom Spice & Servings Indicator */}
        <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 flex items-center justify-between gap-1 text-white text-[9.5px] sm:text-[11px] font-bold">
          <span className="inline-flex items-center gap-1 bg-black/55 backdrop-blur-xs px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-full truncate">
            <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400 shrink-0" />
            <span className="truncate">{recipe.spiceLevel}</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 bg-black/55 backdrop-blur-xs px-2.5 py-1 rounded-full shrink-0">
            <Users className="w-3 h-3 text-[#A9F2B7]" />
            {recipe.servings}
          </span>
        </div>
      </div>

      <div className="p-2.5 sm:p-4 lg:p-5 flex-1 flex flex-col justify-between gap-2 sm:gap-3">
        <div>
          <h3 className="font-extrabold sm:font-black text-xs sm:text-base text-[#1E201D] group-hover:text-[#50563D] transition-colors leading-snug line-clamp-2 font-display">
            {recipe.title}
          </h3>
          <p className="text-[11px] sm:text-xs text-[#61665D] mt-1 sm:mt-1.5 leading-relaxed line-clamp-2">
            {recipe.shortTip}
          </p>
        </div>

        <div className="pt-2 sm:pt-3 border-t border-stone-100 flex items-center justify-between gap-1.5 text-[10.5px] sm:text-xs">
          <div className="flex items-center gap-1.5 sm:gap-2.5 text-[#61665D] font-bold min-w-0">
            <span className="inline-flex items-center gap-1 truncate">
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#656B4F] shrink-0" />
              <span className="truncate">{recipe.totalTime}</span>
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <ChefHat className="w-3.5 h-3.5 text-[#656B4F]" />
              {recipe.difficulty}
            </span>
          </div>

          <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[#50563D] font-black group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
            <span className="sm:hidden">Steps</span>
            <span className="hidden sm:inline">View Steps</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
