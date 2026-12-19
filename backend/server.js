const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });


const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { retryDueNotifications } = require('./services/notificationService');
const cacheService = require('./services/cacheService');
const socketService = require('./services/socketService');
const compression = require('compression');

const app = express();
const server = http.createServer(app);

// Enable gzip/deflate compression for JSON and text payloads
app.use(compression({
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  },
}));

// Initialize Socket.io
socketService.init(server);

app.set('trust proxy', 1);

// Middleware: Resilient CORS supporting custom domain, Vercel previews & localhost
const defaultTrustedOrigins = [
  'https://buy.tnmockmeat.com',
  'https://www.buy.tnmockmeat.com',
  'http://buy.tnmockmeat.com',
  'http://www.buy.tnmockmeat.com',
  'https://tnmockmeat.com',
  'https://www.tnmockmeat.com',
  'http://tnmockmeat.com',
  'http://www.tnmockmeat.com',
  'http://localhost:3000',
  'http://localhost:3005',
];

const customEnvOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOriginsSet = new Set([...defaultTrustedOrigins, ...customEnvOrigins]);

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (like server-to-server, curl, Postman, health checks)
    if (!origin) return callback(null, true);

    const cleanOrigin = origin.trim().replace(/\/+$/, '');
    if (allowedOriginsSet.has(cleanOrigin)) {
      return callback(null, true);
    }

    // Allow any tnmockmeat.com subdomains, *.vercel.app, and localhost on any port
    if (
      cleanOrigin.endsWith('.tnmockmeat.com') ||
      cleanOrigin.endsWith('tnmockmeat.com') ||
      cleanOrigin.endsWith('.vercel.app') ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanOrigin)
    ) {
      return callback(null, true);
    }

    return callback(new Error(`Origin ${origin} is not allowed by CORS policy`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id', 'x-razorpay-signature', 'x-razorpay-event-id'],
}));
app.options('*', cors());
app.use((req, res, next) => {
  req.requestId = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    if (res.statusCode >= 400 || durationMs >= 500) {
      console.log(JSON.stringify({ requestId: req.requestId, method: req.method, path: req.path, status: res.statusCode, durationMs }));
    }
  });
  next();
});
app.use(express.json({
  limit: '100kb',
  verify: (req, res, buffer) => {
    if (req.originalUrl === '/api/payment/webhook') req.rawBody = Buffer.from(buffer);
  },
}));

// Global Rate Limiting
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 requests per windowMs
  message: { success: false, error: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false }));
app.use('/api/payment', rateLimit({ windowMs: 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false }));

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  const cacheStatus = cacheService.getStatus();
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? 'ready' : 'starting',
    database: connected ? 'connected' : 'connecting',
    cache: cacheStatus,
  });
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health' || mongoose.connection.readyState === 1) return next();
  res.set('Retry-After', '3');
  return res.status(503).json({ success: false, error: 'Backend is starting; database is not ready yet.' });
});

// Routes
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/payment', require('./routes/paymentRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));

// Serve Uploads folder as static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Root endpoint test
app.get('/', (req, res) => {
  res.json({
    name: 'Sakthi Frozen Foods API Backend',
    status: 'Running',
    version: '1.0.0',
    endpoints: [
      '/api/products',
      '/api/orders',
      '/api/users',
    ],
  });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

function startServer() {
  const serverInstance = server.listen(PORT, () => {
    console.log(`Sakthi Frozen Foods Backend API running on port ${PORT}`);
  });

  let retryTimer;
  let retrying = false;
  const connectWithRetry = async () => {
    if (retrying || mongoose.connection.readyState === 1) return;
    retrying = true;
    try {
      await connectDB();
      console.log('Backend database is ready.');
      if (!retryTimer) {
        const { processPendingRewards } = require('./services/rewardService');
        const runNotificationRetry = () => {
          retryDueNotifications().catch((error) => console.error(JSON.stringify({ type: 'notification_retry_worker_failure', error: error.message })));
          processPendingRewards().catch((error) => console.error('Reward processing retry error:', error.message));
        };
        runNotificationRetry();
        retryTimer = setInterval(runNotificationRetry, 30 * 1000);
        retryTimer.unref();

        // 🕒 Background cleanup: auto-expire stale pending checkout sessions (>30 mins)
        const orderRoutes = require('./routes/orderRoutes');
        if (typeof orderRoutes.autoExpirePendingOrders === 'function') {
          const runOrderExpiryCleanup = () => {
            orderRoutes.autoExpirePendingOrders().catch((err) => console.error('Order expiry cleanup error:', err.message));
          };
          runOrderExpiryCleanup();
          const orderExpiryTimer = setInterval(runOrderExpiryCleanup, 5 * 60 * 1000);
          orderExpiryTimer.unref();
        }

        // ⚡ Warm L1 cache immediately after DB connects
        // This ensures the very first user request is served from memory (<1ms)
        const Product = require('./models/Product');
        const Category = require('./models/Category');
        const Review = require('./models/Review');
        cacheService.warmUp([
          {
            key: 'sakthi:products:all:all:1:50',
            ttl: 300,
            fetcherFn: async () => {
              const products = await Product.find()
                .select('code name weight mrp price category description stock image isPopular variants')
                .sort({ code: 1 }).limit(50).lean();
              return { products, total: products.length, page: 1 };
            },
          },
          {
            key: 'sakthi:categories:all',
            ttl: 600,
            fetcherFn: async () => {
              const cats = await Category.find().sort({ createdAt: 1 }).lean();
              return cats.length ? cats.map((c) => ({ id: c._id.toString(), name: c.name, description: c.description || '', image: c.image || '', icon: c.icon || 'List' })) : [];
            },
          },
          {
            key: 'sakthi:reviews:all',
            ttl: 600,
            fetcherFn: async () => Review.find().sort({ createdAt: -1 }).limit(50).lean(),
          },
        ]).catch((e) => console.warn('Cache warmup error:', e.message));
      }
    } catch (error) {
      console.error(`Backend database is not ready; retrying shortly: ${error.message}`);
    } finally {
      retrying = false;
      if (mongoose.connection.readyState !== 1) {
        const retry = setTimeout(connectWithRetry, 3000);
        retry.unref();
      }
    }
  };
  void connectWithRetry();
  return serverInstance;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, server, startServer };
