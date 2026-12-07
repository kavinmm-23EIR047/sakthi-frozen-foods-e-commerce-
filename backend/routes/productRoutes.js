const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/authMiddleware');
const cacheService = require('../services/cacheService');
const socketService = require('../services/socketService');
const { broadcastProductUpdate } = require('../services/pushNotificationService');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80);
}

function productInput(body, partial = false) {
  const input = {};
  if (!partial || body.name !== undefined) input.name = String(body.name || '').trim();
  if (!partial || body.category !== undefined) input.category = String(body.category || '').trim();
  if (!partial || body.weight !== undefined) input.weight = String(body.weight || '1 KG').trim();
  if (!partial || body.price !== undefined) input.price = Number(body.price);
  if (!partial || body.mrp !== undefined) input.mrp = Number(body.mrp ?? body.price);
  if (!partial || body.stock !== undefined) input.stock = Number(body.stock);
  if (body.code !== undefined) input.code = String(body.code).trim();
  if (body.description !== undefined) input.description = String(body.description);
  if (body.image !== undefined) input.image = String(body.image);
  if (body.isPopular !== undefined) {
    if (typeof body.isPopular !== 'boolean') return null;
    input.isPopular = body.isPopular;
  }
  if (body.isAvailable !== undefined) {
    if (typeof body.isAvailable !== 'boolean') return null;
    input.isAvailable = body.isAvailable;
  }
  if (body.variants !== undefined) input.variants = body.variants;
  const validVariants = !input.variants || (Array.isArray(input.variants) && input.variants.every((variant) => variant.weight && Number.isFinite(Number(variant.price)) && Number(variant.price) >= 0));

  if (partial) {
    if (Object.keys(input).length === 0) return null;
    if (input.name !== undefined && !input.name) return null;
    if (input.category !== undefined && !input.category) return null;
    if (input.weight !== undefined && !input.weight) return null;
    if (input.price !== undefined && (!Number.isFinite(input.price) || input.price < 0)) return null;
    if (input.mrp !== undefined && (!Number.isFinite(input.mrp) || input.mrp < 0)) return null;
    if (input.stock !== undefined && (!Number.isInteger(input.stock) || input.stock < 0)) return null;
    if (!validVariants) return null;
    return input;
  }

  if (!input.name || !input.category || !input.weight || !Number.isFinite(input.price) || input.price < 0 || !Number.isFinite(input.mrp) || input.mrp < 0 || !Number.isInteger(input.stock) || input.stock < 0 || !validVariants) return null;
  return input;
}

// GET all products (with optional category and search filters, cached via Upstash Redis)
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    const { category, search, vegan, veganOnly: veganOnlyParam, page: pageQuery, limit: limitQuery } = req.query;
    const veganOnly = vegan === 'true' || veganOnlyParam === 'true';
    const page = Math.max(parseInt(pageQuery || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(limitQuery || '100', 10), 1), 200);

    const safeCat = (category || 'all').toLowerCase().trim();
    const safeSearch = (search || '').toLowerCase().trim();
    const cacheKey = `sakthi:products:${safeCat}:${safeSearch}:${veganOnly ? 'vegan' : 'all'}:${page}:${limit}`;

    const { data: responsePayload } = await cacheService.getOrSet(cacheKey, async () => {
      const query = {};
      const andFilters = [];
      if (category && category !== 'All') {
        andFilters.push({ category });
      }
      if (veganOnly) {
        const nonVeganRegex = /(cheese|paneer|dairy|butter|ghee|curd|yogurt|milk|cream|whey|casein|egg|honey|mayo)/i;
        andFilters.push({ category: { $regex: /VEGAN/i } });
        andFilters.push({ name: { $not: nonVeganRegex } });
        andFilters.push({ description: { $not: nonVeganRegex } });
      }
      if (search && String(search).trim()) {
        const cleanSearch = String(search).trim();
        const searchStr = escapeRegex(cleanSearch);
        const fullRegex = { $regex: searchStr, $options: 'i' };
        const words = cleanSearch.split(/\s+/).filter(Boolean).map((w) => escapeRegex(w));
        
        const searchConditions = [
          { name: fullRegex },
          { category: fullRegex },
          { description: fullRegex },
          { code: fullRegex },
        ];

        if (words.length > 1) {
          words.forEach((w) => {
            const wRegex = { $regex: w, $options: 'i' };
            searchConditions.push({ name: wRegex });
            searchConditions.push({ category: wRegex });
            searchConditions.push({ description: wRegex });
          });
        }

        andFilters.push({ $or: searchConditions });
      }
      if (andFilters.length === 1) {
        Object.assign(query, andFilters[0]);
      } else if (andFilters.length > 1) {
        query.$and = andFilters;
      }
      
      const productQuery = Product.find(query)
        .select('code name weight mrp price category description stock isAvailable image isPopular variants')
        .sort({ code: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();
      
      let rawProducts;
      let totalCount;
      if (page === 1) {
        rawProducts = await productQuery;
        if (rawProducts.length < limit) {
          totalCount = rawProducts.length;
        } else {
          totalCount = await Product.countDocuments(query);
        }
      } else {
        [rawProducts, totalCount] = await Promise.all([
          productQuery,
          Product.countDocuments(query)
        ]);
      }

      const products = rawProducts.map((p) => ({
        id: p._id.toString(),
        code: p.code,
        name: p.name,
        weight: p.weight,
        mrp: p.mrp,
        price: p.price,
        category: p.category,
        description: p.description,
        stock: p.stock,
        isAvailable: p.isAvailable ?? p.stock > 0,
        image: p.image,
        isPopular: p.isPopular,
        variants: p.variants || [],
      }));

      return {
        success: true,
        count: products.length,
        total: totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
        data: products,
      };
    }, 300); // 5-minute TTL

    res.json(responsePayload);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Google Shopping XML / Merchant Center Feed
router.get('/google-feed', async (req, res) => {
  try {
    const products = await Product.find({}).lean();
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=300, s-maxage=600');

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">\n';
    xml += '  <channel>\n';
    xml += '    <title>Sakthi Frozen Foods</title>\n';
    xml += '    <link>https://buy.tnmockmeat.com</link>\n';
    xml += '    <description>Sakthi Frozen Foods and TN Mock Meat Online Store</description>\n';

    for (const p of products) {
      const id = p.code || p._id.toString();
      const weightSuffix = p.weight ? ` (${p.weight})` : '';
      const title = (p.name || 'Product') + weightSuffix;
      const description = p.description || `${title} - High protein delicious frozen food from Sakthi Frozen Foods.`;
      const link = `https://buy.tnmockmeat.com/product/${p._id.toString()}`;
      const image = p.image || '';
      const inStock = p.isAvailable !== false && (p.stock === undefined || p.stock > 0);
      const availability = inStock ? 'in_stock' : 'out_of_stock';
      const price = `${Number(p.price || 0).toFixed(2)} INR`;

      xml += '    <item>\n';
      xml += `      <g:id>${id}</g:id>\n`;
      xml += `      <g:title><![CDATA[${title}]]></g:title>\n`;
      xml += `      <g:description><![CDATA[${description}]]></g:description>\n`;
      xml += `      <g:link>${link}</g:link>\n`;
      xml += `      <g:image_link>${image}</g:image_link>\n`;
      xml += `      <g:condition>new</g:condition>\n`;
      xml += `      <g:availability>${availability}</g:availability>\n`;
      xml += `      <g:price>${price}</g:price>\n`;
      xml += `      <g:brand>Sakthi Frozen Foods</g:brand>\n`;
      xml += `      <g:google_product_category>Food, Beverages &amp; Tobacco &gt; Food Items</g:google_product_category>\n`;
      xml += '    </item>\n';
    }

    xml += '  </channel>\n';
    xml += '</rss>';

    return res.send(xml);
  } catch (error) {
    res.status(500).send('Error generating Google Merchant feed');
  }
});

// GET single product by ID or Code (Cached via Upstash Redis)
router.get('/:id', async (req, res) => {
  try {
    const paramId = String(req.params.id || '').trim();
    if (!paramId) return res.status(400).json({ success: false, error: 'Product ID required' });
    res.set('Cache-Control', 'public, max-age=120, s-maxage=600, stale-while-revalidate=1200');

    const cacheKey = `sakthi:product:${paramId}`;

    const { data: responsePayload } = await cacheService.getOrSet(cacheKey, async () => {
      let product = null;
      if (mongoose.isValidObjectId(paramId)) {
        product = await Product.findById(paramId);
      }
      if (!product) {
        product = await Product.findOne({
          $or: [
            { code: paramId },
            { name: new RegExp(`^${escapeRegex(paramId)}$`, 'i') }
          ]
        });
      }
      if (!product) return null;

      return {
        success: true,
        data: {
          id: product._id.toString(),
          code: product.code,
          name: product.name,
          weight: product.weight,
          mrp: product.mrp,
          price: product.price,
          category: product.category,
          description: product.description,
          stock: product.stock,
          isAvailable: product.isAvailable ?? product.stock > 0,
          image: product.image,
          isPopular: product.isPopular,
          variants: product.variants || [],
        }
      };
    }, 600); // 10-minute TTL

    if (!responsePayload) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    res.json(responsePayload);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST new product (Create + Invalidate Cache)
router.post('/', protect, admin, async (req, res) => {
  try {
    const body = req.body || {};
    const input = productInput({ ...body, category: body.category || 'Mutton Alternatives', weight: body.weight || '1 KG', stock: body.stock ?? 50 });
    if (!input) return res.status(400).json({ success: false, error: 'Invalid product data' });
    
    const newProd = await Product.create({
      code: input.code || String(Date.now()), description: '', image: '', isPopular: false, isAvailable: true, variants: [], ...input,
    });

    // Invalidate product & category caches
    await Promise.all([
      cacheService.delPattern('sakthi:products:*'),
      cacheService.delPattern('sakthi:categories:*'),
    ]);

    res.status(201).json({
      success: true,
      data: {
        id: newProd._id.toString(),
        code: newProd.code,
        name: newProd.name,
        weight: newProd.weight,
        mrp: newProd.mrp,
        price: newProd.price,
        category: newProd.category,
        description: newProd.description,
        stock: newProd.stock,
        isAvailable: newProd.isAvailable,
        image: newProd.image,
        isPopular: newProd.isPopular,
        variants: newProd.variants || [],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT update product (Update + Invalidate Cache)
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const input = productInput(req.body || {}, true);
    if (!input) return res.status(400).json({ success: false, error: 'Invalid product data' });
    const updated = await Product.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    // Invalidate specific product and listing caches
    await Promise.all([
      cacheService.del(`sakthi:product:${req.params.id}`),
      cacheService.delPattern('sakthi:products:*'),
      cacheService.delPattern('sakthi:categories:*'),
    ]);

    // Send push notification when In Stock or Best Seller is enabled
    if (input.isPopular === true) {
      broadcastProductUpdate(updated, 'bestSeller').catch((e) => console.error('Push error:', e.message));
    } else if (input.stock !== undefined && input.stock > 0 && req.body.broadcastStock) {
      broadcastProductUpdate(updated, 'backInStock').catch((e) => console.error('Push error:', e.message));
    }

    // Emit real-time product update event to connected clients (like Admin portal)
    socketService.emitEvent('productUpdated', updated);

    res.json({
      success: true,
      data: {
        id: updated._id.toString(),
        code: updated.code,
        name: updated.name,
        weight: updated.weight,
        mrp: updated.mrp,
        price: updated.price,
        category: updated.category,
        description: updated.description,
        stock: updated.stock,
        isAvailable: updated.isAvailable,
        image: updated.image,
        isPopular: updated.isPopular,
        variants: updated.variants || [],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE product (Delete + Invalidate Cache)
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);

    // Invalidate specific product and listing caches
    await Promise.all([
      cacheService.del(`sakthi:product:${req.params.id}`),
      cacheService.delPattern('sakthi:products:*'),
      cacheService.delPattern('sakthi:categories:*'),
    ]);

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
