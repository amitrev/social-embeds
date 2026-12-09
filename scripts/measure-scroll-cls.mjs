// Layout shift while a phone reader scrolls a page of embeds (docs/decisions.md D128).
// Usage: node scripts/measure-scroll-cls.mjs [url] [--speed 300] [--step 1000] [--cpu 4] [--slow-4g] [--runs 1] [--verbose]
/* global window, document, performance, PerformanceObserver, ResizeObserver, Element, addEventListener, scrollY, scrollBy, setInterval, clearInterval -- in the page */
import process, { stdout } from 'node:process';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    speed: { type: 'string', default: '300' },
    step: { type: 'string', default: '1000' },
    cpu: { type: 'string', default: '1' },
    'slow-4g': { type: 'boolean', default: false },
    runs: { type: 'string', default: '1' },
    limit: { type: 'string', default: '0.1' },
    verbose: { type: 'boolean', default: false },
  },
});
const url = positionals[0] ?? 'http://localhost:3000/facebook-scroll';
const speed = Number(values.speed); // px/s
const step = Number(values.step); // ms between scrolls
const limit = Number(values.limit);

// Runs in the page before its own scripts.
function record() {
  const start = performance.now();
  /** @type {{ shifts: object[], heights: object[] }} */
  const log = { shifts: [], heights: [] };
  Object.assign(window, { __scrollCls: log });
  const at = () => Math.round(performance.now() - start);
  /** @param {Node | null} node */
  const name = (node) => {
    if (!(node instanceof Element)) return String(node?.nodeName);
    const section = node.closest('[data-embed-index]');
    const index = section
      ? ` #${section.getAttribute('data-embed-index')}`
      : '';
    return `${node.tagName.toLowerCase()}${index}`;
  };
  new PerformanceObserver((list) => {
    for (const entry of /** @type {any[]} */ (list.getEntries()))
      log.shifts.push({
        t: Math.round(entry.startTime - start),
        value: entry.value,
        hadRecentInput: entry.hadRecentInput,
        sources: entry.sources.map(
          (/** @type {any} */ source) =>
            `${name(source.node)} ${Math.round(source.previousRect.y)}→${Math.round(source.currentRect.y)}`,
        ),
      });
  }).observe({ type: 'layout-shift', buffered: true });
  const heights = new Map();
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const rect = target.getBoundingClientRect();
      const height = Math.round(rect.height);
      if (heights.get(target) === height) continue;
      heights.set(target, height);
      log.heights.push({
        t: at(),
        index: target.parentElement?.getAttribute('data-embed-index'),
        height,
        top: Math.round(rect.top),
      });
    }
  });
  addEventListener('DOMContentLoaded', () => {
    for (const section of document.querySelectorAll('[data-embed-index]'))
      if (section.lastElementChild) observer.observe(section.lastElementChild);
  });
}

/** @param {{ t: number, value: number, hadRecentInput: boolean }[]} shifts */
function worstWindow(shifts) {
  let worst = 0;
  let sum = 0;
  let first = -Infinity;
  let previous = -Infinity;
  for (const shift of shifts) {
    if (shift.hadRecentInput) continue;
    if (shift.t - previous > 1000 || shift.t - first > 5000) {
      sum = 0;
      first = shift.t;
    }
    sum += shift.value;
    previous = shift.t;
    worst = Math.max(worst, sum);
  }
  return worst;
}

async function measure() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const context = await browser.newContext({
      viewport: { width: 412, height: 900 },
      deviceScaleFactor: 1.75,
      isMobile: true,
      hasTouch: true,
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    if (Number(values.cpu) > 1)
      await cdp.send('Emulation.setCPUThrottlingRate', {
        rate: Number(values.cpu),
      });
    if (values['slow-4g']) {
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      });
    }
    await page.addInitScript(record);
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    // Instant steps: a smooth scroll in flight turns scroll anchoring off.
    await page.evaluate(
      ({ distance, step }) =>
        new Promise((resolve) => {
          const timer = setInterval(() => {
            const before = scrollY;
            scrollBy(0, distance);
            if (scrollY === before) {
              clearInterval(timer);
              resolve(undefined);
            }
          }, step);
        }),
      { distance: (speed * step) / 1000, step },
    );
    await page.waitForTimeout(3000);
    return await page.evaluate(() => /** @type {any} */ (window).__scrollCls);
  } finally {
    await browser.close();
  }
}

let failed = false;
for (let run = 1; run <= Number(values.runs); run++) {
  const log = await measure();
  const cls = worstWindow(log.shifts);
  const total = log.shifts
    .filter((/** @type {any} */ shift) => !shift.hadRecentInput)
    .reduce(
      (/** @type {number} */ sum, /** @type {any} */ s) => sum + s.value,
      0,
    );
  stdout.write(
    `run ${run}: CLS ${cls.toFixed(3)} (sum ${total.toFixed(3)}, ${log.shifts.length} shifts)\n`,
  );
  if (values.verbose) {
    for (const shift of log.shifts)
      stdout.write(
        `  ${shift.t} ms ${shift.value.toFixed(4)}${shift.hadRecentInput ? ' (input)' : ''}: ${shift.sources.join(', ')}\n`,
      );
    for (const change of log.heights)
      stdout.write(
        `  ${change.t} ms #${change.index} ${change.height} px, top ${change.top}\n`,
      );
  }
  if (cls >= limit) failed = true;
}
if (failed) process.exitCode = 1;
