'use client';

import { cleanShippingAddress } from '@/lib/formatAddress';
import React, { useEffect, useState } from 'react';
import Script from 'next/script';
import io from 'socket.io-client';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { fetchApi, fetchCachedApi, getCachedData, setCachedData, invalidateCache } from '@/lib/apiConfig';
import { useRouter } from 'next/navigation';
import { OrderType } from '@/lib/types';
import {
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  Lock,
  FileText,
  Copy,
  MessageCircle,
  Loader2,
  Printer,
  UserRound,
  Mail,
  Phone,
  MapPin,
  LogOut,
  ShieldCheck,
  Bell,
  ArrowRight,
  Sparkles,
  LayoutDashboard,
  Store,
  Heart,
  HelpCircle,
  ChevronDown,
  TicketPercent,
} from 'lucide-react';
import Link from 'next/link';
import NotificationManager from '@/components/NotificationManager';
import PhonePromptModal from '@/components/PhonePromptModal';
import { printCommercialBill } from '@/lib/printUtils';
import OptimizedImage from '@/components/OptimizedImage';
import { RewardCoupons, RewardNotification } from '@/components/RewardAccountPanel';
import { usePersonalReward } from '@/lib/personalRewards';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const WHATSAPP_PHONE = '918056389214';

const formatRupees = (value: number | undefined | null) => {
  const n = Math.round(Number(value || 0) * 100) / 100;
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
};

export default function OrdersAndAccountPage() {
  const router = useRouter();
  const { user, logout, loading: authLoading } = useAuth();
  const { clearCart, totalItems } = useCart();
  const { reward, markRead } = usePersonalReward();

  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'coupons' | 'notifications'>('orders');

  useEffect(() => {
    const syncTab = () => {
      const tab = window.location.hash.slice(1);
      if (tab === 'orders' || tab === 'profile' || tab === 'coupons' || tab === 'notifications') setActiveTab(tab);
    };
    syncTab();
    window.addEventListener('hashchange', syncTab);
    return () => window.removeEventListener('hashchange', syncTab);
  }, []);

  const selectTab = (tab: 'orders' | 'profile' | 'coupons' | 'notifications') => {
    setActiveTab(tab);
    window.history.replaceState(null, '', `#${tab}`);
  };
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [orders, setOrders] = useState<OrderType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [retryingOrderId, setRetryingOrderId] = useState<string | null>(null);
  const [now, setNow] = useState<number>(Date.now());
  const [paymentSuccessOrder, setPaymentSuccessOrder] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'cancelled'>('all');
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  // Live 1-second clock for 30-minute grace period timers — only runs while an
  // online order is still awaiting payment, so the page doesn't re-render every second.
  const hasPendingTimer = orders.some(
    (o) => o.paymentMethod === 'Razorpay (Online)' && o.paymentStatus === 'Pending' && !o.isLocked && o.status !== 'Cancelled'
  );
  useEffect(() => {
    if (!hasPendingTimer) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasPendingTimer]);

  const fetchOrders = async (silent = false, bypassCache = false) => {
    if (!silent && orders.length === 0) setLoading(true);
    try {
      const data = await fetchCachedApi<OrderType[]>('/orders/mine', {
        cacheKey: 'user_orders_cache',
        ttlMs: 30000,
        bypassCache: bypassCache || !silent,
      });
      if (data.success && Array.isArray(data.data)) {
        setOrders(data.data);
      } else if (!data.success) {
        setError(data.error || 'Failed to load orders.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  // Real-time socket.io hook for listening to order updates
  useEffect(() => {
    if (!user) return; // Only connect if logged in

    const socketUrl = process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace('/api', '')
      : (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:5000' : 'https://api.tnmockmeat.com');
      
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log('User connected to real-time socket:', socket.id);
    });

    socket.on('orderUpdated', (updatedOrder) => {
      // If the updated order belongs to the current user, refresh the list
      if (updatedOrder && updatedOrder.user === user._id) {
        // fetch orders silently and bypass cache to get the latest status
        fetchOrders(true, true);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const cached = getCachedData<OrderType[]>('user_orders_cache');
    if (cached && Array.isArray(cached) && cached.length > 0) {
      setOrders(cached);
      setLoading(false);
    }
    fetchOrders(Boolean(cached && cached.length > 0));
  }, [user]);

  const cancelOrder = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancellingId(orderId);
    const data = await fetchApi<any>(`/orders/${orderId}/cancel`, { method: 'POST' });
    if (data.success) {
      invalidateCache('user_orders_cache');
      setOrders((current) => current.map((order) => (order.id === orderId ? data.data : order)));
    } else {
      setError(data.error || 'Unable to cancel order.');
    }
    setCancellingId(null);
  };

  // Launch Razorpay Payment for Pending Order within 30 mins
  const handleRetryPayment = async (order: OrderType) => {
    if (typeof window.Razorpay === 'undefined') {
      alert('Payment system is loading. Please try again in a few seconds.');
      return;
    }

    setRetryingOrderId(order.id);
    setError('');

    try {
      const retryRes = await fetchApi<any>(`/orders/${order.id}/retry-payment`, {
        method: 'POST',
      });

      if (!retryRes.success) {
        alert(retryRes.error || 'Payment retry window expired.');
        fetchOrders(true, true);
        setRetryingOrderId(null);
        return;
      }

      if (retryRes.alreadyPaid) {
        invalidateCache('user_orders_cache');
        clearCart();
        const confirmedOrder = retryRes.data || order;
        const confirmedId = confirmedOrder?.id || confirmedOrder?._id || order.id;
        if (confirmedOrder) {
          const keys = [confirmedId, confirmedOrder._id, confirmedOrder.id, confirmedOrder.orderNumber, order.id, order._id, order.orderNumber].filter(Boolean);
          keys.forEach((k: string) => {
            setCachedData('order_detail_' + k, confirmedOrder);
            try {
              sessionStorage.setItem('order_cache_' + k, JSON.stringify(confirmedOrder));
              localStorage.setItem('order_cache_' + k, JSON.stringify(confirmedOrder));
            } catch (e) {}
          });
          try {
            sessionStorage.setItem('latest_completed_order', JSON.stringify(confirmedOrder));
            localStorage.setItem('latest_completed_order', JSON.stringify(confirmedOrder));
          } catch (e) {}
        }
        router.replace(`/order-success/${confirmedId}`);
        return;
      }

      const { razorpayOrderId, razorpayAmount, razorpayKeyId } = retryRes;

      const options = {
        key: razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
        amount: razorpayAmount,
        currency: 'INR',
        name: 'Sakthi Frozen Foods',
        description: `Payment for Order #${order.orderNumber}`,
        order_id: razorpayOrderId,
        prefill: {
          name: order.customerName,
          email: order.customerEmail,
          contact: order.customerPhone,
        },
        theme: {
          color: '#656B4F',
        },
        handler: async function (response: any) {
          try {
            const verifyData = await fetchApi<any>('/payment/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: order.id,
              }),
            });

            if (verifyData.success) {
              invalidateCache('user_orders_cache');
              clearCart();
              const confirmedOrder = verifyData.data || order;
              const confirmedId = confirmedOrder?.id || confirmedOrder?._id || order.id;

              if (confirmedOrder) {
                const keys = [confirmedId, confirmedOrder._id, confirmedOrder.id, confirmedOrder.orderNumber, order.id, order._id, order.orderNumber].filter(Boolean);
                keys.forEach((k: string) => {
                  setCachedData('order_detail_' + k, confirmedOrder);
                  try {
                    sessionStorage.setItem('order_cache_' + k, JSON.stringify(confirmedOrder));
                    localStorage.setItem('order_cache_' + k, JSON.stringify(confirmedOrder));
                  } catch (e) {}
                });
                try {
                  sessionStorage.setItem('latest_completed_order', JSON.stringify(confirmedOrder));
                  localStorage.setItem('latest_completed_order', JSON.stringify(confirmedOrder));
                } catch (e) {}
              }

              router.replace(`/order-success/${confirmedId}`);
              return;
            } else {
              alert('Payment verification failed: ' + (verifyData.error || 'Unknown error'));
            }
          } catch (err: any) {
            alert('Error verifying payment: ' + (err.message || 'Network error'));
          } finally {
            setRetryingOrderId(null);
          }
        },
        modal: {
          ondismiss: function () {
            setRetryingOrderId(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        alert('Payment Failed: ' + (resp.error?.description || 'Transaction declined'));
        setRetryingOrderId(null);
      });
      rzp.open();
    } catch (err: any) {
      alert('Failed to start payment: ' + (err.message || 'Something went wrong'));
      setRetryingOrderId(null);
    }
  };

  const getRemainingSeconds = (createdAtStr: string) => {
    const createdTime = new Date(createdAtStr).getTime();
    const expiryTime = createdTime + 30 * 60 * 1000;
    const diff = Math.floor((expiryTime - now) / 1000);
    return Math.max(0, diff);
  };

  const orderStates = orders.map((order) => {
    const isOnline = order.paymentMethod === 'Razorpay (Online)';
    const isPendingPayment = order.paymentStatus === 'Pending';
    const remainingSecs = isOnline && isPendingPayment ? getRemainingSeconds(order.createdAt) : 0;
    const isWithinGracePeriod = remainingSecs > 0 && !order.isLocked && order.paymentStatus !== 'Failed' && order.status !== 'Cancelled';
    const isExpiredFailed =
      (isOnline && isPendingPayment && remainingSecs === 0) ||
      order.paymentStatus === 'Failed' ||
      (order.status === 'Cancelled' && isPendingPayment);
    const isPaid = order.paymentStatus === 'Paid' || order.status === 'Confirmed';
    const isCOD = order.paymentMethod === 'Cash on Delivery';
    const isCancelled = order.status === 'Cancelled' || order.status === 'Payment Failed';
    const isConfirmed = !isExpiredFailed && !isCancelled && (isPaid || isCOD);
    const tone: 'green' | 'amber' | 'red' = isExpiredFailed || isCancelled ? 'red' : isConfirmed ? 'green' : 'amber';
    const label = isExpiredFailed || isCancelled
      ? order.status === 'Cancelled'
        ? order.refundStatus === 'Processed' ? 'Cancelled · Refunded' : 'Cancelled'
        : 'Payment failed'
      : isConfirmed
      ? 'Confirmed'
      : 'Awaiting payment';
    return { order, isWithinGracePeriod, isExpiredFailed, isConfirmed, remainingSecs, label, tone };
  });
  const visibleOrders = orderStates.filter((state) =>
    orderFilter === 'all' ? true : orderFilter === 'cancelled' ? state.tone === 'red' : state.tone !== 'red'
  );

  const copyReference = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopiedRef(orderId);
      setTimeout(() => setCopiedRef(null), 2000);
    } catch {
      // Fallback
    }
  };

  const openInvoice = (orderId: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') || sessionStorage.getItem('auth_token') || '' : '';
    window.open(`/api/orders/${orderId}/invoice${token ? `?token=${encodeURIComponent(token)}` : ''}`, '_blank');
  };

  const handleLogout = async () => {
    if (!window.confirm('Are you sure you want to sign out?')) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FBFDF8] flex flex-col font-sans">
        <Navbar />
        <main className="mx-auto w-full max-w-[1180px] px-3 py-5 sm:px-6 sm:py-8 flex-1 space-y-6">
          {/* Skeleton Profile Hero */}
          <section className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#50563D] via-[#656B4F] to-[#7B8563] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 animate-pulse" />
                </div>
                <div className="space-y-2">
                  <div className="h-6 w-32 sm:w-48 bg-white/20 rounded-md animate-pulse" />
                  <div className="h-3 w-40 sm:w-56 bg-white/20 rounded-md animate-pulse" />
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-stone-100 text-xs">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white p-4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-stone-100 animate-pulse shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-2 w-16 bg-stone-200 rounded animate-pulse" />
                    <div className="h-3 w-28 sm:w-36 bg-stone-200 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Skeleton Tabs */}
          <div className="flex items-center gap-2 border-b border-stone-200 pb-2 overflow-x-auto">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-10 w-28 sm:w-36 bg-stone-100 rounded-xl animate-pulse shrink-0 border border-stone-200" />
            ))}
          </div>

          {/* Skeleton Content */}
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="bg-white rounded-3xl h-44 animate-pulse border border-stone-200 shadow-xs" />
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FBFDF8] flex flex-col font-sans">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="text-center p-8 sm:p-10 bg-white rounded-3xl shadow-lg border border-stone-200 max-w-md w-full">
            <div className="w-16 h-16 rounded-2xl bg-[#EAF0E5] text-[#50563D] flex items-center justify-center mx-auto mb-4">
              <UserRound className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-[#1E201D] mb-2 font-display">Sign In to Your Account</h2>
            <p className="text-xs sm:text-sm text-stone-600 mb-6 leading-relaxed">
              Sign in to view your profile details, manage delivery addresses, permissions, and track active cold-chain orders.
            </p>
            <div className="space-y-3">
              <Link
                href="/login"
                className="w-full py-3 bg-[#50563D] hover:bg-[#3D422E] text-white font-bold text-sm rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <span>Sign In / Create Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/shop"
                className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl transition-all block text-center"
              >
                Browse Storefront
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFDF8] text-[#1E201D] flex flex-col font-sans selection:bg-[#50563D] selection:text-white">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Navbar />

      <main className="mx-auto w-full max-w-[1180px] px-3 py-5 sm:px-6 sm:py-8 flex-1 space-y-6">
        
        {/* ========================================================================= */}
        {/* 1. TOP USER PROFILE HERO CARD */}
        {/* ========================================================================= */}
        <section className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#50563D] via-[#656B4F] to-[#7B8563] text-white p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center text-white shrink-0 shadow-inner">
                <UserRound className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black truncate tracking-tight font-display">
                    {user.name}
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider">
                    {user.role || 'Customer'}
                  </span>
                </div>
                <p className="text-xs text-white/80 mt-0.5">
                  Sakthi Frozen Foods Verified Account
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {user.role === 'Admin' && (
                <Link
                  href="/admin"
                  className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white text-white hover:text-[#50563D] font-bold text-xs transition-all flex items-center gap-1.5 shadow-xs"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Admin Panel</span>
                </Link>
              )}

              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 border border-red-300/30 cursor-pointer disabled:opacity-60"
              >
                {isLoggingOut ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogOut className="w-3.5 h-3.5" />
                )}
                <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
              </button>
            </div>
          </div>

          {/* Quick Profile Contact Info Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-stone-100 text-xs">
            <div className="bg-white p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#EAF0E5] text-[#50563D] flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Email Address</span>
                <span className="font-bold text-stone-800 truncate block">{user.email}</span>
              </div>
            </div>

            <div className="bg-white p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#EAF0E5] text-[#50563D] flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Phone Number</span>
                {user.phone ? (
                  <span className="font-bold text-stone-800 truncate block">
                    {user.phone.startsWith('+91') ? user.phone : `+91 ${user.phone}`}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowPhoneModal(true)}
                    className="text-[11px] font-bold text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 px-2.5 py-0.5 rounded-lg border border-amber-200 transition cursor-pointer mt-0.5 inline-block"
                  >
                    + Add Mobile Number
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#EAF0E5] text-[#50563D] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Delivery Location</span>
                <span className="font-bold text-stone-800 truncate block">
                  {user.address || 'Coimbatore & Tamil Nadu Region'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Missing Phone Number Prompt Banner for Google Login Users */}
        {!user.phone && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xs">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-amber-950">
                  Please Enter Your Mobile Number
                </h4>
                <p className="text-xs text-amber-700 mt-0.5">
                  Add your 10-digit mobile number so we can coordinate your cold delivery and send WhatsApp status updates.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPhoneModal(true)}
              className="px-4 py-2.5 bg-amber-800 hover:bg-amber-900 active:bg-amber-950 text-white rounded-xl text-xs font-bold transition shadow-xs shrink-0 cursor-pointer text-center"
            >
              Add Mobile Number
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 2. TAB CONTROLS */}
        {/* ========================================================================= */}
        <div className="flex items-center gap-2 border-b border-stone-200 pb-2 overflow-x-auto">
          <button
            onClick={() => selectTab('orders')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#50563D] text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100 hover:text-stone-900 border border-stone-200'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>My Orders</span>
            <span className={`flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-[10px] font-bold ${
              activeTab === 'orders' ? 'bg-white/25 text-white' : 'bg-stone-200 text-stone-800'
            }`}>
              {loading ? (
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50 animate-pulse" />
              ) : (
                orders.length
              )}
            </span>
          </button>

          <button
            onClick={() => selectTab('profile')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#50563D] text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100 hover:text-stone-900 border border-stone-200'
            }`}
          >
            <UserRound className="w-4 h-4" />
            <span>Profile & Addresses</span>
          </button>

          <button
            onClick={() => selectTab('coupons')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'coupons' ? 'bg-[#50563D] text-white shadow-xs' : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            <TicketPercent className="w-4 h-4" />
            <span>My Coupons</span>
            {reward && !reward.readAt && <span className="rounded-full bg-[#E06A26] px-2 py-0.5 text-[10px] text-white">New</span>}
          </button>

          <button
            onClick={() => selectTab('notifications')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'notifications'
                ? 'bg-[#50563D] text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100 hover:text-stone-900 border border-stone-200'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notifications & Permissions</span>
            {reward && !reward.readAt && <span className="h-2.5 w-2.5 rounded-full bg-[#E06A26]" aria-label="Unread notification" />}
          </button>
        </div>

        {reward && !reward.readAt && activeTab === 'orders' && (
          <button type="button" onClick={() => selectTab('notifications')}
            className="flex w-full items-center gap-3 rounded-xl border border-[#E06A26]/50 bg-[#FFF6EF] p-3 text-left text-sm font-bold text-[#7A3410]">
            <Bell className="h-5 w-5 shrink-0" /> Your next-order coupon is ready <ArrowRight className="ml-auto h-4 w-4" />
          </button>
        )}

        {activeTab === 'coupons' && <RewardCoupons reward={reward} hasCartItems={totalItems > 0} />}

        {/* ========================================================================= */}
        {/* 3. TAB CONTENT: MY ORDERS */}
        {/* ========================================================================= */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {paymentSuccessOrder && (
              <div className="p-3.5 rounded-2xl bg-[#EAF0E5] border border-[#656B4F]/30 text-[#2D3823] flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#656B4F] shrink-0" />
                <div className="min-w-0">
                  <p className="font-extrabold text-sm">Payment successful for Order #{paymentSuccessOrder}</p>
                  <p className="text-xs text-[#50563D] mt-0.5">Your order is confirmed and scheduled for cold-chain packing.</p>
                </div>
              </div>
            )}

            {error && orders.length > 0 && (
              <div className="px-4 py-3 bg-red-50 text-red-800 rounded-xl border border-red-200 font-semibold text-xs flex items-center justify-between gap-3">
                <span>{error}</span>
                <button
                  onClick={() => {
                    setError('');
                    fetchOrders(true, true);
                  }}
                  className="px-3 py-1 bg-red-800 text-white rounded-lg text-xs font-bold hover:bg-red-900 cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {loading && orders.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="bg-white rounded-2xl border border-stone-200 overflow-hidden animate-pulse">
                    <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between border-b border-stone-100 bg-stone-50/60">
                      <div className="space-y-2">
                        <div className="h-3.5 w-32 bg-stone-200 rounded" />
                        <div className="h-2.5 w-24 bg-stone-200 rounded" />
                      </div>
                      <div className="h-6 w-24 bg-stone-200 rounded-full" />
                    </div>
                    <div className="p-4 sm:p-5 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-stone-200 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-2/3 bg-stone-200 rounded" />
                        <div className="h-2.5 w-1/3 bg-stone-200 rounded" />
                      </div>
                      <div className="h-4 w-14 bg-stone-200 rounded" />
                    </div>
                    <div className="px-4 sm:px-5 py-3 border-t border-stone-100 flex gap-2">
                      <div className="h-8 w-24 bg-stone-200 rounded-lg" />
                      <div className="h-8 w-24 bg-stone-200 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error && orders.length === 0 ? (
              <div className="p-4 bg-red-50 text-red-800 rounded-2xl border border-red-200 font-bold text-xs sm:text-sm flex items-center justify-between gap-3">
                <span>{error}</span>
                <button
                  onClick={() => {
                    setError('');
                    fetchOrders(false, true);
                  }}
                  className="px-3 py-1.5 bg-red-800 text-white rounded-lg text-xs hover:bg-red-900 cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12 px-6 bg-white rounded-3xl border border-stone-200/90 shadow-sm max-w-lg mx-auto">
                <div className="w-16 h-16 rounded-2xl bg-[#EAF0E5] flex items-center justify-center mx-auto mb-4 text-[#50563D]">
                  <Package className="w-8 h-8" />
                </div>
                <h3 className="text-lg sm:text-xl font-black text-stone-900 font-display">No orders yet</h3>
                <p className="text-xs sm:text-sm text-stone-600 mt-1.5 mb-6 max-w-sm mx-auto leading-relaxed">
                  You haven&apos;t placed any plant-based orders yet. Explore our juicy soya chaap, veg mutton chukka, and crispy momos!
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/shop"
                    className="px-5 py-2.5 bg-[#50563D] hover:bg-[#3D422E] text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Store className="w-4 h-4" />
                    <span>Start Shopping</span>
                  </Link>
                  <Link
                    href="/wishlist"
                    className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
                  >
                    <Heart className="w-4 h-4 text-rose-500" />
                    <span>My Wishlist</span>
                  </Link>
                  <Link
                    href="/help"
                    className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
                  >
                    <HelpCircle className="w-4 h-4 text-[#50563D]" />
                    <span>Help Guide</span>
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {/* Filter chips */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
                  {([
                    { key: 'all', label: 'All orders', count: orderStates.length },
                    { key: 'active', label: 'Active', count: orderStates.filter((s) => s.tone !== 'red').length },
                    { key: 'cancelled', label: 'Cancelled / Failed', count: orderStates.filter((s) => s.tone === 'red').length },
                  ] as const).map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setOrderFilter(chip.key)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        orderFilter === chip.key
                          ? 'bg-[#50563D] text-white border-[#50563D]'
                          : 'bg-white text-stone-600 border-stone-200 hover:border-[#656B4F]/50 hover:text-stone-900'
                      }`}
                    >
                      {chip.label}
                      <span className={`ml-1.5 ${orderFilter === chip.key ? 'text-white/80' : 'text-stone-400'}`}>{chip.count}</span>
                    </button>
                  ))}
                </div>

                {visibleOrders.length === 0 ? (
                  <div className="py-10 text-center text-sm text-stone-500 bg-white rounded-2xl border border-dashed border-stone-300">
                    No orders in this list.
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {visibleOrders.map(({ order, isWithinGracePeriod, isExpiredFailed, isConfirmed, remainingSecs, label, tone }, orderIdx) => {
                      const orderKey = order.id || (order as any)._id || order.orderNumber || `order-${orderIdx}`;
                      const mins = Math.floor(remainingSecs / 60);
                      const secs = remainingSecs % 60;
                      const itemCount = order.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
                      const isExpanded = Boolean(expandedOrders[orderKey]);
                      const shownItems = isExpanded ? order.items : order.items.slice(0, 3);
                      const hiddenCount = order.items.length - shownItems.length;
                      const canCancel = (order.status === 'Pending' || order.status === 'Awaiting Payment') && !isExpiredFailed;
                      const address = cleanShippingAddress(order.shippingAddress);
                      const discount = Number(order.discountAmount || 0);
                      const whatsappQueryUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
                        `Hi Sakthi Frozen Foods, I have a question regarding my Order #${order.orderNumber}.`
                      )}`;

                      const toneCls =
                        tone === 'red'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : tone === 'green'
                          ? 'bg-[#EAF0E5] text-[#2D3823] border-[#656B4F]/30'
                          : 'bg-amber-50 text-amber-800 border-amber-200';
                      const StatusIcon = tone === 'red' ? XCircle : tone === 'green' ? CheckCircle2 : Clock;

                      return (
                        <article
                          key={orderKey}
                          className={`bg-white rounded-2xl border shadow-xs overflow-hidden ${
                            isWithinGracePeriod ? 'border-amber-300' : 'border-stone-200'
                          }`}
                        >
                          {/* Header */}
                          <header className="px-4 sm:px-5 py-3 bg-[#FAFBF7] border-b border-stone-200/80 flex items-start sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <h3 className="text-sm font-black text-[#262E1F] font-mono tracking-wide">
                                  #{order.orderNumber}
                                </h3>
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-bold ${toneCls}`}>
                                  <StatusIcon className="w-3 h-3" />
                                  {label}
                                </span>
                              </div>
                              <p suppressHydrationWarning className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                                {new Date(order.createdAt).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                                <span className="mx-1.5 text-stone-300">•</span>
                                {itemCount} {itemCount === 1 ? 'item' : 'items'}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                                {isConfirmed && order.paymentStatus === 'Paid' ? 'Paid' : 'Total'}
                              </p>
                              <p className="text-base sm:text-lg font-black text-[#1A1E16] leading-tight">
                                {formatRupees(order.totalAmount)}
                              </p>
                            </div>
                          </header>

                          {/* Payment pending / expired banners */}
                          {isWithinGracePeriod && (
                            <div className="px-4 sm:px-5 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="relative flex w-2 h-2 shrink-0">
                                  <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75 animate-ping" />
                                  <span className="relative inline-flex w-2 h-2 rounded-full bg-amber-500" />
                                </span>
                                <p className="text-xs font-bold text-amber-950 truncate">
                                  Complete payment in{' '}
                                  <span className="font-mono tabular-nums">
                                    {mins}:{secs.toString().padStart(2, '0')}
                                  </span>
                                </p>
                              </div>
                              <span className="text-[11px] text-amber-800 hidden sm:inline">Unpaid orders auto-cancel after 30 min</span>
                            </div>
                          )}
                          {isExpiredFailed && (
                            <div className="px-4 sm:px-5 py-2.5 bg-red-50 border-b border-red-100 flex items-center gap-2 text-xs">
                              <Lock className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              <p className="text-red-800">
                                <span className="font-bold">Payment window expired.</span>{' '}
                                <span className="text-red-700">This order can&apos;t be paid now. You can place a fresh order anytime.</span>
                              </p>
                            </div>
                          )}

                          {/* Items */}
                          <ul className="divide-y divide-stone-100 px-4 sm:px-5">
                            {shownItems.map((item, idx) => (
                              <li key={`${item.productId || item.name}-${idx}`} className="py-3 flex items-center gap-3">
                                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#EAF0E5] border border-stone-200/80 shrink-0">
                                  {item.image ? (
                                    <OptimizedImage src={item.image} alt={item.name} width={120} className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#50563D]">
                                      <Package className="w-5 h-5" />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-bold text-stone-900 leading-snug line-clamp-2">{item.name}</p>
                                  <p className="text-xs text-stone-500 mt-0.5">
                                    {item.weight ? <span className="font-semibold text-[#50563D]">{item.weight}</span> : null}
                                    {item.weight ? <span className="mx-1 text-stone-300">•</span> : null}
                                    Qty {item.quantity} × {formatRupees(item.price)}
                                  </p>
                                </div>
                                <p className="text-sm font-bold text-stone-900 shrink-0 tabular-nums">
                                  {formatRupees(item.price * item.quantity)}
                                </p>
                              </li>
                            ))}
                          </ul>
                          {order.items.length > 3 && (
                            <div className="px-4 sm:px-5 pb-2">
                              <button
                                type="button"
                                onClick={() => setExpandedOrders((cur) => ({ ...cur, [orderKey]: !cur[orderKey] }))}
                                className="text-xs font-bold text-[#50563D] hover:underline cursor-pointer inline-flex items-center gap-1"
                              >
                                {isExpanded ? 'Show less' : `+ ${hiddenCount} more ${hiddenCount === 1 ? 'item' : 'items'}`}
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                              </button>
                            </div>
                          )}

                          {/* Delivery + payment info */}
                          <div className="mx-4 sm:mx-5 mb-3 mt-1 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2 sm:gap-6 rounded-xl bg-stone-50 border border-stone-200/70 px-3.5 py-2.5 text-xs">
                            <div className="flex items-start gap-2 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-[#50563D] shrink-0 mt-0.5" />
                              <p className="text-stone-600 leading-snug line-clamp-2" title={address}>
                                <span className="font-bold text-stone-800">{order.customerName || 'Deliver to'}</span>
                                {address ? <span>, {address}</span> : null}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:justify-end text-stone-600">
                              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                <CreditCard className="w-3.5 h-3.5 text-[#50563D]" />
                                {order.paymentMethod === 'Razorpay (Online)' ? 'Online payment' : order.paymentMethod}
                              </span>
                              {discount > 0 && (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#B4541B]">
                                  <TicketPercent className="w-3.5 h-3.5" />
                                  Saved {formatRupees(discount)}
                                </span>
                              )}
                              {order.refundStatus && order.refundStatus !== 'None' && (
                                <span className="whitespace-nowrap font-bold text-sky-700">Refund {order.refundStatus.toLowerCase()}</span>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <footer className="px-4 sm:px-5 py-3 border-t border-stone-200/80 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
                            <button
                              type="button"
                              onClick={() => copyReference(order.id)}
                              className="self-start inline-flex items-center gap-1.5 text-[11px] text-stone-500 hover:text-stone-800 cursor-pointer"
                              title="Copy reference ID"
                            >
                              <span>Ref:</span>
                              <span className="font-mono">{String(order.id).slice(-10)}</span>
                              {copiedRef === order.id ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-end gap-2">
                              {isWithinGracePeriod && (
                                <button
                                  onClick={() => handleRetryPayment(order)}
                                  disabled={retryingOrderId === order.id}
                                  className="col-span-2 sm:col-span-1 order-first sm:order-last h-9 px-4 rounded-lg bg-[#50563D] hover:bg-[#3D422E] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                                >
                                  {retryingOrderId === order.id ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      Connecting...
                                    </>
                                  ) : (
                                    <>
                                      <CreditCard className="w-3.5 h-3.5" />
                                      Pay {formatRupees(order.totalAmount)} now
                                    </>
                                  )}
                                </button>
                              )}

                              {isConfirmed && (
                                <>
                                  <button
                                    onClick={() => openInvoice(order.id)}
                                    className="h-9 px-3 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    title="Download PDF invoice"
                                  >
                                    <FileText className="w-3.5 h-3.5 text-[#50563D]" />
                                    Invoice
                                  </button>
                                  <button
                                    onClick={() => printCommercialBill(order)}
                                    className="h-9 px-3 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    title="Print order slip"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-[#50563D]" />
                                    Print
                                  </button>
                                </>
                              )}

                              <a
                                href={whatsappQueryUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`h-9 px-3 rounded-lg border border-[#25D366]/40 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-xs font-bold text-[#128C4A] inline-flex items-center justify-center gap-1.5 transition-colors ${
                                  isConfirmed ? 'col-span-2 sm:col-span-1' : canCancel ? '' : 'col-span-2 sm:col-span-1'
                                }`}
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Help
                              </a>

                              {canCancel && (
                                <button
                                  onClick={() => cancelOrder(order.id)}
                                  disabled={cancellingId === order.id}
                                  className="h-9 px-3 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-bold text-red-700 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                                >
                                  {cancellingId === order.id ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      Cancelling...
                                    </>
                                  ) : (
                                    'Cancel order'
                                  )}
                                </button>
                              )}
                            </div>
                          </footer>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* 4. TAB CONTENT: PROFILE & ADDRESSES */}
        {/* ========================================================================= */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="text-base sm:text-lg font-black text-stone-900 font-display">Account Profile</h3>
                <p className="text-xs sm:text-sm text-stone-500 mt-0.5">Manage your personal and delivery details.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Full Name</span>
                  <p className="font-bold text-stone-900 text-sm">{user.name}</p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Email Address</span>
                  <p className="font-bold text-stone-900 text-sm">{user.email}</p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Contact Number</span>
                    <button
                      type="button"
                      onClick={() => setShowPhoneModal(true)}
                      className="text-[11px] font-bold text-[#50563D] hover:underline cursor-pointer"
                    >
                      {user.phone ? 'Update' : '+ Add Number'}
                    </button>
                  </div>
                  <p className="font-bold text-stone-900 text-sm">
                    {user.phone ? (
                      user.phone.startsWith('+91') ? user.phone : `+91 ${user.phone}`
                    ) : (
                      <span className="text-amber-700 italic font-medium">Not Provided</span>
                    )}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Account Type</span>
                  <p className="font-bold text-stone-900 text-sm">{user.role || 'Verified Customer'}</p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1 sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Default Shipping Address</span>
                  <p className="font-bold text-stone-900 text-sm leading-relaxed">
                    {user.address || (
                      <span className="text-stone-400 italic font-normal">
                        No default delivery address saved yet. You can add one during checkout.
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#EAF0E5] border border-[#50563D]/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#50563D] shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-stone-900">100% Pure Veg & FSSAI Certified</h4>
                    <p className="text-[11px] text-[#50563D]">All orders handled with express -18°C cold chain logistics.</p>
                  </div>
                </div>
                <Link
                  href="/terms"
                  className="text-xs font-bold text-[#50563D] hover:underline shrink-0"
                >
                  View Policies
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 5. TAB CONTENT: NOTIFICATIONS & PERMISSIONS */}
        {/* ========================================================================= */}
        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <RewardNotification reward={reward} markRead={markRead} viewCoupons={() => selectTab('coupons')} />
            <NotificationManager />
          </div>
        )}

      </main>

      <PhonePromptModal
        isOpen={showPhoneModal}
        onClose={() => setShowPhoneModal(false)}
        onSuccess={() => setShowPhoneModal(false)}
      />

      <Footer />
    </div>
  );
}
