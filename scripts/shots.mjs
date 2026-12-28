#!/usr/bin/env node
/* global document, NodeFilter, getComputedStyle -- used inside page.evaluate() */
/**
 * Screenshots of the CaseDive UI, so a visible change can be looked at instead of described.
 *
 *   npm run shots                     # landing, results, explorer at desktop + phone
 *   npm run shots -- --only results   # one screen
 *   npm run shots -- --panel          # every state /ui-panel reviews, with a fuller answer;
 *                                     # tall pages come in parts, and each screen gets a .txt
 *   npm run shots -- --panel --answer assault   # with a real answer from npm run real-answers
 *   npm run shots -- --out tmp/before # another folder
 *
 * Needs no API keys: /api/analyze and /api/verify are answered from a hand-written
 * sample, or from the saved answer. --panel writes which one to 00-answer.txt.
 * Uses this checkout's dev server if one is running, otherwise starts one and stops it after.
 * The port is 5173, or its own in a git worktree (see _browserEnv.mjs). E2E_PORT overrides it.
 * Also reports sideways scrolling, text under 12px and page errors. Those are hints:
 * someone still has to look at the pictures.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { analyzeResponse } from '../tests/e2e/helpers/analyzeFixture.js';
import { openNavMenuIfCollapsed } from '../tests/e2e/helpers/nav.js';
import { chromiumFallback, devPort } from './_browserEnv.mjs';
import { REAL_SCENARIOS, loadRealAnswer } from './_realAnswers.mjs';
import {
  PANEL_ANALYZE,
  PANEL_CASE_SUMMARY,
  PANEL_NO_CASES,
  PANEL_SCENARIO,
  PANEL_VERIFY,
} from './_shotsFixture.mjs';

const PORT = devPort();
const URL = `http://localhost:${PORT}`;
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};
const outDir = flag('--out', 'tmp/shots');
const only = flag('--only', '');
const panel = args.includes('--panel');
const answerId = args.includes('--answer') ? flag('--answer') : null;

const stop = (message) => {
  console.error(message);
  process.exit(1);
};
if (args.includes('--answer') && !(panel && REAL_SCENARIOS[answerId]))
  stop(`Use --panel --answer with one of: ${Object.keys(REAL_SCENARIOS).join(', ')}`);
const real = answerId && loadRealAnswer(answerId);
if (answerId && !real)
  stop(`No saved answer yet. Run: npm run real-answers -- --only ${answerId}`);

// What the panel's results screens show.
const SHOWN = real || { scenario: PANEL_SCENARIO, answer: PANEL_ANALYZE, verify: PANEL_VERIFY };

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
    {
      type: 'canlii',
      term: 'break and enter',
      label: 'Search CanLII for break and enter',
    },
  ],
});

// One checked citation and one that could not be checked, so both badges show.
const VERIFY = {
  's. 348(1)(b)': {
    status: 'verified',
    url: 'https://laws-lois.justice.gc.ca/eng/acts/C-46/section-348.html',
    searchUrl: 'https://laws-lois.justice.gc.ca/eng/acts/C-46/section-348.html',
    paragraphChecked: false,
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
    await page
      .getByRole('button', { name: /criminal code/i })
      .first()
      .click();
  },
};

const search = (scenario) => async (page) => {
  await page.getByTestId('scenario-input').fill(scenario);
  await page.getByTestId('research-submit').click();
};
const show = (scenario, answer) => async (page) => {
  await search(scenario)(page);
  await page.getByTestId('results-section').waitFor({ timeout: 10000 });
  // The analysis types itself out.
  const end = answer.analysis.trim().split('\n').pop().slice(-40);
  await page.getByText(end).first().waitFor({ timeout: 30000 });
};
const showResults = show(SHOWN.scenario, SHOWN.answer);

const SAMPLE = {
  analyze: (route) => route.fulfill({ status: 200, json: PANEL_ANALYZE }),
  verify: PANEL_VERIFY,
};

// `analyze` replaces the normal answer; `overlay` screens are the size of the window.
const PANEL_SCREENS = {
  '01-landing': { open: SCREENS.landing },
  '02-loading': { open: search(SHOWN.scenario), analyze: () => new Promise(() => {}) },
  '03-results': { open: showResults },
  // Where the page lands after a search. The full-page pictures can't show that it scrolls.
  '03-results-first-view': {
    overlay: true,
    open: async (page) => {
      await showResults(page);
      await page.waitForTimeout(1000);
    },
  },
  // 04 and 05 always use the sample: a real answer without its cases would be neither,
  // and a real case summary would need another model call.
  '04-case-summary': {
    ...SAMPLE,
    overlay: true,
    open: async (page) => {
      await show(PANEL_SCENARIO, PANEL_ANALYZE)(page);
      await page.getByRole('heading', { name: 'R v Harrison' }).click();
      await page.getByText(PANEL_CASE_SUMMARY.held).waitFor();
    },
  },
  '05-no-cases': {
    ...SAMPLE,
    open: show(PANEL_SCENARIO, PANEL_NO_CASES),
    analyze: (route) => route.fulfill({ status: 200, json: PANEL_NO_CASES }),
  },
  '06-rate-limited': {
    open: async (page) => {
      await search(SHOWN.scenario)(page);
      await page.getByRole('alert').waitFor();
    },
    analyze: (route) =>
      route.fulfill({
        status: 429,
        headers: { 'Retry-After': '1500' },
        json: {},
      }),
  },
  '07-code-explorer': { overlay: true, open: SCREENS.explorer },
  '08-code-search': {
    overlay: true,
    open: async (page) => {
      await SCREENS.explorer(page);
      await page.getByRole('textbox', { name: 'Search sections' }).fill('assault');
      await page.getByText(/^Showing /).waitFor();
    },
  },
  '09-about': { path: '/about.html', open: async () => {} },
};

// Shrunk to fit, a long page is unreadable to a reviewer, so it is cut into parts.
const PART_HEIGHT = 1500;

async function capturePanel(page, name, size) {
  const base = join(outDir, `${name}-${size}`);
  writeFileSync(`${base}.txt`, await page.evaluate(() => document.body.innerText));
  if (PANEL_SCREENS[name].overlay) {
    await page.screenshot({ path: `${base}.png` });
    return `${base}.png`;
  }
  const { width } = SIZES[size];
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const parts = Math.ceil(height / PART_HEIGHT);
  for (let i = 0; i < parts; i++) {
    const y = i * PART_HEIGHT;
    await page.screenshot({
      path: parts === 1 ? `${base}.png` : `${base}-${i + 1}of${parts}.png`,
      fullPage: true,
      clip: { x: 0, y, width, height: Math.min(PART_HEIGHT, height - y) },
    });
  }
  return parts === 1 ? `${base}.png` : `${base} (${parts} parts)`;
}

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
  for (const stream of [child.stdout, child.stderr])
    stream.on('data', (chunk) => (output += chunk));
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
    return await chromium.launch({
      executablePath: chromiumFallback(chromium.executablePath()),
    });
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
  return {
    overflow: root.scrollWidth - root.clientWidth,
    small: [...small].slice(0, 5),
  };
};

const screens = panel ? PANEL_SCREENS : SCREENS;
const names = only ? [only] : Object.keys(screens);
if (names.some((n) => !screens[n])) {
  console.error(`Unknown screen "${only}". Use one of: ${Object.keys(screens).join(', ')}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
if (panel) {
  const note = real
    ? `REAL ANSWER: ${answerId}
The 03 screens show what CaseDive's AI wrote for this scenario on ${real.date}, at commit ${real.commit}.
Judge what the 03 screens say as well as how they look.
The answers in 04-case-summary and 05-no-cases are a hand-written sample. Judge only how those look and read.
CanLII couldn't be asked when these pictures were made. Ignore "Not confirmed" on the cases, and a count above them that disagrees with it.
`
    : `SAMPLE ANSWER
A person wrote the results in these pictures. The site's AI didn't.
Judge how they look and read. Don't report what the answer says, leaves out or gets wrong.
`;
  writeFileSync(join(outDir, '00-answer.txt'), note);
  if (real?.stale)
    console.log(`The code that writes answers has changed since this one was saved. Run: npm run real-answers -- --only ${answerId}`);
}
const server = await ensureServer();
let browser;
let failed = false;
try {
  browser = await launch();
  // A few pages at a time: quicker than one by one, without swamping the Mac.
  const jobs = Object.entries(SIZES).flatMap(([size, viewport]) =>
    names.map((name) => ({ size, viewport, name })),
  );
  const shoot = async ({ size, viewport, name }) => {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const json = (body) => (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });
    const screen = panel ? PANEL_SCREENS[name] : { open: SCREENS[name] };
    await page.route('**/api/analyze', screen.analyze || json(panel ? SHOWN.answer : ANALYZE));
    await page.route('**/api/verify', json(screen.verify || (panel ? SHOWN.verify : VERIFY)));
    await page.route('**/api/case-summary', json(PANEL_CASE_SUMMARY));
    let file = join(outDir, `${name}-${size}.png`);
    try {
      await page.goto(URL + (screen.path || ''));
      if (!screen.path) await page.getByTestId('scenario-input').waitFor();
      await screen.open(page);
      await page.waitForTimeout(600);
      const { overflow, small } = await page.evaluate(inspect);
      if (panel) file = await capturePanel(page, name, size);
      else await page.screenshot({ path: file, fullPage: name !== 'explorer' });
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
  };
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await shoot(job);
  };
  await Promise.all(Array.from({ length: 4 }, worker));
} finally {
  await browser?.close();
  server?.kill();
}
process.exit(failed ? 1 : 0);
