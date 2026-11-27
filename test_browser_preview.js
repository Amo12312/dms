const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  page.on('console', (msg) => console.log('BROWSER LOG:', msg.type(), msg.text()));
  page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message));

  console.log('1. Navigating to login...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });

  await page.type('input[type="email"]', 'admin@dms.com');
  await page.type('input[type="password"]', 'Admin@12345');
  await page.click('button[type="submit"]');

  await new Promise((r) => setTimeout(r, 2500));
  console.log('2. Logged in! URL:', page.url());

  // Navigate to Vikram Patil's profile
  console.log('3. Navigating to Vikram Patil User Details page...');
  await page.goto('http://localhost:5173/admin/users/660000000000000000000002', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 2000));

  const pageTitle = await page.evaluate(() => document.body.innerText);
  console.log('Page preview snippet:', pageTitle.substring(0, 300));

  // Find preview button (Eye icon button)
  console.log('4. Locating Preview (Eye) button in document table...');
  const previewButtons = await page.$$('button[title*="Preview" i], button[title*="Inspect" i], button svg.lucide-eye');
  console.log('Found preview button count:', previewButtons.length);

  if (previewButtons.length > 0) {
    // Click parent of first eye icon or the button
    const eyeBtn = previewButtons[0];
    await eyeBtn.click();
    console.log('Clicked preview button!');
    await new Promise((r) => setTimeout(r, 3000));

    // Check if modal and iframe are rendered
    const modalOpen = await page.evaluate(() => {
      const modal = document.querySelector('[role="dialog"], .fixed.inset-0');
      const iframe = document.querySelector('iframe');
      const img = document.querySelector('img[alt="Document Preview"]');
      return {
        hasModal: Boolean(modal),
        hasIframe: Boolean(iframe),
        iframeSrc: iframe ? iframe.src : null,
        hasImage: Boolean(img),
        modalText: modal ? modal.innerText.substring(0, 300) : null,
      };
    });

    console.log('Modal Verification Result:', modalOpen);

    const ssDir = path.join(__dirname, 'test-screenshots');
    if (!fs.existsSync(ssDir)) fs.mkdirSync(ssDir, { recursive: true });
    const ssPath = path.join(ssDir, 'preview_modal_verified.png');
    await page.screenshot({ path: ssPath, fullPage: true });
    console.log('Screenshot saved to:', ssPath);
  } else {
    console.log('No preview button found! Checking raw HTML...');
  }

  await browser.close();
})();

