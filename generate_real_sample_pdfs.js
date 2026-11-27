'use strict';

const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const uploadDir = path.join(__dirname, 'uploads', 'documents');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

function createAadhaarPdf(filePath) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Decorative Header Banner
    doc.rect(40, 40, 515, 60).fill('#0f3e6d');
    doc.fillColor('#ffffff').fontSize(18).text('UNIQUE IDENTIFICATION AUTHORITY OF INDIA', 55, 52, { align: 'center' });
    doc.fontSize(11).text('Government of India - Official Identity Document (Aadhaar)', 55, 76, { align: 'center' });

    // Document Card Box
    doc.rect(40, 120, 515, 260).lineWidth(1.5).stroke('#0f3e6d');

    // Photo Box Placeholder
    doc.rect(60, 140, 110, 130).fillAndStroke('#e2e8f0', '#94a3b8');
    doc.fillColor('#64748b').fontSize(10).text('[ Photo ]', 95, 200);

    // User Details
    doc.fillColor('#0f172a').fontSize(14).text('Vikram Suresh Patil', 190, 145);
    doc.fontSize(10).fillColor('#475569');
    doc.text('Date of Birth : 14/08/1992', 190, 170);
    doc.text('Gender        : Male', 190, 190);
    doc.text('Mobile        : +91 98765 43210', 190, 210);
    doc.text('Address       : Flat 402, Shivneri Residency, MG Road, Pune, Maharashtra - 411001', 190, 230, { width: 340 });

    // Aadhaar Number Box
    doc.rect(60, 310, 475, 45).fill('#f1f5f9');
    doc.fillColor('#0f3e6d').fontSize(18).font('Helvetica-Bold');
    doc.text('4829  1029  8812', 60, 323, { align: 'center', width: 475 });

    // Footer notice
    doc.fontSize(9).font('Helvetica').fillColor('#64748b');
    doc.text('This is a verified KYC proof generated for Centralized Document Management System preview.', 40, 410, { align: 'center' });

    doc.end();
    stream.on('finish', resolve);
  });
}

function createPanPdf(filePath) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Decorative Header Banner
    doc.rect(40, 40, 515, 60).fill('#047857');
    doc.fillColor('#ffffff').fontSize(18).text('INCOME TAX DEPARTMENT', 55, 52, { align: 'center' });
    doc.fontSize(11).text('GOVERNMENT OF INDIA - PERMANENT ACCOUNT NUMBER CARD', 55, 76, { align: 'center' });

    // Document Card Box
    doc.rect(40, 120, 515, 240).lineWidth(1.5).stroke('#047857');

    // Photo Box Placeholder
    doc.rect(60, 140, 110, 130).fillAndStroke('#e2e8f0', '#94a3b8');
    doc.fillColor('#64748b').fontSize(10).text('[ Photo ]', 95, 200);

    // User Details
    doc.fillColor('#0f172a').fontSize(14).text('Vikram Suresh Patil', 190, 145);
    doc.fontSize(10).fillColor('#475569');
    doc.text("Father's Name : Suresh Patil", 190, 175);
    doc.text('Date of Birth : 14/08/1992', 190, 195);

    // PAN Number Box
    doc.rect(60, 290, 475, 45).fill('#ecfdf5');
    doc.fillColor('#047857').fontSize(20).font('Helvetica-Bold');
    doc.text('ABCDE1234F', 60, 303, { align: 'center', width: 475 });

    doc.end();
    stream.on('finish', resolve);
  });
}

function createAgreementPdf(filePath) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.rect(40, 40, 515, 50).fill('#1e293b');
    doc.fillColor('#ffffff').fontSize(16).text('ANNUAL SOFTWARE MAINTENANCE AGREEMENT 2026', 55, 55, { align: 'center' });

    doc.fontSize(11).fillColor('#334155');
    doc.text('\nThis agreement is made between Ananya Roy ("Service Recipient") and Centralized DMS Cloud Services ("Provider").', 40, 110, { width: 515 });
    doc.text('\n1. Scope of Services:\nThe Provider agrees to maintain, backup, and provide cloud storage for verified client documents.', 40, 160, { width: 515 });
    doc.text('\n2. Security and Compliance:\nAll documents are encrypted with 256-bit encryption. Zero unauthorized public access is maintained.', 40, 220, { width: 515 });
    doc.text('\n3. Signatures:\nClient Signature: Ananya Roy                      Authorized Signatory: Super Administrator', 40, 300, { width: 515 });

    doc.end();
    stream.on('finish', resolve);
  });
}

async function main() {
  console.log('Generating authentic sample PDFs...');
  await createAadhaarPdf(path.join(uploadDir, '1793882984643-20420fc0-sample_aadhaar.pdf'));
  console.log('✔ Generated 1793882984643-20420fc0-sample_aadhaar.pdf');

  await createPanPdf(path.join(uploadDir, '1793882984645-b636fce6-sample_pan.pdf'));
  console.log('✔ Generated 1793882984645-b636fce6-sample_pan.pdf');

  await createAgreementPdf(path.join(uploadDir, '1793880667596-c6f724f0-test_doc.pdf'));
  console.log('✔ Generated 1793880667596-c6f724f0-test_doc.pdf');

  console.log('🎉 All sample PDFs are now 100% valid and viewable in browser iframe!');
}

main();

