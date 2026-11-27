const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();

  page.on('console', (msg) => console.log('BROWSER LOG:', msg.type(), msg.text()));
  page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message));

  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await page.type('input[type="email"]', 'admin@dms.com');
  await page.type('input[type="password"]', 'Admin@12345');
  await page.click('button[type="submit"]');

  await new Promise((r) => setTimeout(r, 3000));

  console.log('Current URL after login:', page.url());
  const bodyText = await page.evaluate(() => document.body.innerText);
  console.log('=== Body Text Length ===', bodyText.length);
  console.log('=== Body Text Snippet ===\n', bodyText.substring(0, 1000));

  // Check if any errors or blank sections exist
  const h1 = await page.$$eval('h1, h2, h3', (els) => els.map((e) => e.innerText));
  console.log('Headings found:', h1);

  await browser.close();
})();

