const puppeteer = require('puppeteer-core');
const path = require('path');

const SCREENSHOT_DIR = path.join(__dirname, '..', 'test-screenshots');

(async () => {
  console.log('🚀 Testing User Click Navigation to New Page...');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox'],
  });

  const page = await browser.newPage();
  page.on('console', (m) => console.log('   [Page Log]:', m.text()));

  // 1. Login as Admin
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await page.type('input[type="email"]', 'admin@dms.com');
  await page.type('input[type="password"]', 'Admin@12345');
  await page.click('button[type="submit"]');

  await new Promise((r) => setTimeout(r, 2500));
  console.log('✔ Logged in as Admin, on page:', page.url());

  // 2. On Admin Dashboard, click on a user in "Assigned Users Overview"
  const userLinks = await page.$$('a[href*="/admin/users/"]');
  console.log(`Found ${userLinks.length} clickable user links on dashboard`);

  if (userLinks.length > 0) {
    console.log('Clicking on the first user link...');
    await userLinks[0].click();
    await new Promise((r) => setTimeout(r, 2500));
  } else {
    // Navigate to /admin/users and click from table
    await page.goto('http://localhost:5173/admin/users', { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 1500));
    const tableUserLinks = await page.$$('a[href*="/admin/users/"]');
    if (tableUserLinks.length > 0) {
      await tableUserLinks[0].click();
      await new Promise((r) => setTimeout(r, 2500));
    }
  }

  console.log('✔ Navigated to User Details URL:', page.url());

  const pageTitle = await page.evaluate(() => document.title);
  const headings = await page.$$eval('h1, h2, h3', (els) => els.map((e) => e.innerText));
  console.log('Headings on User Details Page:', headings);

  const snippet = await page.evaluate(() => document.body.innerText.substring(0, 700));
  console.log('--- User Page Content Snippet ---\n', snippet);

  // Capture screenshot of User Details Page
  const screenshotPath = path.join(SCREENSHOT_DIR, '07_user_details_page.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`📸 Saved Screenshot: ${screenshotPath}`);

  await browser.close();
  console.log('✔ User Click Test Completed Successfully!');
})();

