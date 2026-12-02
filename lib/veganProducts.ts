import { ProductType } from './types';

/**
 * Keywords indicating non-vegan (dairy / egg / animal) ingredients.
 * Any product matching these in category, name, or description is excluded
 * from the 100% vegan product & recipe catalog.
 */
const NON_VEGAN_KEYWORDS = [
  'cheese',
  'paneer',
  'dairy',
  'butter',
  'ghee',
  'curd',
  'yogurt',
  'milk',
  'cream',
  'whey',
  'casein',
  'egg',
  'honey',
  'mayo',
  'mayonnaise',
];

/**
 * Categories explicitly designated as non-vegan or regular dairy/veg snacks
 * (e.g., "VEG STARTERS RETAIL PACK" contains Paneer Finger, Corn Cheese Ball,
 * Jalabino Cheese Ball, etc., unlike "VEGAN STARTERS RETAIL PACK").
 */
const NON_VEGAN_CATEGORY_PREFIXES = ['VEG STARTERS'];

/**
 * Determines whether a backend product belongs strictly to the 100% Vegan lineup.
 * Only allows products from VEGAN categories (VEGAN MEAT, VEGAN STARTERS,
 * VEGAN MEAT RETAIL PACK, VEGAN STARTERS RETAIL PACK) and ensures zero dairy/non-vegan keywords.
 */
export function isStrictlyVeganProduct(product: Partial<ProductType> | null | undefined): boolean {
  if (!product) return false;

  const category = String(product.category || '').trim().toUpperCase();
  const name = String(product.name || '').trim().toLowerCase();
  const description = String(product.description || '').trim().toLowerCase();

  // Exclude explicit non-vegan keywords anywhere in name, category, or description
  const combinedText = `${category.toLowerCase()} ${name} ${description}`;
  if (NON_VEGAN_KEYWORDS.some((kw) => combinedText.includes(kw))) {
    return false;
  }

  // Exclude non-vegan category buckets (e.g. VEG STARTERS RETAIL PACK vs VEGAN STARTERS RETAIL PACK)
  if (NON_VEGAN_CATEGORY_PREFIXES.some((prefix) => category.startsWith(prefix))) {
    return false;
  }

  // Must explicitly be a VEGAN category from the backend
  return category.includes('VEGAN');
}

/**
 * Filters an array of backend products down to strictly vegan items only.
 */
export function filterVeganProducts<T extends Partial<ProductType>>(products: T[]): T[] {
  if (!Array.isArray(products)) return [];
  return products.filter((p) => isStrictlyVeganProduct(p));
}

/**
 * Finds matching vegan products from the backend for a given recipe's product keywords or codes.
 */
export function matchVeganProductsForRecipe(
  veganProducts: ProductType[],
  matchKeywords: string[],
  matchCodes: string[] = []
): ProductType[] {
  if (!Array.isArray(veganProducts) || veganProducts.length === 0) return [];

  const onlyVegan = filterVeganProducts(veganProducts);
  const codeSet = new Set(matchCodes.map((c) => c.trim().toLowerCase()));
  const normalizedKeywords = matchKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean);

  const matched = onlyVegan.filter((product) => {
    const prodCode = String(product.code || '').trim().toLowerCase();
    if (prodCode && codeSet.has(prodCode)) return true;

    const prodName = String(product.name || '').toLowerCase();
    return normalizedKeywords.some((kw) => prodName.includes(kw));
  });

  // Sort exact code matches first, then retail/wholesale cleanly
  return matched.sort((a, b) => {
    const aCodeMatch = codeSet.has(String(a.code || '').toLowerCase()) ? 0 : 1;
    const bCodeMatch = codeSet.has(String(b.code || '').toLowerCase()) ? 0 : 1;
    if (aCodeMatch !== bCodeMatch) return aCodeMatch - bCodeMatch;
    return (a.code || '').localeCompare(b.code || '');
  });
}
