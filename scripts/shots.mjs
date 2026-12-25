#!/usr/bin/env node
/* global document, NodeFilter, getComputedStyle -- used inside page.evaluate() */
/**
 * Screenshots of the CaseDive UI, so a visible change can be looked at instead of described.
 *
 *   npm run shots                     # landing, results, explorer at desktop + phone
 *   npm run shots -- --only results   # one screen
 *   npm run shots -- --out tmp/before # another folder
 *
 * Needs no API keys: /api/analyze and /api/verify are answered from the E2E fixture.
 * Uses this checkout's dev server if one is running, otherwise starts one and stops it after.
 * The port is 5173, or its own in a git worktree (see _browserEnv.mjs). E2E_PORT overrides it.
 * Also reports sideways scrolling, text under 12px and page errors. Those are hints:
 * someone still has to look at the pictures.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { analyzeResponse } from '../tests/e2e/helpers/analyzeFixture.js';
import { openNavMenuIfCollapsed } from '../tests/e2e/helpers/nav.js';
import { chromiumFallback, devPort } from './_browserEnv.mjs';

const PORT = devPort();
const URL = `http://localhost:${PORT}`;
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};
const outDir = flag('--out', 'tmp/shots');
const only = flag('--only', '');

const SIZES = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
};

const ANALYZE = analyzeResponse({
  case_law: [
    {
      citation: 'R v Briscoe, 2010 SCC 13',
      title: 'R v Briscoe',
      court: 'SCC',
      year: '2010',
      summary: 'Wilful blindness can substitute for knowledge as a fault element.',
    },
  ],
  suggestions: [
    { type: 'canlii', term: 'break and enter', label: 'Search CanLII for break and enter' },
  ],
});

// One checked citation and one that could not be checked, so both badges show.
const VERIFY = {
  's. 348(1)(b)': {
    status: 'verified',
    url: 'https://laws-lois.justice.gc.ca/eng/acts/C-46/section-348.html',
    searchUrl: 'https://laws-lois.justice.gc.ca/eng/acts/C-46/section-348.html',
  },
  'R v Briscoe, 2010 SCC 13': {
    status: 'unverified',
    searchUrl: 'https://www.canlii.org/en/#search/text=2010%20SCC%2013',
  },
};

const SCREENS = {
  landing: async () => {},
  results: async (page) => {
    await page
      .getByTestId('scenario-input')
      .fill('A person broke into a house at night and stole jewelry');
    await page.getByTestId('research-submit').click();
    await page.getByTestId('results-section').waitFor({ timeout: 10000 });
  },
  explorer: async (page) => {
    await openNavMenuIfCollapsed(page);
    await page.getByRole('button', { name: /criminal code/i }).first().click();
  },
};

const isUp = () =>
  fetch(URL).then(
    (r) => r.ok,
    () => false,
  );

async function ensureServer() {
  if (await isUp()) return null;
  // --bypass-lock: Vite would refuse to start just after an E2E run stopped its server.
  const child = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort', '--bypass-lock'],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => (output += chunk));
  for (let i = 0; i < 60; i++) {
    if (await isUp()) return child;
    if (child.exitCode !== null) throw new Error(`The dev server stopped:\n${output}`);
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error(`The dev server did not start on :${PORT} within 30 seconds.`);
}

async function launch() {
  try {
    return await chromium.launch({ executablePath: chromiumFallback(chromium.executablePath()) });
  } catch {
    // Bundled browser missing (common right after a Playwright bump): use installed Chrome.
    return chromium.launch({ channel: 'chrome' });
  }
}

const inspect = () => {
  const root = document.documentElement;
  const small = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.trim();
    const el = walker.currentNode.parentElement;
    if (!text || !el || !el.getClientRects().length) continue;
    if (parseFloat(getComputedStyle(el).fontSize) < 12) small.add(text.slice(0, 40));
  }
  return { overflow: root.scrollWidth - root.clientWidth, small: [...small].slice(0, 5) };
};

const names = only ? [only] : Object.keys(SCREENS);
if (names.some((n) => !SCREENS[n])) {
  console.error(`Unknown screen "${only}". Use one of: ${Object.keys(SCREENS).join(', ')}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const server = await ensureServer();
let browser;
let failed = false;
try {
  browser = await launch();
  for (const [size, viewport] of Object.entries(SIZES)) {
    for (const name of names) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const json = (body) => (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      await page.route('**/api/analyze', json(ANALYZE));
      await page.route('**/api/verify', json(VERIFY));
      const file = join(outDir, `${name}-${size}.png`);
      try {
        await page.goto(URL);
        await page.getByTestId('scenario-input').waitFor();
        await SCREENS[name](page);
        await page.waitForTimeout(600);
        const { overflow, small } = await page.evaluate(inspect);
        await page.screenshot({ path: file, fullPage: name !== 'explorer' });
        const notes = [];
        if (overflow > 0) notes.push(`scrolls sideways by ${overflow}px`);
        if (small.length) notes.push(`text under 12px: ${small.join(' | ')}`);
        if (errors.length) notes.push(`page errors: ${errors.join(' | ')}`);
        console.log(`${file}  ${notes.length ? notes.join('; ') : 'no automatic flags'}`);
      } catch (e) {
        failed = true;
        console.log(`${file}  FAILED: ${e.message.split('\n')[0]}`);
      }
      await page.close();
    }
  }
} finally {
  await browser?.close();
  server?.kill();
}
process.exit(failed ? 1 : 0);
