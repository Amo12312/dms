const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();

  // Test SuperAdmin
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await page.type('input[type="email"]', 'superadmin@dms.com');
  await page.type('input[type="password"]', 'SuperAdmin@123');
  await page.click('button[type="submit"]');

  await new Promise((r) => setTimeout(r, 3000));

  console.log('SuperAdmin URL:', page.url());
  const h1 = await page.$$eval('h1, h2, h3', (els) => els.map((e) => e.innerText));
  console.log('SuperAdmin Headings:', h1);
  const snippet = await page.evaluate(() => document.body.innerText.substring(0, 800));
  console.log('SuperAdmin Snippet:\n', snippet);

  await browser.close();
})();

