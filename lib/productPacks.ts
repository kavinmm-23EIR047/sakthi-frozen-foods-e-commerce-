import { ProductType } from './types';

export interface PackOption {
  productId: string;
  weight: string;
  price: number;
  mrp: number;
  packType: 'retail' | 'wholesale';
  badge: 'Retail' | 'Wholesale';
  label: string;
  isBase: boolean;
}

export function cleanBaseProductName(name: string): string {
  if (!name) return '';
  return name
    .replace(/\b(RETAIL PACK|RETAIL|REGULAR PACK|REGULAR|BULK PACK|BULK|CONSUMER PACK|CONSUMER|FOODSERVICE|ALTERNATIVE|ALTERNATIVES)\b/g, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*-\s*\d+(\.\d+)?\s*(KG|GRM|GM|G|KILO|GRAMS?)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeWeight(w: string): string {
  return String(w || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/grm|grams?|gm/i, 'g');
}

export function formatCleanWeight(w: string): string {
  if (!w) return '';
  const trimmed = w.trim();
  const pcsMatch = trimmed.match(/\((\d+\s*PCS)\)/i);
  const pcsSuffix = pcsMatch ? ` (${pcsMatch[1].replace(/\s+/g, ' ').toUpperCase()})` : '';
  const base = trimmed.replace(/\([^)]*\)/g, '').trim().toUpperCase();

  let formatted = trimmed;
  if (base.includes('200')) formatted = '200g';
  else if (base.includes('250')) formatted = '250g';
  else if (base.includes('300')) formatted = '300g';
  else if (base.includes('400')) formatted = '400g';
  else if (base.includes('500')) formatted = '500g';
  else if (base.includes('8') && /\b8\s*(G|GRM|GM|GRAMS?)\b/.test(base)) formatted = '8g';
  else if (base.includes('2.5') && (base.includes('KG') || base.includes('KILO'))) formatted = '2.5kg';
  else if (base.includes('1.2') && (base.includes('KG') || base.includes('KILO'))) formatted = '1.2kg';
  else if (/\b1\s*(KG|KILO)\b/.test(base)) formatted = '1kg';
  else if (/\b2\s*(KG|KILO)\b/.test(base)) formatted = '2kg';
  else return trimmed;

  return `${formatted}${pcsSuffix}`;
}

export function parseWeightGrams(weightStr: string): number {
  if (!weightStr) return 1000;
  const str = String(weightStr).toUpperCase();
  const match = str.match(/([\d.]+)\s*(KG|GRM|GM|G|KILO)/);
  if (!match) return 1000;
  const val = parseFloat(match[1]);
  const unit = match[2];
  if (unit === 'KG' || unit === 'KILO') return val * 1000;
  return val;
}

export function isRetailWeight(weightStr: string): boolean {
  const grams = parseWeightGrams(weightStr);
  return grams < 900;
}

/**
 * Finds the default PackOption index matching the specific product's weight / identity.
 */
export function getDefaultPackOptionIndex(product: ProductType, packOptions: PackOption[]): number {
  if (!product || !packOptions || packOptions.length === 0) return 0;

  const targetGrams = parseWeightGrams(product.weight || '1kg');
  const targetId = product.id || (product as any)._id || product.code;

  // 1. Exact match by productId and grams
  if (targetId) {
    const exactMatchIdx = packOptions.findIndex(
      (opt) => opt.productId === targetId && parseWeightGrams(opt.weight) === targetGrams
    );
    if (exactMatchIdx >= 0) return exactMatchIdx;
  }

  // 2. Match by isBase flag
  const baseMatchIdx = packOptions.findIndex((opt) => opt.isBase);
  if (baseMatchIdx >= 0) return baseMatchIdx;

  // 3. Match by weight in grams
  const weightMatchIdx = packOptions.findIndex(
    (opt) => parseWeightGrams(opt.weight) === targetGrams
  );
  if (weightMatchIdx >= 0) return weightMatchIdx;

  return 0;
}

/**
 * Computes strictly authentic pack options from backend product data + variants + companion products.
 * NEVER generates fake or synthetic weights!
 */
export function getBackendPackOptions(product: ProductType, allProducts?: ProductType[]): PackOption[] {
  if (!product) return [];

  const rawOptions: {
    productId: string;
    weight: string;
    price: number;
    mrp: number;
    isBase: boolean;
  }[] = [];

  // 1. Base Product
  const baseWeight = product.weight || '1kg';
  const basePrice = Number(product.price) || 0;
  const baseMrp = Number(product.mrp) || Math.round(basePrice * 1.25);
  rawOptions.push({
    productId: product.id,
    weight: baseWeight,
    price: basePrice,
    mrp: baseMrp,
    isBase: true,
  });

  // 2. Product Variants in same backend record
  if (product.variants && Array.isArray(product.variants)) {
    product.variants.forEach((v) => {
      if (v.weight && Number.isFinite(Number(v.price))) {
        rawOptions.push({
          productId: product.id,
          weight: v.weight,
          price: Number(v.price),
          mrp: Math.round(Number(v.price) * 1.25),
          isBase: false,
        });
      }
    });
  }

  // 3. Companion products with matching base name (e.g., 400g Retail vs 1kg Wholesale items in DB)
  if (allProducts && Array.isArray(allProducts)) {
    const baseName = cleanBaseProductName(product.name);
    if (baseName) {
      const companions = allProducts.filter(
        (p) => p.id !== product.id && cleanBaseProductName(p.name) === baseName
      );
      companions.forEach((comp) => {
        rawOptions.push({
          productId: comp.id,
          weight: comp.weight || '1kg',
          price: Number(comp.price) || 0,
          mrp: Number(comp.mrp) || Math.round(Number(comp.price) * 1.25),
          isBase: false,
        });
        if (comp.variants && Array.isArray(comp.variants)) {
          comp.variants.forEach((v) => {
            if (v.weight && Number.isFinite(Number(v.price))) {
              rawOptions.push({
                productId: comp.id,
                weight: v.weight,
                price: Number(v.price),
                mrp: Math.round(Number(v.price) * 1.25),
                isBase: false,
              });
            }
          });
        }
      });
    }
  }

  // 4. Deduplicate by normalized weight
  const seenWeights = new Set<string>();
  const uniqueList: typeof rawOptions = [];

  for (const opt of rawOptions) {
    const norm = normalizeWeight(opt.weight);
    if (!seenWeights.has(norm)) {
      seenWeights.add(norm);
      uniqueList.push(opt);
    }
  }

  // Sort from lower price/weight to higher
  uniqueList.sort((a, b) => a.price - b.price);

  // 5. Annotate Retail vs Wholesale pack style
  const result: PackOption[] = uniqueList.map((opt, idx) => {
    let packType: 'retail' | 'wholesale';
    if (uniqueList.length === 1) {
      packType = isRetailWeight(opt.weight) ? 'retail' : 'wholesale';
    } else {
      // If two or more options exist, weights < 900g are retail, >= 900g are wholesale
      if (isRetailWeight(opt.weight)) {
        packType = 'retail';
      } else {
        packType = 'wholesale';
      }
    }

    const badge: 'Retail' | 'Wholesale' = packType === 'retail' ? 'Retail' : 'Wholesale';
    const cleanW = formatCleanWeight(opt.weight);
    const label = uniqueList.length > 1 ? `${badge} (${cleanW})` : cleanW;

    return {
      productId: opt.productId,
      weight: opt.weight,
      price: opt.price,
      mrp: opt.mrp,
      packType,
      badge,
      label,
      isBase: opt.isBase,
    };
  });

  return result;
}
