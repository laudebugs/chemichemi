// Checks that an app renders the page in SPEC.md and that its two behaviours work.
import { chromium } from 'playwright';

const url = process.argv[2];
if (!url) throw new Error('usage: node verify.mjs <url>');

const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };

const response = await fetch(url);
const html = await response.text();
expect(response.status === 200, `status is ${response.status}`);
expect((html.match(/data-testid="?card/g) ?? []).length === 60, 'server HTML does not contain 60 cards');
expect(html.includes('Insulated Desk Lamp'), 'server HTML lacks the first product name');
expect(html.includes('.site-header{'), 'styles.css is not inlined');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(url, { waitUntil: 'load' });

const readPrices = () => page.$$eval('[data-testid=card]', (cards) => cards.map((card) => Number(card.dataset.price)));
const isSorted = (values, direction) => values.every((value, index) => index === 0 || (value - values[index - 1]) * direction >= 0);

const enabledButtons = await page.$$('button.add:not([disabled])');
expect(enabledButtons.length > 40, `only ${enabledButtons.length} enabled add buttons`);
await enabledButtons[0].click();
await enabledButtons[1].click();
await page.waitForFunction(() => document.querySelector('[data-testid=cart-count]').textContent.trim() === '2', null, { timeout: 5000 })
  .catch(() => failures.push('cart count did not reach 2 after two clicks'));

await page.click('[data-testid=sort]');
await page.waitForTimeout(300);
expect(isSorted(await readPrices(), 1), 'cards are not ascending after the first sort click');
expect((await page.textContent('[data-testid=sort]')).includes('high to low'), 'sort label did not change');
await page.click('[data-testid=sort]');
await page.waitForTimeout(300);
expect(isSorted(await readPrices(), -1), 'cards are not descending after the second sort click');
expect((await readPrices()).length === 60, 'card count changed after sorting');

await browser.close();
if (failures.length) {
  console.error('FAIL\n- ' + failures.join('\n- '));
  process.exit(1);
}
console.log('PASS');
