#!/usr/bin/env node
'use strict';
/* Build a palette from decisions instead of from picking hexes by eye.

     node palette.js --hue 150 [--chroma 0.13] [--tint 0.008] [--mode light|dark|both] [--json]
     node palette.js --from "#81b64c"          # take hue and chroma from an existing brand colour

   Produces, in OKLCH (so equal lightness numbers LOOK equally light, which HSL does not give you):
     neutrals   an 11-step ramp, faintly tinted toward the accent hue so greys do not look dead
     accent     an 11-step ramp of the one brand hue
     roles      which step plays which role in a light and a dark theme
     semantic   success / warning / danger at matched lightness, hue-shifted away from the accent if they collide
   and then CHECKS the role pairs for contrast, so a palette that prints without FAIL lines is usable as is.

   The role mapping is the content of references/color.md. Change the roles there and here together.
*/
const C = require('./lib/color');

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHTNESS = [0.985, 0.965, 0.925, 0.87, 0.75, 0.62, 0.52, 0.43, 0.33, 0.25, 0.18];
// Chroma peaks in the middle of a ramp: very light and very dark colours cannot hold much.
const CHROMA_SHAPE = [0.12, 0.22, 0.42, 0.66, 0.9, 1, 0.98, 0.88, 0.72, 0.56, 0.42];

function ramp(hue, chroma) {
  const out = {};
  STEPS.forEach((s, i) => { out[s] = C.hex(C.fromOklch(LIGHTNESS[i], chroma * CHROMA_SHAPE[i], hue)); });
  return out;
}
function neutralRamp(hue, tint) {
  const out = {};
  STEPS.forEach((s, i) => { out[s] = C.hex(C.fromOklch(LIGHTNESS[i], tint, hue)); });
  return out;
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
function semanticHue(base, accentHue) {
  // Keep a semantic colour at least 30 degrees from the accent, or the two meanings blur.
  if (hueGap(base, accentHue) >= 30) return base;
  return (base + (((base - accentHue + 540) % 360) - 180 >= 0 ? 30 : -30) + 360) % 360;
}

function roles(n, a, mode, sem) {
  if (mode === 'light') return {
    bg: n[100], surface: n[50], surfaceRaised: '#ffffff', inset: n[200], border: n[300], borderStrong: n[500],
    text: n[900], textSecondary: n[700], textTertiary: n[600], textOnAccent: '#ffffff',
    accent: a[600], accentHover: a[700], accentSoft: a[100], accentText: a[700],
    success: sem.success[700], warning: sem.warning[700], danger: sem.danger[600], dangerSoft: sem.danger[100], successSoft: sem.success[100],
  };
  return {
    bg: n[950], surface: n[900], surfaceRaised: n[800], inset: C.hex(C.fromOklch(0.14, 0.006, 0)), border: n[700], borderStrong: n[500],
    text: n[50], textSecondary: n[300], textTertiary: n[400], textOnAccent: n[950],
    accent: a[400], accentHover: a[300], accentSoft: a[900], accentText: a[300],
    success: sem.success[400], warning: sem.warning[400], danger: sem.danger[400], dangerSoft: sem.danger[900], successSoft: sem.success[900],
  };
}

function check(r) {
  const P = (fg, bg, name, size, weight, role) => {
    const f = C.parse(fg), b = C.parse(bg), w = C.wcag(f, b), lc = Math.abs(C.apca(f, b));
    const need = role === 'ui' ? 3 : size >= 24 ? 3 : 4.5;
    return { name, fg, bg, wcag: +w.toFixed(2), apca: Math.round(lc), ok: w >= need, need };
  };
  return [
    P(r.text, r.bg, 'text on bg', 16, 400), P(r.text, r.surface, 'text on surface', 16, 400),
    P(r.textSecondary, r.surface, 'secondary text on surface', 14, 400), P(r.textTertiary, r.surface, 'tertiary text on surface', 14, 400),
    P(r.textTertiary, r.bg, 'tertiary text on bg', 14, 400),
    P(r.textOnAccent, r.accent, 'label on accent button', 16, 700), P(r.accentText, r.surface, 'accent-coloured text on surface', 14, 600),
    P(r.accentText, r.accentSoft, 'accent text on its soft fill', 14, 600),
    P(r.accent, r.surface, 'accent as a control edge or icon', 16, 400, 'ui'), P(r.borderStrong, r.surface, 'input border on surface', 16, 400, 'ui'),
    P(r.danger, r.surface, 'danger text on surface', 14, 600), P(r.success, r.surface, 'success text on surface', 14, 600),
    P(r.warning, r.surface, 'warning text on surface', 14, 600),
  ];
}

function main() {
  const a = process.argv.slice(2), o = { chroma: 0.13, tint: 0.008, mode: 'both' };
  for (let i = 0; i < a.length; i++) if (a[i] === '--json') o.json = true; else if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
  if (o.from) { const c = C.parse(o.from); if (!c) { console.error('cannot parse ' + o.from); process.exit(2); } const l = C.toOklch(c); o.hue = l.h; o.chroma = Math.max(0.06, l.C); }
  if (o.hue == null) { console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0].split('/*')[1]); process.exit(2); }
  const hue = +o.hue, chroma = +o.chroma;
  const neutrals = neutralRamp(hue, +o.tint), accent = ramp(hue, chroma);
  const sem = { success: ramp(semanticHue(150, hue), 0.13), warning: ramp(semanticHue(55, hue), 0.14), danger: ramp(semanticHue(25, hue), 0.17) };
  const modes = o.mode === 'both' ? ['light', 'dark'] : [o.mode];
  const result = { hue: +hue.toFixed(1), chroma, neutrals, accent, semantic: sem, themes: {} };
  let fail = false;
  for (const m of modes) { const r = roles(neutrals, accent, m, sem); const checks = check(r); result.themes[m] = { roles: r, checks }; if (checks.some((c) => !c.ok)) fail = true; }
  if (o.json) { console.log(JSON.stringify(result, null, 2)); process.exit(fail ? 1 : 0); }
  const row = (name, r) => console.log(name.padEnd(9) + STEPS.map((s) => `${s}:${r[s]}`).join(' '));
  console.log(`Accent hue ${result.hue}°, chroma ${chroma}`);
  row('neutral', neutrals); row('accent', accent); row('success', sem.success); row('warning', sem.warning); row('danger', sem.danger);
  for (const m of modes) {
    console.log(`\n${m.toUpperCase()} THEME ROLES`);
    console.log(Object.entries(result.themes[m].roles).map(([k, v]) => `  ${k.padEnd(15)} ${v}`).join('\n'));
    for (const c of result.themes[m].checks) console.log(`  ${c.ok ? 'pass' : 'FAIL'} ${c.wcag.toFixed(2)}:1 (need ${c.need}) Lc ${c.apca}  ${c.name}`);
  }
  if (fail) console.log('\nA FAIL here means the hue cannot carry that role at this step. Move that role one step darker (light theme) or lighter (dark theme), or put dark text on the accent instead of white.');
  process.exit(fail ? 1 : 0);
}
main();
