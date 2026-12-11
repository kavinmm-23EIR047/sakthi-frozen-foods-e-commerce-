'use client';

import React from 'react';
import { CheckCircle2, TicketPercent } from 'lucide-react';
import { clearPendingCoupon, couponLabel, getBestCouponForProduct, savePendingCoupon, useActiveCoupons, usePendingCouponCode } from '@/lib/coupons';

type CouponBadgeProps = {
  productIds: (string | undefined)[];
  price: number;
  variant?: 'card' | 'detail';
  className?: string;
};

/** Shows the best live coupon for a product. Renders nothing when no coupon applies. */
export default function CouponBadge({ productIds, price, variant = 'card', className = '' }: CouponBadgeProps) {
  const coupons = useActiveCoupons();
  const pendingCode = usePendingCouponCode();
  const best = getBestCouponForProduct(coupons, productIds, price);
  if (!best) return null;

  const { coupon, saving } = best;
  const effectivePrice = Math.max(0, Math.round(price - saving));
  const showEffective = coupon.discountType === 'percentage' && coupon.minOrderAmount <= price;

  if (variant === 'detail') {
    const isApplied = pendingCode === coupon.code;
    const toggle = () => {
      if (isApplied) {
        clearPendingCoupon();
        return;
      }
      savePendingCoupon(coupon.code);
      navigator.clipboard?.writeText(coupon.code).catch(() => {});
    };
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={isApplied}
        className={`flex w-full items-center gap-3 rounded-xl border border-dashed p-3 text-left transition-colors ${
          isApplied ? 'border-emerald-400 bg-emerald-50' : 'border-[#E06A26]/50 bg-[#FFF6EF] hover:bg-[#FFEFE2]'
        } ${className}`}
      >
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${isApplied ? 'bg-emerald-600' : 'bg-[#E06A26]'}`}>
          {isApplied ? <CheckCircle2 className="h-5 w-5" /> : <TicketPercent className="h-5 w-5" />}
        </span>
        <span className="min-w-0 flex-1 text-xs leading-snug">
          <span className={`block font-black ${isApplied ? 'text-emerald-800' : 'text-[#7A3410]'}`}>
            {couponLabel(coupon)} with <span className="font-mono tracking-wider">{coupon.code}</span>
            {showEffective && <span className="text-[#1E201D]"> · pay ₹{effectivePrice}</span>}
          </span>
          <span className="mt-0.5 block text-[11px] font-semibold text-[#7A5A45]">
            {isApplied ? 'Saved! It will be applied automatically at checkout.' : 'Tap to apply this coupon to your order'}
            {coupon.minOrderAmount > 0 && <> · min order ₹{coupon.minOrderAmount}</>}
            {coupon.discountType === 'percentage' && coupon.maxDiscount > 0 && <> · up to ₹{coupon.maxDiscount}</>}
          </span>
        </span>
        <span
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-black ${
            isApplied ? 'bg-white text-emerald-700 ring-1 ring-emerald-300' : 'bg-[#E06A26] text-white'
          }`}
        >
          {isApplied ? 'Applied' : 'Apply'}
        </span>
      </button>
    );
  }

  return (
    <div
      className={`flex min-w-0 items-center gap-1 rounded-md border border-dashed border-[#E06A26]/50 bg-[#FFF6EF] px-1.5 py-1 text-[10px] font-bold leading-none text-[#7A3410] ${className}`}
      title={`Use code ${coupon.code} at checkout${coupon.minOrderAmount > 0 ? ` (min order ₹${coupon.minOrderAmount})` : ''}`}
    >
      <TicketPercent className="h-3 w-3 shrink-0 text-[#E06A26]" />
      <span className="truncate">
        {showEffective ? <>₹{effectivePrice} with </> : <>{couponLabel(coupon)} · </>}
        <span className="font-mono font-black tracking-wide text-[#E06A26]">{coupon.code}</span>
      </span>
    </div>
  );
}
