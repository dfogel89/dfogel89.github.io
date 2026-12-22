#!/usr/bin/env node
'use strict';
/* Look at a screen and measure it. Works on any web page, and on an Expo app
   exported or served for web (react-native-web renders real DOM).

     node shoot.js <url | file.html> [options]
     node shoot.js --serve <dir> [--path /route] [options]     # static folder, e.g. `npx expo export -p web` output

   Options
     --out <dir>            where to write (default ./design-shots)
     --name <slug>          file prefix (default derived from the URL)
     --viewports a,b        any of: small (320x568), phone (375x812), large (430x932), tablet (820x1180), desktop (1280x800). Default phone
     --dark | --light       emulate the OS colour scheme
     --full                 full-page screenshot instead of the first screen
     --wait <ms>            extra settle time after load (default 400)
     --do "<steps>"         actions before the shot, separated by ';'
                              click:<visible text or CSS selector>   wait:<ms>   fill:<selector>=<text>   press:<Key>   scroll:<px>
     --no-audit             screenshots only

   Writes, per viewport:
     <name>.<vp>.png            what the user sees (2x)
     <name>.<vp>.squint.png     greyscale + blur: the squint test. What survives is the hierarchy.
     <name>.<vp>.deutan.png     red-green colour-blind simulation
     <name>.<vp>.audit.json     measurements (see below)
   and prints a summary. The numbers are evidence, not verdicts: read the
   screenshots as well, every time.

   Measured from the rendered DOM:
     contrast     every visible text run against the background it really sits on (alpha and opacity composited)
     targets      every tappable thing: size, and gap to its nearest tappable neighbour
     overflow     content wider than the screen; text that is clipped
     type         rendered font sizes weighted by characters, families, weights
     alignment    how many distinct left edges the text hangs from
     density      words and tappable things on the first screen
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const C = require('./lib/color');
const { need } = require('./contrast');

const VIEWPORTS = {
  small: { width: 320, height: 568 }, phone: { width: 375, height: 812 }, large: { width: 430, height: 932 },
  tablet: { width: 820, height: 1180 }, desktop: { width: 1280, height: 800 },
};

function args() {
  const a = process.argv.slice(2), o = { viewports: 'phone', out: 'design-shots', wait: 400, _: [] };
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (['--full', '--dark', '--light', '--no-audit'].includes(k)) o[k.slice(2)] = true;
    else if (k.startsWith('--')) o[k.slice(2)] = a[++i];
    else o._.push(k);
  }
  return o;
}

function serve(dir) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    let p = path.normalize(decodeURIComponent(req.url.split('?')[0]));
    let file = path.join(root, p);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) file = path.join(root, 'index.html'); // single-page app fallback
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, origin: `http://127.0.0.1:${server.address().port}` })));
}

/* Runs inside the page. Returns raw measurements; scoring happens in Node. */
function collect() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const parse = (s) => {
    const m = (s || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const visible = (el, cs, r) => r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01;
  /* Is something else drawn on top of this element (a dialog, a scrim, a sticky bar)?
     Sampled at the centre: covered elements are not what the user is looking at. */
  const covered = (el, r) => {
    const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = r.top + r.height / 2;
    if (y < 0 || y >= vh) return false; // off the first screen: cannot sample, assume visible
    const top = document.elementFromPoint(x, y);
    return !!top && top !== el && !el.contains(top) && !top.contains(el);
  };
  const label = (el) => {
    const t = (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('placeholder') || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ');
    return t.slice(0, 48) || '<' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '>';
  };
  /* The stack of backgrounds behind an element, nearest first, until one is opaque. */
  const backdrop = (el) => {
    const layers = []; let image = false, opacity = 1, n = el;
    while (n && n.nodeType === 1) {
      const cs = getComputedStyle(n);
      opacity *= +cs.opacity;
      if (cs.backgroundImage && cs.backgroundImage !== 'none') image = true;
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1 && !image) break; }
      n = n.parentElement;
    }
    return { layers, image, opacity };
  };

  let coveredCount = 0;
  const texts = [], seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const str = node.nodeValue.replace(/\s+/g, ' ').trim();
    if (!str) continue;
    const el = node.parentElement;
    if (!el || seen.has(el) || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(el.tagName)) continue;
    seen.add(el);
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!visible(el, cs, r)) continue;
    let hidden = false;
    for (let p = el.parentElement; p; p = p.parentElement) { const pc = getComputedStyle(p); if (pc.display === 'none' || pc.visibility === 'hidden') { hidden = true; break; } }
    if (hidden) continue;
    if (covered(el, r)) { coveredCount++; continue; }
    const bd = backdrop(el);
    texts.push({
      text: str.slice(0, 60), chars: str.length, size: parseFloat(cs.fontSize), weight: +cs.fontWeight || 400,
      family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), color: parse(cs.color), outlined: (cs.textShadow && cs.textShadow !== 'none') || parseFloat(cs.webkitTextStrokeWidth) > 0, layers: bd.layers, image: bd.image, opacity: bd.opacity,
      x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
      lineHeight: parseFloat(cs.lineHeight) || null, upper: cs.textTransform === 'uppercase', tracking: parseFloat(cs.letterSpacing) || 0,
      clipped: el.scrollWidth > el.clientWidth + 1 && /hidden|clip/.test(cs.overflowX + cs.overflow),
      firstScreen: r.top < vh && r.bottom > 0, align: cs.textAlign,
    });
  }

  const sel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[role=checkbox],[role=switch],[role=menuitem],[onclick],[tabindex]:not([tabindex="-1"])';
  const fullScreen = (el) => { const r = el.getBoundingClientRect(); return r.width >= vw * 0.9 && r.height >= vh * 0.9; };
  /* Real controls first. A control that only wraps other controls (a dialog card that swallows taps,
     a scrim, a row holding a switch) is a container, so the leaves are what gets measured. */
  const real = [...document.querySelectorAll(sel)].filter((el) => !fullScreen(el));
  const realSet = new Set(real);
  const leaves = real.filter((el) => !real.some((o) => o !== el && el.contains(o)));
  /* Then things that are tappable only by a pointer cursor (which children inherit): keep the outermost. */
  const cursorOnly = [];
  document.querySelectorAll('div,span,li,label,svg,img').forEach((el) => {
    if (realSet.has(el) || fullScreen(el) || getComputedStyle(el).cursor !== 'pointer') return;
    for (let p = el.parentElement; p; p = p.parentElement) if (realSet.has(p) || (getComputedStyle(p).cursor === 'pointer' && !fullScreen(p))) return;
    if (el.querySelector(sel)) return;
    cursorOnly.push(el);
  });
  const targets = [];
  for (const el of leaves.concat(cursorOnly)) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!visible(el, cs, r) || el.disabled) continue;
    if (covered(el, r)) continue;
    targets.push({ label: label(el), tag: el.tagName.toLowerCase(), x: r.left, y: r.top, w: r.width, h: r.height, firstScreen: r.top < vh && r.bottom > 0 });
  }

  // Content past the screen edge. Inside a deliberate sideways scroller it is not overflow,
  // but the scroller is reported: a sideways scroll with no visible cue is easy to miss.
  const wide = [], scrollers = [];
  const scrollerOf = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) return p;
    }
    return null;
  };
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && (r.right > vw + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed') {
      const sc = scrollerOf(el);
      if (sc) { if (!scrollers.some((x) => x.el === sc)) scrollers.push({ el: sc, label: label(el), contentWidth: sc.scrollWidth, visibleWidth: sc.clientWidth }); return; }
      if (!wide.some((w) => w.el.contains(el))) wide.push({ el, label: label(el), right: Math.round(r.right), left: Math.round(r.left) });
    }
  });

  return {
    vw, vh, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight,
    bodyBg: parse(getComputedStyle(document.body).backgroundColor), htmlBg: parse(getComputedStyle(document.documentElement).backgroundColor),
    texts, targets, wide: wide.slice(0, 12).map(({ label, right, left }) => ({ label, right, left })),
    scrollers: scrollers.map(({ label, contentWidth, visibleWidth }) => ({ label, contentWidth, visibleWidth })),
    title: document.title, coveredCount,
  };
}

function score(raw) {
  const page = [raw.bodyBg, raw.htmlBg].find((c) => c && c.a > 0) || { r: 255, g: 255, b: 255, a: 1 };
  const base = C.over(page, { r: 255, g: 255, b: 255, a: 1 });
  const out = { coveredTextRuns: raw.coveredCount, viewport: `${raw.vw}x${raw.vh}`, pageHeight: raw.scrollH, screens: +(raw.scrollH / raw.vh).toFixed(2) };

  // ---- contrast ----
  const contrast = [];
  for (const t of raw.texts) {
    if (!t.color) continue;
    let bg = base;
    for (const l of [...t.layers].reverse()) bg = C.over(l, bg);
    const fg = C.over({ ...t.color, a: t.color.a * t.opacity }, bg);
    const ratio = C.wcag(fg, bg), lc = Math.abs(C.apca(fg, bg)), n = need(t.size, t.weight, 'text');
    const pw = ratio >= n.wcag, pa = lc >= n.lc - 5; // APCA is advisory: allow a small margin before calling it borderline
    contrast.push({ text: t.text, size: t.size, weight: t.weight, fg: C.hex(fg), bg: C.hex(bg), wcag: +ratio.toFixed(2), apca: Math.round(lc), verdict: t.image ? 'unknown (image or gradient behind)' : t.outlined ? 'unknown (text has a shadow or outline: judge by eye)' : pw && pa ? 'pass' : pw || pa ? 'borderline' : 'FAIL', opacity: +t.opacity.toFixed(2) });
  }
  const key = (c) => `${c.fg}|${c.bg}|${c.size}|${c.weight}`;
  const group = new Map();
  for (const c of contrast) { const g = group.get(key(c)) || { ...c, count: 0 }; g.count++; group.set(key(c), g); }
  out.contrast = [...group.values()].sort((a, b) => a.wcag - b.wcag);

  // ---- targets ----
  const T = raw.targets.map((t) => ({ ...t, w: Math.round(t.w), h: Math.round(t.h) }));
  for (const t of T) {
    let gap = Infinity;
    for (const u of T) if (u !== t) {
      const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
      if (inside(t, u) || inside(u, t)) continue; // a tappable row holding a tappable control is not crowding
      const dx = Math.max(0, Math.max(t.x, u.x) - Math.min(t.x + t.w, u.x + u.w));
      const dy = Math.max(0, Math.max(t.y, u.y) - Math.min(t.y + t.h, u.y + u.h));
      gap = Math.min(gap, Math.hypot(dx, dy));
    }
    t.gap = gap === Infinity ? null : Math.round(gap);
    const min = Math.min(t.w, t.h);
    t.verdict = min < 24 ? 'FAIL (under 24)' : min < 44 ? (t.gap != null && t.gap < 8 ? 'small and crowded' : 'small (under 44)') : 'ok';
  }
  // A board or keyboard: many same-sized cells that touch. Adjacent cells are the design, not crowding.
  const bySize = new Map();
  for (const t of T) { const k = `${t.w}x${t.h}`; bySize.set(k, (bySize.get(k) || 0) + 1); }
  out.grids = [];
  for (const [k, n] of bySize) if (n >= 9) {
    const cells = T.filter((t) => `${t.w}x${t.h}` === k && t.gap != null && t.gap <= 2);
    if (cells.length < 9) continue;
    const min = Math.min(cells[0].w, cells[0].h);
    out.grids.push({ cell: k, count: cells.length, verdict: min < 24 ? 'FAIL (cells under 24)' : min < 32 ? 'cells under 32: hard to hit accurately' : min < 44 ? 'cells under 44: acceptable for a board, check on the smallest phone' : 'ok' });
    for (const c of cells) c.grid = true;
  }
  out.targets = T.filter((t) => !t.grid).map(({ label, w, h, gap, verdict, firstScreen }) => ({ label, w, h, gap, verdict, firstScreen })).sort((a, b) => Math.min(a.w, a.h) - Math.min(b.w, b.h));

  // ---- overflow ----
  out.overflow = { horizontalScroll: raw.scrollW > raw.vw + 1, pageWidth: raw.scrollW, offscreen: raw.wide, sidewaysScrollers: raw.scrollers, clippedText: raw.texts.filter((t) => t.clipped).map((t) => t.text) };

  // ---- type ----
  const sizes = new Map(), fams = new Map(), weights = new Map();
  let chars = 0;
  for (const t of raw.texts) {
    chars += t.chars;
    sizes.set(t.size, (sizes.get(t.size) || 0) + t.chars);
    fams.set(t.family, (fams.get(t.family) || 0) + t.chars);
    weights.set(t.weight, (weights.get(t.weight) || 0) + t.chars);
  }
  const share = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ value: k, share: +(v / (chars || 1)).toFixed(3) }));
  const sz = [...sizes.keys()].sort((a, b) => a - b);
  const prose = new Map();
  for (const t of raw.texts) if (t.chars >= 4) prose.set(t.size, (prose.get(t.size) || 0) + t.chars);
  const body = prose.size ? { value: [...prose.entries()].sort((a, b) => b[1] - a[1])[0][0] } : share(sizes)[0];
  out.type = {
    sizes: share(sizes).sort((a, b) => a.value - b.value), distinctSizes: sz.length, families: share(fams), weights: share(weights).sort((a, b) => a.value - b.value),
    bodySize: body ? body.value : null, smallest: sz[0] || null, largest: sz[sz.length - 1] || null,
    largestToBody: body && sz.length ? +(sz[sz.length - 1] / body.value).toFixed(2) : null,
    tinyText: raw.texts.filter((t) => t.size < 11).map((t) => `${t.size}px "${t.text}"`).slice(0, 12),
    tightSteps: sz.slice(1).map((s, i) => [sz[i], s]).filter(([a, b]) => b / a < 1.1).map(([a, b]) => `${a}→${b}`),
    longLines: raw.texts.filter((t) => t.chars > 80 && t.size > 0 && t.w / (t.size * 0.5) > 80).map((t) => `${Math.round(t.w / (t.size * 0.5))} chars/line: "${t.text}"`).slice(0, 6),
    tightLeading: raw.texts.filter((t) => t.chars > 60 && t.lineHeight && t.lineHeight / t.size < 1.3).map((t) => `${(t.lineHeight / t.size).toFixed(2)}: "${t.text}"`).slice(0, 6),
  };

  // ---- alignment ----
  const first = raw.texts.filter((t) => t.firstScreen);
  const edges = new Map();
  for (const t of first) if (t.align !== 'center') edges.set(t.x, (edges.get(t.x) || 0) + 1);
  const merged = [];
  for (const [x, n] of [...edges.entries()].sort((a, b) => a[0] - b[0])) {
    const last = merged[merged.length - 1];
    if (last && x - last.x <= 2) last.n += n; else merged.push({ x, n });
  }
  out.alignment = { leftEdges: merged.length, sharedEdges: merged.filter((e) => e.n > 1).length, strayEdges: merged.filter((e) => e.n === 1).length, edges: merged.sort((a, b) => b.n - a.n).slice(0, 10), centredText: first.filter((t) => t.align === 'center').length, textRuns: first.length };

  // ---- density ----
  const words = first.reduce((s, t) => s + t.text.split(' ').length, 0);
  out.density = { wordsOnFirstScreen: words, textRunsOnFirstScreen: first.length, targetsOnFirstScreen: T.filter((t) => t.firstScreen && !t.grid).length };
  return out;
}

function summarise(a, name, vp) {
  const L = [];
  const fails = a.contrast.filter((c) => c.verdict === 'FAIL'), border = a.contrast.filter((c) => c.verdict === 'borderline'), unk = a.contrast.filter((c) => c.verdict.startsWith('unknown'));
  L.push(`\n=== ${name} @ ${vp} (${a.viewport}), ${a.screens} screen(s) tall ===`);
  if (a.coveredTextRuns) L.push(`(${a.coveredTextRuns} text run(s) are covered by an overlay and were left out: this audit describes the top layer)`);
  L.push(`Contrast: ${fails.length} failing style(s), ${border.length} borderline, ${unk.length} unmeasurable, of ${a.contrast.length}`);
  for (const c of fails.concat(border).slice(0, 10)) L.push(`  ${c.verdict.padEnd(10)} ${c.wcag}:1 Lc${c.apca}  ${c.fg} on ${c.bg}  ${c.size}px/${c.weight}${c.opacity < 1 ? ' opacity ' + c.opacity : ''}  ×${c.count}  "${c.text}"`);
  const bad = a.targets.filter((t) => t.verdict !== 'ok');
  L.push(`Tap targets: ${bad.length} of ${a.targets.length} under 44px`);
  for (const g of a.grids) L.push(`  grid: ${g.count} cells of ${g.cell}: ${g.verdict}`);
  for (const t of bad.slice(0, 10)) L.push(`  ${t.verdict.padEnd(18)} ${t.w}x${t.h}  gap ${t.gap}  "${t.label}"`);
  const o = a.overflow;
  L.push(`Overflow: ${o.horizontalScroll ? `PAGE SCROLLS SIDEWAYS (content ${o.pageWidth}px wide)` : 'none'}${o.offscreen.length ? '; off-screen: ' + o.offscreen.map((w) => `"${w.label}" to x=${w.right}`).slice(0, 4).join(', ') : ''}${o.sidewaysScrollers.length ? '; sideways scroller(s): ' + o.sidewaysScrollers.map((w) => `"${w.label}" ${w.contentWidth}px in ${w.visibleWidth}px`).slice(0, 3).join(', ') : ''}${o.clippedText.length ? `; ${o.clippedText.length} clipped text run(s): ` + o.clippedText.slice(0, 3).map((s) => `"${s}"`).join(', ') : ''}`);
  const t = a.type;
  L.push(`Type: ${t.distinctSizes} sizes [${t.sizes.map((s) => `${s.value}px ${(s.share * 100).toFixed(0)}%`).join(', ')}]; body ${t.bodySize}px; largest is ${t.largestToBody}x body; families: ${t.families.map((f) => f.value).join(', ')}; weights: ${t.weights.map((w) => w.value).join('/')}`);
  if (t.tightSteps.length) L.push(`  sizes too close to read as different levels: ${t.tightSteps.join(', ')}`);
  if (t.tinyText.length) L.push(`  under 11px: ${t.tinyText.slice(0, 5).join('; ')}`);
  if (t.longLines.length) L.push(`  long lines: ${t.longLines.slice(0, 2).join('; ')}`);
  if (t.tightLeading.length) L.push(`  tight line-height on paragraphs: ${t.tightLeading.slice(0, 2).join('; ')}`);
  const al = a.alignment;
  L.push(`Alignment (first screen): ${al.leftEdges} left edges for ${al.textRuns} text runs, ${al.strayEdges} used once; ${al.centredText} centred runs`);
  L.push(`Density (first screen): ${a.density.wordsOnFirstScreen} words, ${a.density.targetsOnFirstScreen} tappable things`);
  return L.join('\n');
}

const CVD_FILTER = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0"><filter id="vd-deutan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0"/></filter></svg>`;

async function runSteps(page, steps) {
  for (const raw of steps.split(';').map((s) => s.trim()).filter(Boolean)) {
    const i = raw.indexOf(':'), verb = raw.slice(0, i), arg = raw.slice(i + 1);
    if (verb === 'wait') await page.waitForTimeout(+arg);
    else if (verb === 'press') await page.keyboard.press(arg);
    else if (verb === 'scroll') await page.mouse.wheel(0, +arg);
    else if (verb === 'fill') { const j = arg.indexOf('='); await page.fill(arg.slice(0, j), arg.slice(j + 1)); }
    else if (verb === 'click') {
      const byText = page.getByText(arg, { exact: true }).first();
      if (await byText.count()) await byText.click(); else await page.locator(arg).first().click();
    } else throw new Error('unknown step: ' + raw);
    await page.waitForTimeout(250);
  }
}

async function main() {
  const o = args();
  if (!o._.length && !o.serve) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].split('/*')[1]); process.exit(2); }
  const { chromium } = require('playwright');
  let srv = null, url;
  if (o.serve) { srv = await serve(o.serve); url = srv.origin + (o.path || '/'); }
  else url = /^[a-z]+:\/\//.test(o._[0]) ? o._[0] : 'file://' + path.resolve(o._[0]);
  const name = o.name || (o.serve ? path.basename(path.resolve(o.serve)) + (o.path || '').replace(/\W+/g, '-') : url.replace(/^[a-z]+:\/\//, '').replace(/[?#].*$/, '').replace(/\/index\.html?$/, '').split('/').filter(Boolean).slice(-2).join('-').replace(/\.html?$/, '')).replace(/[^\w.-]+/g, '-') || 'page';
  fs.mkdirSync(o.out, { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  try {
    for (const vp of o.viewports.split(',')) {
      if (!VIEWPORTS[vp]) throw new Error(`unknown viewport "${vp}"`);
      const ctx = await browser.newContext({ viewport: VIEWPORTS[vp], deviceScaleFactor: 2, isMobile: vp !== 'desktop', hasTouch: vp !== 'desktop', colorScheme: o.dark ? 'dark' : o.light ? 'light' : 'no-preference' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForTimeout(+o.wait);
      if (o.do) await runSteps(page, o.do);
      const base = path.join(o.out, `${name}.${vp}`);
      await page.screenshot({ path: base + '.png', fullPage: !!o.full });
      if (!o['no-audit']) {
        const a = score(await page.evaluate(collect));
        a.url = url; a.pageErrors = errors;
        fs.writeFileSync(base + '.audit.json', JSON.stringify(a, null, 2));
        console.log(summarise(a, name, vp));
        if (errors.length) console.log('Page errors: ' + errors.slice(0, 3).join(' | '));
      }
      await page.evaluate((svg) => { document.body.insertAdjacentHTML('beforeend', svg); document.documentElement.style.filter = 'grayscale(1) blur(5px)'; }, CVD_FILTER);
      await page.screenshot({ path: base + '.squint.png', fullPage: !!o.full, scale: 'css' });
      await page.evaluate(() => { document.documentElement.style.filter = 'url(#vd-deutan)'; });
      await page.screenshot({ path: base + '.deutan.png', fullPage: !!o.full, scale: 'css' });
      console.log(`  wrote ${base}.png, .squint.png, .deutan.png${o['no-audit'] ? '' : ', .audit.json'}`);
      await ctx.close();
    }
  } catch (e) { console.error('shoot failed: ' + e.message); failed = true; }
  await browser.close();
  if (srv) srv.server.close();
  process.exit(failed ? 1 : 0);
}

main();
