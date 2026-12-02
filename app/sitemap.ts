import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/config';
import {
  ALL_RECIPES,
  RECIPE_CATEGORIES,
  RECIPE_PROTEINS,
  getProteinsForCategory,
  getRecipeUrl,
} from '@/lib/recipesData';

const CATEGORIES = [
  'All',
  'Mutton Alternatives',
  'Chicken Alternatives',
  'Fish Alternatives',
  'Specialty Snacks',
  'Retail Packs',
  'Bulk Packs',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL;
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/recipes`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/wishlist`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/help`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORIES.map((cat) => ({
    url: `${baseUrl}/shop?category=${encodeURIComponent(cat)}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const recipeCategoryRoutes: MetadataRoute.Sitemap = [
    ...RECIPE_CATEGORIES.map((cat) => ({
      url: `${baseUrl}/recipes/${cat.id}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...RECIPE_PROTEINS.map((prot) => ({
      url: `${baseUrl}/recipes/${prot.id}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];

  const recipeProteinRoutes: MetadataRoute.Sitemap = RECIPE_CATEGORIES.flatMap((cat) =>
    getProteinsForCategory(cat.id).map((prot) => ({
      url: `${baseUrl}/recipes/${cat.id}/${prot.id}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    }))
  );

  const recipeDetailRoutes: MetadataRoute.Sitemap = ALL_RECIPES.map((recipe) => ({
    url: `${baseUrl}${getRecipeUrl(recipe)}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...recipeCategoryRoutes,
    ...recipeProteinRoutes,
    ...recipeDetailRoutes,
  ];
}
