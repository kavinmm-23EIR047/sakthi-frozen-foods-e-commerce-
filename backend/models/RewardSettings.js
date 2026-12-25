const mongoose = require('mongoose');

const rewardSettingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  enabled: { type: Boolean, default: true },
  discountType: { type: String, enum: ['percentage', 'flat'], default: 'percentage' },
  discountValue: { type: Number, default: 10, min: 1 },
  maxDiscount: { type: Number, default: 100, min: 0 },
  firstOrderMinAmount: { type: Number, default: 3000, min: 0 },
  minOrderAmount: { type: Number, default: 0, min: 0 },
  validityDays: { type: Number, default: 30, min: 1, max: 365 },
}, { timestamps: true });

module.exports = mongoose.models.RewardSettings || mongoose.model('RewardSettings', rewardSettingsSchema);
