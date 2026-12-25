// Coupon discount calculation. Keep in sync with lib/coupons.ts on the storefront.
// Discounts are rounded to whole rupees and never exceed the eligible item total.

function isCouponLive(coupon, now = new Date()) {
  if (!coupon || !coupon.isActive) return false;
  if (coupon.startsAt && new Date(coupon.startsAt) > now) return false;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) return false;
  return Number(coupon.discountValue) > 0;
}

function couponCoversProduct(coupon, productIds) {
  if (!coupon) return false;
  if (coupon.appliesTo !== 'selected') return true;
  const allowed = new Set((coupon.productIds || []).map(String));
  return productIds.some((id) => id && allowed.has(String(id)));
}

/**
 * items: [{ productId, altIds?: string[], price, quantity }]
 * returns { valid, discount, subtotal, eligibleSubtotal, error? }
 */
function computeCouponDiscount(coupon, items) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
  const base = { valid: false, discount: 0, subtotal, eligibleSubtotal: 0 };

  if (!coupon) return { ...base, error: 'Invalid coupon code' };
  if (!isCouponLive(coupon)) return { ...base, error: 'This coupon has expired or is not active' };

  const eligibleSubtotal = items
    .filter((item) => couponCoversProduct(coupon, [item.productId, ...(item.altIds || [])]))
    .reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

  if (eligibleSubtotal <= 0) {
    return { ...base, error: 'This coupon is not valid for the products in your cart' };
  }

  const minOrder = Number(coupon.minOrderAmount) || 0;
  if (minOrder > 0 && subtotal < minOrder) {
    return { ...base, eligibleSubtotal, error: `Add items worth ₹${Math.ceil(minOrder - subtotal)} more to use this coupon (min order ₹${minOrder})` };
  }

  let discount = coupon.discountType === 'percentage'
    ? (eligibleSubtotal * Number(coupon.discountValue)) / 100
    : Number(coupon.discountValue);

  const cap = Number(coupon.maxDiscount) || 0;
  if (coupon.discountType === 'percentage' && cap > 0) discount = Math.min(discount, cap);
  discount = Math.round(Math.min(discount, eligibleSubtotal));

  if (discount <= 0) return { ...base, eligibleSubtotal, error: 'This coupon gives no discount on your cart' };
  return { valid: true, discount, subtotal, eligibleSubtotal };
}

function publicCoupon(coupon) {
  return {
    id: coupon._id.toString(),
    code: coupon.code,
    kind: coupon.kind || 'general',
    description: coupon.description || '',
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    appliesTo: coupon.appliesTo,
    productIds: coupon.appliesTo === 'selected' ? (coupon.productIds || []).map(String) : [],
    minOrderAmount: coupon.minOrderAmount || 0,
    maxDiscount: coupon.maxDiscount || 0,
    expiresAt: coupon.expiresAt || null,
    accountSpecific: (coupon.ownerIds || []).length > 0,
  };
}

module.exports = { isCouponLive, couponCoversProduct, computeCouponDiscount, publicCoupon };
