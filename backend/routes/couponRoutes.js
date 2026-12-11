const express = require('express');
const mongoose = require('mongoose');
const Coupon = require('../models/Coupon');
const { protect, admin } = require('../middleware/authMiddleware');
const { isCouponLive, computeCouponDiscount, publicCoupon } = require('../utils/coupons');

const router = express.Router();

function adminCoupon(coupon) {
  return {
    ...publicCoupon(coupon),
    productIds: (coupon.productIds || []).map(String),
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
  const productIds = Array.isArray(body.productIds)
    ? [...new Set(body.productIds.map(String).filter((id) => mongoose.isValidObjectId(id)))]
    : [];

  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: 'Code must be 3-30 letters, numbers, - or _' };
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
      startsAt,
      expiresAt,
    },
  };
}

// Public: live coupons that may be advertised on product cards.
router.get('/active', async (req, res, next) => {
  try {
    const coupons = await Coupon.find({ isActive: true, isPublic: { $ne: false } }).lean();
    const now = new Date();
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ success: true, data: coupons.filter((c) => isCouponLive(c, now)).map(publicCoupon) });
  } catch (error) {
    next(error);
  }
});

// Public: preview a coupon against cart items. The order route recalculates with server prices.
router.post('/validate', async (req, res, next) => {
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
    const result = computeCouponDiscount(coupon, cleanItems);
    if (!result.valid) return res.status(400).json({ success: false, error: result.error });

    res.json({ success: true, data: { coupon: publicCoupon(coupon), discount: result.discount, eligibleSubtotal: result.eligibleSubtotal } });
  } catch (error) {
    next(error);
  }
});

// Admin CRUD
router.get('/', protect, admin, async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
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
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true }).lean();
    if (!coupon) return res.status(404).json({ success: false, error: 'Coupon not found' });
    res.json({ success: true, data: adminCoupon(coupon) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', protect, admin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: 'Invalid coupon id' });
    const coupon = await Coupon.findByIdAndDelete(req.params.id).lean();
    if (!coupon) return res.status(404).json({ success: false, error: 'Coupon not found' });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
