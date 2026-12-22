'use strict';
/* Colour maths shared by the visual-design scripts. No dependencies.

   Everything here is a published formula, not a judgement:
     WCAG 2.x relative luminance and contrast ratio   (w3.org/TR/WCAG22)
     APCA-W3 0.0.98G-4g lightness contrast            (github.com/Myndex/apca-w3)
     OKLab / OKLCH                                    (bottosson.github.io/posts/oklab)
     Machado, Oliveira & Fernandes 2009 CVD simulation, severity 1.0
*/

const NAMED = { white: '#ffffff', black: '#000000', transparent: '#00000000' };

/** Parse #rgb, #rgba, #rrggbb, #rrggbbaa, rgb(), rgba(). Returns {r,g,b,a} with r,g,b 0-255, a 0-1, or null. */
function parse(input) {
  if (input == null) return null;
  let s = String(input).trim().toLowerCase();
  if (NAMED[s]) s = NAMED[s];
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return {
      r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map((x) => (x.endsWith('%') ? parseFloat(x) * 2.55 : parseFloat(x)));
    if (p.length < 3 || p.slice(0, 3).some(Number.isNaN)) return null;
    let a = p.length > 3 ? p[3] : 1;
    if (m[1].trim().endsWith('%') && p.length > 3) a = p[3] / 2.55 / 100;
    return { r: p[0], g: p[1], b: p[2], a: Math.max(0, Math.min(1, a)) };
  }
  return null;
}

const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));
function hex(c) {
  const h = (v) => clamp255(v).toString(16).padStart(2, '0');
  return '#' + h(c.r) + h(c.g) + h(c.b);
}

/** Source-over compositing of `top` (may be translucent) onto opaque `under`. */
function over(top, under) {
  const a = top.a == null ? 1 : top.a;
  return { r: top.r * a + under.r * (1 - a), g: top.g * a + under.g * (1 - a), b: top.b * a + under.b * (1 - a), a: 1 };
}

/* ---------- WCAG 2.x ---------- */
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const unlin = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
function luminance(c) { return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
function wcag(fg, bg) {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/* ---------- APCA-W3 0.0.98G-4g ----------
   Returns signed Lc: positive = dark text on light, negative = light text on dark.
   Compare |Lc| against the thresholds in references/color.md. */
function apcaY(c) {
  const f = (v) => Math.pow(v / 255, 2.4);
  return 0.2126729 * f(c.r) + 0.7151522 * f(c.g) + 0.0721750 * f(c.b);
}
function apca(text, bg) {
  const blkThrs = 0.022, blkClmp = 1.414, deltaYmin = 0.0005;
  let yt = apcaY(text), yb = apcaY(bg);
  if (yt <= blkThrs) yt += Math.pow(blkThrs - yt, blkClmp);
  if (yb <= blkThrs) yb += Math.pow(blkThrs - yb, blkClmp);
  if (Math.abs(yb - yt) < deltaYmin) return 0;
  let out;
  if (yb > yt) {
    const s = (Math.pow(yb, 0.56) - Math.pow(yt, 0.57)) * 1.14;
    out = s < 0.1 ? 0 : s - 0.027;
  } else {
    const s = (Math.pow(yb, 0.65) - Math.pow(yt, 0.62)) * 1.14;
    out = s > -0.1 ? 0 : s + 0.027;
  }
  return out * 100;
}

/* ---------- OKLab / OKLCH ---------- */
function toOklab(c) {
  const r = lin(c.r), g = lin(c.g), b = lin(c.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}
function fromOklabRaw(o) {
  const l = Math.pow(o.L + 0.3963377774 * o.a + 0.2158037573 * o.b, 3);
  const m = Math.pow(o.L - 0.1055613458 * o.a - 0.0638541728 * o.b, 3);
  const s = Math.pow(o.L - 0.0894841775 * o.a - 1.2914855480 * o.b, 3);
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  };
}
function toOklch(c) {
  const o = toOklab(c);
  const C = Math.hypot(o.a, o.b);
  let h = (Math.atan2(o.b, o.a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { L: o.L, C, h: C < 1e-4 ? 0 : h };
}
/** OKLCH -> sRGB, reducing chroma until the colour fits the sRGB gamut (keeps L and h). */
function fromOklch(L, C, h) {
  const rad = (h * Math.PI) / 180;
  const inGamut = (x) => x.r >= -1e-4 && x.r <= 1.0001 && x.g >= -1e-4 && x.g <= 1.0001 && x.b >= -1e-4 && x.b <= 1.0001;
  let lo = 0, hi = C, best = fromOklabRaw({ L, a: 0, b: 0 });
  const first = fromOklabRaw({ L, a: C * Math.cos(rad), b: C * Math.sin(rad) });
  if (inGamut(first)) best = first;
  else {
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      const t = fromOklabRaw({ L, a: mid * Math.cos(rad), b: mid * Math.sin(rad) });
      if (inGamut(t)) { best = t; lo = mid; } else hi = mid;
    }
  }
  const cl = (v) => Math.max(0, Math.min(1, v));
  return { r: unlin(cl(best.r)), g: unlin(cl(best.g)), b: unlin(cl(best.b)), a: 1 };
}
/** Perceptual distance in OKLab, scaled x100. Under ~2 is indistinguishable in a UI; under ~5 is "the same colour, typed twice". */
function deltaE(c1, c2) {
  const a = toOklab(c1), b = toOklab(c2);
  return 100 * Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

/* ---------- Colour-vision deficiency (Machado 2009, severity 1.0, applied in linear RGB) ---------- */
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};
function simulate(c, kind) {
  const M = CVD[kind];
  const v = [lin(c.r), lin(c.g), lin(c.b)];
  const o = M.map((row) => Math.max(0, Math.min(1, row[0] * v[0] + row[1] * v[1] + row[2] * v[2])));
  return { r: unlin(o[0]), g: unlin(o[1]), b: unlin(o[2]), a: 1 };
}

module.exports = { parse, hex, over, luminance, wcag, apca, toOklab, toOklch, fromOklch, deltaE, simulate, CVD };
