'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchApi } from './apiConfig';
import { useAuth } from '@/context/AuthContext';

// Keep the calculation in sync with backend/utils/coupons.js (the server recalculates every order).

export type CouponType = {
  id: string;
  code: string;
  kind?: 'general' | 'first-order-reward';
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  appliesTo: 'all' | 'selected';
  productIds: string[];
  minOrderAmount: number;
  maxDiscount: number;
  expiresAt?: string | null;
  ownerIds?: string[];
  accountSpecific?: boolean;
};

export type CouponCartItem = { productId: string; price: number; quantity: number };

export const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

/** Formats rupee values: whole numbers stay whole, otherwise two decimals (₹162.50). */
export function formatINR(value: number) {
  const v = round2(value);
  return Number.isInteger(v) ? v.toLocaleString('en-IN') : v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function couponCoversProduct(coupon: CouponType, productIds: (string | undefined)[]) {
  if (coupon.appliesTo !== 'selected') return true;
  return productIds.some((id) => id && coupon.productIds.includes(String(id)));
}

export function couponLabel(coupon: CouponType) {
  return coupon.discountType === 'percentage' ? `${coupon.discountValue}% OFF` : `₹${coupon.discountValue} OFF`;
}

export function computeCouponDiscount(coupon: CouponType | null, items: CouponCartItem[]) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!coupon) return { valid: false, discount: 0, eligibleSubtotal: 0, error: 'Invalid coupon code' };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, discount: 0, eligibleSubtotal: 0, error: 'This coupon has expired' };
  }
  const eligibleSubtotal = items
    .filter((item) => couponCoversProduct(coupon, [item.productId]))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (eligibleSubtotal <= 0) {
    return { valid: false, discount: 0, eligibleSubtotal, error: 'This coupon is not valid for the products in your cart' };
  }
  if (coupon.minOrderAmount > 0 && subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      eligibleSubtotal,
      error: `Add items worth ₹${Math.ceil(coupon.minOrderAmount - subtotal)} more to use this coupon`,
    };
  }
  let discount = coupon.discountType === 'percentage' ? (eligibleSubtotal * coupon.discountValue) / 100 : coupon.discountValue;
  if (coupon.discountType === 'percentage' && coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.round(Math.min(discount, eligibleSubtotal));
  return discount > 0
    ? { valid: true, discount, eligibleSubtotal, error: '' }
    : { valid: false, discount: 0, eligibleSubtotal, error: 'This coupon gives no discount on your cart' };
}

/** Best advertised coupon for a product at a given unit price (highest rupee saving). */
export function getBestCouponForProduct(coupons: CouponType[], productIds: (string | undefined)[], price: number) {
  let best: { coupon: CouponType; saving: number } | null = null;
  for (const coupon of coupons) {
    if (!couponCoversProduct(coupon, productIds)) continue;
    let saving = coupon.discountType === 'percentage' ? (price * coupon.discountValue) / 100 : Math.min(coupon.discountValue, price);
    if (coupon.discountType === 'percentage' && coupon.maxDiscount > 0) saving = Math.min(saving, coupon.maxDiscount);
    saving = Math.round(saving);
    if (saving > 0 && (!best || saving > best.saving)) best = { coupon, saving };
  }
  return best;
}

// One shared request for every card on the page.
let couponCache: { userKey: string; data: CouponType[]; at: number } | null = null;
let couponRequest: { userKey: string; promise: Promise<CouponType[]> } | null = null;
const COUPON_TTL = 2 * 60 * 1000;

function loadActiveCoupons(userKey: string): Promise<CouponType[]> {
  if (couponCache?.userKey === userKey && Date.now() - couponCache.at < COUPON_TTL) return Promise.resolve(couponCache.data);
  if (couponRequest?.userKey === userKey) return couponRequest.promise;
  const promise = fetchApi<CouponType[]>('/coupons/active')
      .then((res) => {
        const data = res.success && Array.isArray(res.data) ? res.data : couponCache?.userKey === userKey ? couponCache.data : [];
        couponCache = { userKey, data, at: Date.now() };
        return data;
      })
      .catch(() => couponCache?.userKey === userKey ? couponCache.data : [])
      .finally(() => {
        if (couponRequest?.promise === promise) couponRequest = null;
      });
  couponRequest = { userKey, promise };
  return promise;
}

export function invalidateCouponCache() {
  couponCache = null;
}

export function useActiveCoupons() {
  const { user } = useAuth();
  const userKey = user?._id || 'guest';
  const [coupons, setCoupons] = useState<CouponType[]>(couponCache?.userKey === userKey ? couponCache.data : []);
  useEffect(() => {
    let alive = true;
    loadActiveCoupons(userKey).then((data) => {
      if (alive) setCoupons(data);
    });
    return () => {
      alive = false;
    };
  }, [userKey]);
  return coupons;
}

// ── Coupon chosen on product page / cart, carried to checkout ─────────────
const PENDING_KEY = 'sakthi_pending_coupon';
const PENDING_EVENT = 'sakthi-coupon-change';

export function readPendingCoupon(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(PENDING_KEY) || '';
  } catch {
    return '';
  }
}

export function savePendingCoupon(code: string) {
  try {
    localStorage.setItem(PENDING_KEY, code.trim().toUpperCase());
    window.dispatchEvent(new Event(PENDING_EVENT));
  } catch {}
}

export function clearPendingCoupon() {
  try {
    localStorage.removeItem(PENDING_KEY);
    window.dispatchEvent(new Event(PENDING_EVENT));
  } catch {}
}

export function usePendingCouponCode() {
  const [code, setCode] = useState('');
  useEffect(() => {
    const sync = () => setCode(readPendingCoupon());
    sync();
    window.addEventListener(PENDING_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PENDING_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return code;
}

/** Coupon state for cart & checkout: validates with the server, remembers the code, auto-applies a saved one. */
export function useCartCoupon(items: CouponCartItem[], ready = true) {
  const activeCoupons = useActiveCoupons();
  const [appliedCoupon, setAppliedCoupon] = useState<CouponType | null>(null);
  const [message, setMessage] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const autoTried = useRef(false);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const result = useMemo(() => (appliedCoupon ? computeCouponDiscount(appliedCoupon, items) : null), [appliedCoupon, items]);
  const discount = result?.valid ? result.discount : 0;

  const suggestions = useMemo(
    () =>
      activeCoupons
        .map((coupon) => ({ coupon, result: computeCouponDiscount(coupon, items) }))
        .filter(({ coupon, result: r }) => r.eligibleSubtotal > 0 && coupon.code !== appliedCoupon?.code)
        .sort((a, b) => b.result.discount - a.result.discount)
        .slice(0, 3),
    [activeCoupons, items, appliedCoupon?.code]
  );

  const apply = useCallback(async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setMessage('Enter a coupon code');
      return false;
    }
    setIsApplying(true);
    setMessage('');
    const res = await fetchApi<{ coupon: CouponType; discount: number }>('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, items: itemsRef.current }),
    });
    setIsApplying(false);
    if (res.success && res.data?.coupon) {
      setAppliedCoupon(res.data.coupon);
      savePendingCoupon(res.data.coupon.code);
      return true;
    }
    setMessage(`${code}: ${res.error || 'This coupon could not be applied'}`);
    return false;
  }, []);

  const remove = useCallback(() => {
    setAppliedCoupon(null);
    setMessage('');
    clearPendingCoupon();
  }, []);

  /** Server rejected the coupon while placing the order. */
  const invalidate = useCallback((msg: string) => {
    setAppliedCoupon(null);
    setMessage(msg);
    clearPendingCoupon();
  }, []);

  useEffect(() => {
    if (!ready || autoTried.current || items.length === 0) return;
    autoTried.current = true;
    const saved = readPendingCoupon();
    if (saved) {
      void apply(saved).then((ok) => {
        if (!ok) clearPendingCoupon();
      });
    }
  }, [ready, items.length, apply]);

  return { activeCoupons, appliedCoupon, result, discount, suggestions, message, setMessage, isApplying, apply, remove, invalidate };
}

export type CartCouponState = ReturnType<typeof useCartCoupon>;
