const crypto = require('crypto');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const User = require('../models/User');
const RewardSettings = require('../models/RewardSettings');
const { buildNextOrderRewardEmail } = require('./emailService');

const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  discountType: 'percentage',
  discountValue: 5,
  maxDiscount: 0,
  firstOrderMinAmount: 3000,
  minOrderAmount: 3000,
  validityDays: 30,
});

function isPersonalCoupon(coupon) {
  return Boolean(coupon && (
    coupon.kind === 'first-order-reward' || coupon.owner || (coupon.ownerIds && coupon.ownerIds.length > 0) || coupon.sourceOrder || /^NEXT-/i.test(String(coupon.code || ''))
  ));
}

async function getRewardSettings() {
  const settings = await RewardSettings.findOne({ key: 'first-order' }).lean();
  return settings ? {
    enabled: settings.enabled,
    discountType: settings.discountType,
    discountValue: settings.discountValue,
    maxDiscount: settings.maxDiscount,
    firstOrderMinAmount: Number.isFinite(Number(settings.firstOrderMinAmount))
      ? Math.max(0, Number(settings.firstOrderMinAmount))
      : DEFAULT_SETTINGS.firstOrderMinAmount,
    minOrderAmount: settings.minOrderAmount,
    validityDays: settings.validityDays,
  } : { ...DEFAULT_SETTINGS };
}

// A reward is held while payment is pending and consumed when payment succeeds.
async function personalCouponError(coupon, userId) {
  if (!isPersonalCoupon(coupon)) return '';
  if (coupon.ownerIds && coupon.ownerIds.length > 0) {
    if (!userId || !coupon.ownerIds.some((id) => String(id) === String(userId))) {
      return 'This coupon is assigned to other customer accounts';
    }
    if ((coupon.redemptions || []).some((entry) => String(entry.user) === String(userId))) {
      return 'This personal coupon has already been used';
    }
    const reservation = (coupon.reservations || []).find((entry) => String(entry.user) === String(userId));
    if (!reservation) return '';
    const order = await Order.findById(reservation.order).select('paymentStatus status').lean();
    if (order?.paymentStatus === 'Paid') {
      await Coupon.updateOne({ _id: coupon._id, 'reservations.order': reservation.order }, {
        $pull: { reservations: { order: reservation.order, user: userId } },
        $push: { redemptions: { user: userId, order: reservation.order, redeemedAt: new Date() } },
      });
      return 'This personal coupon has already been used';
    }
    if (!order || order.paymentStatus === 'Failed' || order.status === 'Cancelled' || order.status === 'Payment Failed') {
      await Coupon.updateOne({ _id: coupon._id }, { $pull: { reservations: { order: reservation.order, user: userId } } });
      return '';
    }
    return 'This personal coupon is already attached to a pending order';
  }
  let ownerId = coupon.owner;
  if (!ownerId && coupon.sourceOrder) {
    const sourceOrder = await Order.findById(coupon.sourceOrder).select('user').lean();
    if (sourceOrder?.user) {
      const repaired = await Coupon.findOneAndUpdate(
        { _id: coupon._id, $or: [{ owner: { $exists: false } }, { owner: null }] },
        { $set: { owner: sourceOrder.user, isPublic: false } },
        { new: true }
      ).lean();
      ownerId = repaired?.owner || sourceOrder.user;
    }
  }
  if (!ownerId) return 'This personal coupon could not be verified. Please contact customer support';
  if (!userId || String(ownerId) !== String(userId)) return 'This coupon belongs to another account';
  if (coupon.redeemedOrder) return 'This personal coupon has already been used';
  if (!coupon.reservedOrder) return '';

  const order = await Order.findById(coupon.reservedOrder).select('paymentStatus status').lean();
  if (order?.paymentStatus === 'Paid') {
    await Coupon.updateOne({ _id: coupon._id, reservedOrder: coupon.reservedOrder }, {
      $set: { redeemedOrder: coupon.reservedOrder, reservedOrder: null },
    });
    return 'This personal coupon has already been used';
  }
  if (!order || order.paymentStatus === 'Failed' || order.status === 'Cancelled' || order.status === 'Payment Failed') {
    await Coupon.updateOne({ _id: coupon._id, reservedOrder: coupon.reservedOrder }, { $set: { reservedOrder: null } });
    return '';
  }
  return 'This personal coupon is already attached to a pending order';
}

async function reservePersonalCoupon(coupon, userId, orderId) {
  if (!isPersonalCoupon(coupon)) return true;
  const error = await personalCouponError(coupon, userId);
  if (error) return false;
  if (coupon.ownerIds && coupon.ownerIds.length > 0) {
    if (!coupon.ownerIds.some((id) => String(id) === String(userId))) return false;
    if ((coupon.reservations || []).some((entry) => String(entry.user) === String(userId))) return false;
    if ((coupon.redemptions || []).some((entry) => String(entry.user) === String(userId))) return false;
    const reserved = await Coupon.findOneAndUpdate({
      _id: coupon._id,
      ownerIds: userId,
      'reservations.user': { $ne: userId },
      'redemptions.user': { $ne: userId },
      isActive: true,
    }, { $push: { reservations: { user: userId, order: orderId, reservedAt: new Date() } } }, { new: true });
    return Boolean(reserved);
  }
  const reserved = await Coupon.findOneAndUpdate({
    _id: coupon._id, owner: userId,
    reservedOrder: null, redeemedOrder: null, isActive: true,
  }, { $set: { reservedOrder: orderId } }, { new: true });
  return Boolean(reserved);
}

async function releasePersonalCoupon(orderId) {
  await Coupon.updateOne({ reservedOrder: orderId, $or: [{ kind: 'first-order-reward' }, { owner: { $exists: true } }, { code: /^NEXT-/i }] }, { $set: { reservedOrder: null } });
  await Coupon.updateMany({ 'reservations.order': orderId }, { $pull: { reservations: { order: orderId } } });
}

async function issueFirstOrderReward(order) {
  const settings = await getRewardSettings();
  if (!settings.enabled) return;
  const firstOrderAmount = Number(order.subtotal) > 0
    ? Number(order.subtotal)
    : Number(order.items?.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0)) ||
      Number(order.totalAmount) ||
      0;
  if (settings.firstOrderMinAmount > 0 && firstOrderAmount < settings.firstOrderMinAmount) return;
  const user = await User.findById(order.user).select('name email').lean();
  if (!user) return;

  let reward = await Coupon.findOne({ owner: order.user, $or: [{ kind: 'first-order-reward' }, { code: /^NEXT-/i }] }).lean();
  if (reward && reward.kind !== 'first-order-reward') {
    await Coupon.updateOne({ _id: reward._id, owner: order.user }, { $set: { isPublic: false } });
  }
  for (let attempt = 0; attempt < 5 && !reward; attempt += 1) {
    try {
      reward = await Coupon.findOneAndUpdate(
        { kind: 'first-order-reward', owner: order.user },
        { $setOnInsert: {
          code: `NEXT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
          kind: 'first-order-reward', owner: order.user, sourceOrder: order._id,
          description: 'Your first order reward', discountType: settings.discountType,
          discountValue: settings.discountValue, maxDiscount: settings.maxDiscount,
          minOrderAmount: settings.minOrderAmount, appliesTo: 'all', productIds: [],
          isActive: true, isPublic: false,
          expiresAt: new Date(Date.now() + settings.validityDays * 86400000),
        } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();
    } catch (error) {
      if (error.code !== 11000) throw error;
      reward = await Coupon.findOne({ kind: 'first-order-reward', owner: order.user }).lean();
    }
  }
  if (!reward) throw new Error('Could not create the personal reward');

  const discount = reward.discountType === 'percentage' ? `${reward.discountValue}% off` : `₹${reward.discountValue} off`;
  const expiry = new Date(reward.expiresAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });
  const cap = reward.discountType === 'percentage' && reward.maxDiscount > 0 ? ` Maximum discount ₹${reward.maxDiscount}.` : '';
  const minimum = reward.minOrderAmount > 0 ? ` Minimum order ₹${reward.minOrderAmount}.` : '';
  const message = `Your first order reward is ready. Use ${reward.code} for ${discount} on your next order. Valid until ${expiry}.${cap}${minimum}`;
  const { dispatchNotification, deliverNotification } = require('./notificationService');
  const notification = await dispatchNotification({
    notificationKey: `${reward._id}:first-order-reward:customer-email`,
    eventType: 'coupon.first-order-reward', channel: 'customer-email', recipient: user.email,
    subject: 'Your next-order coupon from Sakthi Frozen Foods', message,
    html: buildNextOrderRewardEmail(reward),
    orderId: order._id, deferDelivery: true,
  });
  if (notification?.status === 'Pending') {
    void deliverNotification(notification._id).catch((error) => console.error('Reward email delivery error:', error.message));
  }
}

async function processPaidOrder(order) {
  if (!order || order.paymentStatus !== 'Paid') return;
  await Coupon.updateOne({ reservedOrder: order._id, $or: [{ kind: 'first-order-reward' }, { owner: { $exists: true } }, { code: /^NEXT-/i }] }, {
    $set: { redeemedOrder: order._id, reservedOrder: null },
  });
  const assignedCoupons = await Coupon.find({ 'reservations.order': order._id, 'ownerIds.0': { $exists: true } }).lean();
  for (const coupon of assignedCoupons) {
    const reservation = (coupon.reservations || []).find((entry) => String(entry.order) === String(order._id));
    if (reservation) {
      await Coupon.updateOne({ _id: coupon._id, 'reservations.order': order._id }, {
        $pull: { reservations: { order: order._id } },
        $push: { redemptions: { user: reservation.user, order: order._id, redeemedAt: new Date() } },
      });
    }
  }
  if (!order.user || !order.rewardProgramTracked || order.rewardProcessedAt) return;

  const first = await Order.findOne({ user: order.user, paymentStatus: 'Paid', status: { $ne: 'Cancelled' } })
    .sort({ paymentVerifiedAt: 1, createdAt: 1, _id: 1 }).select('_id').lean();
  if (first && String(first._id) === String(order._id)) await issueFirstOrderReward(order);
  await Order.updateOne({ _id: order._id }, { $set: { rewardProcessedAt: new Date() } });
}

async function processPendingRewards(userId) {
  const query = { rewardProgramTracked: true, paymentStatus: 'Paid', rewardProcessedAt: null, user: { $ne: null } };
  if (userId) query.user = userId;
  const orders = await Order.find(query).sort({ createdAt: 1 }).limit(50).lean();
  for (const order of orders) await processPaidOrder(order);
}

module.exports = {
  isPersonalCoupon,
  DEFAULT_SETTINGS, getRewardSettings, personalCouponError, reservePersonalCoupon,
  releasePersonalCoupon, processPaidOrder, processPendingRewards,
};
