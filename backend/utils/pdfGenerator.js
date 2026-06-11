import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

// Ensure pdfs directory exists
const pdfDir = './uploads/pdfs';
if (!fs.existsSync(pdfDir)) {
  fs.mkdirSync(pdfDir, { recursive: true });
}

export const generatePOorInvoicePDF = (type, documentData, filename) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const outputPath = path.join(pdfDir, filename);
      const writeStream = fs.createWriteStream(outputPath);

      doc.pipe(writeStream);

      // Header Brand
      doc.fillColor('#4f46e5').fontSize(24).text('VendorBridge ERP', 50, 45);
      doc.fillColor('#4b5563').fontSize(10).text('Smart Procurement System', 50, 75);
      
      // Document Type
      doc.fillColor('#111827').fontSize(18).text(type === 'PO' ? 'PURCHASE ORDER' : 'INVOICE', 400, 45, { align: 'right' });
      doc.fontSize(10).fillColor('#6b7280').text(`Doc ID: ${documentData.number}`, 400, 70, { align: 'right' });
      doc.text(`Date: ${new Date().toLocaleDateString()}`, 400, 85, { align: 'right' });

      doc.moveDown(2);
      doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, 110).lineTo(550, 110).stroke();

      // Info Columns
      doc.moveDown(1.5);
      doc.fillColor('#111827').fontSize(12).text('Vendor Details:', 50, 130);
      doc.fontSize(10).fillColor('#4b5563');
      doc.text(`Company: ${documentData.vendor.companyName}`, 50, 150);
      doc.text(`Contact: ${documentData.vendor.contactName}`, 50, 165);
      doc.text(`Email: ${documentData.vendor.email}`, 50, 180);
      doc.text(`GST: ${documentData.vendor.gstNumber}`, 50, 195);

      if (type === 'Invoice') {
        doc.fillColor('#111827').fontSize(12).text('Payment Terms:', 350, 130);
        doc.fontSize(10).fillColor('#4b5563');
        doc.text(`Due Date: ${new Date(documentData.dueDate).toLocaleDateString()}`, 350, 150);
        doc.text('Status: Pending Payment', 350, 165);
      } else {
        doc.fillColor('#111827').fontSize(12).text('Procurement Info:', 350, 130);
        doc.fontSize(10).fillColor('#4b5563');
        doc.text(`RFQ reference: ${documentData.rfqTitle}`, 350, 150);
        doc.text('Status: Approved & Issued', 350, 165);
      }

      doc.moveDown(3);
      
      // Table Header
      let y = 250;
      doc.fillColor('#f3f4f6').rect(50, y, 500, 25).fill();
      doc.fillColor('#111827').fontSize(10).text('Item Description', 60, y + 7);
      doc.text('Qty', 300, y + 7, { width: 40, align: 'right' });
      doc.text('Unit Price (₹)', 360, y + 7, { width: 90, align: 'right' });
      doc.text('Total (₹)', 460, y + 7, { width: 80, align: 'right' });

      doc.strokeColor('#e5e7eb').moveTo(50, y + 25).lineTo(550, y + 25).stroke();
      
      // Table Content
      y += 25;
      documentData.items.forEach((item) => {
        doc.fillColor('#4b5563').fontSize(9);
        doc.text(item.itemDescription, 60, y + 7, { width: 220 });
        doc.text(item.quantity.toString(), 300, y + 7, { width: 40, align: 'right' });
        doc.text(item.pricePerUnit.toLocaleString(), 360, y + 7, { width: 90, align: 'right' });
        doc.text((item.quantity * item.pricePerUnit).toLocaleString(), 460, y + 7, { width: 80, align: 'right' });
        
        y += 25;
        doc.strokeColor('#f3f4f6').moveTo(50, y).lineTo(550, y).stroke();
      });

      // Totals
      y += 10;
      doc.fillColor('#111827').fontSize(10);
      doc.text('Subtotal:', 350, y);
      doc.text(`₹${documentData.subtotal.toLocaleString()}`, 460, y, { width: 80, align: 'right' });

      y += 18;
      doc.text('Tax (18% GST):', 350, y);
      doc.text(`₹${documentData.taxAmount.toLocaleString()}`, 460, y, { width: 80, align: 'right' });

      y += 22;
      doc.strokeColor('#e5e7eb').moveTo(350, y).lineTo(550, y).stroke();
      
      y += 5;
      doc.fontSize(12).fillColor('#4f46e5');
      doc.text('Total Amount:', 350, y);
      doc.text(`₹${documentData.totalAmount.toLocaleString()}`, 460, y, { width: 80, align: 'right' });

      // Footer
      doc.fontSize(8).fillColor('#9ca3af').text('Thank you for choosing VendorBridge ERP. This is an auto-generated official document.', 50, 700, { align: 'center' });

      doc.end();

      writeStream.on('finish', () => {
        resolve(outputPath);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};
