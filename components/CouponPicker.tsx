'use client';

import React, { useState } from 'react';
import { Check, Loader2, TicketPercent, X } from 'lucide-react';
import { couponLabel, formatINR, type CartCouponState } from '@/lib/coupons';
import { usePersonalReward } from '@/lib/personalRewards';

/** Coupon entry + suggestions. Shared by the cart and checkout summaries. */
export default function CouponPicker({ coupon }: { coupon: CartCouponState }) {
  const [input, setInput] = useState('');
  const { appliedCoupon, result, discount, suggestions, message, setMessage, isApplying, apply, remove } = coupon;
  const { reward } = usePersonalReward();

  const submit = async (code: string) => {
    const ok = await apply(code);
    if (ok) setInput('');
  };

  if (appliedCoupon && discount > 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#E06A26]/60 bg-[#FFF6EF] p-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E06A26] text-white">
          <Check className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-sm font-black tracking-wider text-[#E06A26]">{appliedCoupon.code}</p>
          <p className="text-xs font-bold text-[#7A3410]">Applied · you save ₹{formatINR(discount)}</p>
        </div>
        <button type="button" onClick={remove} className="rounded-lg px-2 py-1.5 text-xs font-bold text-[#7A3410] hover:bg-white">
          Remove
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <TicketPercent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9285]" />
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value.toUpperCase().replace(/\s/g, ''));
              setMessage('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void submit(input);
              }
            }}
            placeholder="Enter coupon code"
            aria-label="Coupon code"
            className="w-full rounded-xl border border-[#4F534C]/25 bg-white py-2.5 pl-9 pr-3 font-mono text-base font-bold uppercase tracking-wider text-[#1A1E16] placeholder:font-sans placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8A9285] focus:border-[#656B4F] focus:outline-none focus:ring-2 focus:ring-[#656B4F]/30 sm:text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => submit(input)}
          disabled={isApplying || !input.trim()}
          className="flex min-w-[72px] shrink-0 items-center justify-center rounded-xl bg-[#1E201D] px-4 text-sm font-black text-white transition-colors hover:bg-black disabled:opacity-40"
        >
          {isApplying ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
        </button>
      </div>

      {appliedCoupon && result && !result.valid && (
        <div className="flex items-start justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
          <span>{appliedCoupon.code}: {result.error}</span>
          <button type="button" onClick={remove} className="shrink-0" aria-label="Remove coupon">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {message && <p className="text-xs font-semibold text-red-700">{message}</p>}

      {reward?.status === 'available' && (
        <button type="button" onClick={() => submit(reward.code)} disabled={isApplying}
          className="flex w-full items-center gap-2 rounded-xl border border-[#E06A26]/50 bg-[#FFF6EF] px-3 py-2 text-left disabled:opacity-60">
          <TicketPercent className="h-4 w-4 shrink-0 text-[#E06A26]" />
          <span className="min-w-0 flex-1 text-xs font-bold text-[#7A3410]">Your reward · {couponLabel(reward)}</span>
          <span className="text-xs font-black text-[#7A3410]">Apply</span>
        </button>
      )}

      {suggestions.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-[#5A6355]">Available for your cart</p>
          {suggestions.map(({ coupon: c, result: r }) => (
            <button
              key={c.id}
              type="button"
              onClick={() => submit(c.code)}
              disabled={isApplying}
              className="flex w-full items-center gap-2 rounded-xl border border-dashed border-[#E06A26]/40 bg-white px-3 py-2 text-left transition-colors hover:bg-[#FFF6EF] disabled:opacity-60"
            >
              <span className="font-mono text-xs font-black tracking-wider text-[#E06A26]">{c.code}</span>
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[#52594B]">
                {r.valid ? `Save ₹${formatINR(r.discount)}` : `${couponLabel(c)}${c.minOrderAmount > 0 ? ` · min order ₹${c.minOrderAmount}` : ''}`}
              </span>
              <span className="shrink-0 text-[11px] font-black text-[#50563D]">Apply</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
