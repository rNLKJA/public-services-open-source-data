/**
 * Checks how the catalogue follows the address and what it keeps, which takes a real browser.
 *
 * `pnpm test:browser` runs it in Google Chrome against http://localhost:3000, or BASE_URL if it is
 * set. Build and start the site first. CI does both by itself.
 */
import { test, expect, type Page } from '@playwright/test';
import { getCatalogueData } from '../src/lib/catalogue';

test.use({ baseURL: process.env.BASE_URL || 'http://localhost:3000', video: 'off' });

const searchBox = (page: Page) => page.getByPlaceholder('Search datasets...');
const domainFilter = (page: Page) => page.getByRole('combobox').first();

/** Wait until the list has the datasets that a domain and a search ask for, and no others */
async function expectList(page: Page, { domain = '', search = '' } = {}) {
  const expected = getCatalogueData()
    .datasets.filter(
      ({ id, domains }) => id.includes(search) && (!domain || domains.includes(domain))
    )
    .map(({ id }) => id);
  expect(expected).not.toHaveLength(0);

  const links = page.getByRole('row').getByRole('link');
  await expect
    .poll(() =>
      links.evaluateAll((all) => all.map((link) => link.getAttribute('href')?.split('/').pop()))
    )
    .toEqual(expected);
}

test('going straight back finds an earlier search, and a domain link clears it', async ({
  page,
}) => {
  const siteName = page.getByRole('link', { name: 'SA & AU Open Data Atlas' });

  await page.goto('/catalogue?domain=justice');
  // Type only after the scripts have run, which shows when the list follows the address
  await expectList(page, { domain: 'justice' });
  await searchBox(page).fill('court');
  await expectList(page, { domain: 'justice', search: 'court' });

  await siteName.click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await expect(page).toHaveURL('/catalogue?domain=justice');
  await expectList(page, { domain: 'justice', search: 'court' });

  await siteName.click();
  await page.getByRole('link', { name: 'Health', exact: true }).click();
  await expect(page).toHaveURL('/catalogue?domain=health');
  await expectList(page, { domain: 'health' });
});

test('the domain filter changes the address', async ({ page }) => {
  await page.goto('/catalogue?domain=planning');
  await expectList(page, { domain: 'planning' });

  // The filter shows the choice at once, so that pressing an arrow key again moves on from there
  const shown = await domainFilter(page).evaluate((select: HTMLSelectElement) => {
    select.value = 'social';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return select.value;
  });
  expect(shown).toBe('social');
  await expect(page).toHaveURL('/catalogue?domain=social');
  await expectList(page, { domain: 'social' });

  await page.reload();
  await expectList(page, { domain: 'social' });

  await domainFilter(page).selectOption('All Domains');
  await expect(page).toHaveURL('/catalogue');
  await expectList(page);
});

test('the search box keeps what people type while the page loads', async ({ page }) => {
  // Hold the scripts back, as a slow connection does
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\.js(\?|$)/, async (route) => {
    await released;
    await route.continue();
  });

  await page.goto('/catalogue?domain=justice', { waitUntil: 'commit' });
  await searchBox(page).pressSequentially('court');
  release();

  // The scripts have run once the filter shows the domain in the address
  await expect(domainFilter(page)).toHaveValue('justice');
  await expect(searchBox(page)).toHaveValue('court');
  await expect(searchBox(page)).toBeFocused();

  await page.keyboard.type('s');
  await expectList(page, { domain: 'justice', search: 'courts' });
});

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the catalogue lists every dataset', async ({ page }) => {
    await page.goto('/catalogue');
    await expectList(page);
  });
});
