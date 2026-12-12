'use strict';

// The WCAG 2.2 AA checks of this suite, shared by the steps
// (tests/step-definitions/wcag-aa.steps.js) and the full-site sweep
// (scripts/a11y-sweep.js), so a page and the sweep can never disagree.
//
// axe-core decides the rules it can; the gate is the WCAG 2.2 A and AA tags.
// axe's best practices are run too and reported, but do not fail a page.
// The page-side checks below measure what axe leaves out: reflow (1.4.10),
// text spacing (1.4.12), the focus indicator and focus not obscured (2.4.7,
// 2.4.11, 1.4.11), and the media list for the media criteria (1.2.x).

const AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// AAA on top of AA: the report of the progress beyond the gate, never a gate.
const AAA_TAGS = [...AA_TAGS, 'wcag2aaa', 'wcag21aaa', 'wcag22aaa'];
const REPORTED_TAGS = ['best-practice'];

let AxeBuilder;
try { AxeBuilder = require('@axe-core/playwright').default; } catch { /* reported when used */ }

/**
 * axe with the AA tags and the best practices. Returns the violations that
 * gate (`aa`) and the best-practice ones that are only reported (`reported`).
 */
async function runAxeAA(page, { include, exclude, level = 'AA' } = {}) {
  if (!AxeBuilder) throw new Error('@axe-core/playwright is missing: npm ci');
  const tags = level === 'AAA' ? AAA_TAGS : AA_TAGS;
  let builder = new AxeBuilder({ page }).withTags([...tags, ...REPORTED_TAGS]);
  if (include) builder = builder.include(include);
  if (exclude) builder = builder.exclude(exclude);
  const result = await builder.analyze();
  const gates = (v) => v.tags.some((t) => tags.includes(t));
  return { aa: result.violations.filter(gates), reported: result.violations.filter((v) => !gates(v)) };
}

function describeViolations(violations, max = 12) {
  return violations.map((v) => {
    const nodes = v.nodes.slice(0, 3).map((n) => {
      const data = (n.any[0] && n.any[0].data) || {};
      const ratio = data.contrastRatio ? ` ${data.fgColor} on ${data.bgColor} = ${data.contrastRatio}:1 (needs ${data.expectedContrastRatio})` : '';
      return `      ${n.target.join(' ')}${ratio}`;
    }).join('\n');
    return `  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length})\n${nodes}`;
  }).slice(0, max).join('\n');
}

/**
 * The page-side checks, in one pass. Runs in the page.
 * - reflow (1.4.10): the page does not scroll sideways (a code block or a
 *   table may scroll inside itself);
 * - media (1.2.x, 1.4.2): every video and audio, with its captions track and
 *   whether it plays by itself; a media element that plays sound by itself
 *   for more than 3 s fails 1.4.2.
 */
function pageChecks() {
  const out = { reflow: [], autoplay: [], media: [] };
  const root = document.scrollingElement || document.documentElement;
  if (root.scrollWidth > root.clientWidth + 1) {
    // Name the widest things that stick out.
    const wide = [...document.querySelectorAll('body *')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.right > root.clientWidth + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed';
    }).filter((el) => !el.parentElement || el.parentElement.getBoundingClientRect().right <= root.clientWidth + 1)
      .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : ''} ${Math.round(el.getBoundingClientRect().right)}px`);
    out.reflow.push(`the page is ${root.scrollWidth}px wide in a ${root.clientWidth}px window: ${wide.join(', ')}`);
  }
  document.querySelectorAll('video, audio').forEach((m) => {
    const src = m.currentSrc || m.src || (m.querySelector('source') || {}).src || '';
    const captions = !!m.querySelector('track[kind="captions"], track[kind="subtitles"]');
    const plays = m.autoplay || !m.paused;
    out.media.push(`${m.tagName.toLowerCase()} ${src.split('/').pop()} captions:${captions ? 'yes' : 'no'} audio:${m.muted ? 'muted' : 'on'} autoplay:${plays ? 'yes' : 'no'}`);
    if (plays && !m.muted) out.autoplay.push(`${m.tagName.toLowerCase()} ${src.split('/').pop()} plays sound by itself`);
  });
  document.querySelectorAll('iframe[src*="youtube"], iframe[src*="vimeo"]').forEach((f) => out.media.push(`iframe ${f.src}`));
  return out;
}

async function runPageChecks(page) {
  return page.evaluate(pageChecks);
}

// Contrast of two colours (WCAG relative luminance).
function contrastOf(a, b) {
  const lum = (c) => {
    const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * The focused element now: its name, its focus indicator (an outline or a
 * box-shadow ring: thickness, colour, the colour behind it) and whether the
 * page covers it (2.4.11: not entirely hidden; reported when partly hidden).
 * Runs in the page.
 */
function focusState() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const s = getComputedStyle(el);
  const rgb = (c) => {
    const m = String(c).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 };
  };
  const backgroundOf = (node) => {
    for (let n = node; n; n = n.parentElement) {
      const c = rgb(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0.5) return c.rgb;
    }
    return [255, 255, 255];
  };
  const r = el.getBoundingClientRect();
  const label = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  let thickness = 0;
  let colour = null;
  if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) {
    thickness = parseFloat(s.outlineWidth);
    colour = rgb(s.outlineColor);
  }
  if (!thickness && s.boxShadow && s.boxShadow !== 'none') {
    const m = s.boxShadow.match(/(rgba?\([^)]+\))\s+0px\s+0px\s+0px\s+(\d+(?:\.\d+)?)px/);
    if (m) { thickness = parseFloat(m[2]); colour = rgb(m[1]); }
  }
  // The middle and the four corners: how many are under something else.
  const free = (x, y) => {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return null;
    const hit = document.elementFromPoint(x, y);
    return !hit || hit === el || el.contains(hit) || hit.contains(el);
  };
  const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 1, r.top + 1], [r.right - 1, r.top + 1], [r.left + 1, r.bottom - 1], [r.right - 1, r.bottom - 1]];
  const answers = pts.map(([x, y]) => free(x, y)).filter((a) => a !== null);
  let coveredBy = '';
  const blocked = pts.find(([x, y]) => free(x, y) === false);
  if (blocked) {
    const hit = document.elementFromPoint(blocked[0], blocked[1]);
    coveredBy = hit ? `${hit.tagName.toLowerCase()}${hit.id ? '#' + hit.id : ''}${hit.classList.length ? '.' + [...hit.classList].join('.') : ''}` : '';
  }
  return {
    label,
    width: r.width,
    height: r.height,
    onScreen: answers.length > 0,
    hidden: answers.length > 0 && answers.every((a) => a === false),
    partly: answers.some((a) => a === false),
    coveredBy,
    thickness,
    colour: colour && colour.a > 0 ? colour.rgb : null,
    background: backgroundOf(el.parentElement || el),
    ownBackground: backgroundOf(el),
    // Where an outline sits: outside the element (offset 0 or more) on what is
    // around it, inside it (a negative offset) on the element itself; a
    // gradient background gives no plain colour (the pixels decide then).
    backgrounds: (parseFloat(s.outlineOffset) < 0 ? [el] : [el.parentElement || el]).map((n) => {
      for (let x = n; x; x = x.parentElement) {
        const cs = getComputedStyle(x);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
        const c = rgb(cs.backgroundColor);
        if (c && c.a > 0.5) return c.rgb;
      }
      return [255, 255, 255];
    }).filter(Boolean),
    rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
  };
}

module.exports = { AA_TAGS, AAA_TAGS, REPORTED_TAGS, runAxeAA, describeViolations, runPageChecks, pageChecks, focusState, contrastOf };
