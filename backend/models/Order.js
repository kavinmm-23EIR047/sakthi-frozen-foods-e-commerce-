const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, required: true },
    shippingAddress: { type: String, required: true },
    landmark: { type: String },
    pincode: { type: String },
    city: { type: String },
    district: { type: String },
    state: { type: String },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
      precision: { type: String, enum: ['area', 'map-search', 'gps'] },
      accuracyMeters: { type: Number, min: 0 },
    },
    deliveryZoneId: { type: String },
    deliveryMode: { type: String, enum: ['BIKE', 'BUS', 'TRAVELS'] },
    distanceKm: { type: Number },
    items: [
      {
        productId: { type: String, required: true },
        name: { type: String, required: true },
        weight: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
      },
    ],
    subtotal: { type: Number },
    deliveryFee: { type: Number },
    convenienceFee: { type: Number, default: 0 },
    couponCode: { type: String },
    discountAmount: { type: Number, default: 0 },
    rewardProgramTracked: { type: Boolean, default: false },
    rewardProcessedAt: { type: Date },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, default: 'Razorpay (Online)' },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    razorpayAmount: { type: Number },
    paymentVerifiedAt: { type: Date },
    stockCommitted: { type: Boolean, default: false },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
      default: 'Pending',
    },
    refundStatus: { type: String, enum: ['None', 'Pending', 'Processed', 'Failed'], default: 'None' },
    razorpayRefundId: { type: String },
    refundedAmount: { type: Number },
    refundedAt: { type: Date },
    paymentExpiresAt: {
      type: Date,
      default: function () {
        return new Date(Date.now() + 30 * 60 * 1000);
      },
    },
    isLocked: { type: Boolean, default: false },
    failureReason: { type: String, default: '' },
    followUpStatus: {
      type: String,
      enum: ['Not Contacted', 'Contacted', 'Recovered', 'Lost'],
      default: 'Not Contacted',
    },
    followUpNotes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Awaiting Payment', 'Confirmed', 'Payment Failed', 'Cancelled', 'Processing', 'Shipped', 'Delivered'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ customerEmail: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, paymentMethod: 1 });
orderSchema.index({ paymentMethod: 1, paymentStatus: 1, paymentExpiresAt: 1 });
orderSchema.index({ razorpayOrderId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Order', orderSchema);
