#!/usr/bin/env node
'use strict';
/* Contrast of a foreground on the background it ACTUALLY sits on.

   One pair:
     node contrast.js <fg> <bg> [--size 14] [--weight 400] [--opacity 0.55] [--under <colour behind bg>]
   Many pairs (JSON file: [{ "name": "...", "fg": "#..", "bg": "#..", "size": 14, "weight": 400, "opacity": 1, "role": "text|ui|decor" }]):
     node contrast.js --pairs pairs.json
   Distinguishability of a set of colours that carry meaning (players, states), including under colour-blindness:
     node contrast.js --distinct "#2f8c58" "#b24848" "#c4622c"
     node contrast.js --distinct --fill light=#f2e9dc dark=#8a3f4a last=#d9a6ae sel=#c45f6b     # named; --fill = large filled areas (board squares)
   Nudge one token until it passes on every background it is used on (keeps hue and chroma, walks lightness):
     node contrast.js --fix "#847a7b" --on "#eae7e1" "#f7f5f1" "#f3e6e7" [--target 4.5]

   --opacity is the opacity of the element (or of a container around it): the
   foreground AND, when --under is given, the background are composited first,
   because a faded container changes the real contrast of everything in it.
*/
const C = require('./lib/color');

function need(size, weight, role) {
  // Returns the WCAG ratio and APCA |Lc| a pair should reach.
  if (role === 'decor') return { wcag: 1, lc: 0, why: 'decorative' };
  if (role === 'ui') return { wcag: 3, lc: 45, why: 'non-text UI (icon, border of a control, focus ring)' };
  const large = size >= 24 || (size >= 18.66 && weight >= 700);
  if (large) return { wcag: 3, lc: 60, why: 'large text' };
  if (size < 14) return { wcag: 4.5, lc: 75, why: 'small text (under 14px): needs MORE contrast, not less' };
  return { wcag: 4.5, lc: weight >= 600 ? 60 : 75, why: 'body-size text' };
}

function evaluate(p) {
  const size = p.size || 16, weight = p.weight || 400, role = p.role || 'text', op = p.opacity == null ? 1 : p.opacity;
  let fg = C.parse(p.fg), bg = C.parse(p.bg);
  if (!fg || !bg) return { name: p.name, error: `cannot parse ${!fg ? p.fg : p.bg}` };
  const under = p.under ? C.parse(p.under) : null;
  if (bg.a < 1 || (op < 1 && under)) {
    const base = under || { r: 255, g: 255, b: 255, a: 1 };
    bg = C.over({ ...bg, a: bg.a * (under ? op : 1) }, base);
  }
  fg = C.over({ ...fg, a: fg.a * op }, bg);
  const ratio = C.wcag(fg, bg), lc = C.apca(fg, bg), n = need(size, weight, role);
  const passW = ratio >= n.wcag, passA = Math.abs(lc) >= n.lc;
  return {
    name: p.name || `${p.fg} on ${p.bg}`, fg: C.hex(fg), bg: C.hex(bg),
    wcag: +ratio.toFixed(2), apca: +lc.toFixed(1), needs: n,
    verdict: passW && passA ? 'pass' : passW || passA ? 'borderline' : 'FAIL',
  };
}

function line(r) {
  if (r.error) return `ERROR  ${r.name}: ${r.error}`;
  const tag = r.verdict === 'pass' ? 'pass      ' : r.verdict === 'borderline' ? 'borderline' : 'FAIL      ';
  return `${tag} ${r.fg} on ${r.bg}  WCAG ${r.wcag.toFixed(2)}:1 (need ${r.needs.wcag})  APCA Lc ${Math.abs(r.apca).toFixed(0)} (need ${r.needs.lc})  ${r.name}  [${r.needs.why}]`;
}

function distinct(list) {
  const fill = list.includes('--fill');
  // Small marks (rings, dots, text) need more separation than large filled areas.
  const FAIL = fill ? 6 : 10, WEAK = fill ? 10 : 16;
  const cols = list.filter((x) => x !== '--fill').map((x) => { const i = x.indexOf('='); const hex = i > 0 ? x.slice(i + 1) : x; return { s: i > 0 ? `${x.slice(0, i)} ${hex}` : hex, c: C.parse(hex) }; });
  const bad = cols.filter((x) => !x.c);
  if (bad.length) { console.error('cannot parse: ' + bad.map((x) => x.s).join(', ')); process.exit(2); }
  console.log(`Pairwise OKLab distance (x100) for ${fill ? 'large filled areas' : 'small marks, text and thin rings'}.`);
  console.log(`FAIL under ${FAIL}: cannot carry meaning. weak ${FAIL} to ${WEAK}: usable only with a second cue (label, shape, position, icon). ok ${WEAK} and up.`);
  console.log('Lightness gap dL matters most for small marks: under 0.10 means hue is doing all the work.\n');
  let worst = null;
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
    const a = cols[i], b = cols[j];
    const row = { normal: C.deltaE(a.c, b.c) };
    for (const k of Object.keys(C.CVD)) row[k] = C.deltaE(C.simulate(a.c, k), C.simulate(b.c, k));
    const [cond, min] = Object.entries(row).sort((x, y) => x[1] - y[1])[0];
    if (!worst || min < worst.min) worst = { min, cond, pair: `${a.s} vs ${b.s}` };
    const dL = Math.abs(C.toOklab(a.c).L - C.toOklab(b.c).L);
    const tag = row.normal < FAIL ? 'FAIL        ' : min < FAIL ? `FAIL(${cond})`.padEnd(12) : min < WEAK ? 'weak        ' : 'ok          ';
    console.log(`${tag} ${a.s} vs ${b.s}  normal ${row.normal.toFixed(1)}  protan ${row.protan.toFixed(1)}  deutan ${row.deutan.toFixed(1)}  tritan ${row.tritan.toFixed(1)}  dL ${dL.toFixed(2)}`);
  }
  if (worst) console.log(`\nWorst: ${worst.pair}, ${worst.min.toFixed(1)} under ${worst.cond} vision.`);
  process.exit(worst && worst.min < FAIL ? 1 : 0);
}

/* Smallest change to one colour that makes it pass on every background given. */
function fix(fgS, bgs, target) {
  const fg = C.parse(fgS), B = bgs.map((b) => ({ s: b, c: C.parse(b) }));
  if (!fg || B.some((b) => !b.c)) { console.error('cannot parse a colour'); process.exit(2); }
  const o = C.toOklch(fg), ok = (c) => B.every((b) => C.wcag(c, b.c) >= target);
  console.log(`Now: ${B.map((b) => `${C.wcag(fg, b.c).toFixed(2)}:1 on ${b.s}`).join(', ')}  (target ${target}:1)`);
  if (ok(fg)) { console.log('Already passes on all of them.'); return; }
  let best = null;
  for (const dir of [-1, 1]) for (let step = 1; step <= 100; step++) {
    const L = o.L + dir * step * 0.005;
    if (L < 0 || L > 1) break;
    const c = C.fromOklch(L, o.C, o.h);
    if (ok(c)) { if (!best || step < best.step) best = { step, c, L }; break; }
  }
  if (!best) { console.log('No lightness of this hue passes on all of these backgrounds: they are too far apart. Split the token in two.'); process.exit(1); }
  console.log(`Use ${C.hex(best.c)} (same hue and chroma, lightness ${o.L.toFixed(2)} -> ${best.L.toFixed(2)}): ${B.map((b) => `${C.wcag(best.c, b.c).toFixed(2)}:1 on ${b.s}`).join(', ')}`);
  console.log('This is the smallest change that passes. Look at it in place before adopting it: it moves the token toward the text colour, so check it still reads as secondary.');
}

function main() {
  const a = process.argv.slice(2);
  if (!a.length || a[0] === '-h' || a[0] === '--help') {
    console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0].split('/*')[1]);
    return;
  }
  if (a[0] === '--distinct') return distinct(a.slice(1));
  if (a[0] === '--fix') { const on = a.indexOf('--on'), t = a.indexOf('--target'); return fix(a[1], a.slice(on + 1, t > on ? t : undefined).filter((x) => !x.startsWith('--')), t >= 0 ? +a[t + 1] : 4.5); }
  let pairs;
  if (a[0] === '--pairs') pairs = JSON.parse(require('fs').readFileSync(a[1], 'utf8'));
  else {
    const opt = {};
    for (let i = 2; i < a.length; i += 2) opt[a[i].replace(/^--/, '')] = a[i + 1];
    pairs = [{ fg: a[0], bg: a[1], size: opt.size && +opt.size, weight: opt.weight && +opt.weight, opacity: opt.opacity && +opt.opacity, under: opt.under, role: opt.role }];
  }
  const res = pairs.map(evaluate);
  res.forEach((r) => console.log(line(r)));
  process.exit(res.some((r) => r.error || r.verdict === 'FAIL') ? 1 : 0);
}

if (require.main === module) main();
module.exports = { evaluate, need };
