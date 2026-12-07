const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { v2: cloudinary } = require('cloudinary');

require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

const Category = require('../models/Category');
const Product = require('../models/Product');
const cacheService = require('../services/cacheService');

const SEED_PATH = path.resolve(__dirname, '..', 'data', 'catalogSeed.json');
const CATALOG_IMAGES_DIR = path.resolve(__dirname, '..', '..', 'public', 'assets', 'catalog');
const CLOUDINARY_FOLDER = 'sakthi-frozen-foods/products';

function configureCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

function findLocalImageFile(slug) {
  if (!slug) return null;
  for (const ext of ['.jpg', '.jpeg', '.png', '.webp']) {
    const candidate = path.join(CATALOG_IMAGES_DIR, `${slug}${ext}`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function uploadImageSlug(slug, uploadedMap) {
  if (!slug) return '';
  if (uploadedMap.has(slug)) return uploadedMap.get(slug);

  const filePath = findLocalImageFile(slug);
  if (!filePath) {
    throw new Error(`Image file not found for slug "${slug}" in ${CATALOG_IMAGES_DIR}`);
  }

  const result = await cloudinary.uploader.upload(filePath, {
    folder: CLOUDINARY_FOLDER,
    public_id: slug,
    overwrite: true,
    unique_filename: false,
    resource_type: 'image',
    transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
  });

  const optimizedUrl = cloudinary.url(result.public_id, {
    secure: true,
    version: result.version,
    transformation: [{ fetch_format: 'auto', quality: 'auto:good', width: 900, crop: 'limit' }],
  });

  uploadedMap.set(slug, optimizedUrl);
  return optimizedUrl;
}

async function resolveOrCreateCategory(catSpec, uploadedMap, cloudinaryReady, forceUpload) {
  const existingCategories = await Category.find({}).lean();
  const candidates = [catSpec.name, ...(catSpec.aliases || [])].map((s) => String(s || '').trim().toUpperCase());

  const matched = existingCategories.find((existing) =>
    candidates.includes(String(existing.name || '').trim().toUpperCase())
  );

  if (matched) {
    console.log(`✓ Existing category matched: "${catSpec.name}" -> "${matched.name}"`);
    return matched.name;
  }

  let imageUrl = catSpec.image || '';
  if ((!imageUrl || forceUpload) && catSpec.imageSlug && cloudinaryReady) {
    imageUrl = await uploadImageSlug(catSpec.imageSlug, uploadedMap);
  }

  const created = await Category.create({
    name: catSpec.name,
    description: catSpec.description || '',
    image: imageUrl,
    icon: catSpec.icon || 'Leaf',
  });
  console.log(`+ Created new category: "${created.name}"`);
  return created.name;
}

async function run() {
  const forceUpload = process.argv.includes('--reupload');

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
  const cloudinaryReady = configureCloudinary();
  const uploadedMap = new Map();

  // Seed already-recorded URLs into uploadedMap unless --reupload is passed.
  if (!forceUpload) {
    for (const item of [...(seed.categories || []), ...(seed.products || [])]) {
      if (item.imageSlug && item.image && item.image.startsWith('https://res.cloudinary.com/')) {
        uploadedMap.set(item.imageSlug, item.image);
      }
    }
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log(`Connected to MongoDB: ${mongoose.connection.host}`);

  const resolvedCategoryMap = new Map();
  for (const catSpec of seed.categories || []) {
    const resolvedName = await resolveOrCreateCategory(catSpec, uploadedMap, cloudinaryReady, forceUpload);
    for (const key of [catSpec.name, ...(catSpec.aliases || [])]) {
      resolvedCategoryMap.set(String(key).trim().toUpperCase(), resolvedName);
    }
    if (!catSpec.image && uploadedMap.has(catSpec.imageSlug)) {
      catSpec.image = uploadedMap.get(catSpec.imageSlug);
    }
  }

  let createdCount = 0;
  let updatedCount = 0;

  for (const prodSpec of seed.products || []) {
    const targetCategory =
      resolvedCategoryMap.get(String(prodSpec.category || '').trim().toUpperCase()) || prodSpec.category;

    let imageUrl = prodSpec.image || '';
    if ((!imageUrl || forceUpload) && prodSpec.imageSlug) {
      if (!cloudinaryReady) {
        throw new Error(`Cloudinary credentials are required to upload image for "${prodSpec.name}".`);
      }
      imageUrl = await uploadImageSlug(prodSpec.imageSlug, uploadedMap);
    }
    prodSpec.image = imageUrl;

    const existing = await Product.findOne({
      $or: [
        { code: prodSpec.code },
        { name: new RegExp(`^${prodSpec.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'), category: targetCategory },
      ],
    });

    const payload = {
      code: prodSpec.code,
      name: prodSpec.name,
      weight: prodSpec.weight,
      price: Number(prodSpec.price),
      mrp: Number(prodSpec.mrp || prodSpec.price),
      category: targetCategory,
      description: prodSpec.description || '',
      isAvailable: typeof prodSpec.isAvailable === 'boolean' ? prodSpec.isAvailable : true,
      isPopular: typeof prodSpec.isPopular === 'boolean' ? prodSpec.isPopular : false,
      image: imageUrl,
    };

    if (existing) {
      await Product.findByIdAndUpdate(existing._id, {
        $set: {
          ...payload,
          stock: typeof existing.stock === 'number' ? existing.stock : (prodSpec.stock ?? 50),
        },
      });
      updatedCount++;
      console.log(`↻ Updated product [${payload.code}] ${payload.name} (${payload.category}) - ₹${payload.price}`);
    } else {
      await Product.create({
        ...payload,
        stock: prodSpec.stock ?? 50,
        variants: [],
      });
      createdCount++;
      console.log(`+ Inserted product [${payload.code}] ${payload.name} (${payload.category}) - ₹${payload.price}`);
    }
  }

  // Persist resolved Cloudinary URLs back into catalogSeed.json for reproducible re-seeding.
  fs.writeFileSync(SEED_PATH, `${JSON.stringify(seed, null, 2)}\n`, 'utf8');

  // Clear cached category and product lists so storefronts show new items immediately.
  await Promise.all([
    cacheService.delPattern('sakthi:products:*'),
    cacheService.delPattern('sakthi:categories:*'),
    cacheService.delPattern('sakthi:product:*'),
  ]);

  console.log(`\nDone! Created ${createdCount}, updated ${updatedCount} products. Caches cleared.`);
  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error('Seed failed:', err);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
