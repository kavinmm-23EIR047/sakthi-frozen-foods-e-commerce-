const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const COMPANY_NAME = 'SAKTHI FROZEN FOODS';
const COMPANY_TAGLINE = '100% Plant-Based Meat & Vegan Delicacies';
const COMPANY_EMAIL = process.env.EMAIL_FROM || 'sakthifrozenfoods@gmail.com';
const COMPANY_PHONE = '+91 80563 89214';
const COMPANY_ADDRESS = 'peons colony, Kalpana Theatre, opposite Edayarpalayam - Koundampalayam Road, Koundampalayam, Coimbatore, Tamil Nadu - 641030, India';
const FSSAI_LIC_NO = '12421008000456';
const WEBSITE_URL = 'buy.tnmockmeat.com';

/**
 * Convert number into formal Indian Currency Words (e.g. "Four Hundred Sixteen and Fifty Paise")
 */
function numberToWords(num) {
  if (!num || num === 0) return 'Zero';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertHundreds(n) {
    let str = '';
    if (n >= 100) { str += ones[Math.floor(n / 100)] + ' Hundred '; n %= 100; }
    if (n >= 20) { str += tens[Math.floor(n / 10)] + ' '; n %= 10; }
    if (n > 0) { str += ones[n] + ' '; }
    return str.trim();
  }

  const integer = Math.floor(num);
  const decimal = Math.round((num - integer) * 100);
  let result = '';

  if (integer >= 10000000) result += convertHundreds(Math.floor(integer / 10000000)) + ' Crore ';
  const lakh = Math.floor((integer % 10000000) / 100000);
  if (lakh > 0) result += convertHundreds(lakh) + ' Lakh ';
  const thousand = Math.floor((integer % 100000) / 1000);
  if (thousand > 0) result += convertHundreds(thousand) + ' Thousand ';
  const hundred = integer % 1000;
  if (hundred > 0) result += convertHundreds(hundred);

  result = result.trim();
  if (decimal > 0) {
    result += ' and ' + convertHundreds(decimal) + ' Paise';
  }
  return result || 'Zero';
}

function getLogoPath() {
  const possiblePaths = [
    // Same logo, resized for print (~25 KB instead of ~750 KB) so invoice PDFs stay light.
    path.join(__dirname, '../assets/invoice-logo.png'),
    path.join(__dirname, '../../public/logo.png'),
    path.join(__dirname, '../../logo.png'),
    path.join(process.cwd(), 'public/logo.png'),
    path.join(process.cwd(), 'logo.png'),
    path.join(process.cwd(), '../public/logo.png'),
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const money = (value) => `INR ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDateTime = (value, withTime = false) => {
  const date = new Date(value || Date.now());
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: true } : {}),
    timeZone: 'Asia/Kolkata',
  });
};

const DELIVERY_MODE_LABEL = {
  BIKE: 'Local bike delivery (Coimbatore)',
  BUS: 'Bus parcel service',
  TRAVELS: 'Travels parcel service',
};

/**
 * Generate a clean, full-page A4 Tax Invoice PDF buffer for an order.
 * Long item lists flow onto extra pages; the footer always sits at the bottom of the last page.
 * @param {Object} order - Order document
 * @returns {Promise<Buffer>}
 */
function generateInvoicePdf(order) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 36,
        size: 'A4',
        bufferPages: true,
        info: {
          Title: `Tax Invoice - ${order.orderNumber}`,
          Author: 'Sakthi Frozen Foods',
          Subject: `Tax Invoice for Order #${order.orderNumber}`,
        },
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      // ─── Design tokens ──────────────────────────────────────────────────────
      const C_PRIMARY = '#50563D';
      const C_ACCENT = '#656B4F';
      const C_DARK = '#1E201D';
      const C_MUTED = '#5B6356';
      const C_SOFT = '#8A9285';
      const C_LIGHT_BG = '#F4F7F0';
      const C_BORDER = '#D4DBC9';
      const C_WHITE = '#FFFFFF';
      const C_GREEN = '#15803D';
      const C_RED = '#B91C1C';
      const C_ORANGE = '#B4541B';

      const pageWidth = doc.page.width; // 595.28
      const pageHeight = doc.page.height; // 841.89
      const M = 36;
      const W = pageWidth - M * 2;
      const FOOTER_H = 118;
      const bottomLimit = pageHeight - M - FOOTER_H - 6;

      const isPaid = order.paymentStatus === 'Paid';
      const isRefunded = order.paymentStatus === 'Refunded';
      const items = order.items || [];
      const itemsSubtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0);
      const subtotal = order.subtotal ?? itemsSubtotal;
      const discount = Number(order.discountAmount) || 0;
      const deliveryFee = Number(order.deliveryFee) || 0;
      const convFee = Number(order.convenienceFee) || 0;
      const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);

      const sectionTitle = (title, x, y, width) => {
        doc.fillColor(C_ACCENT).fontSize(7.5).font('Helvetica-Bold').text(title.toUpperCase(), x, y, { width, characterSpacing: 0.6 });
        doc.rect(x, y + 12, width, 0.75).fill(C_BORDER);
        return y + 19;
      };

      const labelValue = (label, value, x, y, width, opts = {}) => {
        const LW = 58;
        doc.fillColor(C_SOFT).fontSize(7.5).font('Helvetica').text(label, x, y, { width: LW });
        doc.fillColor(opts.color || C_DARK).fontSize(8).font(opts.bold ? 'Helvetica-Bold' : 'Helvetica');
        const h = doc.heightOfString(value, { width: width - LW });
        doc.text(value, x + LW, y, { width: width - LW });
        return y + Math.max(12, h + 3);
      };

      // ─── 1. HEADER: brand (left) + invoice meta (right) ─────────────────────
      const drawHeader = () => {
        let y = M;
        const logoPath = getLogoPath();
        let textX = M;
        if (logoPath) {
          try {
            doc.image(logoPath, M, y, { fit: [70, 70], align: 'center', valign: 'center' });
            textX = M + 82;
          } catch (e) {
            // continue without logo
          }
        }
        const metaW = 190;
        const metaX = pageWidth - M - metaW;
        const brandW = metaX - textX - 16;

        doc.fillColor(C_PRIMARY).fontSize(17).font('Helvetica-Bold').text(COMPANY_NAME, textX, y, { width: brandW });
        doc.fillColor(C_ACCENT).fontSize(8.5).font('Helvetica-Bold').text(COMPANY_TAGLINE, textX, y + 21, { width: brandW });
        doc.fillColor(C_MUTED).fontSize(7.5).font('Helvetica').text(COMPANY_ADDRESS, textX, y + 35, { width: brandW, lineGap: 1.5 });
        let by = doc.y + 3;
        doc.fillColor(C_MUTED).fontSize(7.5).font('Helvetica').text(`Phone: ${COMPANY_PHONE}   |   Email: ${COMPANY_EMAIL}`, textX, by, { width: brandW });
        by = doc.y + 2;
        doc.fillColor(C_PRIMARY).fontSize(7.5).font('Helvetica-Bold').text(`FSSAI Lic. No: ${FSSAI_LIC_NO}   |   State: Tamil Nadu (33)`, textX, by, { width: brandW });
        by = doc.y + 2;
        doc.fillColor(C_ACCENT).fontSize(7.5).font('Helvetica-Bold').text(`Website: ${WEBSITE_URL}`, textX, by, { width: brandW });
        const brandBottom = doc.y;

        // Meta block
        doc.fillColor(C_PRIMARY).fontSize(20).font('Helvetica-Bold').text('TAX INVOICE', metaX, y - 2, { width: metaW, align: 'right' });
        const pill = isRefunded ? 'REFUNDED' : isPaid ? 'PAID' : 'PAYMENT PENDING';
        const pillColor = isRefunded ? C_ORANGE : isPaid ? C_GREEN : C_RED;
        doc.fontSize(7.5).font('Helvetica-Bold');
        const pillW = doc.widthOfString(pill) + 16;
        doc.roundedRect(pageWidth - M - pillW, y + 24, pillW, 15, 7.5).fill(pillColor);
        doc.fillColor(C_WHITE).text(pill, pageWidth - M - pillW, y + 28, { width: pillW, align: 'center' });

        const meta = [
          ['Invoice No', order.orderNumber || '-'],
          ['Invoice Date', formatDateTime(order.paymentVerifiedAt || order.createdAt)],
          ['Order Placed', formatDateTime(order.createdAt, true)],
          ['Payment Mode', order.paymentMethod || 'Razorpay (Online)'],
        ];
        let my = y + 46;
        meta.forEach(([label, value]) => {
          doc.fillColor(C_SOFT).fontSize(7.5).font('Helvetica').text(label, metaX, my, { width: 70 });
          doc.fillColor(C_DARK).fontSize(8).font('Helvetica-Bold').text(value, metaX + 70, my, { width: metaW - 70, align: 'right' });
          my += 12;
        });

        const headerBottom = Math.max(brandBottom, my, y + 72) + 10;
        doc.rect(M, headerBottom, W, 2).fill(C_ACCENT);
        return headerBottom + 14;
      };

      const drawContinuationHeader = () => {
        doc.fillColor(C_PRIMARY).fontSize(11).font('Helvetica-Bold').text(COMPANY_NAME, M, M);
        doc.fillColor(C_MUTED).fontSize(8).font('Helvetica').text(`Tax Invoice ${order.orderNumber} (continued)`, M, M + 2, { width: W, align: 'right' });
        doc.rect(M, M + 18, W, 1).fill(C_ACCENT);
        return M + 30;
      };

      let y = drawHeader();

      // ─── 2. PARTY & DELIVERY DETAILS (three columns) ────────────────────────
      const colGap = 14;
      const colW = (W - colGap * 2) / 3;
      const cols = [M, M + colW + colGap, M + (colW + colGap) * 2];
      const location = [order.city, order.district, order.state].filter(Boolean).join(', ');

      let c1 = sectionTitle('Billed To', cols[0], y, colW);
      doc.fillColor(C_DARK).fontSize(9.5).font('Helvetica-Bold').text(order.customerName || 'Customer', cols[0], c1, { width: colW });
      doc.fillColor(C_MUTED).fontSize(8).font('Helvetica')
        .text(`+91 ${order.customerPhone || '-'}`, cols[0], doc.y + 3, { width: colW })
        .text(order.customerEmail || '-', cols[0], doc.y + 2, { width: colW });
      c1 = doc.y;

      let c2 = sectionTitle('Shipped To', cols[1], y, colW);
      const shipAddress = String(order.shippingAddress || '').replace(/\s*\[[^\]]*pin:[^\]]*\]\s*$/i, '');
      doc.fillColor(C_DARK).fontSize(9.5).font('Helvetica-Bold').text(order.customerName || 'Customer', cols[1], c2, { width: colW });
      doc.fillColor(C_MUTED).fontSize(8).font('Helvetica').text(shipAddress || '-', cols[1], doc.y + 3, { width: colW, lineGap: 1 });
      if (order.landmark && !shipAddress.includes(order.landmark)) {
        doc.text(`Landmark: ${order.landmark}`, cols[1], doc.y + 2, { width: colW });
      }
      if (order.pincode && !shipAddress.includes(order.pincode)) {
        doc.text(`PIN: ${order.pincode}`, cols[1], doc.y + 2, { width: colW });
      }
      c2 = doc.y;

      let c3 = sectionTitle('Delivery & Payment', cols[2], y, colW);
      c3 = labelValue('Delivery', DELIVERY_MODE_LABEL[order.deliveryMode] || 'Cold-chain delivery', cols[2], c3, colW);
      if (location) c3 = labelValue('Destination', location, cols[2], c3, colW);
      if (Number(order.distanceKm) > 0) c3 = labelValue('Distance', `${Number(order.distanceKm).toFixed(1)} km from store`, cols[2], c3, colW);
      c3 = labelValue('Packaging', '-18°C cold chain', cols[2], c3, colW);
      c3 = labelValue('Payment', isRefunded ? 'Refunded' : isPaid ? 'Received' : 'Pending', cols[2], c3, colW, { bold: true, color: isRefunded ? C_ORANGE : isPaid ? C_GREEN : C_RED });
      if (order.razorpayPaymentId) c3 = labelValue('Txn ID', order.razorpayPaymentId, cols[2], c3, colW);

      y = Math.max(c1, c2, c3) + 14;

      // ─── 3. ITEMS TABLE ─────────────────────────────────────────────────────
      const col = {
        num: { x: M, w: 26 },
        desc: { x: M + 26, w: 225 },
        pack: { x: M + 251, w: 70 },
        qty: { x: M + 321, w: 40 },
        rate: { x: M + 361, w: 85 },
        amount: { x: M + 446, w: W - 446 },
      };

      const drawTableHeader = () => {
        doc.rect(M, y, W, 24).fill(C_ACCENT);
        doc.fillColor(C_WHITE).fontSize(7.5).font('Helvetica-Bold')
          .text('#', col.num.x, y + 8, { width: col.num.w, align: 'center' })
          .text('ITEM DESCRIPTION', col.desc.x + 6, y + 8, { width: col.desc.w - 6 })
          .text('PACK SIZE', col.pack.x, y + 8, { width: col.pack.w, align: 'center' })
          .text('QTY', col.qty.x, y + 8, { width: col.qty.w, align: 'center' })
          .text('UNIT PRICE', col.rate.x, y + 8, { width: col.rate.w - 8, align: 'right' })
          .text('AMOUNT', col.amount.x, y + 8, { width: col.amount.w - 8, align: 'right' });
        y += 24;
      };

      drawTableHeader();
      items.forEach((item, index) => {
        const name = item.name || 'Plant-Based Food Product';
        doc.fontSize(9).font('Helvetica-Bold');
        const nameH = doc.heightOfString(name, { width: col.desc.w - 12 });
        const rowH = Math.max(24, nameH + 13);

        if (y + rowH > bottomLimit) {
          doc.addPage();
          y = drawContinuationHeader();
          drawTableHeader();
        }

        if (index % 2 === 1) doc.rect(M, y, W, rowH).fill(C_LIGHT_BG);
        doc.rect(M, y + rowH - 0.75, W, 0.75).fill(C_BORDER);

        const mid = y + rowH / 2 - 4;
        const qty = Number(item.quantity || 1);
        const price = Number(item.price || 0);

        doc.fillColor(C_SOFT).fontSize(8.5).font('Helvetica-Bold').text(String(index + 1), col.num.x, mid, { width: col.num.w, align: 'center' });
        doc.fillColor(C_DARK).fontSize(9).font('Helvetica-Bold').text(name, col.desc.x + 6, y + (rowH - nameH) / 2 + 0.5, { width: col.desc.w - 12 });
        doc.fillColor(C_MUTED).fontSize(8.5).font('Helvetica-Bold').text(item.weight || '-', col.pack.x, mid, { width: col.pack.w, align: 'center' });
        doc.fillColor(C_DARK).fontSize(8.5).font('Helvetica-Bold').text(String(qty), col.qty.x, mid, { width: col.qty.w, align: 'center' });
        doc.fillColor(C_DARK).fontSize(8.5).font('Helvetica').text(money(price), col.rate.x, mid, { width: col.rate.w - 8, align: 'right' });
        doc.fillColor(C_PRIMARY).fontSize(8.5).font('Helvetica-Bold').text(money(price * qty), col.amount.x, mid, { width: col.amount.w - 8, align: 'right' });
        y += rowH;
      });

      doc.fillColor(C_SOFT).fontSize(7.5).font('Helvetica')
        .text('All products are 100% vegetarian frozen plant-based foods.', M, y + 6, { width: W / 2 });
      doc.fillColor(C_MUTED).fontSize(7.5).font('Helvetica')
        .text(`${items.length} product${items.length === 1 ? '' : 's'}  |  ${totalQty} unit${totalQty === 1 ? '' : 's'}`, M, y + 6, { width: W, align: 'right' });
      y += 30;

      // ─── 4. AMOUNT IN WORDS + GUIDELINES (left) & TOTALS (right) ────────────────────────────────────────
      const summaryRows = [['Items subtotal', money(subtotal)]];
      if (discount > 0) summaryRows.push([`Coupon discount${order.couponCode ? ` (${order.couponCode})` : ''}`, `- ${money(discount)}`, C_ORANGE]);
      summaryRows.push(['Cold-chain delivery', deliveryFee === 0 ? 'FREE' : money(deliveryFee), deliveryFee === 0 ? C_GREEN : null]);
      if (convFee > 0) summaryRows.push(['Convenience fee (2.5%)', money(convFee)]);
      summaryRows.push(['GST (food products)', 'Inclusive in MRP', C_SOFT]);

      const summaryW = 230;
      const summaryX = pageWidth - M - summaryW;
      const summaryH = summaryRows.length * 16 + 16 + 38 + (isPaid ? 16 : 0);
      const leftW = W - summaryW - 16;

      const guideLines = [
        'Store immediately at -18°C or colder as soon as the parcel arrives.',
        'Keep the product sealed in its food-grade packaging until you are ready to cook.',
        'Thaw only the quantity you need; do not refreeze once thawed.',
        'Cook thoroughly and follow the preparation directions on each pack.',
      ];
      const wordsText = `Indian Rupees ${numberToWords(Number(order.totalAmount) || 0)} Only`;
      doc.fontSize(9.5).font('Helvetica-BoldOblique');
      const wordsH = doc.heightOfString(wordsText, { width: leftW, lineGap: 1.5 });
      doc.fontSize(7.6).font('Helvetica');
      const guideH = guideLines.reduce((h, line) => h + doc.heightOfString(line, { width: leftW - 34 }) + 3, 0) + 34;
      const leftH = 19 + wordsH + 10 + guideH;
      const blockH = Math.max(summaryH, leftH);

      if (y + blockH > bottomLimit) {
        doc.addPage();
        y = drawContinuationHeader();
      }

      // Totals card (right)
      doc.roundedRect(summaryX, y, summaryW, summaryH, 6).lineWidth(0.75).fillAndStroke(C_WHITE, C_BORDER);
      let sy = y + 10;
      summaryRows.forEach(([label, value, color]) => {
        doc.fillColor(C_MUTED).fontSize(8).font('Helvetica').text(label, summaryX + 12, sy, { width: 120 });
        doc.fillColor(color || C_DARK).fontSize(8.5).font('Helvetica-Bold').text(value, summaryX + 110, sy, { width: summaryW - 122, align: 'right' });
        sy += 16;
      });
      sy += 4;
      doc.roundedRect(summaryX + 6, sy, summaryW - 12, 30, 5).fill(C_ACCENT);
      doc.fillColor(C_WHITE).fontSize(9).font('Helvetica-Bold').text('TOTAL AMOUNT', summaryX + 16, sy + 11);
      doc.fillColor(C_WHITE).fontSize(12.5).font('Helvetica-Bold').text(money(order.totalAmount), summaryX + 100, sy + 9, { width: summaryW - 116, align: 'right' });
      if (isPaid) {
        doc.fillColor(C_GREEN).fontSize(7.5).font('Helvetica-Bold')
          .text(`Amount received on ${formatDateTime(order.paymentVerifiedAt || order.updatedAt || order.createdAt)}`, summaryX + 12, sy + 37, { width: summaryW - 24, align: 'right' });
      }

      // Left column
      let ly = sectionTitle('Amount in words', M, y, leftW);
      doc.fillColor(C_PRIMARY).fontSize(9.5).font('Helvetica-BoldOblique').text(wordsText, M, ly, { width: leftW, lineGap: 1.5 });
      ly += wordsH + 10;
      doc.roundedRect(M, ly, leftW, guideH, 6).fill(C_LIGHT_BG);
      doc.fillColor(C_ACCENT).fontSize(7.8).font('Helvetica-Bold').text('COLD STORAGE & QUALITY GUIDELINES', M + 12, ly + 10, { width: leftW - 24 });
      let gy = ly + 25;
      guideLines.forEach((line) => {
        doc.circle(M + 15, gy + 3.4, 1.5).fill(C_ACCENT);
        doc.fillColor(C_MUTED).fontSize(7.6).font('Helvetica').text(line, M + 22, gy, { width: leftW - 34 });
        gy = doc.y + 3;
      });

      // ─── 6. FOOTER (bottom of the last page) ────────────────────────────────
      const fy = pageHeight - M - FOOTER_H;
      const declaration = 'Declaration: We declare that this invoice shows the actual price of the 100% vegetarian plant-based mock meat products described and that all particulars are true and correct. Taxes and cold-chain charges are included as specified. This is a computer-generated invoice.';
      doc.roundedRect(M, fy, W, 30, 5).lineWidth(0.75).stroke(C_BORDER);
      doc.fillColor(C_MUTED).fontSize(7.1).font('Helvetica').text(declaration, M + 10, fy + 7, { width: W - 20, lineGap: 1 });

      const ty = fy + 40;
      doc.fillColor(C_PRIMARY).fontSize(10).font('Helvetica-Bold').text(`Thank you for shopping with ${COMPANY_NAME}!`, M, ty, { width: W * 0.6 });
      doc.fillColor(C_MUTED).fontSize(7.8).font('Helvetica')
        .text(`Need help with this order? WhatsApp / Call: ${COMPANY_PHONE}`, M, ty + 15, { width: W * 0.6 })
        .text(`Email: ${COMPANY_EMAIL}   |   Storefront: ${WEBSITE_URL}`, M, ty + 26, { width: W * 0.6 })
        .text('Location: Koundampalayam, Coimbatore - 641030', M, ty + 37, { width: W * 0.6 });

      const signW = 170;
      const signX = pageWidth - M - signW;
      doc.fillColor(C_PRIMARY).fontSize(8.5).font('Helvetica-Bold').text(`For ${COMPANY_NAME}`, signX, ty, { width: signW, align: 'right' });
      doc.rect(signX + 40, ty + 29, signW - 40, 0.75).fill(C_SOFT);
      doc.fillColor(C_ACCENT).fontSize(7.5).font('Helvetica-Bold').text('Authorized Signatory', signX, ty + 33, { width: signW, align: 'right' });
      doc.fillColor(C_SOFT).fontSize(6.8).font('Helvetica').text('Computer generated - no signature required', signX, ty + 43, { width: signW, align: 'right' });

      doc.roundedRect(M, pageHeight - M - 18, W, 18, 4).fill(C_LIGHT_BG);
      doc.fillColor(C_MUTED).fontSize(6.8).font('Helvetica')
        .text(`Order Ref: ${order._id || order.id || order.orderNumber}   |   FSSAI Lic: ${FSSAI_LIC_NO}   |   Certified 100% Pure Vegetarian Plant-Based Product Range`, M, pageHeight - M - 12.5, { width: W, align: 'center', lineBreak: false });

      // Page numbers when the invoice runs to more than one page
      const range = doc.bufferedPageRange();
      if (range.count > 1) {
        for (let i = range.start; i < range.start + range.count; i += 1) {
          doc.switchToPage(i);
          doc.page.margins.bottom = 0;
          doc.fillColor(C_SOFT).fontSize(7).font('Helvetica')
            .text(`Page ${i + 1} of ${range.count}`, M, pageHeight - 24, { width: W, align: 'right', lineBreak: false });
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateInvoicePdf,
  numberToWords,
};
