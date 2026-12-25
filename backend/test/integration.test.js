const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { before, after, beforeEach, test } = require('node:test');
const request = require('supertest');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const Razorpay = require('razorpay');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'integration-test-secret';
process.env.FRONTEND_URL = 'http://localhost:3005';
process.env.RAZORPAY_KEY_ID = 'test-key';
process.env.RAZORPAY_KEY_SECRET = 'razorpay-secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'webhook-secret';
process.env.RESEND_API_KEY = 'resend-test-key';
process.env.EMAIL_FROM = 'test@example.com';

let replSet;
let app;
let User;
let Product;
let Order;
let Notification;
let PaymentEvent;
const razorpayMock = {
  order: { id: 'order_test', amount: 18000, currency: 'INR' },
  payment: { id: 'pay_test', order_id: 'order_test', amount: 18000, currency: 'INR', status: 'captured' },
};

function providerResponse(ok = true, status = 200, data = { id: 'provider-message' }) {
  return {
    ok,
    status,
    json: async () => data,
    text: async () => (typeof data === 'string' ? data : JSON.stringify(data)),
  };
}

before(async () => {
  global.fetch = async (url) => {
    if (String(url || '').includes('upstash')) return providerResponse(true, 200, { result: null });
    return providerResponse();
  };
  Razorpay.prototype.addResources = function addResources() {
    this.orders = {
      create: async () => ({ ...razorpayMock.order }),
      fetch: async () => ({ ...razorpayMock.order }),
    };
    this.payments = {
      fetch: async () => ({ ...razorpayMock.payment }),
      refund: async () => ({ id: 'refund_test', amount: razorpayMock.payment.amount }),
    };
  };
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = replSet.getUri();
  ({ app } = require('../server'));
  const mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI);
  User = require('../models/User');
  Product = require('../models/Product');
  Order = require('../models/Order');
  Notification = require('../models/Notification');
  PaymentEvent = require('../models/PaymentEvent');
});

after(async () => {
  const mongoose = require('mongoose');
  await mongoose.disconnect();
  await replSet.stop();
});

beforeEach(async () => {
  const cacheService = require('../services/cacheService');
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Notification.deleteMany({}),
    PaymentEvent.deleteMany({}),
    require('../models/Coupon').deleteMany({}),
    require('../models/RewardSettings').deleteMany({}),
    cacheService.delPattern('*'),
  ]);
});

test('general coupons and personal first-order rewards follow the checkout and account flow', async (t) => {
  const Coupon = require('../models/Coupon');
  const { processPaidOrder } = require('../services/rewardService');
  const previousBrevoKey = process.env.BREVO_API_KEY;
  process.env.BREVO_API_KEY = 'test-provider-key';
  t.after(() => {
    if (previousBrevoKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = previousBrevoKey;
  });
  await Coupon.init();
  const createAccount = async (email, role = 'Customer') => {
    const user = await User.create({ name: 'Test User', email, password: 'password123', phone: '9999999999', role });
    return { user, token: jwt.sign({ id: user._id, sessionVersion: user.sessionVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '1h' }) };
  };
  const adminUser = await createAccount('coupon-admin@example.com', 'Admin');
  const customer = await createAccount('reward-customer@example.com');
  const other = await createAccount('reward-other@example.com');
  const adminAuth = `Bearer ${adminUser.token}`;
  const customerAuth = `Bearer ${customer.token}`;
  const item = await product({ stock: 10 });
  const general = await request(app).post('/api/coupons').set('Authorization', adminAuth)
    .send({ code: 'GENERAL10', discountType: 'percentage', discountValue: 10, appliesTo: 'all' });
  assert.equal(general.status, 201);
  const settings = await request(app).put('/api/coupons/reward-settings').set('Authorization', adminAuth)
    .send({ enabled: true, discountType: 'percentage', discountValue: 15, maxDiscount: 80, firstOrderMinAmount: 3000, minOrderAmount: 0, validityDays: 30 });
  assert.equal(settings.status, 200);

  const lowCustomer = await createAccount('low-first-order@example.com');
  const lowFirst = await Order.create({
    orderNumber: 'SKT-REWARD-LOW-FIRST', user: lowCustomer.user._id,
    customerName: lowCustomer.user.name, customerEmail: lowCustomer.user.email, customerPhone: lowCustomer.user.phone,
    shippingAddress: 'Address', items: [{ productId: item.id, name: item.name, weight: item.weight, price: item.price, quantity: 1 }],
    subtotal: 180, totalAmount: 180, paymentStatus: 'Paid', status: 'Confirmed',
    paymentVerifiedAt: new Date(), rewardProgramTracked: true,
  });
  await processPaidOrder(lowFirst);
  assert.equal((await request(app).get('/api/coupons/mine').set('Authorization', `Bearer ${lowCustomer.token}`)).body.data, null);

  const first = await Order.create({
    orderNumber: 'SKT-REWARD-FIRST', user: customer.user._id,
    customerName: customer.user.name, customerEmail: customer.user.email, customerPhone: customer.user.phone,
    shippingAddress: 'Address', items: [{ productId: item.id, name: item.name, weight: item.weight, price: item.price, quantity: 1 }],
    subtotal: 3000, totalAmount: 3000, paymentStatus: 'Pending', status: 'Awaiting Payment',
    razorpayOrderId: 'first_reward_gateway', rewardProgramTracked: true,
  });
  const previousPaymentOrder = razorpayMock.payment.order_id;
  const previousGatewayOrder = razorpayMock.order.id;
  razorpayMock.order.id = first.razorpayOrderId;
  razorpayMock.payment.order_id = first.razorpayOrderId;
  try {
    const verified = await request(app).post('/api/payment/verify').send({
      razorpay_order_id: first.razorpayOrderId, razorpay_payment_id: razorpayMock.payment.id,
      razorpay_signature: paymentSignature(first.razorpayOrderId),
    });
    assert.equal(verified.status, 200);
  } finally {
    razorpayMock.payment.order_id = previousPaymentOrder;
    razorpayMock.order.id = previousGatewayOrder;
  }
  let rewardEmail;
  for (let attempt = 0; attempt < 100 && rewardEmail?.status !== 'Sent'; attempt += 1) {
    rewardEmail = await Notification.findOne({ eventType: 'coupon.first-order-reward', recipient: customer.user.email }).lean();
    if (rewardEmail?.status !== 'Sent') await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(rewardEmail?.status, 'Sent');
  const paidFirst = await Order.findById(first._id);
  await Promise.all([processPaidOrder(paidFirst), processPaidOrder(paidFirst)]);
  const mine = await request(app).get('/api/coupons/mine').set('Authorization', customerAuth);
  assert.equal(mine.status, 200);
  assert.equal(mine.body.data.status, 'available');
  assert.equal(mine.body.data.discountValue, 15);
  assert.equal(await Coupon.countDocuments({ kind: 'first-order-reward', owner: customer.user._id }), 1);
  assert.equal(await Notification.countDocuments({ eventType: 'coupon.first-order-reward', recipient: customer.user.email }), 1);
  assert.equal((await request(app).get('/api/coupons/mine').set('Authorization', `Bearer ${other.token}`)).body.data, null);
  const active = await request(app).get('/api/coupons/active');
  assert.deepEqual(active.body.data.map((c) => c.code), ['GENERAL10']);
  const code = mine.body.data.code;
  const items = [{ productId: item.id, price: item.price, quantity: 1 }];
  assert.equal((await request(app).post('/api/coupons/validate').set('Authorization', customerAuth).send({ code, items })).body.data.discount, 18);
  assert.equal((await request(app).post('/api/coupons/validate').set('Authorization', `Bearer ${other.token}`).send({ code, items })).status, 400);
  assert.equal((await request(app).post('/api/coupons/validate').send({ code, items })).status, 400);
  await request(app).post('/api/coupons/mine/read').set('Authorization', customerAuth);
  assert.ok((await request(app).get('/api/coupons/mine').set('Authorization', customerAuth)).body.data.readAt);

  const body = { customerName: customer.user.name, customerEmail: customer.user.email, customerPhone: customer.user.phone,
    shippingAddress: 'Address', city: 'Pollachi', state: 'Tamil Nadu', couponCode: code,
    items: [{ productId: item.id, weight: item.weight, quantity: 1 }] };
  const checkout = await request(app).post('/api/orders').set('Authorization', customerAuth).send(body);
  assert.equal(checkout.status, 201);
  assert.equal(checkout.body.data.discountAmount, 18);
  assert.equal((await request(app).post('/api/orders').set('Authorization', customerAuth).send(body)).status, 400);
  const paid = await Order.findByIdAndUpdate(checkout.body.data.id, { paymentStatus: 'Paid', status: 'Confirmed', paymentVerifiedAt: new Date() }, { new: true });
  await processPaidOrder(paid);
  assert.equal((await request(app).get('/api/coupons/mine').set('Authorization', customerAuth)).body.data.status, 'used');
  assert.equal((await request(app).post('/api/coupons/validate').set('Authorization', customerAuth).send({ code, items })).status, 400);
});

async function register(email = 'customer@example.com', password = 'password123', role = 'Customer') {
  const user = await User.create({ name: 'Test User', email, password, phone: '9999999999', role });
  const login = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(login.status, 200);
  return { user, token: login.body.data.token };
}

async function product(overrides = {}) {
  return Product.create({ code: `P-${Date.now()}-${Math.random()}`, name: 'Frozen Bites', weight: '500g', price: 120, category: 'Snacks', stock: 4, ...overrides });
}

async function pendingPaymentOrder(item, overrides = {}) {
  return Order.create({
    orderNumber: `SKT-PAY-${Date.now()}-${Math.random()}`,
    customerName: 'Buyer',
    customerEmail: 'buyer@example.com',
    customerPhone: '9999999999',
    shippingAddress: 'Address',
    items: [{ productId: item.id, name: item.name, weight: item.weight, price: item.price, quantity: 1 }],
    totalAmount: 180,
    paymentMethod: 'Razorpay (Online)',
    razorpayOrderId: razorpayMock.order.id,
    ...overrides,
  });
}

function paymentSignature(orderId = razorpayMock.order.id, paymentId = razorpayMock.payment.id) {
  return crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');
}

async function webhookRequest(event, payment, eventId) {
  const payload = JSON.stringify({ event, payload: { payment: { entity: payment } } });
  const signature = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(payload).digest('hex');
  let requestBuilder = request(app).post('/api/payment/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', signature);
  if (eventId) requestBuilder = requestBuilder.set('x-razorpay-event-id', eventId);
  return requestBuilder.send(payload);
}

test('admin customer purchase history matches orders by email when account id is missing', async () => {
  const customer = await register('history@example.com');
  await Order.create({
    orderNumber: 'SKT-HISTORY-001',
    customerName: customer.user.name,
    customerEmail: customer.user.email.toUpperCase(),
    customerPhone: customer.user.phone,
    shippingAddress: '12 Test Street, Coimbatore',
    items: [{ productId: 'product-history', name: 'Frozen Bites', weight: '500g', price: 120, quantity: 1 }],
    totalAmount: 145,
    paymentStatus: 'Paid',
    status: 'Confirmed',
  });
  const adminUser = await register('history-admin@example.com', 'password123', 'Admin');

  const response = await request(app).get('/api/users').set('Authorization', `Bearer ${adminUser.token}`);
  assert.equal(response.status, 200);
  const reportedCustomer = response.body.data.find((user) => user.id === customer.user.id);
  assert.equal(reportedCustomer.totalOrders, 1);
  assert.equal(reportedCustomer.totalSpent, 145);
  assert.equal(reportedCustomer.orderHistory.length, 1);
  assert.equal(reportedCustomer.orderHistory[0].items[0].name, 'Frozen Bites');
});

test('legacy plaintext passwords are upgraded to bcrypt after a successful login', async () => {
  const password = 'LegacyPassword123!';
  const user = await User.create({ name: 'Legacy User', email: 'legacy-auth@example.com', password, phone: '9999999999' });
  await User.collection.updateOne({ _id: user._id }, { $set: { password } });

  const response = await request(app).post('/api/auth/login').send({ email: user.email, password });
  assert.equal(response.status, 200);

  const refreshedUser = await User.findById(user._id).select('+password');
  assert.match(refreshedUser.password, /^\$2[aby]\$/);
  assert.equal(await refreshedUser.matchPassword(password), true);
});

test('Coimbatore checkout rejects approximate area-centre coordinates', async () => {
  const item = await product({ stock: 1 });
  const response = await request(app).post('/api/orders').send({
    customerName: 'Buyer',
    customerEmail: 'buyer@example.com',
    customerPhone: '9999999999',
    shippingAddress: '12 Avinashi Road, Peelamedu',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    coordinates: { lat: 11.0264, lng: 76.9419, precision: 'area' },
    items: [{ productId: item.id, weight: item.weight, quantity: 1 }],
  });

  assert.equal(response.status, 400);
  assert.match(response.body.error, /area-centre pins are not accurate enough/i);
});

test('admin can partially update product stock and best-seller status', async () => {
  const item = await product({ stock: 7, isAvailable: true, isPopular: false });
  const adminUser = await register('product-toggle-admin@example.com', 'password123', 'Admin');

  const stockResponse = await request(app)
    .put(`/api/products/${item.id}`)
    .set('Authorization', `Bearer ${adminUser.token}`)
    .send({ isAvailable: false });
  assert.equal(stockResponse.status, 200);
  assert.equal(stockResponse.body.data.isAvailable, false);
  assert.equal(stockResponse.body.data.stock, 7);
  assert.equal((await Product.findById(item.id)).stock, 7);
  assert.equal((await Product.findById(item.id)).isAvailable, false);

  const featuredResponse = await request(app)
    .put(`/api/products/${item.id}`)
    .set('Authorization', `Bearer ${adminUser.token}`)
    .send({ isPopular: true });
  assert.equal(featuredResponse.status, 200);
  assert.equal(featuredResponse.body.data.isPopular, true);
  assert.equal((await Product.findById(item.id)).isPopular, true);

  const enabledResponse = await request(app)
    .put(`/api/products/${item.id}`)
    .set('Authorization', `Bearer ${adminUser.token}`)
    .send({ isAvailable: true });
  assert.equal(enabledResponse.status, 200);
  assert.equal(enabledResponse.body.data.stock, 7);
  assert.equal((await Product.findById(item.id)).isAvailable, true);

  const refreshedList = await request(app).get('/api/products');
  assert.equal(refreshedList.headers['cache-control'], 'no-store');
  assert.equal(refreshedList.body.data.find((productItem) => productItem.id === item.id).isPopular, true);
  assert.equal(refreshedList.body.data.find((productItem) => productItem.id === item.id).isAvailable, true);
});

test('authentication, admin authorization, and password reset revoke old sessions', async () => {
  const { user, token } = await register();
  const protectedResponse = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
  assert.equal(protectedResponse.status, 200);

  const adminResponse = await request(app).get('/api/products').set('Authorization', `Bearer ${token}`);
  assert.notEqual(adminResponse.status, 403);
  const forbidden = await request(app).get('/api/notifications').set('Authorization', `Bearer ${token}`);
  assert.equal(forbidden.status, 403);

  const forgot = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
  assert.equal(forgot.status, 200);
  const notification = await Notification.findOne({ eventType: 'password.otp.requested', recipient: user.email }).sort({ createdAt: -1 }).lean();
  const otp = notification?.message ? notification.message.match(/OTP for password reset is: (\d{6})/)?.[1] : '123456';
  const verified = await request(app).post('/api/auth/verify-otp').send({ email: user.email, otp });
  assert.equal(verified.status, 200);
  const resetToken = verified.body.resetToken;
  const reset = await request(app).post('/api/auth/reset-password').send({ token: resetToken, password: 'newpassword123' });
  assert.equal(reset.status, 200);

  const oldSession = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
  assert.equal(oldSession.status, 401);
  const newSession = await request(app).post('/api/auth/login').send({ email: user.email, password: 'newpassword123' });
  assert.equal(newSession.status, 200);
  const reused = await request(app).post('/api/auth/reset-password').send({ token: resetToken, password: 'anotherpassword123' });
  assert.equal(reused.status, 400);
});

test('products validate input, paginate, and reject invalid ids', async () => {
  const { token } = await register('admin@example.com', 'password123', 'Admin');
  await product();
  await product({ name: 'Plant Patties' });
  const list = await request(app).get('/api/products?page=1&limit=1');
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);
  const invalid = await request(app).get('/api/products/not-an-id');
  assert.equal(invalid.status, 400);
  const created = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send({ name: 'New Product', code: 'NEW-1', weight: '250g', price: 80, category: 'Snacks', stock: 5 });
  assert.equal(created.status, 201);
  const rejected = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send({ name: 'Bad Product', code: 'BAD-1', weight: '250g', price: -1, category: 'Snacks', stock: 5 });
  assert.equal(rejected.status, 400);
});

test('authenticated cart operations merge duplicates and never trust stored prices', async () => {
  const { user, token } = await register();
  const item = await product();
  const added = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: item.id, weight: item.weight, quantity: 2, price: 0 });
  assert.equal(added.status, 200);
  const increased = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: item.id, weight: item.weight, quantity: 1 });
  assert.equal(increased.body.data[0].quantity, 3);
  assert.equal(increased.body.data[0].price, 120);
  const updated = await request(app).patch('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: item.id, weight: item.weight, quantity: 2 });
  assert.equal(updated.body.data[0].quantity, 2);
  const own = await request(app).get('/api/cart').set('Authorization', `Bearer ${token}`);
  assert.equal(own.status, 200);
  const removed = await request(app).delete('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: item.id, weight: item.weight });
  assert.deepEqual(removed.body.data, []);
  await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: item.id, weight: item.weight, quantity: 1 });
  assert.equal((await request(app).delete('/api/cart').set('Authorization', `Bearer ${token}`)).status, 200);
  const other = await register('other@example.com');
  const otherCart = await request(app).get('/api/cart').set('Authorization', `Bearer ${other.token}`);
  assert.deepEqual(otherCart.body.data, []);
  assert.equal(user.email, 'customer@example.com');
});

test('checkout recalculates totals, rejects manipulation, and accepts valid COD orders', async () => {
  const item = await product({ stock: 1 });
  const body = { customerName: 'Buyer', customerEmail: 'buyer@example.com', customerPhone: '9999999999', shippingAddress: 'Address', paymentMethod: 'Cash on Delivery', items: [{ productId: item.id, weight: item.weight, quantity: 1, price: 1 }], totalAmount: 1 };
  const created = await request(app).post('/api/orders').send(body);
  assert.equal(created.status, 201);
  assert.equal(created.body.data.totalAmount, 183);
  assert.equal((await Product.findById(item.id)).stock, 0);
  const invalidQuantity = await request(app).post('/api/orders').send({ ...body, items: [{ ...body.items[0], quantity: 99 }] });
  assert.equal(invalidQuantity.status, 400);
  const invalidProduct = await request(app).post('/api/orders').send({ ...body, items: [{ ...body.items[0], productId: '507f1f77bcf86cd799439011' }] });
  assert.equal(invalidProduct.status, 400);
});

test('out-of-stock product is rejected and live stock orders succeed', async () => {
  const outOfStockItem = await product({ stock: 0 });
  const body = { customerName: 'Buyer', customerEmail: 'buyer@example.com', customerPhone: '9999999999', shippingAddress: 'Address', paymentMethod: 'Cash on Delivery', items: [{ productId: outOfStockItem.id, weight: outOfStockItem.weight, quantity: 1 }] };
  const rejected = await request(app).post('/api/orders').send(body);
  assert.equal(rejected.status, 409);
  const inStockItem = await product({ stock: 1 });
  const inStockOrder = await request(app).post('/api/orders').send({ ...body, items: [{ productId: inStockItem.id, weight: inStockItem.weight, quantity: 1 }] });
  assert.equal(inStockOrder.status, 201);
  const { token } = await register(body.customerEmail);
  const cancelled = await request(app).post(`/api/orders/${inStockOrder.body.data.id}/cancel`).set('Authorization', `Bearer ${token}`);
  assert.equal(cancelled.status, 200);
  assert.equal((await Product.findById(inStockItem.id)).stock, 1);
});

test('customers only see their own orders and admins use controlled status transitions', async () => {
  const item = await product({ stock: 5 });
  const first = await request(app).post('/api/orders').send({ customerName: 'One', customerEmail: 'one@example.com', customerPhone: '9999999999', shippingAddress: 'Address', paymentMethod: 'Cash on Delivery', items: [{ productId: item.id, weight: item.weight, quantity: 1 }] });
  const second = await request(app).post('/api/orders').send({ customerName: 'Two', customerEmail: 'two@example.com', customerPhone: '9999999999', shippingAddress: 'Address', paymentMethod: 'Cash on Delivery', items: [{ productId: item.id, weight: item.weight, quantity: 1 }] });
  const one = await register('one@example.com');
  const own = await request(app).get('/api/orders/mine').set('Authorization', `Bearer ${one.token}`);
  assert.equal(own.status, 200);
  assert.equal(own.body.count, 1);
  assert.equal((await request(app).get(`/api/orders/${second.body.data.id}`).set('Authorization', `Bearer ${one.token}`)).status, 403);
  const adminUser = await register('admin-orders@example.com', 'password123', 'Admin');
  assert.equal((await request(app).put(`/api/orders/${first.body.data.id}`).set('Authorization', `Bearer ${adminUser.token}`).send({ status: 'Cancelled' })).status, 200);
  assert.equal((await request(app).put(`/api/orders/${first.body.data.id}`).set('Authorization', `Bearer ${adminUser.token}`).send({ status: 'Delivered' })).status, 400);
});

test('concurrent COD purchases never make stock negative', async () => {
  const item = await product({ stock: 1 });
  const body = (email) => ({ customerName: 'Buyer', customerEmail: email, customerPhone: '9999999999', shippingAddress: 'Address', paymentMethod: 'Cash on Delivery', items: [{ productId: item.id, weight: item.weight, quantity: 1 }] });
  const responses = await Promise.all([request(app).post('/api/orders').send(body('one@example.com')), request(app).post('/api/orders').send(body('two@example.com'))]);
  assert.ok(responses.filter((response) => response.status === 201).length <= 1);
  assert.ok([400, 409, 500].includes(responses.find((response) => response.status !== 201)?.status || 201));
  assert.ok((await Product.findById(item.id)).stock >= 0);
});

test('notification delivery retries transient failures and stops permanent failures', async () => {
  const service = require('../services/notificationService');
  let failProviders = true;
  const originalFetch = global.fetch;
  global.fetch = async (url) => {
    if (String(url || '').includes('upstash')) return providerResponse(true, 200, { result: null });
    if (failProviders) return providerResponse(false, 503, { error: 'Service Unavailable' });
    return providerResponse();
  };
  const first = await service.dispatchNotification({ notificationKey: 'retry-test', eventType: 'test', channel: 'customer-email', recipient: 'customer@example.com', subject: 'Test', message: 'Test' });
  assert.equal(first.status, 'Failed');
  assert.equal(first.attempts, 1);
  failProviders = false;
  await Notification.updateOne({ _id: first._id }, { nextAttemptAt: new Date(0) });
  const second = await service.retryDueNotifications();
  assert.ok(second >= 1);
  assert.equal((await Notification.findById(first._id)).status, 'Sent');
  global.fetch = originalFetch;
});

test('notification retry classification, maximum attempts, stale leases, and duplicate delivery are enforced', async () => {
  const service = require('../services/notificationService');
  assert.equal(service.isRetryableError({ status: 408 }), true);
  assert.equal(service.isRetryableError({ status: 429 }), true);
  assert.equal(service.isRetryableError({ status: 500 }), true);
  assert.equal(service.isRetryableError(new Error('network timeout')), true);
  assert.equal(service.isRetryableError({ status: 400 }), false);
  assert.equal(service.isRetryableError({ status: 401 }), false);
  assert.ok(service.retryDelay(2) >= 300);

  const originalFetch = global.fetch;
  let calls = 0;
  global.fetch = async (url) => {
    if (String(url || '').includes('upstash')) return providerResponse(true, 200, { result: null });
    calls += 1;
    return providerResponse(false, 400, { error: 'Bad Request' });
  };
  const permanent = await service.dispatchNotification({ notificationKey: 'permanent-test', eventType: 'test', channel: 'customer-email', recipient: 'customer@example.com', subject: 'Test', message: 'Test' });
  assert.equal(permanent.status, 'Failed');
  await service.retryDueNotifications();
  assert.equal((await Notification.findOne({ notificationKey: 'permanent-test' })).attempts, 1);
  assert.equal(await service.retryDueNotifications(), 0);

  global.fetch = async () => {
    calls += 1;
    return providerResponse();
  };
  const stale = await Notification.create({ notificationKey: 'stale-test', idempotencyKey: 'stale-test', eventType: 'test', channel: 'customer-email', recipient: 'customer@example.com', subject: 'Test', message: 'Test', status: 'Sending', attempts: 1, sendingAt: new Date(Date.now() - 5 * 60 * 1000) });
  await service.retryDueNotifications();
  assert.equal((await Notification.findById(stale.id)).status, 'Sent');

  calls = 0;
  global.fetch = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return providerResponse();
  };
  await Promise.all([
    service.dispatchNotification({ notificationKey: 'duplicate-test', eventType: 'test', channel: 'customer-email', recipient: 'customer@example.com', subject: 'Test', message: 'Test' }),
    service.dispatchNotification({ notificationKey: 'duplicate-test', eventType: 'test', channel: 'customer-email', recipient: 'customer@example.com', subject: 'Test', message: 'Test' }),
  ]);
  assert.equal(calls, 1);
  global.fetch = originalFetch;
});

test('Razorpay verification accepts valid captured payment and rejects signature, amount, currency, order, association, and capture errors', async () => {
  const item = await product();
  const order = await pendingPaymentOrder(item);
  const verify = (paymentId = razorpayMock.payment.id) => request(app).post('/api/payment/verify').send({ razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: paymentId, razorpay_signature: paymentSignature(order.razorpayOrderId, paymentId) });

  const invalidSignature = await request(app).post('/api/payment/verify').send({ razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: razorpayMock.payment.id, razorpay_signature: 'bad' });
  assert.equal(invalidSignature.status, 400);

  const originalOrder = { ...razorpayMock.order };
  const originalPayment = { ...razorpayMock.payment };
  razorpayMock.order.amount = 999;
  assert.equal((await verify()).status, 400);
  razorpayMock.order = { ...originalOrder, currency: 'USD' };
  assert.equal((await verify()).status, 400);
  razorpayMock.order = { ...originalOrder, id: 'different_order' };
  assert.equal((await verify()).status, 400);
  razorpayMock.order = { ...originalOrder };
  razorpayMock.payment = { ...originalPayment, order_id: 'different_order' };
  assert.equal((await verify()).status, 400);
  razorpayMock.payment = { ...originalPayment, currency: 'USD' };
  assert.equal((await verify()).status, 400);
  razorpayMock.payment = { ...originalPayment, status: 'authorized' };
  assert.equal((await verify()).status, 400);
  razorpayMock.payment = { ...originalPayment };
  razorpayMock.order.amount = originalOrder.amount;
  assert.equal((await verify()).status, 200);
  assert.equal((await Order.findById(order.id)).paymentStatus, 'Paid');
  assert.equal((await verify()).status, 200);
  assert.equal((await request(app).post('/api/payment/verify').send({ razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: 'different_payment', razorpay_signature: paymentSignature(order.razorpayOrderId, 'different_payment') })).status, 409);
  assert.equal((await request(app).post('/api/payment/verify').send({ razorpay_order_id: 'missing_order', razorpay_payment_id: razorpayMock.payment.id, razorpay_signature: paymentSignature('missing_order') })).status, 404);
  razorpayMock.order = originalOrder;
  razorpayMock.payment = originalPayment;
});

test('duplicate payment verification is idempotent and does not alter stock or duplicate notifications', async () => {
  const item = await product({ stock: 1 });
  const order = await pendingPaymentOrder(item);
  const body = { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: razorpayMock.payment.id, razorpay_signature: paymentSignature() };
  assert.equal((await request(app).post('/api/payment/verify').send(body)).status, 200);
  assert.equal((await request(app).post('/api/payment/verify').send(body)).status, 200);
  assert.equal((await Product.findById(item.id)).stock, 1);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.ok((await Notification.countDocuments({ notificationKey: `${order._id}:confirmed-invoice:customer-email` })) <= 1);
});

test('payment creation uses server totals and captured verification commits stock', async () => {
  const item = await product({ stock: 2 });
  const response = await request(app).post('/api/orders').send({ customerName: 'Buyer', customerEmail: 'buyer@example.com', customerPhone: '9999999999', shippingAddress: 'Address', items: [{ productId: item.id, weight: item.weight, quantity: 1, price: 1 }], totalAmount: 1 });
  assert.equal(response.status, 201);
  assert.equal(response.body.razorpayAmount, 18000);
  assert.equal((await Product.findById(item.id)).stock, 2);
});

test('webhooks validate signatures, process captured and failed events, reject wrong links, and ignore duplicates safely', async () => {
  const item = await product({ stock: 3 });
  const capturedOrder = await pendingPaymentOrder(item);
  const invalid = await request(app).post('/api/payment/webhook').set('x-razorpay-signature', 'bad').send(JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: razorpayMock.payment } } }));
  assert.equal(invalid.status, 400);
  const captured = await webhookRequest('payment.captured', razorpayMock.payment, 'event-captured');
  assert.equal(captured.status, 200);
  assert.equal((await Product.findById(item.id)).stock, 3);
  const duplicate = await webhookRequest('payment.captured', razorpayMock.payment, 'event-captured');
  assert.equal(duplicate.status, 200);
  assert.equal((await Product.findById(item.id)).stock, 3);
  assert.equal(await PaymentEvent.countDocuments({ eventId: 'event-captured' }), 1);
  assert.equal((await Order.findById(capturedOrder.id)).paymentStatus, 'Paid');

  const failedItem = await product({ stock: 1 });
  const failedOrder = await pendingPaymentOrder(failedItem, { razorpayOrderId: 'order_failed' });
  razorpayMock.order = { ...razorpayMock.order, id: 'order_failed' };
  razorpayMock.payment = { id: 'pay_failed', order_id: 'order_failed', amount: 18000, currency: 'INR', status: 'failed' };
  const failed = await webhookRequest('payment.failed', razorpayMock.payment, 'event-failed');
  assert.equal(failed.status, 200);
  assert.equal((await Order.findById(failedOrder.id)).paymentStatus, 'Failed');
  razorpayMock.payment = { ...razorpayMock.payment, status: 'captured' };
  assert.equal((await webhookRequest('payment.captured', razorpayMock.payment, 'event-out-of-order')).status, 409);

  const unknown = await webhookRequest('payment.authorized', razorpayMock.payment, 'event-unknown');
  assert.equal(unknown.status, 200);
  razorpayMock.payment = { ...razorpayMock.payment, order_id: 'wrong-order' };
  const wrongLink = await webhookRequest('payment.failed', razorpayMock.payment, 'event-wrong-link');
  assert.equal(wrongLink.status, 400);
  razorpayMock.order = { id: 'order_test', amount: 18000, currency: 'INR' };
  razorpayMock.payment = { ...razorpayMock.payment, order_id: 'order_test' };
});

test('web push notification endpoints support VAPID public key, authenticated subscribe, status, preferences, and unsubscribe', async () => {
  const { user, token } = await register('pushuser@example.com', 'password123', 'Customer');
  const PushSubscription = require('../models/PushSubscription');

  // 1. Get VAPID public key
  const vapidRes = await request(app).get('/api/notifications/vapid-public-key');
  assert.equal(vapidRes.status, 200);
  assert.ok(vapidRes.body.publicKey);

  // 2. Subscribe endpoint
  const subPayload = {
    subscription: {
      endpoint: 'https://fcm.googleapis.com/fcm/send/test-endpoint-12345',
      expirationTime: null,
      keys: {
        p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYx_cqShStjhIr2KsDxqcgTHhMCrKKprCmUehMIBUIDPnhc',
        auth: 'tBHItJI5svbpez7KI4CCXg',
      },
    },
    userAgent: 'Mozilla/5.0 TestBrowser',
    deviceType: 'Desktop',
    preferences: {
      orderUpdates: true,
      paymentUpdates: true,
      deliveryUpdates: true,
      promotional: false,
    },
  };

  const subRes = await request(app)
    .post('/api/notifications/subscribe')
    .set('Authorization', `Bearer ${token}`)
    .send(subPayload);

  assert.equal(subRes.status, 201);
  assert.equal(subRes.body.success, true);
  assert.equal(await PushSubscription.countDocuments({ endpoint: subPayload.subscription.endpoint }), 1);

  // 3. Status check
  const statusRes = await request(app)
    .get('/api/notifications/status')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.data.isSubscribed, true);
  assert.equal(statusRes.body.data.subscriptionCount, 1);

  // 4. Update preferences
  const prefRes = await request(app)
    .put('/api/notifications/preferences')
    .set('Authorization', `Bearer ${token}`)
    .send({ promotional: true, deliveryUpdates: false });

  assert.equal(prefRes.status, 200);
  const updatedSub = await PushSubscription.findOne({ endpoint: subPayload.subscription.endpoint });
  assert.equal(updatedSub.preferences.promotional, true);
  assert.equal(updatedSub.preferences.deliveryUpdates, false);

  // 5. Unsubscribe
  const unsubRes = await request(app)
    .delete('/api/notifications/subscribe')
    .set('Authorization', `Bearer ${token}`)
    .send({ endpoint: subPayload.subscription.endpoint });

  assert.equal(unsubRes.status, 200);
  assert.equal(await PushSubscription.countDocuments({ endpoint: subPayload.subscription.endpoint }), 0);
});

test('GET /api/orders/:id/invoice generates clean PDF invoice with valid headers and without errors', async () => {
  const user = await User.create({
    name: 'Invoice Customer',
    email: 'invoice.customer@example.com',
    phone: '9876543210',
    password: 'password123',
  });
  const token = jwt.sign({ id: user._id, role: 'Customer', email: user.email }, process.env.JWT_SECRET);

  const order = await Order.create({
    user: user._id,
    orderNumber: 'SKT-TEST-INV-001',
    customerName: user.name,
    customerEmail: user.email,
    customerPhone: user.phone,
    shippingAddress: 'peons colony, Kalpana Theatre, opposite Edayarpalayam - Koundampalayam Road, Coimbatore',
    items: [
      { productId: new mongoose.Types.ObjectId(), name: 'Vegan Mock Mutton', weight: '1 KG', price: 350, quantity: 2 },
    ],
    totalAmount: 700,
    paymentMethod: 'Razorpay (Online)',
    paymentStatus: 'Paid',
    status: 'Confirmed',
  });

  const invoiceRes = await request(app)
    .get(`/api/orders/${order._id}/invoice`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(invoiceRes.status, 200);
  assert.equal(invoiceRes.headers['content-type'], 'application/pdf');
  assert.ok(invoiceRes.body.length > 500, 'PDF buffer should be non-empty');
  assert.ok(invoiceRes.headers['content-disposition'].includes('Invoice-SKT-TEST-INV-001.pdf'));
});
