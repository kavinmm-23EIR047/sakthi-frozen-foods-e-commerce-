import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import RecipeProteinView from '@/components/recipes/RecipeProteinView';
import {
  RECIPE_CATEGORIES,
  getCategoryMeta,
  getProteinMeta,
  getProteinsForCategory,
  getRecipesByCategoryAndProtein,
  getRecipeBySlug,
  getRecipeUrl,
  RecipeCategoryId,
  RecipeProteinId,
} from '@/lib/recipesData';
import { SITE_URL } from '@/lib/config';

export function generateStaticParams() {
  const paths: { category: string; protein: string }[] = [];
  for (const cat of RECIPE_CATEGORIES) {
    const prots = getProteinsForCategory(cat.id);
    for (const prot of prots) {
      paths.push({ category: cat.id, protein: prot.id });
    }
  }
  return paths;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; protein: string }>;
}): Promise<Metadata> {
  const { category, protein } = await params;
  const catMeta = getCategoryMeta(category);
  const protMeta = getProteinMeta(protein);

  if (!catMeta || !protMeta) {
    return { title: 'Vegan Recipes' };
  }

  return {
    title: `${protMeta.title} ${catMeta.title}`,
    description: `${protMeta.description} Step-by-step ${catMeta.shortTitle.toLowerCase()} instructions for Sakthi ${protMeta.title}.`,
    alternates: {
      canonical: `${SITE_URL}/recipes/${catMeta.id}/${protMeta.id}`,
    },
  };
}

export default async function RecipeProteinPage({
  params,
}: {
  params: Promise<{ category: string; protein: string }>;
}) {
  const { category, protein } = await params;

  // Support direct recipe slug under /recipes/[category]/[slug] by redirecting cleanly
  const directRecipe = getRecipeBySlug(protein);
  if (directRecipe) {
    redirect(getRecipeUrl(directRecipe));
  }

  const catMeta = getCategoryMeta(category);
  const protMeta = getProteinMeta(protein);
  if (!catMeta || !protMeta) {
    notFound();
  }

  const recipes = getRecipesByCategoryAndProtein(
    catMeta.id as RecipeCategoryId,
    protMeta.id as RecipeProteinId
  );

  if (recipes.length === 0) {
    notFound();
  }

  return <RecipeProteinView category={catMeta} protein={protMeta} recipes={recipes} />;
}
