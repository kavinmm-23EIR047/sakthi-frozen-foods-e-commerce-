import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import RecipeCategoryView from '@/components/recipes/RecipeCategoryView';
import RecipeProteinView from '@/components/recipes/RecipeProteinView';
import {
  RECIPE_CATEGORIES,
  RECIPE_PROTEINS,
  getCategoryMeta,
  getProteinMeta,
  getProteinsForCategory,
  getRecipesByCategory,
  getRecipesByProtein,
  RecipeCategoryId,
  RecipeProteinId,
} from '@/lib/recipesData';
import { SITE_URL } from '@/lib/config';

export function generateStaticParams() {
  return [
    ...RECIPE_CATEGORIES.map((cat) => ({ category: cat.id })),
    ...RECIPE_PROTEINS.map((prot) => ({ category: prot.id })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const catMeta = getCategoryMeta(category);
  if (catMeta) {
    return {
      title: `${catMeta.title} — 100% Vegan Cooking Guide`,
      description: catMeta.description,
      alternates: {
        canonical: `${SITE_URL}/recipes/${catMeta.id}`,
      },
    };
  }

  const protMeta = getProteinMeta(category);
  if (protMeta) {
    return {
      title: `${protMeta.title} Recipes — All Cooking & Fry Guides`,
      description: protMeta.description,
      alternates: {
        canonical: `${SITE_URL}/recipes/${protMeta.id}`,
      },
    };
  }

  return { title: 'Recipe Category Not Found' };
}

export default async function RecipeCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  const catMeta = getCategoryMeta(category);
  if (catMeta) {
    const catId = catMeta.id as RecipeCategoryId;
    const proteins = getProteinsForCategory(catId);
    const recipes = getRecipesByCategory(catId);
    return <RecipeCategoryView category={catMeta} proteins={proteins} recipes={recipes} />;
  }

  const protMeta = getProteinMeta(category);
  if (protMeta) {
    const protRecipes = getRecipesByProtein(protMeta.id as RecipeProteinId);
    if (protRecipes.length > 0) {
      return <RecipeProteinView protein={protMeta} recipes={protRecipes} />;
    }
  }

  notFound();
}
