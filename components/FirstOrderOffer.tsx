'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock3, Sparkles, TicketPercent } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { savePendingCoupon } from '@/lib/coupons';
import { usePersonalReward } from '@/lib/personalRewards';
import { fetchApi } from '@/lib/apiConfig';

type PublicRewardSettings = {
  enabled: boolean;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  maxDiscount: number;
  firstOrderMinAmount: number;
  minOrderAmount: number;
  validityDays: number;
};

export default function FirstOrderOffer() {
  const { user, loading: authLoading } = useAuth();
  const { cart } = useCart();
  const { reward } = usePersonalReward();
  const [settings, setSettings] = useState<PublicRewardSettings | null>(null);

  useEffect(() => {
    void fetchApi<PublicRewardSettings>('/coupons/reward-settings/public').then((res) => {
      if (res.success && res.data) setSettings(res.data);
    });
  }, []);

  const isEligible = reward?.status === 'available';
  const isPreparing = reward?.status === 'pending';
  const isUnavailable = reward?.status === 'used' || reward?.status === 'expired';
  const offerHref = isEligible && cart.length > 0 ? '/cart' : '/shop';
  const discountText = reward
    ? reward.discountType === 'percentage' ? `${reward.discountValue}%` : `₹${reward.discountValue}`
    : settings
      ? settings.discountType === 'percentage' ? `${settings.discountValue}%` : `₹${settings.discountValue}`
      : '5%';
  const firstMinimum = settings?.firstOrderMinAmount;
  const firstMinimumText = firstMinimum && firstMinimum > 0
    ? `Spend at least ₹${firstMinimum.toLocaleString('en-IN')} on your first paid order`
    : 'Your first paid order can be of any amount';
  const redemptionMinimum = reward?.minOrderAmount !== undefined
    ? reward.minOrderAmount
    : settings?.minOrderAmount;
  const redemptionMinimumText = redemptionMinimum && redemptionMinimum > 0
    ? `minimum ₹${redemptionMinimum.toLocaleString('en-IN')}`
    : 'no minimum';

  let statusLabel = 'Not eligible yet';
  let statusText = 'Order now and complete your first paid order to unlock this coupon.';
  let StatusIcon = TicketPercent;

  if (authLoading) {
    statusLabel = 'Checking eligibility';
    statusText = 'Checking your first-order reward status…';
    StatusIcon = Clock3;
  } else if (isEligible) {
    statusLabel = 'Eligible';
    statusText = redemptionMinimum && redemptionMinimum > 0
      ? `Your personal coupon is ready. Apply it at checkout on an order of ₹${redemptionMinimum.toLocaleString('en-IN')} or more.`
      : 'Your personal coupon is ready. It can be applied to any second-order amount.';
    StatusIcon = CheckCircle2;
  } else if (isPreparing) {
    statusLabel = 'Preparing your coupon';
    statusText = 'Your first paid order is confirmed. Your personal coupon will be ready shortly.';
    StatusIcon = Clock3;
  } else if (isUnavailable) {
    statusLabel = 'Not eligible';
    statusText = 'This one-time first-order reward has already been used or has expired.';
  } else if (!user) {
    statusText = firstMinimum && firstMinimum > 0
      ? `Sign in and complete a first paid order of at least ₹${firstMinimum.toLocaleString('en-IN')} to unlock this coupon.`
      : 'Sign in and complete a qualifying first paid order to unlock this coupon.';
  } else {
    statusText = firstMinimum && firstMinimum > 0
      ? `Complete a first paid order of at least ₹${firstMinimum.toLocaleString('en-IN')} to earn your personal coupon.`
      : 'Complete your first paid order to earn your personal coupon.';
  }

  const handleOfferClick = () => {
    if (isEligible && reward?.code) savePendingCoupon(reward.code);
  };

  return (
    <div className="rounded-2xl border border-[#E7B98D]/60 bg-gradient-to-r from-[#FFF8F0] via-white/90 to-[#F6FAF0] p-3 shadow-2xs sm:p-3.5">
      <div className="flex items-start gap-2.5 sm:gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E06A26] text-white shadow-sm sm:h-10 sm:w-10">
          <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#9A4518]">First-order reward</p>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wide ${
              isEligible ? 'bg-[#EAF6E7] text-[#3E6B32]' : 'bg-[#FFF0E4] text-[#9A4518]'
            }`}>
              <StatusIcon className="h-3 w-3" />
              {statusLabel}
            </span>
          </div>
          <p className="mt-1 break-words text-sm font-black leading-tight text-[#1E201D] sm:text-base">
            {firstMinimumText} to unlock {discountText} off on your next order
          </p>
          <p className="mt-0.5 text-[10px] font-bold text-[#7A5A45] sm:text-[11px]">
            Second-order coupon limit: {redemptionMinimumText} · One-time personal coupon
          </p>
          <p className="mt-1 text-[10px] font-medium leading-relaxed text-[#61665D] sm:text-[11px]">{statusText}</p>
        </div>
      </div>

      <Link
        href={offerHref}
        onClick={handleOfferClick}
        className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#50563D] px-3 py-2 text-[11px] font-black text-white transition-colors hover:bg-[#3D422E] sm:w-auto sm:px-4"
      >
        {isEligible ? 'Use my coupon' : 'Order now & unlock'}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
