'use strict';

// The WCAG 2.2 AA steps of this suite. The axe gate and the page-side checks
// live in tests/support/wcag-aa.js, shared with the full-site sweep
// (scripts/a11y-sweep.js), so a scenario and the sweep judge a page alike.
//
// Steps webship-js 2.0.12 does not have yet, to be proposed for it:
// - the AA audit with the WCAG 2.2 AA tag (its level "AA" has it, its "AAA"
//   level leaves out wcag22aa) and the best practices reported but not gating;
// - reflow and the 200 % text size without sideways scrolling;
// - the WCAG text spacing without clipped text;
// - a keyboard walk that checks each focus stop: visible indicator with 3:1,
//   not hidden by the sticky header.

const { When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const { runAxeAA, describeViolations, runPageChecks, focusState, contrastOf } = require('../support/wcag-aa');

// Let the page settle (fonts, the docs scripts) before it is judged.
async function settled(page) {
  await page.waitForLoadState('load');
  await page.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {});
}

/**
 * The axe audit of WCAG 2.2 A and AA (wcag2a, wcag2aa, wcag21a, wcag21aa,
 * wcag22aa). axe's best practices run too: they are written to the output
 * and never fail the step.
 *
 * Example #1: Then the page should pass the WCAG 2.2 AA audit
 * Example #2: Given I am on "/docs"
 *               Then the page should pass the WCAG 2.2 AA audit
 */
Then(/^the page should pass the WCAG 2\.2 AA audit$/, async function () {
  await settled(this.page);
  const { aa, reported } = await runAxeAA(this.page);
  if (reported.length && this.attach) {
    await this.attach(`Best practices (reported only) on ${this.page.url()}:\n${describeViolations(reported)}`, 'text/plain');
  }
  assert.strictEqual(aa.length, 0, `WCAG 2.2 AA violations on ${this.page.url()}:\n${describeViolations(aa)}`);
});

/**
 * 1.4.10 Reflow: the page does not scroll sideways at the window it is in
 * (320 to 390 px wide for a phone). A code block or a wide table may scroll
 * inside itself.
 *
 * Example #1: Then the page should not scroll sideways
 */
Then(/^the page should not scroll sideways$/, async function () {
  await settled(this.page);
  const { reflow } = await runPageChecks(this.page);
  assert.deepStrictEqual(reflow, [], `${this.page.url()}: ${reflow.join('; ')}`);
});

/**
 * 1.4.4 Resize Text: at 200 % zoom the page still reads without scrolling
 * sideways. Zooming a page to 200 % halves the CSS width of the window, so
 * the window is narrowed to half its width, checked, and given back.
 *
 * Example #1: Then the page should not scroll sideways at 200 % zoom
 */
Then(/^the page should not scroll sideways at 200 % zoom$/, async function () {
  const size = this.page.viewportSize();
  await this.page.setViewportSize({ width: Math.round(size.width / 2), height: Math.round(size.height / 2) });
  try {
    await this.page.waitForTimeout(300);
    const { reflow } = await runPageChecks(this.page);
    assert.deepStrictEqual(reflow, [], `${this.page.url()} at 200 %: ${reflow.join('; ')}`);
  } finally {
    await this.page.setViewportSize(size);
  }
});

/**
 * 1.4.12 Text Spacing: with the spacing of the criterion (line height 1.5,
 * paragraph spacing 2, letter spacing 0.12, word spacing 0.16, all times the
 * font size), no text is cut off: no element that hides its overflow holds
 * more text than it shows.
 *
 * Example #1: Then no text should be cut off with the WCAG text spacing
 */
Then(/^no text should be cut off with the WCAG text spacing$/, async function () {
  await settled(this.page);
  const style = await this.page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-block-end: 2em !important; }' });
  try {
    await this.page.waitForTimeout(300);
    // Each piece of text is checked against every ancestor that hides its
    // overflow: a line that ends outside such a box is cut off.
    const clipped = await this.page.evaluate(() => {
      const out = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let t = walker.nextNode(); t && out.size < 10; t = walker.nextNode()) {
        if (!t.textContent.trim()) continue;
        const host = t.parentElement;
        if (!host || host.closest('[aria-hidden="true"], [hidden], .visually-hidden, script, style, svg, pre, code, iframe, noscript, template')) continue;
        const hs = getComputedStyle(host);
        if (hs.display === 'none' || hs.visibility === 'hidden' || hs.textOverflow === 'ellipsis') continue;
        range.selectNodeContents(t);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        if (!rects.length) continue;
        for (let el = host; el && el !== document.body; el = el.parentElement) {
          const s = getComputedStyle(el);
          const clipY = /(hidden|clip)/.test(s.overflowY);
          const clipX = /(hidden|clip)/.test(s.overflowX) && s.whiteSpace !== 'nowrap';
          if (!clipY && !clipX) continue;
          if (el.clientWidth <= 1 || el.clientHeight <= 1) break;
          const box = el.getBoundingClientRect();
          const top = box.top + el.clientTop; const left = box.left + el.clientLeft;
          const bottom = top + el.clientHeight; const right = left + el.clientWidth;
          const cut = rects.some((r) => (clipY && (r.bottom > bottom + 2 || r.top < top - 2)) || (clipX && (r.right > right + 2 || r.left < left - 2)));
          if (cut) {
            out.add(`"${t.textContent.trim().slice(0, 30)}" in ${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join('.')}`);
            break;
          }
        }
      }
      return [...out];
    });
    assert.deepStrictEqual(clipped, [], `Text cut off on ${this.page.url()}: ${clipped.join('; ')}`);
  } finally {
    await style.evaluate((el) => el.remove());
  }
});

/**
 * 1.4.2 Audio Control, 2.2.2 Pause, Stop, Hide: nothing on the page plays
 * sound by itself.
 *
 * Example #1: Then no media should play sound by itself
 */
Then(/^no media should play sound by itself$/, async function () {
  await settled(this.page);
  const { autoplay } = await runPageChecks(this.page);
  assert.deepStrictEqual(autoplay, [], autoplay.join('; '));
});

// One press of Tab, and the state of what has the focus then.
async function tabOnce(page) {
  await page.keyboard.press('Tab');
  await page.waitForTimeout(60);
  return withPixels(page, await page.evaluate(focusState));
}

// The focus indicator as the visitor sees it: the element and 16 px around it
// (an outline, a ring drawn by ::before, the skip link that appears) with the
// focus, then without it, compared pixel by pixel in the browser. A pixel
// "carries" the indicator when its two states differ by 3:1 or more. The
// focus goes back where it was, so Tab goes on from there.
async function withPixels(page, state) {
  if (!state || !state.onScreen) return state;
  // An outline or ring with 3:1 against a plain background: no pixels needed.
  if (state.thickness >= 1 && state.colour && state.backgrounds.length
    && Math.min(...state.backgrounds.map((bg) => contrastOf(state.colour, bg))) >= 3) {
    return { ...state, indicator: 'outline' };
  }
  const vw = page.viewportSize();
  const m = 16;
  const x = Math.max(0, Math.floor(state.rect.left - m));
  const y = Math.max(0, Math.floor(state.rect.top - m));
  const clip = { x, y, width: Math.min(vw.width, Math.ceil(state.rect.right + m)) - x, height: Math.min(vw.height, Math.ceil(state.rect.bottom + m)) - y };
  if (clip.width < 2 || clip.height < 2) return state;
  const on = (await page.screenshot({ clip, animations: 'disabled', caret: 'hide' })).toString('base64');
  await page.evaluate(() => { window.__wcagFocus = document.activeElement; document.activeElement.blur(); });
  await page.waitForTimeout(250);
  const off = (await page.screenshot({ clip, animations: 'disabled', caret: 'hide' })).toString('base64');
  await page.evaluate(() => { if (window.__wcagFocus) window.__wcagFocus.focus(); });
  await page.waitForTimeout(250);
  const strong = await page.evaluate(async ([a, b]) => {
    const load = async (d) => { const img = new Image(); img.src = `data:image/png;base64,${d}`; await img.decode(); return img; };
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(ia, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data;
    g.clearRect(0, 0, c.width, c.height); g.drawImage(ib, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
    const lum = (d, i) => [d[i], d[i + 1], d[i + 2]].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
      .reduce((s, v, k) => s + v * [0.2126, 0.7152, 0.0722][k], 0);
    let n = 0;
    for (let i = 0; i < da.length; i += 4) {
      const la = lum(da, i); const lb = lum(db, i);
      if ((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05) >= 3) n += 1;
    }
    return n;
  }, [on, off]);
  // At least a 1 px line along the element's longer side.
  const needed = Math.max(8, Math.round(Math.max(state.width, state.height) * 0.9));
  return { ...state, indicator: strong >= needed ? 'pixels' : null, strong, needed };
}

// The problems of one focus stop, against 2.4.7, 1.4.11 and 2.4.11.
function focusProblems(state) {
  if (!state) return [];
  // Focus on something the visitor cannot see (a closed drawer moved off the
  // screen, a menu hidden by a transform) fails 2.4.7.
  if (!state.onScreen) return [`${state.label}: has the focus but is off the screen`];
  const problems = [];
  if (state.hidden) problems.push(`hidden under ${state.coveredBy}`);
  if (!state.indicator) {
    problems.push(`no focus indicator with 3:1 (${state.strong || 0} pixels change by 3:1 or more with the focus, ${state.needed || 8} needed)`);
  }
  return problems.length ? [`${state.label}: ${problems.join(', ')}`] : [];
}

/**
 * Tab from the top of the page through its first focus stops: each one shows
 * a focus indicator (an outline or a ring of at least 1 px with 3:1 against
 * what is around it: 2.4.7, 1.4.11) and nothing of the page (the sticky
 * header, a banner) hides it (2.4.11).
 *
 * Example #1: Then the first 30 focus stops should show a focus indicator that nothing hides
 * Example #2: Then the first 60 focus stops should show a focus indicator that nothing hides
 */
Then(/^the first (\d+) focus stops should show a focus indicator that nothing hides$/, async function (count) {
  await settled(this.page);
  await this.page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); window.scrollTo(0, 0); });
  await this.page.locator('body').focus().catch(() => {});
  const problems = [];
  let stops = 0;
  for (let i = 0; i < Number(count); i += 1) {
    const state = await tabOnce(this.page);
    if (!state) continue;
    stops += 1;
    problems.push(...focusProblems(state));
  }
  assert.ok(stops > 0, `Tab reached nothing on ${this.page.url()}.`);
  assert.deepStrictEqual(problems, [], `On ${this.page.url()}:\n  ${problems.join('\n  ')}`);
});

/**
 * Press Tab until the focus reaches an element (a CSS selector), at most a
 * number of times; fails when it never gets there.
 *
 * Example #1: When I press Tab until the focus is on "#docs-sidebar a[aria-current='page']"
 * Example #2: When I press Tab until the focus is on ".docs-code__copy" within 80 presses
 */
When(/^I press Tab until the focus is on "([^"]*)"(?: within (\d+) presses)?$/, async function (selector, max) {
  const limit = Number(max || 60);
  for (let i = 0; i < limit; i += 1) {
    await this.page.keyboard.press('Tab');
    const there = await this.page.evaluate((sel) => !!document.activeElement && document.activeElement.matches(sel), selector);
    if (there) return;
  }
  assert.fail(`${limit} presses of Tab never reached "${selector}" on ${this.page.url()}.`);
});

/**
 * The element that has the focus is wholly or partly visible (not hidden by
 * the sticky header or anything else: 2.4.11) and shows a focus indicator
 * with 3:1 (2.4.7, 1.4.11).
 *
 * Example #1: Then the focused element should be visible with a focus indicator
 */
Then(/^the focused element should be visible with a focus indicator$/, async function () {
  const state = await withPixels(this.page, await this.page.evaluate(focusState));
  assert.ok(state, 'Nothing has the focus.');
  assert.ok(state.onScreen, `${state.label} has the focus but is off the screen.`);
  const problems = focusProblems(state);
  assert.deepStrictEqual(problems, [], problems.join('; '));
});

/**
 * Switch the documentation to its light or dark mode with its own button
 * (the sun and moon of the docs bar); nothing to do when it is in that mode
 * already. The reader's choice is kept in the browser, as it is for a reader.
 *
 * Example #1: When I switch the documentation to dark mode
 * Example #2: When I switch the documentation to light mode
 */
When(/^I switch the documentation to (light|dark) mode$/, async function (mode) {
  const page = this.page;
  const current = async () => ((await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'dark' ? 'dark' : 'light');
  if ((await current()) !== mode) {
    const toggle = page.locator('[data-docs-theme-toggle]').first();
    await toggle.waitFor({ state: 'attached', timeout: 10000 });
    const box = await toggle.boundingBox();
    const size = page.viewportSize();
    if (!box || box.x + box.width <= 0 || box.x >= size.width) {
      // On a phone the switch is in the docs bar's drawer: open it first.
      const bar = page.locator('[data-docs-sidebar-toggle]').first();
      if (await bar.isVisible()) await bar.click();
    }
    await toggle.click();
  }
  await page.waitForFunction((m) => (document.documentElement.getAttribute('data-theme') === 'dark') === (m === 'dark'), mode, { timeout: 5000 });
  // A phone's drawer opened for the switch is closed again.
  // (The open drawer covers its own button: Escape closes it, as for a reader.)
  if (await page.locator('[data-docs-sidebar-toggle][aria-expanded="true"]').count()) await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
});
