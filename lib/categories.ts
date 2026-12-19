import { fetchApi } from './apiConfig';
import { getCachedData, setCachedData } from './apiCache';
import { CategoryType } from './types';

const CATEGORIES_CACHE_KEY = 'shared_categories';
let categoriesRequest: Promise<CategoryType[]> | null = null;

/** Reuse category data across shared UI and de-duplicate simultaneous requests. */
export async function getCategories(): Promise<CategoryType[]> {
  const cached = getCachedData<CategoryType[]>(CATEGORIES_CACHE_KEY);
  if (cached) return cached;

  if (!categoriesRequest) {
    categoriesRequest = fetchApi<CategoryType[]>('/categories')
      .then((response) => {
        const categories = response.success && Array.isArray(response.data)
          ? response.data.filter((category) => category?.id && category?.name)
          : [];
        if (categories.length) setCachedData(CATEGORIES_CACHE_KEY, categories);
        return categories;
      })
      .finally(() => {
        categoriesRequest = null;
      });
  }

  return categoriesRequest;
}
