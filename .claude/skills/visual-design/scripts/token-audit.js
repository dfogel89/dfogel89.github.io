#!/usr/bin/env node
'use strict';
/* How many different values is this UI actually built from?

     node token-audit.js <dir-or-file> [more paths...] [--json] [--top 12] [--per-file] [--where fontSize=13.5]

   Reads React Native / JS / TS style objects and CSS / HTML, and counts the
   distinct font sizes, font weights, colours, corner radii, spacing values,
   opacities and letter-spacings in use.

   Why it matters: a screen looks "designed" largely because it repeats a small
   set of decisions. Eleven font sizes and forty greys do not read as variety,
   they read as noise. This script turns "feels inconsistent" into counts.
   The budgets below are rules of thumb from references/principles.md, not laws;
   a count over budget is a prompt to look, not a finding by itself.

   Skips node_modules, build output, tests, vendored code and data files.
*/
const fs = require('fs');
const path = require('path');
const C = require('./lib/color');

const SKIP_DIR = /^(node_modules|\.git|\.expo|dist|build|android|ios|vendor|coverage|web-build|tests?|__tests__|scripts|docs|assets)$/;
const EXT = /\.(tsx|jsx|ts|js|css|html?)$/;
const BUDGET = { fontSize: 7, fontWeight: 3, radius: 4, spacing: 8, color: 16, opacity: 3, letterSpacing: 3 };

function walk(p, out) {
  let st;
  try { st = fs.statSync(p); } catch { console.error('cannot read ' + p); return out; }
  if (st.isFile()) { if (EXT.test(p)) out.push(p); return out; }
  for (const name of fs.readdirSync(p)) {
    if (SKIP_DIR.test(name)) continue;
    const full = path.join(p, name);
    let s; try { s = fs.statSync(full); } catch { continue; }
    if (s.isDirectory()) walk(full, out);
    else if (EXT.test(name) && s.size < 400 * 1024 && !/\.(test|spec|bundle|min)\./.test(name)) out.push(full);
  }
  return out;
}

const bump = (map, key, file) => {
  const e = map.get(key) || { n: 0, files: new Set() };
  e.n++; e.files.add(file); map.set(key, e);
};

function scan(file, acc) {
  const src = fs.readFileSync(file, 'utf8');
  const rel = path.relative(process.cwd(), file);
  // A file with no style-looking content (engine code, data tables) only adds noise.
  if (!/(fontSize|font-size|borderRadius|border-radius|padding|backgroundColor|background)/.test(src)) return;
  acc.files++;
  let m;

  // ---- React Native / JS object styles ----
  const num = (re, bucket, tx) => { while ((m = re.exec(src))) bump(acc[bucket], tx ? tx(m[1]) : String(+m[1]), rel); };
  num(/\bfontSize\s*:\s*(-?\d+(?:\.\d+)?)\b/g, 'fontSize');
  num(/\bfontWeight\s*:\s*["']?(\d{3}|bold|normal)["']?/g, 'fontWeight', (v) => (v === 'bold' ? '700' : v === 'normal' ? '400' : v));
  num(/\bborder(?:TopLeft|TopRight|BottomLeft|BottomRight|Top|Bottom)?Radius\s*:\s*(\d+(?:\.\d+)?)\b/g, 'radius');
  num(/\b(?:padding|margin)(?:Top|Bottom|Left|Right|Vertical|Horizontal|Start|End)?\s*:\s*(\d+(?:\.\d+)?)\b/g, 'spacing');
  num(/\b(?:gap|rowGap|columnGap)\s*:\s*(\d+(?:\.\d+)?)\b/g, 'spacing');
  num(/\bopacity\s*:\s*(0?\.\d+|[01])\b/g, 'opacity');
  num(/\bletterSpacing\s*:\s*(-?\d+(?:\.\d+)?)\b/g, 'letterSpacing');

  // ---- CSS ----
  const cssNums = (re, bucket) => {
    while ((m = re.exec(src))) for (const tok of m[1].split(/\s+/)) {
      const px = tok.match(/^(-?\d+(?:\.\d+)?)(px|rem|em)?$/);
      if (!px) continue;
      const v = px[2] === 'rem' || px[2] === 'em' ? +px[1] * 16 : +px[1];
      if (bucket === 'spacing' && v === 0) continue;
      bump(acc[bucket], String(+v.toFixed(2)), rel);
    }
  };
  cssNums(/\bfont-size\s*:\s*([^;}"']+)/g, 'fontSize');
  cssNums(/\bborder(?:-[a-z]+){0,2}-radius\s*:\s*([^;}"']+)/g, 'radius');
  cssNums(/\b(?:padding|margin)(?:-(?:top|bottom|left|right|inline|block))?\s*:\s*([^;}"']+)/g, 'spacing');
  cssNums(/\b(?:gap|row-gap|column-gap)\s*:\s*([^;}"']+)/g, 'spacing');
  const ls = /\bletter-spacing\s*:\s*(-?\d*\.?\d+)(px|em|rem)?/g;
  while ((m = ls.exec(src))) bump(acc.letterSpacing, m[1].replace(/^(-?)\./, '$10.') + (m[2] || 'px'), rel);
  // clamp(min, preferred, max): count the two ends, which are the sizes actually reached
  const cl = /\bfont-size\s*:\s*clamp\(\s*(\d+(?:\.\d+)?)px\s*,[^,]+,\s*(\d+(?:\.\d+)?)px\s*\)/g;
  while ((m = cl.exec(src))) { bump(acc.fontSize, String(+m[1]), rel); bump(acc.fontSize, String(+m[2]), rel); }
  const fw = /\bfont-weight\s*:\s*(\d{3}|bold|normal)/g;
  while ((m = fw.exec(src))) bump(acc.fontWeight, m[1] === 'bold' ? '700' : m[1] === 'normal' ? '400' : m[1], rel);

  // ---- colours, either syntax ----
  const col = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]{5,40}\)/g;
  while ((m = col.exec(src))) {
    const before = src.slice(Math.max(0, m.index - 2), m.index);
    if (/[&\w]$/.test(before)) continue; // html entities, ids, url fragments
    const c = C.parse(m[0]);
    if (!c) continue;
    const key = C.hex(c) + (c.a < 1 ? '@' + c.a.toFixed(2) : '');
    bump(acc.color, key, rel);
  }
}

function sorted(map, numeric) {
  return [...map.entries()].sort((a, b) => (numeric ? +a[0] - +b[0] : b[1].n - a[1].n));
}

function nearDuplicates(colorMap) {
  const opaque = [...colorMap.entries()].filter(([k]) => !k.includes('@')).map(([k, v]) => ({ k, n: v.n, c: C.parse(k) }));
  const out = [];
  for (let i = 0; i < opaque.length; i++) for (let j = i + 1; j < opaque.length; j++) {
    const d = C.deltaE(opaque[i].c, opaque[j].c);
    if (d > 0 && d < 2.5) out.push({ a: opaque[i].k, b: opaque[j].k, d: +d.toFixed(2), uses: opaque[i].n + opaque[j].n });
  }
  return out.sort((x, y) => x.d - y.d);
}

function familyCounts(colorMap) {
  // Group colours into neutrals and coarse hue families, so "how many accents" has an answer.
  const fam = {};
  for (const [k] of colorMap) {
    const c = C.parse(k.split('@')[0]); const o = C.toOklch(c);
    let name;
    if (o.C < 0.035) name = 'neutral';
    else name = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'][
      [[20, 50], [50, 85], [85, 115], [115, 165], [165, 215], [215, 285], [285, 335], [335, 380]].findIndex(([a, b]) => { const h = o.h < 20 ? o.h + 360 : o.h; return h >= a && h < b; })
    ] || 'red';
    (fam[name] = fam[name] || []).push(k);
  }
  return fam;
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const topI = args.indexOf('--top');
  const top = topI >= 0 ? +args[topI + 1] : 12;
  const perFile = args.includes('--per-file');
  const wi = args.indexOf('--where');
  if (wi >= 0) {
    // Where is this value used? e.g. --where fontSize=13.5, --where radius=9, --where "#847a7b"
    const q = args[wi + 1], files = args.filter((a, i) => !a.startsWith('--') && i !== wi + 1).flatMap((p) => walk(path.resolve(p), []));
    const [prop, val] = q.includes('=') ? q.split('=') : [null, q];
    const names = { fontSize: 'fontSize|font-size', radius: 'border[A-Za-z-]*[Rr]adius', spacing: 'padding[A-Za-z-]*|margin[A-Za-z-]*|gap', fontWeight: 'fontWeight|font-weight', letterSpacing: 'letterSpacing|letter-spacing', opacity: 'opacity' };
    const esc = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = prop ? new RegExp(`\\b(?:${names[prop] || prop})\\s*:\\s*["']?${esc}(?:px)?\\b`) : new RegExp(esc, 'i');
    for (const f of files) fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => { if (re.test(line)) console.log(`${path.relative(process.cwd(), f)}:${i + 1}: ${line.trim().slice(0, 110)}`); });
    return;
  }
  const paths = args.filter((a, i) => !a.startsWith('--') && !(topI >= 0 && i === topI + 1));
  if (!paths.length) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].split('/*')[1]); process.exit(2); }

  const fresh = () => ({ files: 0, fontSize: new Map(), fontWeight: new Map(), radius: new Map(), spacing: new Map(), color: new Map(), opacity: new Map(), letterSpacing: new Map() });
  if (perFile) {
    // One line per file: the quick way to see whether a set of pages or screens is one family.
    console.log('sizes weights radii spacing colours hues  file');
    for (const p of paths) for (const f of walk(path.resolve(p), [])) {
      const a = fresh(); scan(f, a); if (!a.files) continue;
      const hues = Object.keys(familyCounts(a.color)).filter((k) => k !== 'neutral').length;
      console.log([a.fontSize.size, a.fontWeight.size, a.radius.size, a.spacing.size, a.color.size, hues].map((n, i) => String(n).padStart([5, 7, 5, 7, 7, 4][i])).join(' ') + '  ' + path.relative(process.cwd(), f));
    }
    console.log('\nThen run without --per-file on the whole set: near-duplicate colours ACROSS files are the measure of how far the family has drifted.');
    return;
  }
  const acc = { files: 0, fontSize: new Map(), fontWeight: new Map(), radius: new Map(), spacing: new Map(), color: new Map(), opacity: new Map(), letterSpacing: new Map() };
  for (const p of paths) for (const f of walk(path.resolve(p), [])) scan(f, acc);

  const offGrid = sorted(acc.spacing, true).filter(([v]) => +v % 4 !== 0 && +v > 2);
  const offGridUses = offGrid.reduce((s, [, e]) => s + e.n, 0);
  const spacingUses = [...acc.spacing.values()].reduce((s, e) => s + e.n, 0);
  const dups = nearDuplicates(acc.color);
  const fam = familyCounts(acc.color);

  if (json) {
    const dump = (m) => Object.fromEntries(sorted(m, true).map(([k, v]) => [k, v.n]));
    console.log(JSON.stringify({ files: acc.files, fontSize: dump(acc.fontSize), fontWeight: dump(acc.fontWeight), radius: dump(acc.radius), spacing: dump(acc.spacing), opacity: dump(acc.opacity), letterSpacing: dump(acc.letterSpacing), colors: Object.fromEntries(sorted(acc.color).map(([k, v]) => [k, v.n])), colorFamilies: Object.fromEntries(Object.entries(fam).map(([k, v]) => [k, v.length])), nearDuplicateColors: dups, offGridSpacingShare: spacingUses ? +(offGridUses / spacingUses).toFixed(3) : 0 }, null, 2));
    return;
  }

  const show = (label, key, numeric) => {
    const m = acc[key], n = m.size, b = BUDGET[key];
    const flag = n > b * 1.5 ? 'OVER  ' : n > b ? 'high  ' : 'ok    ';
    console.log(`\n${flag}${label}: ${n} distinct (rule of thumb: ${b} or fewer)`);
    const rows = numeric ? sorted(m, true) : sorted(m).slice(0, top);
    console.log('  ' + rows.map(([k, v]) => `${k}×${v.n}`).join('  '));
    if (numeric && n > b) {
      // The cheap wins: values used once or twice. Snapping them to a neighbour is how a count comes down.
      const rare = rows.filter(([, v]) => v.n <= 2).map(([k]) => k);
      if (rare.length) console.log(`  used only once or twice: ${rare.join(', ')}  (snapping these leaves ${n - rare.length})`);
    }
    if (!numeric && m.size > top) console.log(`  … and ${m.size - top} more`);
  };

  console.log(`Scanned ${acc.files} file(s) with style content.`);
  show('Font sizes', 'fontSize', true);
  show('Font weights', 'fontWeight', true);
  show('Corner radii', 'radius', true);
  show('Spacing values (padding, margin, gap)', 'spacing', true);
  if (spacingUses) console.log(`  off the 4px grid: ${offGrid.length} values, ${(100 * offGridUses / spacingUses).toFixed(0)}% of uses${offGrid.length ? '  (' + offGrid.map(([v, e]) => `${v}×${e.n}`).join(' ') + ')' : ''}`);
  show('Opacities', 'opacity', true);
  show('Letter-spacings', 'letterSpacing', true);
  show('Colours', 'color', false);
  console.log('\nColour families: ' + Object.entries(fam).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `${k} ${v.length}`).join(', '));
  const hues = Object.keys(fam).filter((k) => k !== 'neutral').length;
  console.log(`  ${hues} hue families besides neutral. One accent plus semantic red/green is 3; more than 4 usually means colour is being used as decoration.`);
  if (dups.length) {
    console.log(`\nNear-duplicate colours (OKLab distance under 2.5: the eye cannot tell these apart, so they are one decision typed twice): ${dups.length} pair(s)`);
    dups.slice(0, top).forEach((d) => console.log(`  ${d.a} ~ ${d.b}  (distance ${d.d})`));
  }
  console.log('\nNot counted: sizes computed at run time (fontSize: w * 0.52). Those are usually game objects, which have their own sizes by right.');
  console.log('Find where a value is used with: --where fontSize=13.5 | --where radius=9 | --where "#847a7b"');
  console.log('\nNote: leave a multi-palette theme file out of the paths (it floods the colour count); check each palette with contrast.js instead. A themed app keeps colours in one palette file on purpose; judge colour count per palette, not across palettes.');
}

main();
