#!/usr/bin/env node
'use strict';

// The full-site WCAG 2.2 AA sweep: reads the sitemap, runs the axe AA scan
// and the page-side AA checks (tests/support/wcag-aa.js) on every page or
// on a sample, and writes a report listing the pages with violations, rule by
// rule. Run by hand only (the "WCAG AA sweep" workflow, workflow_dispatch),
// never on a schedule: the site has thousands of documentation pages.
//
//   LAUNCH_URL=https://example.ddev.site node scripts/a11y-sweep.js
//
// Settings, all from the environment:
//   LAUNCH_URL   the site, https://webship.co when not set. Sweep a local copy
//                while you work; sweep the live site only by hand, after a deploy.
//   SAMPLE       how many pages to pick at random from the sitemap; every
//                page when not set (or 0, or "all").
//   SHARDS, SHARD  split the list into SHARDS parts and sweep part SHARD
//                (1-based), for the workflow's matrix. LIST_ONLY=1 prints the
//                number of pages and sweeps nothing.
//   SEED         the seed of the sample, so a sample can be run again (1).
//   PATHS        a file of paths, one a line, swept instead of the sitemap.
//   EXTRA        a file of paths swept as well as the sitemap's (pages the
//                sitemap does not list), default scripts/a11y-sweep-extra.txt.
//   VIEWPORT     width x height (1366x900).
//   THEME        light or dark: the reader's choice of the documentation.
//   PACE_MS      the least time between two page loads: 3000, and never less
//                on a site that is not local.
//   PAGE_TIMEOUT how long one page may take to load, in ms (180000): cold
//                documentation pages can take over 100 s.
//   OUT          the folder of the report (tests/reports/a11y-sweep).
//   LEVEL        AA (the gate) or AAA: the AAA tags too, for the report of the
//                progress beyond AA. Run it with STRICT=0: AAA is not a gate.
//   STRICT       0: report only, never fail.

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { runAxeAA, runPageChecks, AA_TAGS, AAA_TAGS, REPORTED_TAGS } = require('../tests/support/wcag-aa');
const LEVEL = process.env.LEVEL === 'AAA' ? 'AAA' : 'AA';
const { CHECKS, writeReport } = require('./a11y-sweep-report');

const BASE = (process.env.LAUNCH_URL || 'https://webship.co').replace(/\/$/, '');
const LOCAL = /\.(ddev\.site|localhost|test)$|^localhost$|^127\./.test(new URL(BASE).hostname);
const SAMPLE = /^(|0|all)$/i.test(process.env.SAMPLE || '') ? 0 : parseInt(process.env.SAMPLE, 10);
const SHARDS = parseInt(process.env.SHARDS || '1', 10);
const SHARD = parseInt(process.env.SHARD || '1', 10);
const SEED = parseInt(process.env.SEED || '1', 10);
const [W, H] = (process.env.VIEWPORT || '1366x900').split('x').map(Number);
const THEME = process.env.THEME === 'dark' ? 'dark' : 'light';
const PACE = Math.max(parseInt(process.env.PACE_MS || '3000', 10), LOCAL ? 0 : 3000);
const PAGE_TIMEOUT = parseInt(process.env.PAGE_TIMEOUT || '180000', 10);
const OUT = process.env.OUT || path.join(__dirname, '..', 'tests', 'reports', 'a11y-sweep');
const EXTRA = process.env.EXTRA || path.join(__dirname, 'a11y-sweep-extra.txt');

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

function readList(file) {
  if (!file || !fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

async function sitemapPaths(request) {
  const paths = new Set();
  const queue = [`${BASE}/sitemap.xml`];
  const seen = new Set();
  while (queue.length) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    const paged = /[?&]page=\d+$/.test(url);
    const res = await request.get(url, { timeout: PAGE_TIMEOUT });
    if (!res.ok()) {
      // The pages of a sitemap without an index end with the first missing one.
      if (paged) continue;
      throw new Error(`${url} answered ${res.status()}`);
    }
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    const isIndex = /<sitemapindex/.test(xml);
    if (paged && !locs.length) continue;
    for (const loc of locs) {
      const u = new URL(loc);
      if (isIndex) queue.push(`${BASE}${u.pathname}${u.search}`);
      else paths.add(u.pathname);
    }
    // A Drupal sitemap of more than one page without an index: ?page=2, 3, ...
    if (!isIndex && !paged && locs.length) queue.push(`${BASE}/sitemap.xml?page=2`);
    else if (paged) queue.push(url.replace(/page=(\d+)$/, (m, n) => `page=${Number(n) + 1}`));
  }
  return [...paths];
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // A fresh browser every 40 pages and after a crash: the long pages of the
  // books are heavy, and one browser for thousands of pages keeps growing.
  let browser;
  let context;
  let page;
  async function fresh() {
    if (browser) await browser.close().catch(() => {});
    browser = await chromium.launch();
    context = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
    // The suite's visits are not visitors: Google Analytics gets an empty answer.
    await context.route(/^https:\/\/([a-z0-9-]+\.)*(googletagmanager|google-analytics)\.com\//, (r) => r.fulfill({ status: 204, body: '' }));
    if (THEME === 'dark') {
      await context.addInitScript(() => { try { localStorage.setItem('webtheme.docs.theme', 'dark'); } catch (e) { /* none */ } });
    }
    page = await context.newPage();
  }
  await fresh();

  let paths = readList(process.env.PATHS);
  if (!paths.length) {
    paths = await sitemapPaths(context.request);
    const extra = readList(EXTRA);
    if (SAMPLE && paths.length > SAMPLE) {
      const random = rng(SEED);
      paths = paths.map((p) => [random(), p]).sort((a, b) => a[0] - b[0]).slice(0, SAMPLE).map((x) => x[1]).sort();
    }
    paths = [...new Set([...extra, ...paths])];
  }
  // Never an /index.php/ address: Drupal would render the links with it.
  paths = paths.filter((p) => !/index(%2e|\.)php/i.test(p)).sort();
  if (process.env.LIST_ONLY) {
    console.log(paths.length);
    await browser.close();
    return;
  }
  if (SHARDS > 1) {
    const size = Math.ceil(paths.length / SHARDS);
    paths = paths.slice((SHARD - 1) * size, SHARD * size);
  }

  console.log(`Sweeping ${paths.length} pages of ${BASE} at ${W}x${H}, ${THEME}, one page every ${PACE / 1000} s at most.`);
  const results = [];
  const meta = { base: BASE, viewport: `${W}x${H}`, theme: THEME, level: LEVEL, tags: LEVEL === 'AAA' ? AAA_TAGS : AA_TAGS, reportedTags: REPORTED_TAGS, shard: SHARDS > 1 ? `${SHARD}/${SHARDS}` : '' };
  // Stopped (a cancelled job, a time limit, Ctrl+C): the pages swept so far
  // still get their report, marked partial.
  const stop = (signal) => {
    const { clean } = writeReport(results, { ...meta, partial: `stopped by ${signal} after ${results.length} of ${paths.length} pages` }, OUT);
    console.log(`\nStopped by ${signal}: ${clean}/${results.length} pages clean so far. Report: ${path.join(OUT, 'sweep.md')}`);
    process.exit(1);
  };
  process.once('SIGTERM', () => stop('SIGTERM'));
  process.once('SIGINT', () => stop('SIGINT'));
  let last = 0;
  const visit = async (p) => {
    const wait = last + PACE - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    const entry = { path: p, status: null, violations: [], checks: {} };
    try {
      const res = await page.goto(`${BASE}${p}`, { waitUntil: 'load', timeout: PAGE_TIMEOUT });
      entry.status = res ? res.status() : null;
      const axe = await runAxeAA(page, { level: LEVEL });
      const brief = (v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ') + (n.any[0] && n.any[0].data && n.any[0].data.contrastRatio ? ` ${n.any[0].data.fgColor}/${n.any[0].data.bgColor} ${n.any[0].data.contrastRatio}:1` : '')) });
      entry.violations = axe.aa.map(brief);
      entry.reported = axe.reported.map(brief);
      const checks = await runPageChecks(page);
      for (const k of Object.keys(CHECKS)) if (checks[k].length) entry.checks[k] = checks[k];
      if (checks.media.length) entry.media = checks.media;
    } catch (e) {
      entry.error = String(e.message || e).split('\n')[0];
    }
    return entry;
  };
  for (const [i, p] of paths.entries()) {
    if (i && i % 40 === 0) await fresh();
    let entry = await visit(p);
    if (entry.error && /closed|crash/i.test(entry.error)) {
      // The browser went away (a crash, the memory): a new one, one more try.
      await fresh();
      entry = await visit(p);
    }
    results.push(entry);
    const n = entry.violations.length + Object.keys(entry.checks).length;
    const verdict = entry.error ? 'not checked' : (n ? `${n} rule(s)` : 'clean');
    console.log(`${String(i + 1).padStart(4)}/${paths.length} ${entry.status || 'ERR'} ${verdict} ${p}${entry.error ? ` (${entry.error})` : ''}`);
  }
  await browser.close();

  const { clean } = writeReport(results, meta, OUT);
  console.log(`\n${clean}/${results.length} pages clean. Report: ${path.join(OUT, 'sweep.md')}`);
  // The sweep fails when a page breaks an AA rule or does not load (STRICT=0
  // only reports).
  process.exitCode = process.env.STRICT === '0' ? 0 : (clean === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
