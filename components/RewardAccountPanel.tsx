'use client';

import Link from 'next/link';
import { Bell, TicketPercent } from 'lucide-react';
import { couponLabel, savePendingCoupon } from '@/lib/coupons';
import type { PersonalReward } from '@/lib/personalRewards';

function expiryLabel(value?: string | null) {
  return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No expiry';
}

export function RewardCoupons({ reward, hasCartItems }: { reward: PersonalReward | null; hasCartItems: boolean }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-black text-[#1E201D]"><TicketPercent className="h-5 w-5 text-[#656B4F]" /> Available Coupons</h2>
      {!reward ? <p className="mt-3 text-sm text-stone-600">Your personal reward will appear here after your first paid order.</p> : (
        <article className="mt-4 rounded-xl border border-dashed border-[#E06A26]/60 bg-[#FFF6EF] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-base font-black tracking-wider text-[#9A4518]">{reward.code}</span>
            <span className="rounded-full bg-white px-2 py-1 text-xs font-bold capitalize text-[#7A3410]">{reward.status}</span>
          </div>
          <p className="mt-2 text-lg font-black text-[#1E201D]">{couponLabel(reward)}</p>
          <p className="mt-1 text-xs font-semibold text-stone-700">First order reward · All products · Expires {expiryLabel(reward.expiresAt)}</p>
          {reward.minOrderAmount > 0 && <p className="mt-1 text-xs text-stone-700">Minimum order ₹{reward.minOrderAmount}</p>}
          {reward.discountType === 'percentage' && reward.maxDiscount > 0 && <p className="mt-1 text-xs text-stone-700">Maximum discount ₹{reward.maxDiscount}</p>}
          {reward.status === 'available' && (
            <Link href={hasCartItems ? '/cart' : '/shop'} onClick={() => savePendingCoupon(reward.code)}
              className="mt-3 inline-flex rounded-lg bg-[#50563D] px-4 py-2 text-sm font-bold text-white hover:bg-[#656B4F]">
              Use coupon
            </Link>
          )}
        </article>
      )}
    </section>
  );
}

export function RewardNotification({ reward, markRead, viewCoupons }: { reward: PersonalReward | null; markRead: () => Promise<boolean>; viewCoupons: () => void }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-black text-[#1E201D]"><Bell className="h-5 w-5 text-[#656B4F]" /> Website Notifications</h2>
      {!reward ? <p className="mt-3 text-sm text-stone-600">No reward notifications yet.</p> : (
        <article className={`mt-4 rounded-xl border p-4 ${reward.readAt ? 'border-stone-200 bg-stone-50' : 'border-[#E06A26]/50 bg-[#FFF6EF]'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-black text-[#1E201D]">Your next-order coupon is ready</h3>
            {!reward.readAt && <span className="rounded-full bg-[#E06A26] px-2 py-0.5 text-[10px] font-black uppercase text-white">New</span>}
          </div>
          <p className="mt-1 text-sm text-stone-700">You earned {couponLabel(reward)} with code <strong>{reward.code}</strong>.</p>
          <p className="mt-1 text-xs text-stone-600">{new Date(reward.createdAt).toLocaleDateString('en-IN')}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold text-[#50563D]">
            <button type="button" onClick={viewCoupons} className="underline">View coupons</button>
            {!reward.readAt && <button type="button" onClick={() => { void markRead(); }} className="underline">Mark as read</button>}
          </div>
        </article>
      )}
    </section>
  );
}
