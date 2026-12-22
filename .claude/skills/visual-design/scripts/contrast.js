#!/usr/bin/env node
'use strict';
/* Contrast of a foreground on the background it ACTUALLY sits on.

   One pair:
     node contrast.js <fg> <bg> [--size 14] [--weight 400] [--opacity 0.55] [--under <colour behind bg>]
   Many pairs (JSON file: [{ "name": "...", "fg": "#..", "bg": "#..", "size": 14, "weight": 400, "opacity": 1, "role": "text|ui|decor" }]):
     node contrast.js --pairs pairs.json
   Distinguishability of a set of colours that carry meaning (players, states), including under colour-blindness:
     node contrast.js --distinct "#2f8c58" "#b24848" "#c4622c"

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
  const cols = list.map((s) => ({ s, c: C.parse(s) }));
  const bad = cols.filter((x) => !x.c);
  if (bad.length) { console.error('cannot parse: ' + bad.map((x) => x.s).join(', ')); process.exit(2); }
  console.log('Pairwise OKLab distance (x100), worst case across normal and colour-blind vision.');
  console.log('FAIL under 10: cannot carry meaning. weak 10 to 16: usable only with a second cue (label, shape, position, icon). ok 16 and up.');
  console.log('Lightness gap dL matters most for small marks: under 0.10 means hue is doing all the work.\n');
  let worst = Infinity;
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
    const a = cols[i], b = cols[j];
    const row = { normal: C.deltaE(a.c, b.c) };
    for (const k of Object.keys(C.CVD)) row[k] = C.deltaE(C.simulate(a.c, k), C.simulate(b.c, k));
    const min = Math.min(...Object.values(row));
    worst = Math.min(worst, min);
    const dL = Math.abs(C.toOklab(a.c).L - C.toOklab(b.c).L);
    console.log(`${min < 10 ? 'FAIL' : min < 16 ? 'weak' : 'ok  '} ${a.s} vs ${b.s}  normal ${row.normal.toFixed(1)}  protan ${row.protan.toFixed(1)}  deutan ${row.deutan.toFixed(1)}  tritan ${row.tritan.toFixed(1)}  dL ${dL.toFixed(2)}`);
  }
  process.exit(worst < 10 ? 1 : 0);
}

function main() {
  const a = process.argv.slice(2);
  if (!a.length || a[0] === '-h' || a[0] === '--help') {
    console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0].split('/*')[1]);
    return;
  }
  if (a[0] === '--distinct') return distinct(a.slice(1));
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
