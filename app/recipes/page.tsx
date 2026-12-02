import type { Metadata } from 'next';
import RecipeHubView from '@/components/recipes/RecipeHubView';
import { SITE_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: '100% Vegan Recipes & Cooking Guide | Biryani, Chukka, Kulambu & Fry',
  description:
    'Step-by-step South Indian vegan mock meat recipes crafted for Sakthi Frozen Foods: Veg Chicken Biryani, Kongu Veg Mutton Pepper Chukka, Veg Chicken 65, Meen Kulambu, Eral Varuval & Air-Fry Starters.',
  alternates: {
    canonical: `${SITE_URL}/recipes`,
  },
  openGraph: {
    title: '100% Vegan Mock Meat Recipes | Sakthi Frozen Foods',
    description:
      'Learn how to cook South Indian Veg Chicken Biryani, Veg Mutton Pepper Chukka, Crispy Chicken 65, and coastal vegan seafood dishes step by step.',
    url: `${SITE_URL}/recipes`,
  },
};

export default function RecipesHubPage() {
  return <RecipeHubView />;
}
