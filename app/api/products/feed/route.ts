import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Product from '@/models/Product';

export const dynamic = 'force-dynamic';
export const revalidate = 300; // Cache for 5 minutes

export async function GET() {
  try {
    await connectToDatabase();
    const products = await Product.find({}).lean();

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">\n';
    xml += '  <channel>\n';
    xml += '    <title>Sakthi Frozen Foods</title>\n';
    xml += '    <link>https://buy.tnmockmeat.com</link>\n';
    xml += '    <description>Sakthi Frozen Foods and TN Mock Meat Online Store</description>\n';

    for (const p of products) {
      const pAny = p as any;
      const id = pAny.code || pAny._id?.toString() || 'PROD';
      const weightSuffix = pAny.weight ? ` (${pAny.weight})` : '';
      const title = (pAny.name || 'Product') + weightSuffix;
      const description = pAny.description || `${title} - High protein delicious frozen food from Sakthi Frozen Foods.`;
      const link = `https://buy.tnmockmeat.com/product/${pAny._id?.toString() || id}`;
      const image = pAny.image || '';
      const inStock = pAny.isAvailable !== false && (pAny.stock === undefined || pAny.stock > 0);
      const availability = inStock ? 'in_stock' : 'out_of_stock';
      const price = `${Number(pAny.price || 0).toFixed(2)} INR`;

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

    return new NextResponse(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error: any) {
    console.error('Error generating Google Merchant Feed:', error);
    return new NextResponse('Error generating Google Merchant feed', { status: 500 });
  }
}
