const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
    description: { type: String, default: '', trim: true, maxlength: 200 },
    discountType: { type: String, enum: ['percentage', 'flat'], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    appliesTo: { type: String, enum: ['all', 'selected'], default: 'all' },
    productIds: [{ type: String }],
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    isPublic: { type: Boolean, default: true },
    kind: { type: String, enum: ['general', 'first-order-reward'], default: 'general' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ownerIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    reservations: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
      reservedAt: { type: Date, default: Date.now },
    }],
    redemptions: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
      redeemedAt: { type: Date, default: Date.now },
    }],
    sourceOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    reservedOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    redeemedOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    notificationReadAt: { type: Date, default: null },
    startsAt: { type: Date },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

couponSchema.index({ isActive: 1, isPublic: 1 });
couponSchema.index({ owner: 1 }, { unique: true, partialFilterExpression: { kind: 'first-order-reward' } });

module.exports = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
