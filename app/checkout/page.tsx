'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { ShoppingBag, CreditCard, Truck, ArrowLeft, ShieldCheck, Lock, UserCheck, ArrowRight, ChevronDown, Package, Sparkles, Loader2, TicketPercent, AlertCircle } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { fetchApi, setCachedData, invalidateCache } from '@/lib/apiConfig';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AddressSearch from '@/components/AddressSearch';
import type { LocationData } from '@/components/AddressSearch';
import { DELIVERY_STATES, DELIVERY_ZONES, getDeliveryCalculation, getDeliveryDistrictsForState, getDeliveryZonesForDistrict } from '@/lib/deliveryRates';
import { COIMBATORE_MASTER_AREAS } from '@/lib/coimbatoreAreas';
import Link from 'next/link';
import DeliveryLoadingScreen from '@/components/DeliveryLoadingScreen';
import OptimizedImage from '@/components/OptimizedImage';
import { clearPendingCoupon, formatINR, round2, useCartCoupon } from '@/lib/coupons';
import CouponPicker from '@/components/CouponPicker';

declare global {
  interface Window {
    Razorpay: any;
  }
}

type PendingCheckoutPayment = {
  rzpOrderId: string;
  orderId: string;
  orderNumber?: string;
  paymentId?: string;
  timestamp?: number;
  verificationError?: string;
};

function readPendingCheckoutPayment(): PendingCheckoutPayment | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = localStorage.getItem('sakthi_pending_payment');
    if (saved) {
      const pending = JSON.parse(saved);
      if (pending?.rzpOrderId && pending?.orderId) return pending;
    }
    const rzpOrderId = sessionStorage.getItem('active_checkout_rzp_order_id');
    const orderId = sessionStorage.getItem('active_checkout_order_id');
    if (rzpOrderId && orderId) return { rzpOrderId, orderId, timestamp: Date.now() };
  } catch (error) {
    console.error('Pending payment read failed:', error);
  }
  return null;
}

function persistPendingCheckoutPayment(pending: PendingCheckoutPayment) {
  try {
    localStorage.setItem('sakthi_pending_payment', JSON.stringify(pending));
    sessionStorage.setItem('active_checkout_rzp_order_id', pending.rzpOrderId);
    sessionStorage.setItem('active_checkout_order_id', pending.orderId);
  } catch (error) {
    console.error('Pending payment save failed:', error);
  }
}

type FieldKey = 'name' | 'phone' | 'district' | 'destination' | 'delivery' | 'flat' | 'street' | 'landmark' | 'pincode';
const FIELD_IDS: Record<FieldKey, string> = {
  name: 'checkout-name',
  phone: 'checkout-phone',
  district: 'delivery-district',
  destination: 'delivery-destination',
  delivery: 'checkout-delivery-rate',
  flat: 'checkout-flat',
  street: 'checkout-street',
  landmark: 'checkout-landmark',
  pincode: 'checkout-pin',
};
const FIELD_ORDER: FieldKey[] = ['name', 'phone', 'district', 'destination', 'delivery', 'flat', 'street', 'landmark', 'pincode'];

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-start gap-1 text-xs font-semibold text-red-600">
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

function SectionHeader({ step, title, hint }: { step: number; title: string; hint?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#656B4F] text-xs font-black text-white">{step}</span>
        <h2 className="truncate text-base font-black text-[#1A1E16] sm:text-lg">{title}</h2>
      </div>
      {hint && (
        <span className="hidden shrink-0 rounded-md bg-[#EAF0E5] px-2 py-1 text-[11px] font-bold text-[#50563D] sm:inline-block">{hint}</span>
      )}
    </div>
  );
}

function clearPendingCheckoutPayment() {
  try {
    localStorage.removeItem('sakthi_pending_payment');
    sessionStorage.removeItem('active_checkout_rzp_order_id');
    sessionStorage.removeItem('active_checkout_order_id');
  } catch (error) {
    console.error('Pending payment cleanup failed:', error);
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { cart, totalPrice, clearCart, isCartLoading } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  
  // Structured Address Fields
  const [flatHouse, setFlatHouse] = useState('');
  const [streetArea, setStreetArea] = useState('');
  const [landmark, setLandmark] = useState('');
  const [state, setState] = useState('Tamil Nadu');
  const [district, setDistrict] = useState('Coimbatore');
  const [destinationZoneId, setDestinationZoneId] = useState('coimbatore');
  const [, setDestinationQuery] = useState('Coimbatore');
  const [pincode, setPincode] = useState('');
  const [coordinates, setCoordinates] = useState<Pick<LocationData, 'lat' | 'lng' | 'precision' | 'accuracyMeters'> | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [showAllItems, setShowAllItems] = useState(false);

  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [isRecoveringPayment, setIsRecoveringPayment] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<PendingCheckoutPayment | null>(null);
  const [paymentPollingActive, setPaymentPollingActive] = useState(false);
  const [paymentPollRun, setPaymentPollRun] = useState(0);
  const [paymentMessage, setPaymentMessage] = useState('');
  const [isRedirectingToOrders, setIsRedirectingToOrders] = useState(false);
  const paymentCapturedRef = useRef(false);

  const redirectToConfirmedOrder = useCallback((order: any, fallbackOrderId?: string) => {
    const confirmedId = order?.id || order?._id || fallbackOrderId;
    if (!confirmedId) return;

    setIsRedirectingToOrders(true);
    setIsRecoveringPayment(false);
    setPaymentPollingActive(false);
    clearPendingCheckoutPayment();
    setPendingPayment(null);
    clearCart();
    clearPendingCoupon();

    const keys = [confirmedId, order?._id, order?.id, order?.orderNumber, fallbackOrderId].filter(Boolean);
    keys.forEach((key: string) => {
      setCachedData('order_detail_' + key, order);
      try {
        sessionStorage.setItem('order_cache_' + key, JSON.stringify(order));
        localStorage.setItem('order_cache_' + key, JSON.stringify(order));
      } catch (error) {}
    });
    try {
      sessionStorage.setItem('latest_completed_order', JSON.stringify(order));
      localStorage.setItem('latest_completed_order', JSON.stringify(order));
    } catch (error) {}
    invalidateCache('user_orders_cache');
    router.replace(`/order-success/${confirmedId}`);
  }, [clearCart, router]);

  const startPaymentRecovery = (pending: PendingCheckoutPayment, verificationError?: string, showLoader = false) => {
    const recovery = { ...pending, verificationError };
    persistPendingCheckoutPayment(recovery);
    setPendingPayment(recovery);
    setPaymentMessage(verificationError
      ? `Payment verification returned: ${verificationError}. Order is saved.`
      : 'Checking order status. Your order is safely saved.');
    setIsRecoveringPayment(showLoader);
    setPaymentPollingActive(true);
    setPaymentPollRun((run) => run + 1);
  };

  // Auto-populate logged-in customer info
  useEffect(() => {
    if (user) {
      if (user.name) setCustomerName((prev) => prev || user.name);
      if (user.email) setCustomerEmail((prev) => prev || user.email);
      if (user.phone) {
        const cleanP = user.phone.replace(/\D/g, '').slice(-10);
        setCustomerPhone((prev) => prev || cleanP);
      }
    }
  }, [user, flatHouse, streetArea]);

  // Resume a pending payment silently after a refresh or return from an external payment app.
  useEffect(() => {
    const pending = readPendingCheckoutPayment();
    if (!pending) return;

    // Check if order is older than 30 minutes (grace period expired)
    const ageMs = Date.now() - (pending.timestamp || 0);
    if (pending.timestamp && ageMs > 30 * 60 * 1000) {
      clearPendingCheckoutPayment();
      return;
    }

    setPendingPayment(pending);
    setIsRecoveringPayment(false);
    // Silent background check to auto-detect completed UPI payment without blocking UI
    setPaymentPollingActive(true);
    setPaymentPollRun((run) => run + 1);
  }, []);

  useEffect(() => {
    if (!pendingPayment || !paymentPollingActive) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pollCount = 0;
    const MAX_POLLS = 8;

    const pollStatus = async () => {
      pollCount += 1;
      try {
        const statusRes = await fetchApi<any>(`/payment/status/${pendingPayment.rzpOrderId}`);
        if (cancelled) return;

        if (statusRes.success && statusRes.data?.paymentStatus === 'Paid') {
          redirectToConfirmedOrder(statusRes.data, pendingPayment.orderId);
          return;
        }

        if (statusRes.success && statusRes.data?.paymentStatus === 'Failed') {
          clearPendingCheckoutPayment();
          setPendingPayment(null);
          setPaymentPollingActive(false);
          setIsRecoveringPayment(false);
          setPaymentMessage('The previous payment was marked failed. You may retry or place a new order.');
          return;
        }
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') console.error('Payment status check failed:', error);
      }

      if (cancelled) return;
      if (pollCount >= MAX_POLLS) {
        setPaymentPollingActive(false);
        setIsRecoveringPayment(false);
        return;
      }

      timeoutId = setTimeout(pollStatus, 1500);
    };

    void pollStatus();
    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [pendingPayment, paymentPollingActive, paymentPollRun, redirectToConfirmedOrder]);

  useEffect(() => {
    const resumePendingPayment = () => {
      if (document.visibilityState !== 'visible' || paymentPollingActive) return;
      const pending = readPendingCheckoutPayment();
      if (!pending) return;

      const ageMs = Date.now() - (pending.timestamp || 0);
      if (pending.timestamp && ageMs > 30 * 60 * 1000) {
        clearPendingCheckoutPayment();
        setPendingPayment(null);
        return;
      }

      setPendingPayment(pending);
      // Silent background check on return from external UPI app (GPay/PhonePe)
      setIsRecoveringPayment(false);
      setPaymentPollingActive(true);
      setPaymentPollRun((run) => run + 1);
    };

    window.addEventListener('focus', resumePendingPayment);
    document.addEventListener('visibilitychange', resumePendingPayment);
    return () => {
      window.removeEventListener('focus', resumePendingPayment);
      document.removeEventListener('visibilitychange', resumePendingPayment);
    };
  }, [paymentPollingActive]);

  const handleRetryExistingPayment = async () => {
    if (!pendingPayment) return;
    if (typeof window === 'undefined' || !window.Razorpay) {
      alert('Payment gateway is loading. Please try again in a moment.');
      return;
    }

    setIsSubmitting(true);
    setPaymentMessage('');

    try {
      // 1. Check if already confirmed on backend
      const statusRes = await fetchApi<any>(`/payment/status/${pendingPayment.rzpOrderId}`);
      if (statusRes.success && statusRes.data?.paymentStatus === 'Paid') {
        redirectToConfirmedOrder(statusRes.data, pendingPayment.orderId);
        return;
      }

      // 2. Call backend retry endpoint (preserves 30-min window & ACID state)
      const retryRes = await fetchApi<any>(`/orders/${pendingPayment.orderId}/retry-payment`, {
        method: 'POST',
      });

      if (!retryRes.success) {
        clearPendingCheckoutPayment();
        setPendingPayment(null);
        alert(retryRes.error || 'Payment retry window has expired (30 minutes). Please place a new order.');
        setIsSubmitting(false);
        return;
      }

      if (retryRes.alreadyPaid) {
        redirectToConfirmedOrder(retryRes.data || statusRes.data, pendingPayment.orderId);
        return;
      }

      const { razorpayOrderId, razorpayAmount, razorpayKeyId } = retryRes;
      const currentPending: PendingCheckoutPayment = {
        rzpOrderId: razorpayOrderId,
        orderId: pendingPayment.orderId,
        orderNumber: pendingPayment.orderNumber,
        timestamp: Date.now(),
      };
      persistPendingCheckoutPayment(currentPending);
      setPendingPayment(currentPending);

      paymentCapturedRef.current = false;
      const options = {
        key: razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
        amount: razorpayAmount,
        currency: 'INR',
        name: 'Sakthi Frozen Foods',
        description: `Payment for Order #${pendingPayment.orderNumber || ''}`,
        order_id: razorpayOrderId,
        handler: async function (response: any) {
          paymentCapturedRef.current = true;
          setIsVerifyingPayment(true);
          setPaymentMessage('');
          try {
            const verifyData = await fetchApi<any>('/payment/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: pendingPayment.orderId,
              }),
            });

            if (verifyData.success) {
              const confirmedOrder = verifyData.data;
              redirectToConfirmedOrder(confirmedOrder, pendingPayment.orderId);
              return;
            }
          } catch (err: any) {
            if (process.env.NODE_ENV !== 'production') console.error('Retry verify direct error:', err);
          }

          // Resilient check: Keep loading screen active, never expose checkout page after money captured!
          let pollAttempts = 0;
          const pollInterval = setInterval(async () => {
            pollAttempts += 1;
            try {
              const statusRes = await fetchApi<any>(`/payment/status/${pendingPayment.rzpOrderId}`);
              if (statusRes.success && statusRes.data?.paymentStatus === 'Paid') {
                clearInterval(pollInterval);
                redirectToConfirmedOrder(statusRes.data, pendingPayment.orderId);
                return;
              }
            } catch (e) {}

            if (pollAttempts >= 10) {
              clearInterval(pollInterval);
              paymentCapturedRef.current = false;
              setIsVerifyingPayment(false);
              setPaymentMessage('Payment was received by bank. Please check your Orders page.');
            }
          }, 1500);
        },
        modal: {
          ondismiss: function () {
            if (paymentCapturedRef.current) return;
            setIsSubmitting(false);
            setIsVerifyingPayment(false);
            setIsRecoveringPayment(false);
            setPaymentPollingActive(false);
            setPaymentMessage('Payment was cancelled or closed. Your order is saved and reserved for 30 minutes.');
          },
        },
        prefill: {
          name: customerName || user?.name || '',
          email: user?.email || customerEmail || `${customerPhone}@customer.com`,
          contact: customerPhone || user?.phone || '',
        },
        theme: {
          color: '#656B4F',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        setIsSubmitting(false);
        setIsVerifyingPayment(false);
        setIsRecoveringPayment(false);
        setPaymentPollingActive(false);
        const failureMessage = response?.error?.description || 'Payment attempt failed.';
        setPaymentMessage(`Payment failed: ${failureMessage}. Your order is reserved for 30 minutes.`);
      });
      rzp.open();
    } catch (err: any) {
      console.error('Retry payment error:', err);
      alert('Unable to launch payment. Please check your network or view your order in My Orders.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (isRedirectingToOrders) {
      return;
    }

    let pendingExists = false;
    try {
      pendingExists = !!localStorage.getItem('sakthi_pending_payment') || !!sessionStorage.getItem('active_checkout_rzp_order_id');
    } catch (e) {}

    if (!isCartLoading && !isRecoveringPayment && cart.length === 0 && !pendingExists && !pendingPayment && !isRedirectingToOrders) {
      router.push('/cart');
    }
  }, [cart, isCartLoading, isRecoveringPayment, isRedirectingToOrders, pendingPayment, router]);

  const selectedDestination = DELIVERY_ZONES.find((zone) => zone.id === destinationZoneId) || null;
  const city = selectedDestination
    ? selectedDestination.id === 'coimbatore'
      ? 'Coimbatore'
      : selectedDestination.name.split(' (')[0]
    : '';
  const availableDistricts = getDeliveryDistrictsForState(state);
  const availableDestinations = getDeliveryZonesForDistrict(state, district);

  // Pricing (mirrors backend order creation): items − coupon → delivery + 2.5% convenience fee
  const subtotal = totalPrice;
  const couponItems = useMemo(
    () => cart.map((item) => ({ productId: item.productId, price: item.price, quantity: item.quantity })),
    [cart]
  );
  const coupon = useCartCoupon(couponItems, !isCartLoading);
  const appliedCoupon = coupon.appliedCoupon;
  const discountAmount = coupon.discount;
  const payableSubtotal = Math.max(0, subtotal - discountAmount);
  const rawDeliveryCalc = useMemo(() => {
    return getDeliveryCalculation({
      subtotal: payableSubtotal,
      coordinates,
      cityOrDistrictText: city,
      state,
    });
  }, [payableSubtotal, coordinates, city, state]);


  // Auto-resolve coordinates from entered Coimbatore PIN code or locality if coordinates are null
  useEffect(() => {
    if (selectedDestination?.id === 'coimbatore' && !coordinates) {
      const cleanPin = pincode.replace(/\D/g, '').trim();
      if (cleanPin.length === 6 && cleanPin.startsWith('641')) {
        const match = COIMBATORE_MASTER_AREAS.find((a) => a.pincode === cleanPin);
        if (match) {
          setCoordinates({
            lat: match.lat,
            lng: match.lng,
            precision: 'area',
          });
          if (!streetArea.trim()) {
            setStreetArea(match.name);
          }
        }
      }
    }
  }, [pincode, selectedDestination?.id, coordinates, streetArea]);

  const deliveryCalc = rawDeliveryCalc;

  const deliveryFee = deliveryCalc.fee;
  const convenienceFee = round2(payableSubtotal * 0.025);
  const grandTotal = round2(payableSubtotal + deliveryFee + convenienceFee);


  // Field-level validation: Pay stays enabled; missing fields are highlighted, shaken and scrolled to.
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [isShaking, setIsShaking] = useState(false);

  const validateCheckout = (): Partial<Record<FieldKey, string>> => {
    const errors: Partial<Record<FieldKey, string>> = {};
    if (!customerName.trim()) errors.name = 'Enter your full name';
    if (!customerPhone.trim()) errors.phone = 'Enter your mobile number';
    else if (!/^\d{10}$/.test(customerPhone.trim())) errors.phone = 'Enter a valid 10-digit mobile number';
    if (!district) errors.district = 'Choose your district';
    if (!selectedDestination) errors.destination = 'Choose a delivery destination';
    else if (!deliveryCalc.isServiceable) {
      errors.delivery = selectedDestination.id === 'coimbatore'
        ? 'Search and select your street or PIN above so we can calculate delivery'
        : 'This destination is not serviceable yet. Choose another listed city';
    }
    if (!flatHouse.trim()) errors.flat = 'Enter your house / flat number';
    if (!streetArea.trim()) errors.street = 'Enter your street or area';
    if (!landmark.trim()) errors.landmark = 'Enter a nearby landmark';
    if (!pincode.trim()) errors.pincode = 'Enter your PIN code';
    else if (!/^\d{6}$/.test(pincode.trim())) errors.pincode = 'Enter a valid 6-digit PIN code';
    return errors;
  };

  const showValidationErrors = (errors: Partial<Record<FieldKey, string>>) => {
    setFieldErrors(errors);
    setIsShaking(false);
    requestAnimationFrame(() => setIsShaking(true));
    setTimeout(() => setIsShaking(false), 600);
    try {
      navigator.vibrate?.([70, 40, 70]);
    } catch {}
    const first = FIELD_ORDER.find((key) => errors[key]);
    const targetId = first === 'delivery' && selectedDestination?.id === 'coimbatore' ? 'address-search' : first ? FIELD_IDS[first] : '';
    const el = targetId ? document.getElementById(targetId) : null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.focus({ preventScroll: true });
      }, 400);
    }
  };

  // Once errors are shown, drop each one as soon as that field becomes valid.
  const errorCount = Object.keys(fieldErrors).length;
  useEffect(() => {
    if (errorCount === 0) return;
    const current = validateCheckout();
    setFieldErrors((prev) => {
      const next: Partial<Record<FieldKey, string>> = {};
      (Object.keys(prev) as FieldKey[]).forEach((key) => {
        if (current[key]) next[key] = current[key];
      });
      return Object.keys(next).length === Object.keys(prev).length &&
        (Object.keys(next) as FieldKey[]).every((k) => next[k] === prev[k])
        ? prev
        : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerName, customerPhone, district, destinationZoneId, deliveryCalc.isServiceable, flatHouse, streetArea, landmark, pincode, errorCount]);

  const errorCls = (key: FieldKey) =>
    fieldErrors[key]
      ? ` !border-red-500 !bg-red-50/70 focus:!ring-red-200${isShaking ? ' field-shake' : ''}`
      : '';

  // Address search / Live GPS fills the street, door no, coordinates, and PIN
  const handleLocationSelect = (loc: LocationData) => {
    setCoordinates({
      lat: loc.lat,
      lng: loc.lng,
      precision: loc.precision,
      accuracyMeters: loc.accuracyMeters,
    });
    
    // Auto-fill House/Door No if available from geocoder and not yet typed
    if (loc.houseNumber && !flatHouse.trim()) {
      setFlatHouse(loc.houseNumber);
    }

    // Auto-fill Street/Area
    const streetParts = [loc.road, loc.suburb].filter(Boolean);
    if (streetParts.length > 0) {
      setStreetArea(streetParts.join(', '));
    } else if (loc.displayName) {
      setStreetArea(loc.displayName.split(',').slice(0, 2).join(', ').trim());
    }

    // Keep the user's landmark separate from a searched locality.
    if (loc.landmark) setLandmark((current) => current || loc.landmark || '');

    // The selected delivery dropdown controls the destination and pricing zone.
    if (loc.pincode) {
      setPincode(loc.pincode.replace(/\D/g, '').slice(0, 6));
    }
  };

  const clearDestinationAddressDetails = () => {
    setPincode('');
    setCoordinates(null);
    setStreetArea('');
    setLandmark('');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (pendingPayment) {
      const ageMs = Date.now() - (pendingPayment.timestamp || 0);
      if (ageMs < 30 * 60 * 1000) {
        await handleRetryExistingPayment();
        return;
      } else {
        clearPendingCheckoutPayment();
        setPendingPayment(null);
      }
    }

    if (!user) {
      alert('Please sign in to complete your checkout.');
      router.push('/login?redirect=/checkout');
      return;
    }

    const validationErrors = validateCheckout();
    if (Object.keys(validationErrors).length > 0) {
      showValidationErrors(validationErrors);
      return;
    }
    setFieldErrors({});

    const fullShippingAddress = `${flatHouse.trim()}, ${streetArea.trim()}${
      landmark.trim() ? `, Landmark: ${landmark.trim()}` : ''
    }, ${city.trim()}, ${district.trim()}, ${state.trim()} - ${pincode.trim()}${
      coordinates ? ` [${coordinates.precision} pin: ${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}]` : ''
    }`;

    setIsSubmitting(true);
    try {
      // 1. Create order in DB and get Razorpay Order ID
      const orderData = await fetchApi('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: (user.email || customerEmail || `${customerPhone}@customer.com`).trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: fullShippingAddress,
          landmark: landmark.trim(),
          pincode: pincode.trim(),
          city: city.trim(),
          district: district.trim(),
          state: state.trim(),
          coordinates,
          items: cart,
          subtotal,
          deliveryFee,
          convenienceFee,
          totalAmount: grandTotal,
          couponCode: discountAmount > 0 && appliedCoupon ? appliedCoupon.code : undefined,
        }),
      });

      if (!orderData.success) {
        if (orderData.couponError) {
          coupon.invalidate(orderData.error || 'This coupon is no longer valid');
          alert(`${orderData.error || 'This coupon is no longer valid'}. The coupon was removed — please review your total and pay again.`);
          setIsSubmitting(false);
          return;
        }
        const errorMsg = orderData.error || 'Unable to connect to payment server. Please verify your internet or try again.';
        setPaymentMessage(errorMsg);
        alert('Failed to initialize payment: ' + errorMsg);
        setIsSubmitting(false);
        return;
      }

      // 2. Persist the existing order and begin silent status checks as checkout opens.
      const pendingInfo: PendingCheckoutPayment = {
        rzpOrderId: orderData.razorpayOrderId,
        orderId: orderData.data.id || orderData.data._id,
        orderNumber: orderData.data.orderNumber,
        timestamp: Date.now(),
      };
      startPaymentRecovery(pendingInfo, undefined, false);

      // 3. Initialize Razorpay popup
      paymentCapturedRef.current = false;
      const options = {
        key: orderData.razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
        amount: orderData.razorpayAmount,
        currency: 'INR',
        name: 'Sakthi Frozen Foods',
        description: 'Secure Online Payment',
        order_id: orderData.razorpayOrderId,
        handler: async function (response: any) {
          // 4. Payment captured by Razorpay — stay on confirming screen until success page opens
          paymentCapturedRef.current = true;
          setIsVerifyingPayment(true);
          setPaymentMessage('');

          try {
            const verifyData = await fetchApi<any>('/payment/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: orderData.data.id,
              }),
            });

            if (verifyData.success) {
              const confirmedOrder = verifyData.data || orderData.data;
              redirectToConfirmedOrder(confirmedOrder, pendingInfo.orderId);
              return;
            }
          } catch (err) {
            if (process.env.NODE_ENV !== 'production') console.error('Payment verification direct error:', err);
          }

          // Resilient check: Keep loading screen active, never expose checkout page after money captured!
          let pollAttempts = 0;
          const pollInterval = setInterval(async () => {
            pollAttempts += 1;
            try {
              const statusRes = await fetchApi<any>(`/payment/status/${pendingInfo.rzpOrderId}`);
              if (statusRes.success && statusRes.data?.paymentStatus === 'Paid') {
                clearInterval(pollInterval);
                redirectToConfirmedOrder(statusRes.data, pendingInfo.orderId);
                return;
              }
            } catch (e) {}

            if (pollAttempts >= 10) {
              clearInterval(pollInterval);
              paymentCapturedRef.current = false;
              setIsVerifyingPayment(false);
              setPaymentMessage('Your payment was received by bank. Please check your Orders page for confirmation.');
            }
          }, 1500);
        },
        modal: {
          ondismiss: function () {
            if (paymentCapturedRef.current) {
              // Payment was already captured! Do not show checkout or interrupt verification screen!
              return;
            }
            setIsSubmitting(false);
            setIsVerifyingPayment(false);
            setIsRecoveringPayment(false);
            setPaymentPollingActive(false);
            setPaymentMessage('Payment was cancelled or closed. Your order is saved and reserved for 30 minutes.');
          },
        },
        prefill: {
          name: customerName || user.name,
          email: user.email || customerEmail || `${customerPhone}@customer.com`,
          contact: customerPhone || user.phone,
        },
        theme: {
          color: '#656B4F',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        setIsSubmitting(false);
        setIsVerifyingPayment(false);
        setIsRecoveringPayment(false);
        setPaymentPollingActive(false);
        const failureMessage = response?.error?.description || 'Razorpay reported that this payment attempt failed.';
        setPaymentMessage(`Payment failed: ${failureMessage}. Your order is reserved for 30 minutes.`);
      });
      rzp.open();
    } catch (err: any) {
      console.error(err);
      alert('Order placement failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCartLoading || isSubmitting || isVerifyingPayment || isRecoveringPayment || isRedirectingToOrders) {
    return (
      <DeliveryLoadingScreen
        message={
          isRedirectingToOrders
            ? 'Payment verified! Opening your order confirmation...'
            : isRecoveringPayment
            ? paymentMessage || 'Checking payment status with bank... Please do not refresh'
            : isVerifyingPayment
            ? 'Payment received! Confirming your order securely...'
            : isSubmitting
            ? 'Preparing secure checkout'
            : 'Loading your checkout'
        }
      />
    );
  }

  // Auth Loading Skeleton
  if (authLoading) {
    return <DeliveryLoadingScreen message="Preparing secure checkout" />;
  }

  // Auth Guard: If not logged in, show dedicated auth prompt
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F3FBEE] text-[#1E201D] flex flex-col font-sans">
        <Navbar />
        <main className="mx-auto w-full max-w-[540px] px-4 py-12 sm:py-20 flex-1 flex flex-col items-center justify-center">
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#4F534C]/15 shadow-xl w-full text-center space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-[#EAF0E5] text-[#656B4F] flex items-center justify-center mx-auto shadow-sm border border-[#656B4F]/20">
              <Lock className="w-10 h-10" />
            </div>

            <div>
              <span className="inline-block text-xs font-black uppercase tracking-widest text-[#656B4F] bg-[#EAF0E5] px-3 py-1 rounded-full mb-3">
                Secure Order Access
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#1A1E16] font-poppins">Sign In to Continue</h2>
              <p className="text-xs sm:text-sm text-[#52594B] font-semibold mt-2.5 leading-relaxed">
                Please sign in or create an account before paying. This ensures your Razorpay transaction and delivery status are permanently saved in your dashboard.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <Link
                href="/login?redirect=/checkout"
                className="w-full py-4 bg-[#656B4F] text-white font-black rounded-2xl hover:bg-[#656B4F] transition-all shadow-md text-base flex items-center justify-center gap-2 group"
              >
                <span>Sign In & Proceed</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/register?redirect=/checkout"
                className="w-full py-3.5 bg-[#EAF0E5] text-[#656B4F] font-black rounded-2xl hover:bg-[#dfe7d9] transition-all border border-[#656B4F]/20 text-sm flex items-center justify-center gap-2"
              >
                Create New Account
              </Link>
            </div>

            <div className="pt-4 border-t border-[#4F534C]/15">
              <button
                onClick={() => router.push('/cart')}
                className="text-xs font-bold text-[#61665D] hover:text-[#1A1E16] transition-colors"
              >
                &larr; Return to Cart
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const itemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const ITEM_PREVIEW_COUNT = 3;
  const visibleItems = showAllItems ? cart : cart.slice(0, ITEM_PREVIEW_COUNT);
  const hiddenItemCount = cart.length - ITEM_PREVIEW_COUNT;

  const itemList = (
    <div>
      <ul className="divide-y divide-[#4F534C]/10">
        {visibleItems.map((item) => (
          <li key={`${item.productId}-${item.weight}`} className="flex items-center gap-3 py-2.5 first:pt-0">
            <div className="relative shrink-0">
              <div className="h-12 w-12 overflow-hidden rounded-xl border border-[#4F534C]/10 bg-[#EAF0E5]">
                {item.image ? <OptimizedImage src={item.image} alt={item.name} width={96} className="h-full w-full object-cover" /> : <Package className="m-3.5 h-5 w-5 text-[#656B4F]" />}
              </div>
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#50563D] px-1 text-[10px] font-black text-white ring-2 ring-white">{item.quantity}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm font-extrabold text-[#1A1E16]">{item.name}</p>
              <p className="text-xs font-semibold text-[#5A6355]">{item.weight} · ₹{formatINR(item.price)} each</p>
            </div>
            <span className="shrink-0 text-sm font-black text-[#1A1E16]">₹{formatINR(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      {hiddenItemCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAllItems((v) => !v)}
          className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#4F534C]/15 py-2 text-xs font-black text-[#50563D] transition-colors hover:bg-[#EAF0E5]"
          aria-expanded={showAllItems}
        >
          {showAllItems ? 'Show fewer items' : `Show ${hiddenItemCount} more item${hiddenItemCount === 1 ? '' : 's'}`}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAllItems ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  );
  const inputCls =
    'w-full rounded-xl border border-[#4F534C]/25 bg-[#F6F9F3] px-3.5 py-3 text-base font-semibold text-[#1A1E16] placeholder:font-medium placeholder:text-[#8A9285] transition-colors focus:border-[#656B4F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#656B4F]/30 sm:text-sm';
  const readOnlyCls =
    'w-full truncate rounded-xl border border-[#4F534C]/15 bg-stone-50 px-3.5 py-3 text-base font-semibold text-[#52594B] sm:text-sm';
  const selectCls =
    'w-full rounded-xl border border-[#4F534C]/25 bg-white px-3.5 py-3 text-base font-semibold text-[#1A1E16] outline-none transition-colors focus:border-[#656B4F] focus:ring-2 focus:ring-[#656B4F]/30 disabled:bg-stone-50 disabled:text-[#8A9285] sm:text-sm';
  const labelCls = 'mb-1.5 block text-xs font-bold text-[#1A1E16]';
  const cardCls = 'rounded-2xl border border-[#4F534C]/15 bg-white p-4 shadow-sm sm:p-6';
  const deliveryLabel = !deliveryCalc.isServiceable
    ? selectedDestination?.id === 'coimbatore' ? 'Search address' : 'Select city'
    : deliveryFee === 0 ? 'FREE' : `₹${formatINR(deliveryFee)}`;

  const priceRows = (
    <div className="space-y-2.5 text-sm font-semibold text-[#3E4536]">
      <div className="flex justify-between gap-3">
        <span>Items subtotal</span>
        <span className="font-black text-[#1A1E16]">₹{formatINR(subtotal)}</span>
      </div>
      {discountAmount > 0 && appliedCoupon && (
        <div className="flex justify-between gap-3 text-[#B4541B]">
          <span className="flex min-w-0 items-center gap-1.5">
            <TicketPercent className="h-4 w-4 shrink-0" />
            <span className="truncate">Coupon ({appliedCoupon.code})</span>
          </span>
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
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span>Delivery</span>
          <span className="block truncate text-[11px] font-medium text-[#5A6355]">
            {!deliveryCalc.isServiceable ? 'Choose destination' : deliveryCalc.mode === 'BIKE' ? 'Local bike (Coimbatore)' : deliveryCalc.mode === 'BUS' ? `Bus parcel (${deliveryCalc.zoneName})` : `Travels parcel (${deliveryCalc.zoneName})`}
          </span>
        </div>
        <span className={`shrink-0 font-black ${!deliveryCalc.isServiceable ? 'text-xs text-amber-700' : deliveryFee === 0 ? 'text-emerald-700' : 'text-[#1A1E16]'}`}>
          {deliveryLabel}
        </span>
      </div>
    </div>
  );

  const couponBox = <CouponPicker coupon={coupon} />;

  return (
    <div className="flex min-h-screen flex-col bg-[#F3FBEE] font-sans text-[#1E201D]">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-8 pt-4 sm:px-5 sm:pt-6 lg:px-8 lg:pb-12">
        {/* Page header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => router.push('/cart')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#4F534C]/15 bg-white text-[#3D4533] transition-colors hover:bg-[#EAF0E5]"
              aria-label="Back to cart"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 font-poppins text-xl font-black text-[#1A1E16] sm:text-2xl">
                <Lock className="h-5 w-5 text-[#656B4F]" />
                Secure Checkout
              </h1>
              <p className="text-xs font-semibold text-[#5A6355]">{itemCount} item{itemCount === 1 ? '' : 's'} · Pre-paid cold-chain delivery</p>
            </div>
          </div>
          {user && (
            <div className="hidden items-center gap-2 rounded-xl border border-[#656B4F]/20 bg-white px-3 py-2 text-xs font-bold text-[#50563D] md:flex">
              <UserCheck className="h-4 w-4" />
              <span className="max-w-[240px] truncate">{user.name}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-6">
          <form id="checkout-form" noValidate onSubmit={handleSubmitOrder} className="min-w-0 space-y-4 sm:space-y-5">
            {pendingPayment ? (
              <div role="alert" className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500"></span>
                    <h4 className="text-sm font-black text-amber-950 sm:text-base">
                      Order #{pendingPayment.orderNumber || 'Saved'} is Awaiting Payment
                    </h4>
                  </div>
                  <span className="w-fit rounded-full bg-amber-200/80 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-amber-900">
                    Reserved for 30 minutes
                  </span>
                </div>

                <p className="text-xs font-medium leading-relaxed text-amber-900">
                  {paymentMessage || 'Your payment was closed or interrupted. Your order is safely held for 30 minutes. You can retry paying now or view it in Orders.'}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRetryExistingPayment}
                    disabled={isSubmitting || isVerifyingPayment}
                    className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#656B4F] px-4 py-2.5 text-xs font-black text-white transition-all hover:bg-[#50563D] active:scale-95 disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>Retry Payment Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/orders')}
                    className="cursor-pointer rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-bold text-stone-700 transition-all hover:bg-stone-50"
                  >
                    View in Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearPendingCheckoutPayment();
                      setPendingPayment(null);
                      setPaymentMessage('');
                    }}
                    className="ml-auto cursor-pointer text-xs font-semibold text-amber-800 underline underline-offset-2 hover:text-amber-950"
                  >
                    Start New Order Instead
                  </button>
                </div>
              </div>
            ) : paymentMessage ? (
              <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold leading-relaxed text-amber-950">
                {paymentMessage}{' '}
                <button type="button" onClick={() => router.push('/orders')} className="underline underline-offset-2">Check order status</button>
              </div>
            ) : null}

            {/* Compact order summary for phones & tablets */}
            <div className="overflow-hidden rounded-2xl border border-[#4F534C]/15 bg-white shadow-sm lg:hidden">
              <button
                type="button"
                onClick={() => setMobileSummaryOpen(!mobileSummaryOpen)}
                className="flex w-full items-center justify-between gap-3 p-4 text-left"
                aria-expanded={mobileSummaryOpen}
              >
                <span className="flex items-center gap-2 text-sm font-black text-[#1A1E16]">
                  <ShoppingBag className="h-4 w-4 text-[#656B4F]" />
                  {mobileSummaryOpen ? 'Hide order items' : `Show order items (${itemCount})`}
                  <ChevronDown className={`h-4 w-4 text-[#656B4F] transition-transform duration-200 ${mobileSummaryOpen ? 'rotate-180' : ''}`} />
                </span>
                <span className="text-base font-black text-[#50563D]">₹{formatINR(grandTotal)}</span>
              </button>
              {mobileSummaryOpen && (
                <div className="border-t border-[#4F534C]/10 p-4">{itemList}</div>
              )}
            </div>

            {/* 1. Contact */}
            <section className={cardCls}>
              <SectionHeader step={1} title="Contact details" hint={user ? 'Verified customer' : undefined} />
              {user && (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-[#EAF0E5] px-3 py-2.5 text-xs">
                  <UserCheck className="h-4 w-4 shrink-0 text-[#656B4F]" />
                  <p className="min-w-0 truncate">
                    <span className="font-semibold text-[#3E4536]">Signed in as </span>
                    <strong className="font-black text-[#1A1E16]">{user.name}</strong>
                    {(user.email || user.phone) && <span className="font-semibold text-[#656B4F]"> · {user.email || user.phone}</span>}
                  </p>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-name" className={labelCls}>Full name *</label>
                  <input id="checkout-name" type="text" required autoComplete="name" placeholder="Enter your full name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} aria-invalid={!!fieldErrors.name} className={`${inputCls}${errorCls('name')}`} />
                  <FieldError message={fieldErrors.name} />
                </div>
                <div>
                  <label htmlFor="checkout-phone" className={labelCls}>Mobile number *</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#656B4F]">+91</span>
                    <input
                      id="checkout-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      maxLength={10}
                      placeholder="10-digit mobile number"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
                      aria-invalid={!!fieldErrors.phone}
                      className={`${inputCls} pl-12${errorCls('phone')}`}
                    />
                  </div>
                  <FieldError message={fieldErrors.phone} />
                </div>
                <div>
                  <label htmlFor="checkout-email" className={labelCls}>Email address</label>
                  <input id="checkout-email" type="email" autoComplete="email" placeholder="you@example.com" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className={inputCls} />
                </div>
              </div>
            </section>

            {/* 2. Destination */}
            <section className={cardCls}>
              <SectionHeader step={2} title="Where should we deliver?" hint="Rates matched automatically" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="delivery-state" className={labelCls}>State *</label>
                  <select
                    id="delivery-state"
                    value={state}
                    onChange={(event) => {
                      setState(event.target.value);
                      setDistrict('');
                      setDestinationZoneId('');
                      setDestinationQuery('');
                      clearDestinationAddressDetails();
                    }}
                    className={selectCls}
                  >
                    {DELIVERY_STATES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="delivery-district" className={labelCls}>District *</label>
                  <select
                    id="delivery-district"
                    value={district}
                    disabled={availableDistricts.length === 0}
                    onChange={(event) => {
                      setDistrict(event.target.value);
                      setDestinationZoneId('');
                      setDestinationQuery('');
                      clearDestinationAddressDetails();
                    }}
                    aria-invalid={!!fieldErrors.district}
                    className={`${selectCls}${errorCls('district')}`}
                  >
                    <option value="">Choose district</option>
                    {availableDistricts.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <FieldError message={fieldErrors.district} />
                </div>
                <div>
                  <label htmlFor="delivery-destination" className={labelCls}>Destination city *</label>
                  <select
                    id="delivery-destination"
                    value={destinationZoneId}
                    disabled={availableDestinations.length === 0}
                    onChange={(event) => {
                      const zone = availableDestinations.find((item) => item.id === event.target.value);
                      setDestinationZoneId(zone?.id || '');
                      setDestinationQuery(zone?.id === 'coimbatore' ? 'Coimbatore' : zone?.name || '');
                      clearDestinationAddressDetails();
                    }}
                    aria-invalid={!!fieldErrors.destination}
                    className={`${selectCls}${errorCls('destination')}`}
                  >
                    <option value="">Choose destination</option>
                    {availableDestinations.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.id === 'coimbatore' ? 'Coimbatore (local)' : zone.name} — {zone.id === 'coimbatore' ? 'Bike delivery' : zone.mode + ' parcel'}
                      </option>
                    ))}
                  </select>
                  <FieldError message={fieldErrors.destination} />
                </div>
              </div>

              {state === 'Andhra Pradesh' && (
                <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">Delivery to Andhra Pradesh is coming soon. Charges will appear once a route is added.</p>
              )}

              {/* Matched delivery rate */}
              <div
                id="checkout-delivery-rate"
                className={`mt-4 flex items-start gap-3 rounded-xl border p-3 sm:p-3.5 ${
                  fieldErrors.delivery ? `border-red-500 bg-red-50/70${isShaking ? ' field-shake' : ''}` : 'border-[#656B4F]/20 bg-[#F4F8F0]'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#656B4F] shadow-xs">
                  <Truck className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-black leading-snug text-[#1A1E16]">{deliveryCalc.details}</p>
                    <span className="shrink-0">
                      {!deliveryCalc.isServiceable ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">{selectedDestination?.id === 'coimbatore' ? 'SEARCH ADDRESS' : 'SELECT CITY'}</span>
                      ) : deliveryCalc.isFree ? (
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-black text-emerald-700">FREE</span>
                      ) : (
                        <span className="text-sm font-black text-[#50563D]">₹{formatINR(deliveryCalc.fee)}</span>
                      )}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#52594B]">
                    {!deliveryCalc.isServiceable ? (
                      selectedDestination?.id === 'coimbatore'
                        ? 'Search a street or PIN below to calculate the distance from the shop.'
                        : 'Choose a listed delivery city to see its charge.'
                    ) : deliveryCalc.isFree ? (
                      <span className="flex items-center gap-1 font-extrabold text-[#50563D]">
                        <Sparkles className="inline h-3.5 w-3.5 shrink-0 text-[#656B4F]" />
                        FREE delivery applied for orders over ₹2999!
                      </span>
                    ) : deliveryCalc.mode === 'BIKE' ? (
                      'Coimbatore rate: ₹10 per km from Sakthi Frozen store (min ₹40, max ₹250)'
                    ) : (
                      `Dispatched via reliable ${deliveryCalc.mode === 'BUS' ? 'bus' : 'travels'} parcel service to the destination office`
                    )}
                  </p>
                </div>
              </div>
              <FieldError message={fieldErrors.delivery} />
            </section>

            {/* 3. Address */}
            <section className={cardCls}>
              <SectionHeader step={3} title="Delivery address" hint={selectedDestination ? undefined : 'Choose a destination first'} />

              {selectedDestination?.id === 'coimbatore' && (
                <div className="mb-4">
                  <AddressSearch
                    onLocationSelect={handleLocationSelect}
                    onLocationSearchChange={() => setCoordinates(null)}
                    errorMessage={fieldErrors.delivery}
                    shake={isShaking}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                <div>
                  <label htmlFor="checkout-flat" className={labelCls}>Flat / House no. / Building *</label>
                  <input id="checkout-flat" type="text" required autoComplete="address-line1" placeholder="House / flat / building name" value={flatHouse} onChange={(e) => setFlatHouse(e.target.value)} aria-invalid={!!fieldErrors.flat} className={`${inputCls}${errorCls('flat')}`} />
                  <FieldError message={fieldErrors.flat} />
                </div>
                <div>
                  <label htmlFor="checkout-street" className={labelCls}>Street / Area / Locality *</label>
                  <input id="checkout-street" type="text" required autoComplete="address-line2" placeholder="Street, area or locality" value={streetArea} onChange={(e) => setStreetArea(e.target.value)} aria-invalid={!!fieldErrors.street} className={`${inputCls}${errorCls('street')}`} />
                  <FieldError message={fieldErrors.street} />
                </div>
                <div>
                  <label htmlFor="checkout-landmark" className={labelCls}>Landmark *</label>
                  <input id="checkout-landmark" type="text" required placeholder="Near hospital / school / temple" value={landmark} onChange={(e) => setLandmark(e.target.value)} aria-invalid={!!fieldErrors.landmark} className={`${inputCls}${errorCls('landmark')}`} />
                  <FieldError message={fieldErrors.landmark} />
                </div>
                <div>
                  <label htmlFor="checkout-pin" className={labelCls}>PIN code *</label>
                  <input
                    id="checkout-pin"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    required
                    maxLength={6}
                    placeholder="6-digit PIN code"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    aria-invalid={!!fieldErrors.pincode}
                    className={`${inputCls} font-mono tracking-wider${errorCls('pincode')}`}
                  />
                  <FieldError message={fieldErrors.pincode} />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-4">
                <div className="min-w-0">
                  <label className={labelCls}>City</label>
                  <input readOnly tabIndex={-1} value={city} placeholder="—" className={readOnlyCls} />
                </div>
                <div className="min-w-0">
                  <label className={labelCls}>District</label>
                  <input readOnly tabIndex={-1} value={district} placeholder="—" className={readOnlyCls} />
                </div>
                <div className="min-w-0">
                  <label className={labelCls}>State</label>
                  <input readOnly tabIndex={-1} value={state} className={readOnlyCls} />
                </div>
              </div>

              {(flatHouse || streetArea || city) && (
                <div className="mt-4 rounded-xl border border-[#656B4F]/15 bg-[#F4F7F0] p-3 text-xs">
                  <span className="mb-1 flex items-center gap-1.5 font-bold text-[#656B4F]">
                    <Package className="h-3.5 w-3.5 shrink-0" />
                    Delivery slip preview
                  </span>
                  <p className="font-semibold leading-relaxed text-[#1A1E16]">
                    {[flatHouse, streetArea, landmark ? `(Landmark: ${landmark})` : '', city, district, state, pincode].filter(Boolean).join(', ')}
                  </p>
                </div>
              )}
            </section>

            {/* 4. Payment */}
            <section className={cardCls}>
              <SectionHeader step={4} title="Payment method" />
              <div className="flex items-start gap-3 rounded-xl border-2 border-[#656B4F] bg-[#F4F8F0] p-4">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#656B4F]" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-[#1A1E16]">Secure online payment (Razorpay)</h3>
                    <span className="rounded border border-[#656B4F]/20 bg-white px-2 py-0.5 text-[10px] font-black text-[#50563D]">Pre-paid only</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#3E4536]">
                    UPI (Google Pay, PhonePe, Paytm, BHIM), debit / credit cards or netbanking.
                  </p>
                  <p className="mt-1.5 text-[11px] font-bold text-[#656B4F]">
                    ❄️ Pre-paid payment is required for cold-chain preservation. Cash on Delivery is not accepted.
                  </p>
                </div>
              </div>
            </section>
          </form>

          {/* Order summary */}
          <aside className="w-full min-w-0 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[#4F534C]/15 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-black text-[#1A1E16] sm:text-lg">Order summary</h2>
                <span className="rounded-md bg-[#EAF0E5] px-2 py-0.5 text-[11px] font-black text-[#50563D]">
                  {itemCount} item{itemCount === 1 ? '' : 's'}
                </span>
              </div>

              <div className="hidden lg:block">{itemList}</div>

              <div className="border-[#4F534C]/10 lg:mt-4 lg:border-t lg:pt-4">
                <p className="mb-2 text-xs font-black uppercase tracking-wider text-[#5A6355]">Apply coupon</p>
                {couponBox}
              </div>

              <div className="mt-4 border-t border-[#4F534C]/10 pt-4">{priceRows}</div>

              <div className="mt-4 flex items-end justify-between border-t border-[#4F534C]/15 pt-4">
                <div>
                  <span className="block text-sm font-extrabold text-[#1A1E16]">Total to pay</span>
                  <span className="text-[11px] font-semibold text-[#5A6355]">Incl. all taxes & fees</span>
                </div>
                <div className="text-right">
                  <span className="block text-2xl font-black text-[#50563D]">₹{formatINR(grandTotal)}</span>
                  {discountAmount > 0 && <span className="text-[11px] font-black text-[#B4541B]">You saved ₹{formatINR(discountAmount)}</span>}
                </div>
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="mt-4 hidden w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#656B4F] px-6 py-4 text-base font-black text-white shadow-md transition-all hover:bg-[#50563D] hover:shadow-lg active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 lg:flex"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                    <span>Initializing Payment...</span>
                  </>
                ) : (
                  <span>{pendingPayment ? 'Retry & Pay' : 'Proceed & Pay'} ₹{formatINR(grandTotal)}</span>
                )}
              </button>
              {errorCount > 0 && (
                <p role="alert" className="mt-2 hidden items-center justify-center gap-1 text-center text-xs font-bold text-red-600 lg:flex">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Please complete {errorCount} highlighted field{errorCount === 1 ? '' : 's'}
                </p>
              )}

              <div className="mt-4 space-y-1.5 border-t border-[#4F534C]/10 pt-3 text-[11px] font-medium text-[#4F5547]">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#656B4F]" />
                  <span>100% encrypted & secure payment</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#656B4F]" />
                  <span>-18°C cold chain packaging assured</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />

      {/* Sticky pay bar for phones & tablets (bottom nav is hidden on checkout) */}
      <div className="h-24 lg:hidden" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#4F534C]/15 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_24px_rgba(0,0,0,0.08)] backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <div className="min-w-0 shrink-0">
            <span className="block text-[11px] font-bold text-[#5A6355]">Total to pay</span>
            <span className="block text-xl font-black leading-tight text-[#1A1E16]">₹{formatINR(grandTotal)}</span>
            {discountAmount > 0 && <span className="block text-[10px] font-black text-[#B4541B]">Saved ₹{formatINR(discountAmount)}</span>}
          </div>
          <button
            type="submit"
            form="checkout-form"
            disabled={isSubmitting}
            className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#656B4F] px-4 text-sm font-black text-white shadow-md transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Initializing...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                <span>{pendingPayment ? 'Retry & Pay' : 'Pay Securely'}</span>
              </>
            )}
          </button>
        </div>
        {errorCount > 0 && (
          <p role="alert" className="mx-auto mt-1.5 flex max-w-2xl items-center justify-center gap-1 text-xs font-bold text-red-600">
            <AlertCircle className="h-3.5 w-3.5" />
            Please complete {errorCount} highlighted field{errorCount === 1 ? '' : 's'}
          </p>
        )}
      </div>
    </div>
  );
}
