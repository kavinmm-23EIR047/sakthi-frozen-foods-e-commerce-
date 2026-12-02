'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Clock,
  ChefHat,
  Users,
  Flame,
  Leaf,
  Check,
  Sparkles,
  Printer,
  Share2,
  UtensilsCrossed,
  Lightbulb,
  ArrowLeft,
  CheckCircle2,
  Languages,
  RotateCcw,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RecipeTopFilterBar from './RecipeTopFilterBar';
import RecipeCard from './RecipeCard';
import VeganProductShelf from './VeganProductShelf';
import ResponsiveSlidePaginatedGrid from '@/components/ResponsiveSlidePaginatedGrid';
import {
  RecipeItem,
  ALL_RECIPES,
  getCategoryMeta,
  getProteinMeta,
} from '@/lib/recipesData';
import { RECIPES_TAMIL } from '@/lib/recipesTamil';
import { useToast } from '@/context/ToastContext';

interface RecipeDetailViewProps {
  recipe: RecipeItem;
}

type RecipeLang = 'en' | 'ta';

const SPICE_LABELS_TA: Record<RecipeItem['spiceLevel'], string> = {
  Spicy: 'அதிக காரம்',
  Medium: 'மிதமான காரம்',
  Mild: 'குறைந்த காரம்',
};

export default function RecipeDetailView({ recipe }: RecipeDetailViewProps) {
  const { showToast } = useToast();
  const categoryMeta = getCategoryMeta(recipe.category);
  const proteinMeta = getProteinMeta(recipe.protein);
  const tamilData = RECIPES_TAMIL[recipe.slug];

  const [lang, setLang] = useState<RecipeLang>('en');
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let active = true;
    try {
      const saved = window.localStorage.getItem('sakthi_recipe_lang');
      if (saved === 'ta' && RECIPES_TAMIL[recipe.slug]) {
        Promise.resolve().then(() => {
          if (active) setLang('ta');
        });
      }
    } catch {
      // Ignore storage access failures in private browsing
    }
    return () => {
      active = false;
    };
  }, [recipe.slug]);

  const handleLangChange = (nextLang: RecipeLang) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem('sakthi_recipe_lang', nextLang);
    } catch {
      // Ignore storage failures
    }
  };

  const isTa = lang === 'ta' && !!tamilData;

  const displayTitle = isTa ? tamilData.title : recipe.title;
  const displaySubtitle = isTa ? tamilData.subtitle : recipe.subtitle;
  const displayStoryIntro = isTa ? tamilData.storyIntro : recipe.storyIntro;
  const displayVeganNote = isTa ? tamilData.veganNote || recipe.veganNote : recipe.veganNote;
  const displayIngredientGroups = isTa ? tamilData.ingredientGroups : recipe.ingredientGroups;
  const displayProTips = isTa ? tamilData.proTips : recipe.proTips;
  const displayServingSuggestions = isTa
    ? tamilData.servingSuggestions
    : recipe.servingSuggestions;

  const displaySteps = recipe.steps.map((step, idx) => {
    const taStep = isTa ? tamilData?.steps[idx] : undefined;
    return {
      title: taStep?.title || step.title,
      instruction: taStep?.instruction || step.instruction,
      tip: taStep?.tip || step.tip,
      duration: step.duration,
    };
  });

  const toggleIngredient = (key: string) => {
    setCheckedIngredients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const completedCount = Object.values(completedSteps).filter(Boolean).length;
  const progressPercent = Math.round((completedCount / Math.max(1, recipe.steps.length)) * 100);
  const nextActiveStepIndex = displaySteps.findIndex((_, idx) => !completedSteps[idx]);

  const totalIngredientCount = displayIngredientGroups.reduce(
    (sum, g) => sum + g.items.length,
    0
  );
  const preppedCount = Object.values(checkedIngredients).filter(Boolean).length;

  const relatedRecipes = ALL_RECIPES.filter(
    (r) => r.slug !== recipe.slug && (r.protein === recipe.protein || r.category === recipe.category)
  ).slice(0, 9);

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${displayTitle} | Sakthi Frozen Foods`,
          text: displaySubtitle,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast(
          isTa ? 'சமையல் குறிப்பு இணைப்பு நகலெடுக்கப்பட்டது!' : 'Recipe link copied to clipboard!',
          'success'
        );
      }
    } catch {
      // User cancelled share dialog
    }
  };

  return (
    <>
      <style media="print">
        {`@page { size: A4; margin: 12mm; } body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }`}
      </style>

      {/* INTERACTIVE WEB VIEW (Hidden cleanly during printing) */}
      <div className="min-h-screen bg-[#F7F8F4] text-[#1E201D] flex flex-col font-sans print:hidden">
        <Navbar />

      <main className="site-shell py-4 sm:py-6 flex-1">
        {/* Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#767E72]"
          >
            <Link href="/" className="hover:text-[#50563D] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href="/recipes" className="hover:text-[#50563D] transition-colors">
              Recipes
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href={`/recipes/${recipe.category}`} className="hover:text-[#50563D] transition-colors">
              {categoryMeta?.title || recipe.category}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link
              href={`/recipes/${recipe.category}/${recipe.protein}`}
              className="hover:text-[#50563D] transition-colors"
            >
              {proteinMeta?.title || recipe.protein}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[#1E201D] truncate max-w-[200px] sm:max-w-md">{recipe.title}</span>
          </nav>

          <Link
            href={`/recipes/${recipe.category}/${recipe.protein}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#656B4F] hover:text-[#50563D]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {proteinMeta?.shortLabel || 'Recipes'}</span>
          </Link>
        </div>

        {/* Main Full-Width Layout with Top Horizontal Slide Filters */}
        <div className="space-y-4 sm:space-y-5">
          <RecipeTopFilterBar
            activeCategory={recipe.category}
            activeProtein={recipe.protein}
          />

          {/* MAIN RECIPE CONTENT */}
          <div className="space-y-5">
            {/* Hero + Bilingual Guided Recipe Sheet */}
            <article className="bg-white rounded-2xl sm:rounded-[28px] border border-[#D4DBC9] overflow-hidden shadow-xs p-3.5 sm:p-6">
              {/* Top Category & Diet Badges */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#50563D] text-white text-[10px] font-black uppercase tracking-wider">
                  <Leaf className="w-3 h-3 text-[#A9F2B7]" />
                  {isTa ? '100% சைவம்' : '100% Plant-Based'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EAF0E5] text-[#50563D] text-[10px] font-black uppercase tracking-wider">
                  {categoryMeta?.shortTitle} • {proteinMeta?.shortLabel}
                </span>
                {recipe.badge && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E06A26] text-white text-[10px] font-black uppercase tracking-wider">
                    {recipe.badge}
                  </span>
                )}
              </div>

              {/* Compact Centered Dish Photo */}
              <div className="max-w-sm mx-auto rounded-2xl overflow-hidden border border-[#E2E8D8] bg-[#EAF0E5] aspect-[16/9] shadow-xs">
                <img
                  src={recipe.image}
                  alt={recipe.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Centered Title + Tight 4-Col Metadata Grid + Single-Row Controls */}
              <div className="mt-3 text-center max-w-2xl mx-auto space-y-2">
                <h1 className="text-xl sm:text-3xl font-black text-[#1E201D] leading-tight font-display">
                  {displayTitle}
                </h1>
                {isTa && (
                  <p className="text-[11px] font-bold text-[#767E72]">({recipe.title})</p>
                )}
                <p className="text-xs sm:text-sm font-semibold text-[#50563D]">
                  {displaySubtitle}
                </p>

                {/* Tight 4-Column Metadata Grid (Zero Awkward Wrapping) */}
                <div className="pt-1 grid grid-cols-4 gap-1.5 max-w-lg mx-auto">
                  <div className="rounded-xl bg-[#FAFAF5] border border-[#D4DBC9]/80 px-1.5 py-1.5 text-center">
                    <span className="text-[9px] font-bold text-[#767E72] uppercase flex items-center justify-center gap-0.5">
                      <Clock className="w-2.5 h-2.5 text-[#656B4F]" />
                      {isTa ? 'தயாரிப்பு' : 'Prep'}
                    </span>
                    <span className="text-[11px] font-black text-[#1E201D] block mt-0.5 truncate">
                      {recipe.prepTime}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF5] border border-[#D4DBC9]/80 px-1.5 py-1.5 text-center">
                    <span className="text-[9px] font-bold text-[#767E72] uppercase flex items-center justify-center gap-0.5">
                      <UtensilsCrossed className="w-2.5 h-2.5 text-[#656B4F]" />
                      {isTa ? 'சமையல்' : 'Cook'}
                    </span>
                    <span className="text-[11px] font-black text-[#1E201D] block mt-0.5 truncate">
                      {recipe.cookTime}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF5] border border-[#D4DBC9]/80 px-1.5 py-1.5 text-center">
                    <span className="text-[9px] font-bold text-[#767E72] uppercase flex items-center justify-center gap-0.5">
                      <Users className="w-2.5 h-2.5 text-[#656B4F]" />
                      {isTa ? 'அளவு' : 'Serves'}
                    </span>
                    <span className="text-[11px] font-black text-[#1E201D] block mt-0.5 truncate">
                      {recipe.servings}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF5] border border-[#D4DBC9]/80 px-1.5 py-1.5 text-center">
                    <span className="text-[9px] font-bold text-[#767E72] uppercase flex items-center justify-center gap-0.5">
                      <Flame className="w-2.5 h-2.5 text-[#E06A26]" />
                      {isTa ? 'காரம்' : 'Spice'}
                    </span>
                    <span className="text-[11px] font-black text-[#1E201D] block mt-0.5 truncate">
                      {isTa ? SPICE_LABELS_TA[recipe.spiceLevel] : recipe.spiceLevel}
                    </span>
                  </div>
                </div>

                {/* Single-Row Language Switcher + Compact Utility Controls */}
                <div className="pt-1 flex flex-wrap items-center justify-center gap-1.5 print:hidden">
                  {tamilData && (
                    <div
                      className="inline-flex items-center p-0.5 rounded-full bg-[#EAF0E5] border border-[#C6D1BC] shadow-2xs"
                      role="group"
                      aria-label="Language Switcher"
                    >
                      <span className="pl-2 pr-1 text-[#50563D] flex items-center">
                        <Languages className="w-3 h-3" />
                      </span>
                      <button
                        type="button"
                        onClick={() => handleLangChange('en')}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-black transition-all cursor-pointer ${
                          lang === 'en'
                            ? 'bg-[#50563D] text-white shadow-xs'
                            : 'text-[#50563D] hover:bg-white/60'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLangChange('ta')}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-black transition-all cursor-pointer ${
                          lang === 'ta'
                            ? 'bg-[#50563D] text-white shadow-xs'
                            : 'text-[#50563D] hover:bg-white/60'
                        }`}
                      >
                        தமிழ்
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAFAF5] hover:bg-[#EAF0E5] border border-[#D4DBC9] text-[11px] font-bold text-[#50563D] transition-colors cursor-pointer"
                  >
                    <Printer className="w-3 h-3" />
                    <span>{isTa ? 'பிரிண்ட்' : 'Print'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAFAF5] hover:bg-[#EAF0E5] border border-[#D4DBC9] text-[11px] font-bold text-[#50563D] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>{isTa ? 'பகிர்க' : 'Share'}</span>
                  </button>
                </div>
              </div>

              {/* Tight Crisp Divider */}
              <hr className="my-3.5 sm:my-4 border-t border-[#D4DBC9]" />

              {/* Compact 3-Col Mobile Quick-Jump Grid */}
              <div className="md:hidden grid grid-cols-3 gap-1.5 mb-3.5 print:hidden">
                <a
                  href="#recipe-instructions"
                  className="py-1.5 px-2 rounded-xl bg-[#50563D] text-white text-[11px] font-black text-center truncate"
                >
                  {isTa ? `செய்முறை (${displaySteps.length})` : `Steps (${displaySteps.length})`}
                </a>
                <a
                  href="#recipe-ingredients"
                  className="py-1.5 px-2 rounded-xl bg-[#EAF0E5] text-[#50563D] text-[11px] font-black border border-[#D4DBC9] text-center truncate"
                >
                  {isTa
                    ? `பொருட்கள் (${totalIngredientCount})`
                    : `Items (${totalIngredientCount})`}
                </a>
                <a
                  href="#vegan-product-shelf"
                  className="py-1.5 px-2 rounded-xl bg-[#FAFAF5] text-[#50563D] text-[11px] font-black border border-[#D4DBC9] text-center truncate"
                >
                  {isTa ? 'வாங்க' : 'Shop Pack'}
                </a>
              </div>

              {/* 2-Column Kitchen Flow Layout: Guided Steps (Left) | Sticky Ingredients Checklist (Right) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-start">
                {/* LEFT COLUMN: Clean Timeline Step-by-Step Procedure + Serving Suggestions */}
                <div className="md:col-span-7 space-y-7">
                  <section
                    id="recipe-instructions"
                    aria-labelledby="recipe-instructions-heading"
                    className="space-y-4 scroll-mt-20"
                  >
                    {/* Section Header with Secondary Language Pill & Progress */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E7ECE0]">
                      <div>
                        <h2
                          id="recipe-instructions-heading"
                          className="text-xl sm:text-2xl font-black text-[#1E201D] font-display"
                        >
                          {isTa ? 'செய்முறை (படிப்படியாக)' : 'Cooking Procedure'}
                        </h2>
                        <p className="text-xs text-[#61665D] mt-0.5">
                          {isTa
                            ? 'சமைக்கும்போது ஒவ்வொரு படி எண்ணையும் தட்டி முடித்ததாகக் குறிக்கலாம்'
                            : 'Tap each step number as you cook along—your next step stays highlighted'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 print:hidden">
                        {tamilData && (
                          <button
                            type="button"
                            onClick={() => handleLangChange(lang === 'en' ? 'ta' : 'en')}
                            className="px-2.5 py-1 rounded-full bg-[#EAF0E5] hover:bg-[#DCE7D4] text-[#50563D] text-[11px] font-black transition-colors cursor-pointer border border-[#C6D1BC]"
                            title="Switch step language"
                          >
                            {lang === 'en' ? 'தமிழ் →' : 'EN →'}
                          </button>
                        )}
                        <div className="flex items-center gap-2 bg-[#FAFAF5] px-2.5 py-1 rounded-full border border-[#D4DBC9]">
                          <span className="text-[11px] font-black text-[#50563D]">
                            {completedCount}/{displaySteps.length}{' '}
                            {isTa ? 'முடிந்தது' : 'done'}
                          </span>
                          <div className="w-12 h-1.5 rounded-full bg-[#EAF0E5] overflow-hidden">
                            <div
                              className="h-full bg-[#50563D] transition-all duration-300"
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                        </div>
                        {completedCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setCompletedSteps({})}
                            className="p-1.5 rounded-full text-[#767E72] hover:text-[#50563D] hover:bg-[#EAF0E5] transition-colors cursor-pointer"
                            aria-label="Reset completed steps"
                            title={isTa ? 'மீட்டமை' : 'Reset steps'}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Clean Connected Vertical Timeline (Airy & Scannable—Zero Cluttered Double-Boxes) */}
                    <ol className="relative space-y-2">
                      {displaySteps.map((step, sIdx) => {
                        const isDone = !!completedSteps[sIdx];
                        const isCurrentStep = sIdx === nextActiveStepIndex;
                        const isLast = sIdx === displaySteps.length - 1;

                        return (
                          <li
                            key={sIdx}
                            className={`relative rounded-2xl p-3.5 sm:p-4 transition-all ${
                              isCurrentStep
                                ? 'bg-[#F4F8EF] ring-1 ring-[#656B4F]/35 shadow-2xs'
                                : isDone
                                ? 'bg-transparent opacity-65'
                                : 'bg-transparent hover:bg-[#FAFBF7]'
                            }`}
                          >
                            {/* Subtle Connecting Timeline Line */}
                            {!isLast && (
                              <span
                                aria-hidden="true"
                                className="absolute left-[29px] sm:left-[31px] top-12 bottom-0 w-0.5 bg-[#E2E8D8]"
                              />
                            )}

                            <div className="relative flex items-start gap-3.5">
                              {/* Clickable Step Number / Done Check Badge */}
                              <button
                                type="button"
                                onClick={() => toggleStep(sIdx)}
                                aria-label={`Mark step ${sIdx + 1} as done`}
                                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 mt-0.5 transition-all cursor-pointer ${
                                  isDone
                                    ? 'bg-[#50563D] text-white shadow-xs'
                                    : isCurrentStep
                                    ? 'bg-[#50563D] text-white ring-4 ring-[#EAF0E5]'
                                    : 'bg-[#EAF0E5] text-[#50563D] hover:bg-[#50563D] hover:text-white'
                                }`}
                              >
                                {isDone ? <CheckCircle2 className="w-4 h-4" /> : sIdx + 1}
                              </button>

                              {/* Step Copy */}
                              <div className="flex-1 min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3
                                      className={`font-black text-sm sm:text-base leading-snug ${
                                        isDone
                                          ? 'text-[#50563D] line-through'
                                          : 'text-[#1E201D]'
                                      }`}
                                    >
                                      {step.title}
                                    </h3>
                                    {isCurrentStep && (
                                      <span className="px-2 py-0.5 rounded-full bg-[#50563D] text-white text-[9px] font-black uppercase tracking-wider">
                                        {isTa ? 'இப்போது' : 'Next Step'}
                                      </span>
                                    )}
                                  </div>

                                  {step.duration && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#D4DBC9] text-[10px] font-bold text-[#656B4F] shrink-0">
                                      <Clock className="w-3 h-3" /> {step.duration}
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs sm:text-[14.5px] text-[#2B3228] leading-[1.7] font-normal">
                                  {step.instruction}
                                </p>

                                {step.tip && (
                                  <div className="mt-2 border-l-3 border-[#656B4F] bg-[#EEF4E7]/85 px-3 py-2 rounded-r-xl flex items-start gap-2 text-xs text-[#2D3823] leading-relaxed">
                                    <Lightbulb className="w-3.5 h-3.5 text-[#50563D] shrink-0 mt-0.5" />
                                    <span>
                                      <strong className="font-extrabold">
                                        {isTa ? 'சமையல்காரர் குறிப்பு:' : "Cook's Tip:"}
                                      </strong>{' '}
                                      {step.tip}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>

                    {/* Friendly Completion Celebration */}
                    {completedCount === displaySteps.length && displaySteps.length > 0 && (
                      <div className="p-4 rounded-2xl bg-[#EAF3E7] border border-[#656B4F]/40 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-black text-[#2D3823]">
                          <Sparkles className="w-4 h-4 text-[#50563D] shrink-0" />
                          <span>
                            {isTa
                              ? 'அனைத்துப் படிகளும் முடிந்துவிட்டன! சுடச்சுடப் பரிமாறி சுவைத்து மகிழுங்கள்!'
                              : 'All steps complete! Fluff gently, plate warm, and enjoy your dish!'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCompletedSteps({})}
                          className="text-xs font-black text-[#50563D] hover:underline cursor-pointer"
                        >
                          {isTa ? 'மீண்டும் தொடங்கு' : 'Reset Progress'}
                        </button>
                      </div>
                    )}
                  </section>

                  {/* SERVING SUGGESTIONS DIRECTLY UNDER INSTRUCTIONS */}
                  <section
                    aria-labelledby="serving-suggestions-heading"
                    className="rounded-2xl bg-[#FAFBF7] border border-[#E5EBDC] p-4 sm:p-5 space-y-2.5"
                  >
                    <h2
                      id="serving-suggestions-heading"
                      className="text-base sm:text-lg font-black text-[#1E201D] flex items-center gap-2 font-display"
                    >
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>{isTa ? 'பரிமாறும் முறை' : 'Serving Suggestions'}</span>
                    </h2>
                    <ul className="space-y-2 pl-1">
                      {displayServingSuggestions.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-[#353D32] leading-relaxed"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#50563D] mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                {/* RIGHT COLUMN: Sticky Ergonomic Prep Ingredients Checklist + Tips */}
                <div className="md:col-span-5 space-y-5 md:sticky md:top-6">
                  <section
                    id="recipe-ingredients"
                    aria-labelledby="recipe-ingredients-heading"
                    className="rounded-2xl bg-[#FAFBF7] border border-[#E2E8D8] p-4 sm:p-5 space-y-4 scroll-mt-20"
                  >
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E2E8D8]">
                      <div>
                        <h2
                          id="recipe-ingredients-heading"
                          className="text-xl sm:text-2xl font-black text-[#1E201D] font-display"
                        >
                          {isTa ? 'தேவையான பொருட்கள்' : 'Ingredients'}
                        </h2>
                        <p className="text-[11px] text-[#61665D] mt-0.5">
                          {isTa
                            ? `தயார் செய்ததை டிக் செய்யவும் (${preppedCount}/${totalIngredientCount})`
                            : `Tap items as you prep (${preppedCount}/${totalIngredientCount} ready)`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {preppedCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setCheckedIngredients({})}
                            className="p-1.5 rounded-full text-[#767E72] hover:text-[#50563D] hover:bg-[#EAF0E5] transition-colors cursor-pointer"
                            aria-label="Reset checked ingredients"
                            title={isTa ? 'மீட்டமை' : 'Clear checked'}
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EAF0E5] text-[#50563D] text-[11px] font-black">
                          {recipe.servings}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {displayIngredientGroups.map((group, gIdx) => (
                        <div key={gIdx} className="space-y-1.5">
                          <h3 className="text-[11px] font-black uppercase tracking-wider text-[#50563D] px-2.5 py-1 rounded-lg bg-white border border-[#D4DBC9]/75 inline-block">
                            {group.groupTitle}
                          </h3>
                          <ul className="space-y-1">
                            {group.items.map((item, iIdx) => {
                              const key = `${gIdx}-${iIdx}`;
                              const checked = !!checkedIngredients[key];
                              return (
                                <li key={key}>
                                  <button
                                    type="button"
                                    onClick={() => toggleIngredient(key)}
                                    className={`w-full text-left flex items-start gap-2.5 px-2.5 py-2 rounded-xl transition-colors cursor-pointer ${
                                      checked
                                        ? 'bg-[#EEF3E8] text-[#767E72]'
                                        : 'hover:bg-white text-[#1E201D]'
                                    }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                        checked
                                          ? 'bg-[#50563D] border-[#50563D] text-white'
                                          : 'border-[#B9C4AE] bg-white'
                                      }`}
                                    >
                                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                                    </span>
                                    <span
                                      className={`text-xs sm:text-[13.5px] leading-snug font-medium ${
                                        checked ? 'line-through opacity-75' : ''
                                      }`}
                                    >
                                      {item}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 100% Vegan Substitution Tip */}
                  {displayVeganNote && (
                    <div className="rounded-2xl bg-[#EAF3E7] border border-[#656B4F]/30 p-4 flex items-start gap-3">
                      <div className="w-7 h-7 rounded-xl bg-[#50563D] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Leaf className="w-3.5 h-3.5 text-[#A9F2B7]" />
                      </div>
                      <div className="text-xs text-[#2D3823] leading-relaxed font-medium">
                        {displayVeganNote}
                      </div>
                    </div>
                  )}

                  {/* Chef Tips for Vegan Mock Meat */}
                  {displayProTips.length > 0 && (
                    <div className="rounded-2xl bg-white border border-[#D4DBC9] p-4 space-y-2.5">
                      <h3 className="text-sm font-black text-[#1E201D] flex items-center gap-2 font-display">
                        <ChefHat className="w-4 h-4 text-[#656B4F]" />
                        <span>
                          {isTa ? 'சமையல் குறிப்புகள்' : 'Chef Tips for Vegan Mock Meat'}
                        </span>
                      </h3>
                      <ul className="space-y-1.5">
                        {displayProTips.map((tip, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-[#4A5344] leading-relaxed"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#656B4F] mt-1.5 shrink-0" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </article>

            {/* About This Dish & Culinary Notes */}
            <div className="rounded-2xl bg-white border border-[#D4DBC9] p-5 sm:p-6 shadow-2xs space-y-2">
              <h2 className="text-base font-black text-[#1E201D] flex items-center gap-2 font-display">
                <Lightbulb className="w-4 h-4 text-[#50563D]" />
                <span>
                  {isTa ? `இந்த உணவின் சிறப்பு — ${displayTitle}` : `About ${displayTitle}`}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-[#4A5344] leading-relaxed">{displayStoryIntro}</p>
            </div>

            {/* Live 100% Vegan Backend Product Shelf (Auto-Sliding Carousel + Paginated Desktop Grid) */}
            <div id="vegan-product-shelf" className="scroll-mt-20">
              <VeganProductShelf
                title={
                  isTa
                    ? 'இந்த சமையலுக்குத் தேவையான சக்தி வீகன் பேக்குகள்'
                    : 'Order the Exact Vegan Pack for This Recipe'
                }
                subtitle={
                  isTa
                    ? '100% வீகன் மாக் மீட் பேக்குகளை நேரடியாக கார்ட்டில் சேர்க்கலாம்.'
                    : 'Recipe-matched 100% vegan packs appear first—slide on mobile or paginate on desktop to add directly to cart.'
                }
                matchCodes={recipe.matchCodes}
                matchKeywords={recipe.matchKeywords}
                maxItems={8}
                compact
              />
            </div>

            {/* Related Recipes */}
            {relatedRecipes.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-[#1E201D] font-display">
                    {isTa ? 'தொடர்புடைய பிற வீகன் சமையல்கள்' : 'More Related Vegan Recipes'}
                  </h2>
                  <Link href="/recipes" className="text-xs font-black text-[#50563D] hover:underline">
                    {isTa ? 'அனைத்து சமையல்களும் →' : 'Browse All Recipes →'}
                  </Link>
                </div>
                <ResponsiveSlidePaginatedGrid
                  items={relatedRecipes}
                  desktopCols={3}
                  desktopPageSize={3}
                  mobileSlideClassName="w-[245px] xs:w-[265px] sm:w-[280px] shrink-0 snap-start"
                  autoSlide={false}
                  itemLabel="related recipes"
                  getKey={(rel) => rel.slug}
                  renderItem={(rel) => <RecipeCard recipe={rel} />}
                />
              </section>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>

      {/* CLEAN PRINT-ONLY RECIPE TEMPLATE (Zero Website Chrome / Zero Screenshots) */}
      <article className="hidden print:block bg-white text-[#111111] font-sans p-2 max-w-none">
        {/* Top Clean Brand Header */}
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#50563D] pb-2 mb-3 border-b border-gray-300">
          <span>Sakthi Frozen Foods • 100% Vegan Recipe Sheet</span>
          <span>
            {categoryMeta?.shortTitle} • {proteinMeta?.shortLabel}
          </span>
        </div>

        {/* Centered / Compact Print Hero */}
        <div className="flex items-center gap-5 pb-4 border-b-2 border-[#1E201D]">
          <div className="w-36 h-24 rounded-xl overflow-hidden border border-gray-300 shrink-0">
            <img
              src={recipe.image}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <h1 className="text-2xl font-black text-[#111111] leading-tight">
              {displayTitle}
            </h1>
            {isTa && (
              <p className="text-xs font-bold text-gray-600">({recipe.title})</p>
            )}
            <p className="text-xs font-semibold text-[#50563D]">{displaySubtitle}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-bold text-gray-800">
              <span>
                {isTa ? 'தயாரிப்பு' : 'Prep'}: {recipe.prepTime}
              </span>
              <span>•</span>
              <span>
                {isTa ? 'சமையல்' : 'Cook'}: {recipe.cookTime}
              </span>
              <span>•</span>
              <span>
                {isTa ? 'மொத்தம்' : 'Total'}: {recipe.totalTime}
              </span>
              <span>•</span>
              <span>
                {isTa ? 'அளவு' : 'Serves'}: {recipe.servings}
              </span>
              <span>•</span>
              <span>
                {isTa ? 'காரம்' : 'Spice'}:{' '}
                {isTa ? SPICE_LABELS_TA[recipe.spiceLevel] : recipe.spiceLevel}
              </span>
            </div>
          </div>
        </div>

        {/* Clean 2-Column Editorial Recipe Sheet: Instructions (Left) | Ingredients (Right) */}
        <div className="grid grid-cols-12 gap-6 items-start pt-4">
          {/* LEFT: Instructions + Serving Suggestions */}
          <div className="col-span-7 space-y-5">
            <section className="space-y-3">
              <h2 className="text-base font-black text-[#111111] uppercase tracking-wide border-b border-gray-300 pb-1">
                {isTa ? 'செய்முறை (Instructions)' : 'Instructions'}
              </h2>
              <ol className="space-y-3">
                {displaySteps.map((step, sIdx) => (
                  <li key={sIdx} className="break-inside-avoid space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-[#111111]">
                        {sIdx + 1}. {step.title}
                      </h3>
                      {step.duration && (
                        <span className="text-[10px] font-bold text-gray-600 shrink-0">
                          ({step.duration})
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] leading-relaxed text-gray-800">
                      {step.instruction}
                    </p>
                    {step.tip && (
                      <p className="text-[10.5px] italic text-[#3F4A34] pl-2 border-l-2 border-[#656B4F]">
                        <strong>{isTa ? 'குறிப்பு:' : 'Tip:'}</strong> {step.tip}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>

            {/* Serving Suggestions */}
            <section className="break-inside-avoid space-y-1.5 pt-2 border-t border-gray-200">
              <h2 className="text-sm font-black text-[#111111] uppercase tracking-wide">
                {isTa ? 'பரிமாறும் முறை' : 'Serving Suggestions'}
              </h2>
              <ul className="space-y-1 pl-4 list-disc text-[11px] text-gray-800">
                {displayServingSuggestions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* RIGHT: Ingredients + Tips */}
          <div className="col-span-5 border-l border-gray-300 pl-5 space-y-4">
            <section className="space-y-3">
              <h2 className="text-base font-black text-[#111111] uppercase tracking-wide border-b border-gray-300 pb-1">
                {isTa ? 'தேவையான பொருட்கள்' : 'Ingredients'}
              </h2>
              <div className="space-y-3">
                {displayIngredientGroups.map((group, gIdx) => (
                  <div key={gIdx} className="break-inside-avoid space-y-1">
                    <h3 className="text-[11px] font-extrabold uppercase text-[#50563D]">
                      {group.groupTitle}
                    </h3>
                    <ul className="space-y-1 text-[11px] text-gray-800">
                      {group.items.map((item, iIdx) => (
                        <li key={iIdx} className="flex items-start gap-2">
                          <span className="inline-block w-3 h-3 border border-gray-500 rounded-[2px] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {displayVeganNote && (
              <div className="break-inside-avoid p-2.5 rounded-lg border border-gray-300 bg-gray-50 text-[10.5px] text-gray-800 leading-relaxed">
                {displayVeganNote}
              </div>
            )}

            {displayProTips.length > 0 && (
              <section className="break-inside-avoid space-y-1 pt-2 border-t border-gray-200">
                <h3 className="text-xs font-black uppercase text-[#111111]">
                  {isTa ? 'சமையல் குறிப்புகள்' : 'Chef Tips'}
                </h3>
                <ul className="space-y-1 pl-3.5 list-disc text-[10.5px] text-gray-700 leading-relaxed">
                  {displayProTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        {/* Clean Printable Footer */}
        <footer className="mt-5 pt-2 border-t border-gray-300 flex items-center justify-between text-[10px] text-gray-600">
          <span>100% Pure Plant-Based Mock Meat &amp; Starters • Sakthi Frozen Foods</span>
          <span>buy.tnmockmeat.com • +91 80563 89214</span>
        </footer>
      </article>
    </>
  );
}
