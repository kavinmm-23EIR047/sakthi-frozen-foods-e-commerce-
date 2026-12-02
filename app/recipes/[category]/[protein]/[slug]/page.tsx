import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import RecipeDetailView from '@/components/recipes/RecipeDetailView';
import {
  ALL_RECIPES,
  getRecipeBySlug,
  getRecipeUrl,
} from '@/lib/recipesData';
import { SITE_URL } from '@/lib/config';

export function generateStaticParams() {
  return ALL_RECIPES.map((recipe) => ({
    category: recipe.category,
    protein: recipe.protein,
    slug: recipe.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; protein: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const recipe = getRecipeBySlug(slug);
  if (!recipe) {
    return { title: 'Recipe Not Found' };
  }

  const canonicalUrl = `${SITE_URL}${getRecipeUrl(recipe)}`;
  return {
    title: `${recipe.title} — 100% Vegan Recipe`,
    description: `${recipe.subtitle}. ${recipe.shortTip}`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${recipe.title} | Sakthi Frozen Foods Vegan Recipes`,
      description: recipe.storyIntro,
      url: canonicalUrl,
      images: [
        {
          url: recipe.image.startsWith('http') ? recipe.image : `${SITE_URL}${recipe.image}`,
          alt: recipe.title,
        },
      ],
    },
  };
}

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ category: string; protein: string; slug: string }>;
}) {
  const { category, protein, slug } = await params;
  const recipe = getRecipeBySlug(slug);

  if (!recipe) {
    notFound();
  }

  // Redirect if category or protein segment does not match canonical recipe folder
  if (recipe.category !== category || recipe.protein !== protein) {
    redirect(getRecipeUrl(recipe));
  }

  const recipeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.storyIntro,
    image: recipe.image.startsWith('http') ? recipe.image : `${SITE_URL}${recipe.image}`,
    author: {
      '@type': 'Organization',
      name: 'Sakthi Frozen Foods',
    },
    recipeYield: recipe.servings,
    recipeCategory: recipe.category === 'cooking' ? 'Main Course' : 'Appetizer / Fry',
    recipeCuisine: 'South Indian Vegan',
    suitableForDiet: 'https://schema.org/VeganDiet',
    recipeIngredient: recipe.ingredientGroups.flatMap((g) => g.items),
    recipeInstructions: recipe.steps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.title,
      text: s.instruction,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(recipeJsonLd) }}
      />
      <RecipeDetailView recipe={recipe} />
    </>
  );
}
