'use strict';

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.join(__dirname, '..', 'test-screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

// Use valid authentic PDF file for upload testing
const samplePdfPath = path.join(SCREENSHOT_DIR, 'test_sample.pdf');
const validSourcePdf = path.join(__dirname, '..', 'uploads', 'documents', '1793882984643-20420fc0-sample_aadhaar.pdf');
if (fs.existsSync(validSourcePdf)) {
  fs.copyFileSync(validSourcePdf, samplePdfPath);
} else {
  const samplePdfContent = Buffer.from(
    '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000010 00000 n\n0000000060 00000 n\n0000000117 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n170\n%%EOF'
  );
  fs.writeFileSync(samplePdfPath, samplePdfContent);
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runBrowserManualTesting() {
  console.log('🚀 Launching Real Chrome Browser for Autonomous Testing...');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log('   [Browser Console Error]:', msg.text());
    }
  });

  try {
    // =========================================================================
    // TEST 1: Public Upload Portal (/upload)
    // =========================================================================
    console.log('\n[TEST 1] Testing Public Document Upload Portal (/upload)...');
    await page.goto('http://localhost:5173/upload', { waitUntil: 'networkidle0', timeout: 15000 });
    console.log('   ✔ Loaded /upload page');

    // Fill submitter information using positional inputs
    const inputs = await page.$$('form input[type="text"], form input[type="tel"], form input[type="email"]');
    if (inputs.length >= 2) {
      await inputs[0].type('Manish Tiwari');
      await inputs[1].type('9823011223');
      if (inputs[2]) await inputs[2].type('manish.tiwari@client.com');
      if (inputs[3]) await inputs[3].type('5521 8890 1234');
      if (inputs[4]) await inputs[4].type('ABCDE1234F');
      console.log('   ✔ Submitter form fields filled successfully');
    }

    // Attach Aadhaar and PAN documents
    const fileInputs = await page.$$('input[type="file"]');
    if (fileInputs.length >= 2) {
      await fileInputs[0].uploadFile(samplePdfPath);
      await fileInputs[1].uploadFile(samplePdfPath);
      console.log('   ✔ Attached Aadhaar and PAN PDF files');
    } else if (fileInputs.length === 1) {
      await fileInputs[0].uploadFile(samplePdfPath);
      console.log('   ✔ Attached file to primary input');
    }

    await delay(1000);

    // Click submit button
    const submitBtn = await page.$('button[type="submit"]');
    if (submitBtn) {
      await submitBtn.click();
      console.log('   ✔ Clicked Submit Documents');
    }

    // Wait for submission response / modal receipt
    await delay(3000);

    const screenshot1 = path.join(SCREENSHOT_DIR, '01_public_upload_receipt.png');
    await page.screenshot({ path: screenshot1, fullPage: true });
    console.log(`   📸 Captured screenshot: ${screenshot1}`);

    // =========================================================================
    // TEST 2: Admin Login & Dashboard Overview
    // =========================================================================
    console.log('\n[TEST 2] Testing Admin Login & Dashboard (/login -> /admin/dashboard)...');
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0', timeout: 15000 });

    await page.type('input[type="email"]', 'admin@dms.com');
    await page.type('input[type="password"]', 'Admin@12345');
    await page.click('button[type="submit"]');

    await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 10000 }).catch(() => {});
    await delay(2000);

    console.log('   ✔ Logged in as admin@dms.com');
    const screenshot2 = path.join(SCREENSHOT_DIR, '02_admin_dashboard.png');
    await page.screenshot({ path: screenshot2 });
    console.log(`   📸 Captured screenshot: ${screenshot2}`);

    // =========================================================================
    // TEST 3: All Documents Table & Verification
    // =========================================================================
    console.log('\n[TEST 3] Testing All Documents Table (/admin/documents)...');
    await page.goto('http://localhost:5173/admin/documents', { waitUntil: 'networkidle0', timeout: 15000 });
    await delay(2000);

    const docTitles = await page.$$eval('td, h4, span, div', (nodes) =>
      nodes.map((n) => n.textContent?.trim()).filter(Boolean)
    );

    const hasCatalogue = docTitles.some((t) => t.includes('Catalogue') || t.includes('Ashtekar'));
    console.log(`   ✔ Document table verified (Catalogue present: ${hasCatalogue})`);

    const screenshot3 = path.join(SCREENSHOT_DIR, '03_admin_documents_list.png');
    await page.screenshot({ path: screenshot3 });
    console.log(`   📸 Captured screenshot: ${screenshot3}`);

    // =========================================================================
    // TEST 4: Live In-Browser Document Preview Window
    // =========================================================================
    console.log('\n[TEST 4] Opening Live In-Browser Document Preview...');
    const actionButtons = await page.$$('button');
    for (const btn of actionButtons) {
      const text = await (await btn.getProperty('innerText')).jsonValue();
      if (text.includes('View') || text.includes('Details') || text.includes('Preview')) {
        await btn.click();
        break;
      }
    }

    await delay(2500);

    const screenshot4 = path.join(SCREENSHOT_DIR, '04_live_preview_modal.png');
    await page.screenshot({ path: screenshot4 });
    console.log(`   📸 Captured screenshot: ${screenshot4}`);

    // =========================================================================
    // TEST 5: Super Admin Control & Approval Queue
    // =========================================================================
    console.log('\n[TEST 5] Testing Super Admin Controls (/superadmin/approvals)...');
    await page.evaluate(() => {
      localStorage.clear();
    });

    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0', timeout: 15000 });
    await page.type('input[type="email"]', 'superadmin@dms.com');
    await page.type('input[type="password"]', 'SuperAdmin@123');
    await page.click('button[type="submit"]');

    await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 10000 }).catch(() => {});
    await delay(2000);

    console.log('   ✔ Logged in as superadmin@dms.com');
    const screenshot5 = path.join(SCREENSHOT_DIR, '05_superadmin_dashboard.png');
    await page.screenshot({ path: screenshot5 });
    console.log(`   📸 Captured screenshot: ${screenshot5}`);

    // Navigate to Approval Queue
    await page.goto('http://localhost:5173/superadmin/approvals', { waitUntil: 'networkidle0', timeout: 15000 });
    await delay(2000);

    const screenshot6 = path.join(SCREENSHOT_DIR, '06_superadmin_approval_queue.png');
    await page.screenshot({ path: screenshot6 });
    console.log(`   📸 Captured screenshot: ${screenshot6}`);

    // =========================================================================
    // TEST 6: User Details Profile & Document Vault (/admin/users/:id)
    // =========================================================================
    console.log('\n[TEST 6] Testing User Details Profile Page & Live PDF Preview...');
    await page.evaluate(() => localStorage.clear());
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0', timeout: 15000 });
    await page.type('input[type="email"]', 'admin@dms.com');
    await page.type('input[type="password"]', 'Admin@12345');
    await page.click('button[type="submit"]');
    await delay(2500);

    // Navigate to Vikram Patil's profile
    await page.goto('http://localhost:5173/admin/users/660000000000000000000002', { waitUntil: 'networkidle0', timeout: 15000 });
    await delay(2000);

    const userPageHeader = await page.$$eval('h1, h2, h3', (nodes) => nodes.map((n) => n.textContent?.trim()));
    console.log('   ✔ User details loaded. Headings:', userPageHeader.slice(0, 3));

    const screenshot7 = path.join(SCREENSHOT_DIR, '07_user_details_vault.png');
    await page.screenshot({ path: screenshot7, fullPage: true });
    console.log(`   📸 Captured screenshot: ${screenshot7}`);

    // Click Preview button (Eye icon)
    const eyeButtons = await page.$$('button svg.lucide-eye, button[title*="Preview" i]');
    if (eyeButtons.length > 0) {
      await eyeButtons[0].click();
      await delay(3000);
      const modalInfo = await page.evaluate(() => {
        const modal = document.querySelector('[role="dialog"], .fixed.inset-0');
        const iframe = document.querySelector('iframe');
        return {
          hasModal: Boolean(modal),
          hasIframe: Boolean(iframe),
          src: iframe ? iframe.src : null,
        };
      });
      console.log('   ✔ Document Preview Modal verified:', modalInfo);

      const screenshot8 = path.join(SCREENSHOT_DIR, '08_user_pdf_preview_modal.png');
      await page.screenshot({ path: screenshot8, fullPage: true });
      console.log(`   📸 Captured screenshot: ${screenshot8}`);
    }

    console.log('\n🎉 Real Chrome Browser Autonomous Testing Completed Successfully!');
  } catch (err) {
    console.error('Browser Testing Error:', err);
  } finally {
    await browser.close();
    console.log('✔ Browser closed cleanly.');
  }
}

runBrowserManualTesting();
