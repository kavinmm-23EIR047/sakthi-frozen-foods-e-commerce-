'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, ArrowLeft, Leaf, ChefHat } from 'lucide-react';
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

interface RecipeCategoryViewProps {
  category: RecipeCategoryMeta;
  proteins: RecipeProteinMeta[];
  recipes: RecipeItem[];
}

export default function RecipeCategoryView({
  category,
  recipes,
}: RecipeCategoryViewProps) {
  return (
    <div className="min-h-screen bg-[#F7F8F4] text-[#1E201D] flex flex-col font-sans">
      <Navbar />

      <main className="site-shell py-4 sm:py-6 flex-1">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-bold text-[#767E72]">
            <Link href="/" className="hover:text-[#50563D]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/recipes" className="hover:text-[#50563D]">
              Recipes
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#1E201D]">{category.title}</span>
          </nav>

          <Link
            href="/recipes"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#656B4F] hover:text-[#50563D]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Recipe Categories</span>
          </Link>
        </div>

        <div className="space-y-5 sm:space-y-6">
          {/* Top Horizontal Slide Filter Bar (Shop Style) */}
          <RecipeTopFilterBar activeCategory={category.id} />

          {/* Category Hero Banner */}
          <div className="bg-white rounded-2xl sm:rounded-[28px] border border-[#D4DBC9] p-4 sm:p-6 shadow-2xs space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF0E5] text-[#50563D] text-[11px] font-black uppercase tracking-wider">
              <Leaf className="w-3.5 h-3.5 text-[#656B4F]" />
              <span>100% Vegan {category.shortTitle} Folder</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#1E201D] font-display">
              {category.title}
            </h1>
            <p className="text-sm text-[#555C52] leading-relaxed max-w-3xl">{category.description}</p>
          </div>

          {/* Recipes Grid */}
          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#1E201D] font-display flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-[#656B4F]" />
              <span>All {category.title} ({recipes.length})</span>
            </h2>
            <RecipeShopGrid
              recipes={recipes}
              pageSize={12}
              itemLabel="recipes"
            />
          </div>

          {/* Strictly Vegan Products */}
          <VeganProductShelf
            title="100% Vegan Packs Used in These Recipes"
            subtitle="Filtered directly from your live store backend—vegan products only."
            maxItems={8}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
