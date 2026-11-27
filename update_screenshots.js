const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();

  // 1. Admin Dashboard
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await page.type('input[type="email"]', 'admin@dms.com');
  await page.type('input[type="password"]', 'Admin@12345');
  await page.click('button[type="submit"]');
  await new Promise((r) => setTimeout(r, 2500));
  await page.screenshot({ path: 'test-screenshots/02_admin_dashboard.png', fullPage: true });

  // 2. Super Admin Dashboard
  await page.evaluate(() => localStorage.clear());
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await page.type('input[type="email"]', 'superadmin@dms.com');
  await page.type('input[type="password"]', 'SuperAdmin@123');
  await page.click('button[type="submit"]');
  await new Promise((r) => setTimeout(r, 2500));
  await page.screenshot({ path: 'test-screenshots/05_superadmin_dashboard.png', fullPage: true });

  await browser.close();
  console.log('Screenshots re-captured successfully!');
})();

