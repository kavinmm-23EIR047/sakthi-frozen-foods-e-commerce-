const express = require('express');
const mongoose = require('mongoose');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const RewardSettings = require('../models/RewardSettings');
const { protect, optionalProtect, admin } = require('../middleware/authMiddleware');
const { isCouponLive, computeCouponDiscount, publicCoupon } = require('../utils/coupons');
const { getRewardSettings, personalCouponError, processPendingRewards } = require('../services/rewardService');

const router = express.Router();
const generalCouponFilter = { $nor: [
  { kind: 'first-order-reward' },
  { owner: { $exists: true } },
  { 'ownerIds.0': { $exists: true } },
  { sourceOrder: { $exists: true } },
  { code: /^NEXT-/i },
] };

function adminCoupon(coupon) {
  return {
    ...publicCoupon(coupon),
    productIds: (coupon.productIds || []).map(String),
    ownerIds: (coupon.ownerIds || []).map(String),
    isActive: Boolean(coupon.isActive),
    isPublic: coupon.isPublic !== false,
    startsAt: coupon.startsAt || null,
    createdAt: coupon.createdAt,
    updatedAt: coupon.updatedAt,
  };
}

function parseCouponBody(body = {}) {
  const code = String(body.code || '').trim().toUpperCase().replace(/\s+/g, '');
  const discountType = body.discountType === 'flat' ? 'flat' : 'percentage';
  const discountValue = Number(body.discountValue);
  const appliesTo = body.appliesTo === 'selected' ? 'selected' : 'all';
  const ownerIds = Array.isArray(body.ownerIds)
    ? [...new Set(body.ownerIds.map(String).filter((id) => mongoose.isValidObjectId(id)))]
    : [];
  const productIds = Array.isArray(body.productIds)
    ? [...new Set(body.productIds.map(String).filter((id) => mongoose.isValidObjectId(id)))]
    : [];

  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: 'Code must be 3-30 letters, numbers, - or _' };
  if (/^NEXT-/i.test(code)) return { error: 'The NEXT- prefix is reserved for personal reward coupons' };
  if (!Number.isFinite(discountValue) || discountValue <= 0) return { error: 'Discount value must be greater than 0' };
  if (discountType === 'percentage' && discountValue > 90) return { error: 'Percentage discount cannot exceed 90%' };
  if (appliesTo === 'selected' && productIds.length === 0) return { error: 'Select at least one product for this coupon' };

  const toDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const startsAt = toDate(body.startsAt);
  const expiresAt = toDate(body.expiresAt);
  if (startsAt && expiresAt && expiresAt <= startsAt) return { error: 'Expiry must be after the start date' };

  return {
    data: {
      code,
      description: String(body.description || '').trim().slice(0, 200),
      discountType,
      discountValue: discountType === 'flat' ? Math.round(discountValue) : Math.round(discountValue * 100) / 100,
      appliesTo,
      productIds: appliesTo === 'selected' ? productIds : [],
      minOrderAmount: Math.max(0, Math.round(Number(body.minOrderAmount) || 0)),
      maxDiscount: discountType === 'percentage' ? Math.max(0, Math.round(Number(body.maxDiscount) || 0)) : 0,
      isActive: body.isActive !== false,
      isPublic: body.isPublic !== false,
      ownerIds,
      startsAt,
      expiresAt,
    },
  };
}

// Public: live coupons that may be advertised on product cards.
router.get('/active', optionalProtect, async (req, res, next) => {
  try {
    const accountFilter = req.user
      ? { $or: [{ ownerIds: { $exists: false } }, { ownerIds: { $size: 0 } }, { ownerIds: req.user._id }] }
      : { $or: [{ ownerIds: { $exists: false } }, { ownerIds: { $size: 0 } }] };
    const coupons = await Coupon.find({
      isActive: true,
      isPublic: { $ne: false },
      kind: 'general',
      ...accountFilter,
    }).lean();
    const now = new Date();
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ success: true, data: coupons.filter((c) => isCouponLive(c, now)).map(publicCoupon) });
  } catch (error) {
    next(error);
  }
});

// Public: preview a coupon against cart items. The order route recalculates with server prices.
router.post('/validate', optionalProtect, async (req, res, next) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
    if (!code) return res.status(400).json({ success: false, error: 'Enter a coupon code' });
    if (items.length === 0) return res.status(400).json({ success: false, error: 'Your cart is empty' });

    const cleanItems = items.map((item) => ({
      productId: String(item.productId || ''),
      price: Math.max(0, Number(item.price) || 0),
      quantity: Math.max(0, Math.floor(Number(item.quantity) || 0)),
    }));
    const coupon = await Coupon.findOne({ code }).lean();
    const personalError = await personalCouponError(coupon, req.user?._id);
    if (personalError) return res.status(400).json({ success: false, error: personalError });
    const result = computeCouponDiscount(coupon, cleanItems);
    if (!result.valid) return res.status(400).json({ success: false, error: result.error });

    res.json({ success: true, data: { coupon: publicCoupon(coupon), discount: result.discount, eligibleSubtotal: result.eligibleSubtotal } });
  } catch (error) {
    next(error);
  }
});

// The account keeps the reward and its read state even after redemption or expiry.
router.get('/mine', protect, async (req, res, next) => {
  try {
    await processPendingRewards(req.user._id);
    const orderIds = await Order.find({ user: req.user._id }).distinct('_id');
    let coupon = await Coupon.findOne({ $or: [
      { owner: req.user._id, $or: [{ kind: 'first-order-reward' }, { code: /^NEXT-/i }] },
      { sourceOrder: { $in: orderIds }, code: /^NEXT-/i },
    ] }).lean();
    if (!coupon) return res.json({ success: true, data: null });
    await personalCouponError(coupon, req.user._id);
    coupon = await Coupon.findById(coupon._id).lean();
    if (coupon.reservedOrder) {
      await personalCouponError(coupon, req.user._id);
      coupon = await Coupon.findById(coupon._id).lean();
    }
    const status = coupon.redeemedOrder ? 'used' : coupon.reservedOrder ? 'pending' : isCouponLive(coupon) ? 'available' : 'expired';
    res.set('Cache-Control', 'private, no-store');
    res.json({ success: true, data: { ...publicCoupon(coupon), status, sourceOrderId: String(coupon.sourceOrder), readAt: coupon.notificationReadAt || null, createdAt: coupon.createdAt } });
  } catch (error) {
    next(error);
  }
});

router.post('/mine/read', protect, async (req, res, next) => {
  try {
    const orderIds = await Order.find({ user: req.user._id }).distinct('_id');
    await Coupon.updateOne({ $or: [
      { owner: req.user._id, $or: [{ kind: 'first-order-reward' }, { code: /^NEXT-/i }] },
      { sourceOrder: { $in: orderIds }, code: /^NEXT-/i },
    ], notificationReadAt: null }, {
      $set: { notificationReadAt: new Date() },
    });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.get('/reward-settings/public', async (req, res, next) => {
  try {
    const settings = await getRewardSettings();
    res.set('Cache-Control', 'public, max-age=60');
    res.json({
      success: true,
      data: {
        enabled: settings.enabled,
        discountType: settings.discountType,
        discountValue: settings.discountValue,
        maxDiscount: settings.maxDiscount,
        firstOrderMinAmount: settings.firstOrderMinAmount,
        minOrderAmount: settings.minOrderAmount,
        validityDays: settings.validityDays,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/reward-settings', protect, admin, async (req, res, next) => {
  try {
    res.json({ success: true, data: await getRewardSettings() });
  } catch (error) {
    next(error);
  }
});

router.put('/reward-settings', protect, admin, async (req, res, next) => {
  try {
    const { enabled, discountType } = req.body || {};
    const discountValue = Number(req.body?.discountValue);
    const maxDiscount = Number(req.body?.maxDiscount);
    const firstOrderMinAmount = Number(req.body?.firstOrderMinAmount);
    const minOrderAmount = Number(req.body?.minOrderAmount);
    const validityDays = Number(req.body?.validityDays);
    if (req.body && req.body.firstOrderMinAmount === undefined) {
      return res.status(400).json({ success: false, error: 'Enter the minimum first-order amount' });
    }
    if (typeof enabled !== 'boolean' || !['percentage', 'flat'].includes(discountType) ||
        !Number.isFinite(discountValue) || discountValue < 1 || (discountType === 'percentage' && discountValue > 90) ||
        !Number.isFinite(maxDiscount) || maxDiscount < 0 || !Number.isFinite(minOrderAmount) || minOrderAmount < 0 ||
        !Number.isFinite(firstOrderMinAmount) || firstOrderMinAmount < 0 ||
        !Number.isInteger(validityDays) || validityDays < 1 || validityDays > 365) {
      return res.status(400).json({ success: false, error: 'Enter valid reward settings' });
    }
    const settings = await RewardSettings.findOneAndUpdate({ key: 'first-order' }, {
      $set: {
        enabled,
        discountType,
        discountValue,
        maxDiscount: discountType === 'percentage' ? maxDiscount : 0,
        firstOrderMinAmount,
        minOrderAmount,
        validityDays,
      },
    }, { upsert: true, new: true, runValidators: true }).lean();
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
});

// Admin CRUD
router.get('/', protect, admin, async (req, res, next) => {
  try {
    const coupons = await Coupon.find({ kind: 'general' }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: coupons.map(adminCoupon) });
  } catch (error) {
    next(error);
  }
});

router.post('/', protect, admin, async (req, res, next) => {
  try {
    const parsed = parseCouponBody(req.body);
    if (parsed.error) return res.status(400).json({ success: false, error: parsed.error });
    const exists = await Coupon.exists({ code: parsed.data.code });
    if (exists) return res.status(409).json({ success: false, error: 'A coupon with this code already exists' });
    const coupon = await Coupon.create(parsed.data);
    res.status(201).json({ success: true, data: adminCoupon(coupon.toObject()) });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', protect, admin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: 'Invalid coupon id' });
    const parsed = parseCouponBody(req.body);
    if (parsed.error) return res.status(400).json({ success: false, error: parsed.error });
    const duplicate = await Coupon.exists({ code: parsed.data.code, _id: { $ne: req.params.id } });
    if (duplicate) return res.status(409).json({ success: false, error: 'A coupon with this code already exists' });
    const coupon = await Coupon.findOneAndUpdate({ _id: req.params.id, kind: 'general' }, parsed.data, { new: true, runValidators: true }).lean();
    if (!coupon) return res.status(404).json({ success: false, error: 'Coupon not found' });
    res.json({ success: true, data: adminCoupon(coupon) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', protect, admin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: 'Invalid coupon id' });
    const coupon = await Coupon.findOneAndDelete({ _id: req.params.id, kind: 'general' }).lean();
    if (!coupon) return res.status(404).json({ success: false, error: 'Coupon not found' });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
