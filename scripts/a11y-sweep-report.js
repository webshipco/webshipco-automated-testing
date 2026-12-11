#!/usr/bin/env node
'use strict';

// The report of the WCAG 2.2 AA sweep (scripts/a11y-sweep.js): the pages
// with violations, rule by rule, as sweep.json and sweep.md. Run on its own,
// it combines the reports of several shards into one:
//
//   node scripts/a11y-sweep-report.js <out-folder> <shard-folder>...

const fs = require('fs');
const path = require('path');

const CHECKS = {
  reflow: 'reflow (1.4.10): the page scrolls sideways',
  autoplay: 'autoplay (1.4.2): media plays sound by itself',
};

function writeReport(results, meta, out) {
  fs.mkdirSync(out, { recursive: true });
  const rules = {};
  const add = (id, label, p, count, sample) => {
    rules[id] = rules[id] || { label, pages: [] };
    rules[id].pages.push({ path: p, count, sample });
  };
  for (const r of results) {
    for (const v of r.violations) add(v.id, `axe ${v.id} [${v.impact}]`, r.path, v.nodes, v.targets[0]);
    for (const [k, list] of Object.entries(r.checks)) add(k, CHECKS[k] || k, r.path, list.length, list.slice(0, 3).join('; '));
  }
  const reported = {};
  const media = {};
  for (const r of results) {
    for (const v of r.reported || []) {
      reported[v.id] = reported[v.id] || { label: `axe ${v.id} [${v.impact}] (best practice, reported only)`, pages: [] };
      reported[v.id].pages.push({ path: r.path, count: v.nodes, sample: v.targets[0] });
    }
    for (const m of r.media || []) (media[m] = media[m] || []).push(r.path);
  }
  const errors = results.filter((r) => r.error || (r.status && r.status >= 500));
  const clean = results.filter((r) => !errors.includes(r) && !r.violations.length && !Object.keys(r.checks).length).length;
  const summary = { ...meta, pages: results.length, clean, errors: errors.length, rules: Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, v.pages.length])), reported: Object.fromEntries(Object.entries(reported).map(([k, v]) => [k, v.pages.length])) };
  fs.writeFileSync(path.join(out, 'sweep.json'), JSON.stringify({ summary, results }, null, 2));
  const sorted = Object.entries(rules).sort((a, b) => b[1].pages.length - a[1].pages.length);
  const md = [
    `# WCAG 2.2 ${meta.level || 'AA'} sweep of ${meta.base}`,
    '',
    ...(meta.partial ? [`**Partial**: ${meta.partial}.`, ''] : []),
    `${results.length} pages${meta.shard ? ` (shard ${meta.shard})` : ''} at ${meta.viewport}, ${meta.theme} documentation, axe tags ${meta.tags.join(', ')} (they gate), ${(meta.reportedTags || []).join(', ')} (reported only), and the page-side checks.`,
    '',
    `**${clean} pages clean**, ${results.length - clean - errors.length} with at least one rule broken, ${errors.length} not loaded.`,
    '',
    '| Rule | Pages |',
    '| --- | --- |',
    ...sorted.map(([, v]) => `| ${v.label} | ${v.pages.length} |`),
    ...Object.entries(reported).sort((a, b) => b[1].pages.length - a[1].pages.length).map(([, v]) => `| ${v.label} | ${v.pages.length} |`),
    '',
  ];
  for (const [, v] of sorted) {
    md.push(`## ${v.label}`, '', ...v.pages.map((x) => `- ${x.path} (${x.count})${x.sample ? `: ${x.sample}` : ''}`), '');
  }
  for (const [, v] of Object.entries(reported)) {
    md.push(`## ${v.label}`, '', ...v.pages.map((x) => `- ${x.path} (${x.count})${x.sample ? `: ${x.sample}` : ''}`), '');
  }
  if (Object.keys(media).length) {
    md.push('## Media (for 1.2.1 to 1.2.5)', '', ...Object.entries(media).map(([m, ps]) => `- ${m}: ${ps.length} page(s), e.g. ${ps.slice(0, 3).join(', ')}`), '');
  }
  if (errors.length) md.push('## Not loaded', '', ...errors.map((e) => `- ${e.path}: ${e.error || e.status}`), '');
  const notOk = results.filter((r) => r.status && r.status >= 400);
  if (notOk.length) md.push('## Not answered 200', '', ...notOk.map((r) => `- ${r.path}: ${r.status}`), '');
  fs.writeFileSync(path.join(out, 'sweep.md'), md.join('\n'));
  return { clean, errors: errors.length, rules };
}

if (require.main === module) {
  const [out, ...dirs] = process.argv.slice(2);
  if (!out || !dirs.length) {
    console.error('Usage: node scripts/a11y-sweep-report.js <out-folder> <shard-folder>...');
    process.exit(2);
  }
  let meta = null;
  // A page swept twice (a shard run again) counts once: the later folder wins.
  const byPath = new Map();
  for (const d of dirs) {
    const file = path.join(d, 'sweep.json');
    if (!fs.existsSync(file)) { console.error(`No report in ${d}`); continue; }
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    meta = meta || { ...data.summary, shard: '', partial: '' };
    for (const r of data.results) byPath.set(r.path, r);
  }
  if (!meta) process.exit(1);
  const results = [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
  const { clean, rules } = writeReport(results, meta, out);
  console.log(`${clean}/${results.length} pages clean; ${Object.keys(rules).length} rule(s) broken somewhere. Report: ${path.join(out, 'sweep.md')}`);
}

module.exports = { CHECKS, writeReport };
