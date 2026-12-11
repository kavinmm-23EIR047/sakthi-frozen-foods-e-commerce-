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
    startsAt: { type: Date },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

couponSchema.index({ isActive: 1, isPublic: 1 });

module.exports = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
