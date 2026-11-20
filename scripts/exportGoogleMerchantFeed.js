const fs = require('fs');
const path = require('path');

async function exportProducts() {
  try {
    const res = await fetch('https://sakthi-frozen-foods-e-commerce-k3um.onrender.com/api/products?limit=100');
    const json = await res.json();
    const products = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);

    console.log(`Successfully fetched ${products.length} products.`);

    const headers = [
      'id',
      'title',
      'description',
      'link',
      'image_link',
      'availability',
      'price',
      'brand',
      'condition',
      'google_product_category'
    ];

    function cleanField(val) {
      if (val === null || val === undefined) return '';
      let str = String(val).replace(/[\r\n\t]+/g, ' ').trim();
      if (str.includes(',') || str.includes('"')) {
        str = '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    }

    const csvLines = [headers.join(',')];
    const tsvLines = [headers.join('\t')];

    for (const p of products) {
      const productId = p.code || p.id || p._id || 'PROD';
      const weightSuffix = p.weight ? ` (${p.weight})` : '';
      const title = (p.name || 'Product') + weightSuffix;
      const description = p.description || `${title} - Premium frozen food from Sakthi Frozen Foods.`;
      const link = `https://buy.tnmockmeat.com/product/${p.id || p._id || productId}`;
      const image_link = p.image || '';
      const inStock = p.isAvailable !== false && (p.stock === undefined || p.stock > 0);
      const availability = inStock ? 'in_stock' : 'out_of_stock';
      const price = `${p.price || 0} INR`;
      const brand = 'Sakthi Frozen Foods';
      const condition = 'new';
      const category = 'Food, Beverages & Tobacco > Food Items';

      csvLines.push([
        cleanField(productId),
        cleanField(title),
        cleanField(description),
        cleanField(link),
        cleanField(image_link),
        cleanField(availability),
        cleanField(price),
        cleanField(brand),
        cleanField(condition),
        cleanField(category)
      ].join(','));

      tsvLines.push([
        productId,
        title.replace(/\t/g, ' '),
        description.replace(/\t/g, ' '),
        link,
        image_link,
        availability,
        price,
        brand,
        condition,
        category
      ].join('\t'));
    }

    const csvPath = path.join(__dirname, '..', 'public', 'google-merchant-products.csv');
    const tsvPath = path.join(__dirname, '..', 'public', 'google-merchant-products.tsv');
    const rootCsvPath = path.join(__dirname, '..', 'google_merchant_products.csv');

    fs.writeFileSync(csvPath, csvLines.join('\n'), 'utf8');
    fs.writeFileSync(tsvPath, tsvLines.join('\n'), 'utf8');
    fs.writeFileSync(rootCsvPath, csvLines.join('\n'), 'utf8');

    console.log(`Saved CSV to: ${csvPath}`);
    console.log(`Saved TSV to: ${tsvPath}`);
    console.log(`Saved Root CSV to: ${rootCsvPath}`);
  } catch (err) {
    console.error('Error generating Google Merchant Feed:', err);
  }
}

exportProducts();
