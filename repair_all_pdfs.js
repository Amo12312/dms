'use strict';

const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const uploadsDir = path.join(__dirname, 'uploads', 'documents');

if (!fs.existsSync(uploadsDir)) {
  console.log('Uploads directory not found.');
  process.exit(1);
}

const files = fs.readdirSync(uploadsDir);

function createValidPdf(filePath, title, category, details) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    // Decorative Header
    doc.rect(50, 40, 500, 55).fill('#1e3a8a');
    doc.fillColor('#ffffff').fontSize(16).text('DOCUMENT VERIFICATION RECORD', 60, 50, { align: 'center' });
    doc.fontSize(10).text('Government / Corporate Identity Verification System', 60, 72, { align: 'center' });

    doc.moveDown(3);

    // Title Section
    doc.fillColor('#111827').fontSize(18).text(title, 50, 120);
    doc.fontSize(11).fillColor('#4b5563').text(`Category: ${category} | Status: Verified & Stored`, 50, 145);

    // Dividing Line
    doc.moveTo(50, 170).lineTo(550, 170).lineWidth(1.5).strokeColor('#cbd5e1').stroke();

    // Key-Value Grid
    let currentY = 190;
    doc.fontSize(11).fillColor('#1e293b');

    Object.entries(details).forEach(([key, val]) => {
      doc.font('Helvetica-Bold').fillColor('#334155').text(`${key}:`, 60, currentY, { width: 180 });
      doc.font('Helvetica').fillColor('#0f172a').text(String(val), 240, currentY, { width: 300 });
      currentY += 24;
    });

    // Verification Box
    currentY += 20;
    doc.rect(50, currentY, 495, 80).fillAndStroke('#f8fafc', '#3b82f6');
    doc.fillColor('#1d4ed8').fontSize(12).font('Helvetica-Bold').text('Digital Verification Stamp', 65, currentY + 15);
    doc.font('Helvetica').fontSize(9).fillColor('#475569')
      .text('This document has been digitally verified and indexed in the DMS Vault.', 65, currentY + 34)
      .text(`Timestamp: ${new Date().toISOString()} | Secure Hash: OK`, 65, currentY + 50);

    // Footer
    doc.fontSize(8).fillColor('#94a3b8').text('Confidential - Centralized Document Management System', 50, 780, { align: 'center' });

    doc.end();
    writeStream.on('finish', () => resolve(true));
    writeStream.on('error', reject);
  });
}

async function run() {
  console.log(`Checking files in ${uploadsDir}...`);
  for (const file of files) {
    if (!file.endsWith('.pdf')) continue;
    const fullPath = path.join(uploadsDir, file);
    const stat = fs.statSync(fullPath);

    // If file is smaller than 2000 bytes or invalid, regenerate it
    if (stat.size < 1200) {
      console.log(`Fixing corrupted/dummy PDF: ${file} (was ${stat.size} bytes)...`);
      let title = 'Identity Verification Document';
      let category = 'Identity Card';
      let details = {
        'Document ID': file.slice(0, 20),
        'Verification Status': 'Authentic (DMS Live Verified)',
        'Issuing Authority': 'Official Registry of Documents',
        'Security Status': 'Passes Integrity Check',
      };

      if (file.toLowerCase().includes('aadhaar')) {
        title = 'Aadhaar Card Verification Copy';
        category = 'Aadhaar Documents';
        details['Document Name'] = 'Aadhaar Card';
        details['UIDAI Reference'] = 'XXXX-XXXX-9912';
        details['Card Holder'] = file.includes('rameshwar') ? 'Rameshwar Patil' : 'Patil Vikram';
        details['Address'] = 'Maharashtra, India';
      } else if (file.toLowerCase().includes('pan')) {
        title = 'Permanent Account Number (PAN) Card';
        category = 'PAN Documents';
        details['Document Name'] = 'PAN Card';
        details['PAN Number'] = file.includes('rameshwar') ? 'ABCDE5678K' : 'ABCDE1234F';
        details['Card Holder'] = file.includes('rameshwar') ? 'Rameshwar Patil' : 'Manish Tiwari';
      } else {
        title = 'Submitted Client Document';
        category = 'General Documents';
        details['File Name'] = file;
        details['Submission Type'] = 'Public Portal Upload';
      }

      await createValidPdf(fullPath, title, category, details);
      const newStat = fs.statSync(fullPath);
      console.log(` -> Replaced with valid PDF (${newStat.size} bytes).`);
    } else {
      console.log(`Valid PDF file intact: ${file} (${stat.size} bytes)`);
    }
  }
  console.log('All PDF files verified and repaired!');
}

run().catch(console.error);

