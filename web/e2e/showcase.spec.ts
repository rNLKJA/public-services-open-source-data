/**
 * Takes the screenshots in docs/showcase, and the recordings for the README and the /tour page.
 *
 * `pnpm showcase` retakes all of them from the live site, or from BASE_URL if it is set, and
 * overwrites the files in docs/showcase and public/showcase. It needs Google Chrome and ffmpeg.
 */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'https://sa-au-open-data.vercel.app';
const SHOWCASE_DIR = join(process.cwd(), '..', 'docs', 'showcase');
const TOUR_MEDIA_DIR = join(process.cwd(), 'public', 'showcase');
const RECORDING_SIZE = { width: 1280, height: 720 };

// Playwright's automatic video would fix the size of the recordings made below
test.use({ video: 'off' });

// Helper to open a page. It fails on an error page, so none is saved over a good picture.
async function openPage(page: Page, path = '/') {
  const response = await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
  expect(response?.ok(), `${path} should load`).toBe(true);
}

// Helper to add visible cursor highlight. Loading a page removes it, so call this after openPage.
async function addCursorHighlight(page: Page) {
  await page.evaluate(() => {
    const cursor = document.createElement('div');
    cursor.id = 'showcase-cursor';
    cursor.style.cssText = `
      position: fixed;
      left: -40px;
      width: 20px;
      height: 20px;
      border: 3px solid #ef4444;
      border-radius: 50%;
      pointer-events: none;
      z-index: 999999;
      box-shadow: 0 0 0 2px white, 0 0 10px rgba(239, 68, 68, 0.5);
    `;
    document.body.appendChild(cursor);

    document.addEventListener('mousemove', (e) => {
      cursor.style.left = e.clientX - 10 + 'px';
      cursor.style.top = e.clientY - 10 + 'px';
    });
  });
}

// Helper to add caption overlay
async function addCaption(page: Page, step: number, text: string) {
  await page.evaluate(
    ({ step, text }) => {
      let caption = document.getElementById('showcase-caption') as HTMLDivElement;
      if (!caption) {
        caption = document.createElement('div');
        caption.id = 'showcase-caption';
        caption.style.cssText = `
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: #171717;
          color: white;
          padding: 16px 24px;
          font-family: system-ui, sans-serif;
          font-size: 20px;
          font-weight: 500;
          z-index: 999998;
          box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.3);
        `;
        document.body.appendChild(caption);
      }
      caption.innerHTML = `<span style="color: #60a5fa; font-weight: 600;">Step ${step}:</span> ${text}`;
    },
    { step, text }
  );
}

// Helper to wait with human pacing
async function humanWait(page: Page, ms = 1500) {
  await page.waitForTimeout(ms);
}

// Helper to glide the cursor to an element, so viewers can follow it
async function pointAt(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error(`Nothing to point at: ${target}`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 40 });
  await humanWait(page, 500);
}

// Helper to scroll at a readable pace until an element sits just below the site header
async function scrollTo(page: Page, target: Locator, ms = 1500) {
  await target.evaluate(
    (element, ms) =>
      new Promise<void>((resolve) => {
        const from = window.scrollY;
        const distance = element.getBoundingClientRect().top - 96;
        const start = performance.now();
        const step = (now: number) => {
          const done = Math.min((now - start) / ms, 1);
          window.scrollTo(0, from + (distance * (1 - Math.cos(Math.PI * done))) / 2);
          if (done < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      }),
    ms
  );
  await humanWait(page);
}

// Helper to open a page from the site's menu
async function openFromMenu(page: Page, name: string, path: string) {
  const link = page.locator('header').getByRole('link', { name, exact: true });
  await pointAt(page, link);
  await link.click();
  await page.waitForURL(`${BASE_URL}${path}`);
  await humanWait(page);
}

// Helper to start recording once the home page has loaded, so no recording opens on a blank page
async function startRecording(page: Page, testInfo: TestInfo) {
  await openPage(page);
  await addCursorHighlight(page);
  await page.mouse.move(RECORDING_SIZE.width / 2, RECORDING_SIZE.height / 2);

  const recording = testInfo.outputPath('recording.webm');
  await page.screencast.start({ path: recording, size: RECORDING_SIZE, quality: 100 });
  return recording;
}

// Helper to stop recording, then write the GIF in docs/showcase and the tour page's MP4 and poster.
// The poster is a clean picture of posterPath, without the cursor and caption.
async function finishRecording(page: Page, recording: string, name: string, posterPath: string) {
  await page.screencast.stop();

  const convert = (options: string[], output: string) =>
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', recording, ...options, output]);

  convert(
    '-c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart'.split(' '),
    join(TOUR_MEDIA_DIR, `${name}.mp4`)
  );
  convert(
    [
      '-vf',
      'fps=10,scale=960:-1:flags=lanczos,split[a][b];' +
        '[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none',
    ],
    join(SHOWCASE_DIR, `${name}.gif`)
  );

  await openPage(page, posterPath);
  await page.screenshot({
    path: join(TOUR_MEDIA_DIR, `${name.slice(0, 'workflow-1'.length)}-poster.jpg`),
    quality: 85,
  });
}

test.describe('Showcase: Key Feature Screenshots', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('01 - Landing page (light mode)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openPage(page);
    await page.waitForTimeout(500);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '01-landing-light.png'),
      fullPage: false,
    });
  });

  test('02 - Landing page (dark mode)', async ({ page }) => {
    // The site starts in the theme that the system setting asks for
    await page.emulateMedia({ colorScheme: 'dark' });
    await openPage(page);
    await page.waitForTimeout(500);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '02-landing-dark.png'),
      fullPage: false,
    });
  });

  test('03 - Catalogue browser', async ({ page }) => {
    await openPage(page, '/catalogue');
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '03-catalogue.png'),
      fullPage: false,
    });
  });

  test('04 - Analysis gallery', async ({ page }) => {
    await openPage(page, '/analyses');
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '04-analyses.png'),
      fullPage: false,
    });
  });

  test('05 - Provenance graph', async ({ page }) => {
    await openPage(page, '/provenance');
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '05-provenance.png'),
      fullPage: false,
    });
  });

  test('06 - Methods page', async ({ page }) => {
    await openPage(page, '/methods');
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '06-methods.png'),
      fullPage: false,
    });
  });

  test('07 - AI audit log', async ({ page }) => {
    await openPage(page, '/ai-log');
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '07-ai-log.png'),
      fullPage: false,
    });
  });

  test('08 - Mobile landing', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page);
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '08-mobile-landing.png'),
      fullPage: false,
    });
  });

  test('09 - Mobile catalogue', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/catalogue');
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '09-mobile-catalogue.png'),
      fullPage: false,
    });
  });

  test('10 - Mobile analysis', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, '/analyses');
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: join(SHOWCASE_DIR, '10-mobile-analyses.png'),
      fullPage: false,
    });
  });
});

test.describe('Showcase: Workflow Recordings', () => {
  test.use({ viewport: RECORDING_SIZE });

  test('Workflow 1: Explore the catalogue', async ({ page }, testInfo) => {
    const recording = await startRecording(page, testInfo);

    // Step 1: Navigate to catalogue
    await addCaption(page, 1, 'Open the catalogue from the menu');
    await humanWait(page);
    await openFromMenu(page, 'Catalogue', '/catalogue');

    // Step 2: Filter by domain, then search
    await addCaption(page, 2, 'Filter the list by domain, or search it by name');
    await humanWait(page);

    const count = page.getByText(/^Showing \d+ of \d+ datasets$/);
    const everything = await count.innerText();
    const domainFilter = page.getByRole('combobox').first();
    await pointAt(page, domainFilter);
    await domainFilter.selectOption('environment');
    await expect(count).not.toHaveText(everything);
    const oneDomain = await count.innerText();
    await humanWait(page, 2500);

    const search = page.getByPlaceholder('Search datasets...');
    await pointAt(page, search);
    await search.click();
    await search.pressSequentially('water', { delay: 200 });
    await expect(count).not.toHaveText(oneDomain);
    await humanWait(page, 2000);

    // Step 3: Go to a dataset's details
    await addCaption(page, 3, 'Each row summarises a dataset and links to its documentation');
    await humanWait(page);
    const dataset = page.getByRole('row').last();
    await pointAt(page, dataset.getByText('CC BY 4.0'));
    await humanWait(page);
    await pointAt(page, dataset.getByRole('link', { name: /on GitHub$/ }));
    await humanWait(page, 2500);

    await finishRecording(page, recording, 'workflow-1-explore-catalogue', '/catalogue');
  });

  test('Workflow 2: Quickstart gallery', async ({ page }, testInfo) => {
    const recording = await startRecording(page, testInfo);

    // Step 1: Navigate to analyses
    await addCaption(page, 1, 'Open Analyses from the menu');
    await humanWait(page);
    await openFromMenu(page, 'Analyses', '/analyses');

    // Step 2: Say what the case studies are, while the page's own notice is on screen
    const caseStudies = page.getByRole('heading', { name: /^Case Study \d/ });
    await expect(caseStudies).toHaveCount(4);
    await addCaption(page, 2, 'Four case studies show the method, using made-up figures');
    await pointAt(page, page.getByText('Illustrative Showcases Only'));
    await humanWait(page, 3000);

    // Step 3: Read through one of them
    await addCaption(page, 3, 'Each one sets out its method, example results and what they mean');
    const heading = page.getByRole('heading', { name: /^Case Study 2/ });
    const caseStudy = page.locator('section').filter({ has: heading });
    await scrollTo(page, heading, 2500);
    await pointAt(page, caseStudy.getByRole('heading', { name: 'Methodology' }));
    await humanWait(page);
    await pointAt(page, caseStudy.getByText('Seen within 4 hours', { exact: true }));
    await humanWait(page);
    await pointAt(page, caseStudy.getByRole('heading', { name: 'Interpretation' }));
    await humanWait(page, 2500);

    await finishRecording(page, recording, 'workflow-2-quickstart-gallery', '/analyses');
  });

  test('Workflow 3: Join datasets', async ({ page }, testInfo) => {
    const recording = await startRecording(page, testInfo);

    // Step 1: Explore a case study that uses two datasets
    await addCaption(page, 1, 'Open Analyses for case studies that combine datasets');
    await humanWait(page);
    await openFromMenu(page, 'Analyses', '/analyses');
    await addCaption(
      page,
      1,
      'Case study 4 compares two population datasets, with example figures'
    );
    await scrollTo(page, page.getByRole('heading', { name: /^Case Study 4/ }), 2500);
    await humanWait(page, 1500);
    // The caption would cover the last result, so scroll on until all three show
    await scrollTo(page, page.getByText('Sum of area estimates', { exact: true }), 1000);
    await pointAt(page, page.getByText('Discrepancy', { exact: true }));
    await humanWait(page, 1500);

    // Step 2: View the provenance graphs, which only the methods page links to
    await addCaption(page, 2, 'Methods links to the provenance graphs');
    await openFromMenu(page, 'Methods', '/methods');
    const provenanceLink = page.getByRole('link', { name: /^View detailed provenance graphs/ });
    await pointAt(page, provenanceLink);
    await provenanceLink.click();
    await page.waitForURL(`${BASE_URL}/provenance`);
    await addCaption(page, 2, 'Each graph traces a dataset from its source to this catalogue');
    await humanWait(page);
    await scrollTo(page, page.getByRole('heading', { name: 'ABS Population Estimates' }), 2000);
    await humanWait(page, 1500);

    // Step 3: Review methodology
    await addCaption(
      page,
      3,
      'Methods explains how datasets are chosen and how their documentation is assessed'
    );
    await openFromMenu(page, 'Methods', '/methods');
    await scrollTo(page, page.getByRole('heading', { name: 'Curation Method' }), 1000);
    await humanWait(page, 1500);
    await scrollTo(page, page.getByRole('heading', { name: 'Quality Assessment' }), 1000);
    await humanWait(page, 2000);

    await finishRecording(page, recording, 'workflow-3-join-datasets', '/methods');
  });
});
