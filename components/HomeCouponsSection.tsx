'use client';

import Link from 'next/link';
import { ArrowRight, TicketPercent } from 'lucide-react';
import { couponLabel, savePendingCoupon, useActiveCoupons, type CouponType } from '@/lib/coupons';
import { useAuth } from '@/context/AuthContext';

function CouponCard({ coupon }: { coupon: CouponType }) {
  const { user } = useAuth();
  const useCoupon = () => savePendingCoupon(coupon.code);
  const isAccountCoupon = coupon.accountSpecific === true;

  return (
    <article className="flex w-[255px] max-w-[calc(100vw-3rem)] shrink-0 flex-col justify-between rounded-2xl border border-[#E8D8C9] bg-white p-3 shadow-xs sm:w-auto sm:min-w-0 sm:p-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E4] text-[#E06A26]">
              <TicketPercent className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-black uppercase tracking-wider text-[#7A3410]">
                {isAccountCoupon ? 'Personal account coupon' : 'Available coupon'}
              </p>
              <p className="mt-0.5 text-lg font-black leading-tight text-[#1E201D]">{couponLabel(coupon)}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-md border border-dashed border-[#E06A26]/60 bg-[#FFF8F2] px-2 py-1 font-mono text-[11px] font-black tracking-wider text-[#B4541B]">
            {coupon.code}
          </span>
        </div>

        <p className="mt-3 min-h-[18px] text-xs font-semibold leading-relaxed text-[#61665D]">
          {coupon.description || 'Save more on your next order.'}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold text-[#7A5A45]">
          {coupon.minOrderAmount > 0 && <span>Min order ₹{coupon.minOrderAmount}</span>}
          {coupon.discountType === 'percentage' && coupon.maxDiscount > 0 && <span>Up to ₹{coupon.maxDiscount} off</span>}
          {coupon.appliesTo === 'selected' && <span>Selected products</span>}
        </div>
      </div>

      <Link
        href="/shop"
        onClick={useCoupon}
        className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#50563D] px-3 py-2.5 text-xs font-black text-white transition-colors hover:bg-[#3D422E]"
      >
        Use coupon
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </article>
  );
}

export default function HomeCouponsSection() {
  const { user, loading: authLoading } = useAuth();
  const coupons = useActiveCoupons();

  if (coupons.length === 0) return null;

  return (
    <section className="site-shell py-5 sm:py-7" aria-labelledby="home-coupons-heading">
      <div className="rounded-[28px] border border-[#DCE7D5] bg-[#F3F8EE] p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#656B4F]">Fresh savings from Sakthi Frozen</p>
            <h2 id="home-coupons-heading" className="mt-1 text-xl font-black tracking-tight text-[#1E201D] sm:text-2xl">
              Available coupons
            </h2>
            <p className="mt-1 text-xs font-medium text-[#61665D] sm:text-sm">
              {authLoading
                ? 'Checking coupon eligibility for your account.'
                : user
                  ? 'Public offers are available to everyone. Personal coupons below are assigned to your signed-in account.'
                  : 'Public offers are available without signing in. Personal account coupons require sign-in.'}
            </p>
          </div>
          <Link href="/shop" className="inline-flex items-center gap-1 text-xs font-black text-[#50563D] hover:text-[#3D422E]">
            Shop all products <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((coupon) => <CouponCard key={coupon.id || coupon.code} coupon={coupon} />)}
        </div>
      </div>
    </section>
  );
}
