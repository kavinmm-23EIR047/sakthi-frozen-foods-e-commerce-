'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, Plus, Minus, ArrowRight, ShoppingCart, ArrowLeft, UserCheck, LogIn, Loader2, Truck, ShieldCheck, Snowflake, TicketPercent } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import OptimizedImage from '@/components/OptimizedImage';
import CouponPicker from '@/components/CouponPicker';
import { formatINR, round2, useCartCoupon } from '@/lib/coupons';

const FREE_DELIVERY_THRESHOLD = 2999;

export default function CartPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, removeFromCart, updateQuantity, totalPrice, totalItems, isCartLoading } = useCart();
  const [isNavigating, setIsNavigating] = React.useState(false);

  const couponItems = useMemo(
    () => cart.map((item) => ({ productId: item.productId, price: item.price, quantity: item.quantity })),
    [cart]
  );
  const coupon = useCartCoupon(couponItems, !isCartLoading);

  // Same formula as checkout/backend: items − coupon, then 2.5% convenience fee. Delivery is added at checkout.
  const subtotal = totalPrice;
  const discountAmount = coupon.discount;
  const payableSubtotal = Math.max(0, subtotal - discountAmount);
  const convenienceFee = round2(payableSubtotal * 0.025);
  const estimatedTotal = round2(payableSubtotal + convenienceFee);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - payableSubtotal);
  const freeProgress = Math.min(100, Math.round((payableSubtotal / FREE_DELIVERY_THRESHOLD) * 100));

  const goToCheckout = () => {
    if (cart.length === 0 || isNavigating) return;
    setIsNavigating(true);
    router.push(user ? '/checkout' : '/login?redirect=/checkout');
  };

  if (isCartLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F3FBEE] font-sans text-[#1E201D]">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-10 pt-4 sm:px-5 sm:pt-6 lg:px-8">
          <div className="mb-6 h-10 w-48 animate-pulse rounded-xl bg-[#4F534C]/10" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px]">
            <div className="space-y-3 rounded-2xl border border-[#4F534C]/15 bg-white p-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 animate-pulse rounded-xl bg-[#F3F6EF]" />
              ))}
            </div>
            <div className="h-80 animate-pulse rounded-2xl border border-[#4F534C]/15 bg-white" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F3FBEE] font-sans text-[#1E201D]">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-8 pt-4 sm:px-5 sm:pt-6 lg:px-8 lg:pb-12">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => router.push('/shop')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#4F534C]/15 bg-white text-[#3D4533] transition-colors hover:bg-[#EAF0E5]"
              aria-label="Continue shopping"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-poppins text-xl font-black text-[#1A1E16] sm:text-2xl">Your Cart</h1>
              <p className="text-xs font-semibold text-[#5A6355]">
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
                {cart.length > 0 && <> · ₹{formatINR(subtotal)}</>}
              </p>
            </div>
          </div>
          {cart.length > 0 && (
            <Link href="/shop" className="hidden rounded-xl border border-[#656B4F]/25 bg-white px-4 py-2 text-xs font-black text-[#50563D] transition-colors hover:bg-[#EAF0E5] sm:inline-flex">
              + Add more items
            </Link>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#4F534C]/15 bg-white px-6 py-14 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF0E5]">
              <ShoppingCart className="h-8 w-8 text-[#656B4F]" />
            </div>
            <h2 className="text-lg font-black text-[#1A1E16]">Your cart is empty</h2>
            <p className="mt-1 text-sm font-semibold text-[#5A6355]">Explore our 100% plant-based meats and add your favourites.</p>
            <button
              onClick={() => router.push('/shop')}
              className="mt-6 rounded-xl bg-[#656B4F] px-6 py-3 font-black text-white shadow-md transition-colors hover:bg-[#50563D]"
            >
              Browse Shop
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-6">
            {/* Items */}
            <div className="min-w-0 space-y-4">
              {/* Free delivery progress */}
              <div className="rounded-2xl border border-[#4F534C]/15 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1A1E16]">
                  <Truck className="h-4 w-4 shrink-0 text-[#656B4F]" />
                  {remainingForFree > 0 ? (
                    <span>
                      Add <span className="font-black text-[#B4541B]">₹{formatINR(remainingForFree)}</span> more for <span className="font-black">FREE delivery</span>
                    </span>
                  ) : (
                    <span className="font-black text-emerald-700">You&apos;ve unlocked FREE delivery!</span>
                  )}
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#EAF0E5]">
                  <div className={`h-full rounded-full transition-all duration-500 ${remainingForFree > 0 ? 'bg-[#656B4F]' : 'bg-emerald-500'}`} style={{ width: `${freeProgress}%` }} />
                </div>
              </div>

              <ul className="divide-y divide-[#4F534C]/10 overflow-hidden rounded-2xl border border-[#4F534C]/15 bg-white shadow-sm">
                {cart.map((item, index) => (
                  <li key={`${item.productId}-${item.weight}`} className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                    <Link
                      href={`/product/${item.productId}`}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#4F534C]/10 bg-[#F6F9F3] sm:h-24 sm:w-24"
                    >
                      <OptimizedImage src={item.image || ''} alt={item.name} width={200} priority={index < 2} className="h-full w-full object-cover" />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link href={`/product/${item.productId}`} className="line-clamp-2 text-sm font-extrabold leading-snug text-[#1A1E16] hover:text-[#656B4F] sm:text-base">
                            {item.name}
                          </Link>
                          <button
                            onClick={() => removeFromCart(item.productId, item.weight)}
                            className="-mr-1 -mt-1 shrink-0 rounded-lg p-1.5 text-[#8A9285] transition-colors hover:bg-red-50 hover:text-red-600 sm:hidden"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#5A6355]">
                          <span className="rounded-md bg-[#EAF0E5] px-2 py-0.5 font-bold uppercase text-[#50563D]">{item.weight}</span>
                          <span>₹{formatINR(item.price)} each</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-5">
                        <div className="flex items-center rounded-xl border border-[#4F534C]/20 bg-white">
                          <button
                            onClick={() => updateQuantity(item.productId, item.weight, item.quantity - 1)}
                            className="flex h-9 w-9 items-center justify-center rounded-l-xl text-[#1E201D] transition-colors hover:bg-[#EAF0E5]"
                            aria-label={item.quantity === 1 ? `Remove ${item.name}` : 'Decrease quantity'}
                          >
                            {item.quantity === 1 ? <Trash2 className="h-3.5 w-3.5 text-red-600" /> : <Minus className="h-4 w-4" />}
                          </button>
                          <span className="min-w-[32px] text-center text-sm font-black">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.productId, item.weight, item.quantity + 1)}
                            className="flex h-9 w-9 items-center justify-center rounded-r-xl text-[#1E201D] transition-colors hover:bg-[#EAF0E5]"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                        <span className="min-w-[72px] text-right text-base font-black text-[#1A1E16]">₹{formatINR(item.price * item.quantity)}</span>
                        <button
                          onClick={() => removeFromCart(item.productId, item.weight)}
                          className="hidden rounded-lg p-2 text-[#8A9285] transition-colors hover:bg-red-50 hover:text-red-600 sm:block"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="grid grid-cols-1 gap-2 text-xs font-semibold text-[#4F5547] sm:grid-cols-3">
                <div className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2.5">
                  <Snowflake className="h-4 w-4 shrink-0 text-[#656B4F]" /> -18°C cold-chain packing
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#656B4F]" /> Secure Razorpay payment
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2.5">
                  <Truck className="h-4 w-4 shrink-0 text-[#656B4F]" /> Coimbatore & TN delivery
                </div>
              </div>
            </div>

            {/* Summary */}
            <aside className="w-full min-w-0 lg:sticky lg:top-24">
              <div className="rounded-2xl border border-[#4F534C]/15 bg-white p-4 shadow-sm sm:p-5">
                <h2 className="mb-4 text-base font-black text-[#1A1E16] sm:text-lg">Order summary</h2>

                <p className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#5A6355]">
                  <TicketPercent className="h-3.5 w-3.5" /> Coupons & offers
                </p>
                <CouponPicker coupon={coupon} />

                <div className="mt-4 space-y-2.5 border-t border-[#4F534C]/10 pt-4 text-sm font-semibold text-[#3E4536]">
                  <div className="flex justify-between gap-3">
                    <span>Items subtotal ({totalItems})</span>
                    <span className="font-black text-[#1A1E16]">₹{formatINR(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && coupon.appliedCoupon && (
                    <div className="flex justify-between gap-3 text-[#B4541B]">
                      <span className="truncate">Coupon ({coupon.appliedCoupon.code})</span>
                      <span className="font-black">−₹{formatINR(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <span className="flex items-center gap-1.5">
                      Convenience fee
                      <span className="rounded bg-[#656B4F]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#656B4F]">2.5%</span>
                    </span>
                    <span className="font-black text-[#1A1E16]">₹{formatINR(convenienceFee)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span>Delivery</span>
                    {remainingForFree === 0 ? (
                      <span className="font-black text-emerald-700">FREE</span>
                    ) : (
                      <span className="text-xs font-bold text-[#5A6355]">Calculated at checkout</span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between border-t border-[#4F534C]/15 pt-4">
                  <div>
                    <span className="block text-sm font-extrabold text-[#1A1E16]">Estimated total</span>
                    <span className="text-[11px] font-semibold text-[#5A6355]">{remainingForFree === 0 ? 'Incl. all fees' : '+ delivery at checkout'}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-2xl font-black text-[#50563D]">₹{formatINR(estimatedTotal)}</span>
                    {discountAmount > 0 && <span className="text-[11px] font-black text-[#B4541B]">You save ₹{formatINR(discountAmount)}</span>}
                  </div>
                </div>

                <p className="mt-3 rounded-lg bg-[#F4F8F0] px-3 py-2 text-[11px] leading-relaxed text-[#59604F]">
                  Coimbatore local delivery is ₹10/km (min ₹40). Other listed cities have fixed rates, shown once you pick a destination.
                </p>

                <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#4F534C]/15 px-3 py-2.5 text-xs font-bold">
                  {user ? (
                    <>
                      <UserCheck className="h-4 w-4 shrink-0 text-[#656B4F]" />
                      <span className="truncate text-[#50563D]">Checking out as <strong className="text-[#1A1E16]">{user.name}</strong></span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4 shrink-0 text-amber-700" />
                      <span className="text-amber-900">Sign in at checkout to track your delivery</span>
                    </>
                  )}
                </div>

                <button
                  disabled={isNavigating}
                  onClick={goToCheckout}
                  className="group mt-4 hidden w-full items-center justify-center gap-2 rounded-xl bg-[#656B4F] px-6 py-4 text-base font-black text-white shadow-md transition-all hover:bg-[#50563D] hover:shadow-lg disabled:opacity-60 lg:flex"
                >
                  {isNavigating ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Opening checkout...
                    </>
                  ) : (
                    <>
                      {user ? 'Proceed to Checkout' : 'Sign In & Checkout'}
                      <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />

      {/* Sticky checkout bar for phones & tablets (bottom nav is hidden while the cart has items) */}
      {cart.length > 0 && (
        <>
          <div className="h-24 lg:hidden" aria-hidden="true" />
          <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#4F534C]/15 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_24px_rgba(0,0,0,0.08)] backdrop-blur-lg lg:hidden">
            <div className="mx-auto flex max-w-2xl items-center gap-3">
              <div className="min-w-0 shrink-0">
                <span className="block text-[11px] font-bold text-[#5A6355]">{totalItems} item{totalItems === 1 ? '' : 's'} · est. total</span>
                <span className="block text-xl font-black leading-tight text-[#1A1E16]">₹{formatINR(estimatedTotal)}</span>
                {discountAmount > 0 && <span className="block text-[10px] font-black text-[#B4541B]">Saved ₹{formatINR(discountAmount)}</span>}
              </div>
              <button
                disabled={isNavigating}
                onClick={goToCheckout}
                className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#656B4F] px-4 text-sm font-black text-white shadow-md transition-all active:scale-[0.98] disabled:opacity-60 sm:text-base"
              >
                {isNavigating ? <Loader2 className="h-5 w-5 animate-spin" /> : <>{user ? 'Checkout' : 'Sign In & Checkout'} <ArrowRight className="h-4 w-4" /></>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
