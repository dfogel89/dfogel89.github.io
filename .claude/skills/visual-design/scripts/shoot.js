#!/usr/bin/env node
'use strict';
/* Look at a screen and measure it. Works on any web page, and on an Expo app
   exported or served for web (react-native-web renders real DOM).

     node shoot.js <url | file.html[?query]> [more pages...] [options]
     node shoot.js --serve <dir> [--path /route] [options]     # static folder, e.g. `npx expo export -p web` output

   Options
     --out <dir>            where to write (default ./design-shots)
     --name <slug>          file prefix (default derived from the URL; with several pages, a prefix for each)
     --viewports a,b        any of: small (320x568), mid (375x667), android (360x800), phone (375x812), large (430x932),
                            tablet (820x1180), desktop (1280x800), or a free size like 390x844. Default phone
     --dark | --light       emulate the OS colour scheme
     --full                 full-page screenshot instead of the first screen
     --wait <ms>            extra settle time after load (default 400)
     --do "<steps>"         actions before the shot, separated by ';'
                              click:<visible text or CSS selector>   wait:<ms>   fill:<selector>=<text>
                              click?:<...> (optional: skipped at once if absent)   tap:<x>,<y>   shot:<name> (extra shot mid-run)
                              press:<Key>   scroll:<px>   top   eval:<javascript>
                            click: matches visible text exactly, then ignoring case, then as a CSS selector.
                            A step that fails is named, the shot is still taken, and the run carries on.
     --init-script <file>   JavaScript run in the page before its own scripts: stub fetch, seed storage, fix the clock.
                            Use it when a page needs data the sandbox cannot reach. Say in the report that data was invented.
     --css <file>           extra CSS injected after load: the cheap way to make an "after" mockup of a page
     --quiet                print only the lines that report a problem
     --sheet                also write <out>/sheet.<viewport>.png: every page side by side (normal, squint, colour-blind)
     --no-audit             screenshots only

   Writes, per page and viewport:
     <name>.<vp>.png            what the user sees (2x)
     <name>.<vp>.squint.png     greyscale + blur: the squint test. What survives is the hierarchy.
     <name>.<vp>.deutan.png     red-green colour-blind simulation (deuteranopia)
     <name>.<vp>.protan.png     the other red-green type (protanopia): reds go dark, so it is the worse case for red marks
     <name>.<vp>.audit.json     measurements (see below)
   and prints a summary. The numbers are evidence, not verdicts: read the
   screenshots as well, every time.

   As a library: const { shoot, collect, score, summarise } = require('./shoot.js'); await shoot(page, base, { width, height })
   takes the three pictures and the audit of whatever your own Playwright script has on screen.

   Measured from the rendered DOM (top layer only: content under a dialog is left out):
     contrast     every visible text run against the background it really sits on (alpha and opacity composited).
                  The verdict is WCAG; APCA (Lc) is printed as a second opinion and flagged only when far below target.
     targets      every tappable thing: size, and gap to its nearest tappable neighbour. Boards are reported as grids.
     overflow     content wider than the screen; an inner scroll area taller than its box (a play screen that scrolls); content cut off by a container; text that is clipped
     type         rendered font sizes weighted by characters, declared families and whether web fonts loaded, weights
     alignment    how many distinct left edges the text hangs from
     density      words and tappable things on the first screen
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const C = require('./lib/color');
const { need } = require('./contrast');

const VIEWPORTS = {
  small: { width: 320, height: 568 }, mid: { width: 375, height: 667 }, android: { width: 360, height: 800 }, phone: { width: 375, height: 812 }, large: { width: 430, height: 932 },
  tablet: { width: 820, height: 1180 }, desktop: { width: 1280, height: 800 },
};

function args() {
  const a = process.argv.slice(2), o = { viewports: 'phone', out: 'design-shots', wait: 400, _: [] };
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (['--full', '--dark', '--light', '--no-audit', '--quiet', '--sheet'].includes(k)) o[k.slice(2)] = true;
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
      pictograph: /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u.test(str) && !/[\u2654-\u265F\uFE0E]/u.test(str),
      centred: (() => { // react-native centres with flex, not text-align: compare midpoints with the nearest wider ancestor
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const pr = p.getBoundingClientRect();
          if (pr.width > r.width + 16) return Math.abs((pr.left + pr.width / 2) - (r.left + r.width / 2)) <= 2 && r.left - pr.left > 8;
        }
        return false;
      })(),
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
    // A link inside a sentence is exempt from target-size rules (WCAG 2.5.8): it is as tall as its line.
    if (el.tagName === 'A' && cs.display.startsWith('inline') && el.parentElement && el.parentElement.innerText.trim().length > el.innerText.trim().length + 12) continue;
    // A checkbox or radio inside a label: the label is the target.
    const lab = el.tagName === 'INPUT' && /checkbox|radio/.test(el.type) ? el.closest('label') : null;
    if (lab) { const lr = lab.getBoundingClientRect(); targets.push({ label: label(lab), tag: 'label', x: lr.left, y: lr.top, w: lr.width, h: lr.height, firstScreen: lr.top < vh && lr.bottom > 0 }); continue; }
    let fill = null;
    for (const n of [el, el.firstElementChild]) { if (!n) continue; const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0.5) { fill = c; break; } }
    targets.push({ label: label(el), tag: el.tagName.toLowerCase(), x: r.left, y: r.top, w: r.width, h: r.height, firstScreen: r.top < vh && r.bottom > 0, fill });
  }

  // Inner vertical scroll areas. A react-native-web app has a fixed-height root and scrolls inside a ScrollView,
  // so the page itself never grows: this is the only way to see that a play screen scrolls.
  const innerScroll = [];
  document.querySelectorAll('body *').forEach((el) => {
    if (el.scrollHeight <= el.clientHeight + 1 || el.clientHeight < vh * 0.4) return;
    if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) return;
    const r = el.getBoundingClientRect();
    if (covered(el, r)) return;
    innerScroll.push({ content: el.scrollHeight, visible: el.clientHeight });
  });

  // Content past the screen edge. Inside a deliberate sideways scroller it is not overflow,
  // but the scroller is reported: a sideways scroll with no visible cue is easy to miss.
  const wide = [], scrollers = [], cut = [];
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
      return;
    }
    // Inside the screen, but cut off by an ancestor that hides its overflow (a board one column too wide for its box).
    if (r.width > 0 && r.height > 0 && cut.length < 12) {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const pc = getComputedStyle(p);
        if (!/hidden|clip/.test(pc.overflowX)) continue;
        const pr = p.getBoundingClientRect();
        if (r.right > pr.right + 2 && r.left < pr.right && pr.width > 40) { if (!cut.some((c) => c.box === p)) cut.push({ box: p, label: label(el), by: Math.round(r.right - pr.right), container: p.id ? '#' + p.id : (p.className && typeof p.className === 'string' ? '.' + p.className.split(' ')[0] : p.tagName.toLowerCase()) }); }
        break;
      }
    }
  });

  return {
    vw, vh, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight,
    bodyBg: parse(getComputedStyle(document.body).backgroundColor), htmlBg: parse(getComputedStyle(document.documentElement).backgroundColor),
    texts, targets, wide: wide.slice(0, 12).map(({ label, right, left }) => ({ label, right, left })),
    innerScroll,
    cut: cut.map(({ label, by, container }) => ({ label, by, container })),
    scrollers: scrollers.map(({ label, contentWidth, visibleWidth }) => ({ label, contentWidth, visibleWidth })),
    title: document.title, coveredCount, scrollY: Math.round(window.scrollY),
    canvas: (() => { const d = document.createElement('div'); d.style.cssText = 'background:Canvas;position:absolute;width:0;height:0'; document.body.appendChild(d); const c = parse(getComputedStyle(d).backgroundColor); d.remove(); return c; })(),
    webFonts: (() => { const all = [...document.fonts]; return { declared: [...new Set(all.map((f) => f.family.replace(/["']/g, '')))], loaded: [...new Set(all.filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')))] }; })(),
  };
}

function score(raw, want) {
  const canvas = raw.canvas && raw.canvas.a > 0 ? raw.canvas : { r: 255, g: 255, b: 255, a: 1 }; // the browser's own page colour: dark under a dark scheme
  const page = [raw.bodyBg, raw.htmlBg].find((c) => c && c.a > 0) || canvas;
  const base = C.over(page, canvas);
  const out = { coveredTextRuns: raw.coveredCount, viewport: `${want.width}x${want.height}`, scrollY: raw.scrollY, pageHeight: raw.scrollH, screens: +(raw.scrollH / raw.vh).toFixed(2) };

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
    if (cells[0].w / cells[0].h > 2 || cells[0].h / cells[0].w > 2 || Math.min(cells[0].w, cells[0].h) < 12) continue; // bars of a chart, not a board
    const min = Math.min(cells[0].w, cells[0].h);
    out.grids.push({ cell: k, count: cells.length, verdict: min < 24 ? 'FAIL (cells under 24)' : min < 32 ? 'cells under 32: hard to hit accurately' : min < 44 ? 'cells under 44: acceptable for a board, check on the smallest phone' : 'ok' });
    for (const c of cells) c.grid = true;
    // The fills on the board right now (squares, highlights) and how far apart the closest two are.
    const fills = [...new Set(cells.filter((c) => c.fill).map((c) => C.hex(C.over(c.fill, { r: 255, g: 255, b: 255, a: 1 }))))];
    const g = out.grids[out.grids.length - 1]; g.fills = fills; g.closest = null;
    for (let i = 0; i < fills.length; i++) for (let j = i + 1; j < fills.length; j++) {
      const A = C.parse(fills[i]), B = C.parse(fills[j]);
      const d = Math.min(C.deltaE(A, B), ...Object.keys(C.CVD).map((k) => C.deltaE(C.simulate(A, k), C.simulate(B, k))));
      if (!g.closest || d < g.closest.d) g.closest = { a: fills[i], b: fills[j], d: +d.toFixed(1), normal: +C.deltaE(A, B).toFixed(1) };
    }
  }
  out.targets = T.filter((t) => !t.grid).map(({ label, w, h, gap, verdict, firstScreen }) => ({ label, w, h, gap, verdict, firstScreen })).sort((a, b) => Math.min(a.w, a.h) - Math.min(b.w, b.h));

  const cellRects = T.filter((t) => t.grid);
  const inGrid = (t) => cellRects.some((c) => t.x >= c.x - 1 && t.y >= c.y - 1 && t.x + t.w <= c.x + c.w + 1 && t.y + t.h <= c.y + c.h + 1);
  for (const t of raw.texts) t.inGrid = cellRects.length > 0 && inGrid(t);

  // ---- contrast ----
  const contrast = [];
  for (const t of raw.texts) {
    if (!t.color || t.pictograph) continue; // a colour emoji has no text colour to measure
    let bg = base;
    for (const l of [...t.layers].reverse()) bg = C.over(l, bg);
    const fg = C.over({ ...t.color, a: t.color.a * t.opacity }, bg);
    const ratio = C.wcag(fg, bg), lc = Math.abs(C.apca(fg, bg)), n = need(t.size, t.weight, 'text');
    const pw = ratio >= n.wcag;
    // WCAG is the verdict. APCA is a second opinion: flag only a pass that APCA puts far below its target.
    const verdict = t.image ? 'unknown (image or gradient behind)' : t.inGrid && !pw ? 'game object (on the board: judge as a mark, 3:1, and by eye)' : t.outlined ? 'unknown (text has a shadow or outline: judge by eye)' : !pw ? 'FAIL' : lc < n.lc - 15 ? 'look' : 'pass';
    contrast.push({ text: t.text, size: t.size, weight: t.weight, fg: C.hex(fg), bg: C.hex(bg), wcag: +ratio.toFixed(2), apca: Math.round(lc), verdict, opacity: +t.opacity.toFixed(2) });
  }
  const key = (c) => `${c.fg}|${c.bg}|${c.size}|${c.weight}`;
  const group = new Map();
  for (const c of contrast) { const g = group.get(key(c)) || { ...c, count: 0 }; g.count++; group.set(key(c), g); }
  out.contrast = [...group.values()].sort((a, b) => a.wcag - b.wcag);

  // ---- overflow ----
  out.overflow = { horizontalScroll: raw.scrollW > want.width + 1, pageWidth: raw.scrollW, screenWidth: want.width, cutOffByContainer: raw.cut, innerScroll: raw.innerScroll, offscreen: raw.wide, sidewaysScrollers: raw.scrollers, clippedText: raw.texts.filter((t) => t.clipped).map((t) => t.text) };

  // ---- type ----
  const sizes = new Map(), fams = new Map(), weights = new Map();
  let chars = 0;
  const chrome = raw.texts.filter((t) => !t.inGrid && !t.pictograph);
  for (const t of chrome) {
    chars += t.chars;
    sizes.set(t.size, (sizes.get(t.size) || 0) + t.chars);
    fams.set(t.family, (fams.get(t.family) || 0) + t.chars);
    weights.set(t.weight, (weights.get(t.weight) || 0) + t.chars);
  }
  const share = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ value: k, share: +(v / (chars || 1)).toFixed(3) }));
  const sz = [...sizes.keys()].sort((a, b) => a - b);
  const prose = new Map();
  for (const t of chrome) if (t.chars >= 4) prose.set(t.size, (prose.get(t.size) || 0) + t.chars);
  const body = prose.size ? { value: [...prose.entries()].sort((a, b) => b[1] - a[1])[0][0] } : share(sizes)[0];
  out.type = {
    sizes: share(sizes).sort((a, b) => a.value - b.value), distinctSizes: sz.length, families: share(fams), weights: share(weights).sort((a, b) => a.value - b.value),
    commonSize: body ? body.value : null, webFonts: raw.webFonts, smallest: sz[0] || null, largest: sz[sz.length - 1] || null,
    largestToCommon: body && sz.length ? +(sz[sz.length - 1] / body.value).toFixed(2) : null,
    onBoard: [...new Set(raw.texts.filter((t) => t.inGrid).map((t) => t.size))].sort((x, y) => x - y),
    tinyText: chrome.filter((t) => t.size < 11).map((t) => `${t.size}px "${t.text}"`).slice(0, 12),
    tightSteps: sz.slice(1).map((s, i) => [sz[i], s]).filter(([a, b]) => b / a < 1.1).map(([a, b]) => `${a}→${b}`),
    longLines: raw.texts.filter((t) => t.chars > 80 && t.size > 0 && t.w / (t.size * 0.5) > 80).map((t) => `${Math.round(t.w / (t.size * 0.5))} chars/line: "${t.text}"`).slice(0, 6),
    tightLeading: raw.texts.filter((t) => t.chars > 60 && t.lineHeight && t.lineHeight / t.size < 1.3).map((t) => `${(t.lineHeight / t.size).toFixed(2)}: "${t.text}"`).slice(0, 6),
  };

  // ---- alignment ----
  const first = raw.texts.filter((t) => t.firstScreen);
  const edges = new Map();
  const isC = (t) => t.align === 'center' || t.centred;
  for (const t of first) if (!isC(t) && !t.inGrid) edges.set(t.x, (edges.get(t.x) || 0) + 1);
  const merged = [];
  for (const [x, n] of [...edges.entries()].sort((a, b) => a[0] - b[0])) {
    const last = merged[merged.length - 1];
    if (last && x - last.x <= 2) last.n += n; else merged.push({ x, n });
  }
  out.alignment = { leftEdges: merged.length, sharedEdges: merged.filter((e) => e.n > 1).length, strayEdges: merged.filter((e) => e.n === 1).length, edges: merged.sort((a, b) => b.n - a.n).slice(0, 10), centredText: first.filter(isC).length, textRuns: first.filter((t) => !t.inGrid).length };

  // ---- density ----
  const words = first.reduce((s, t) => s + t.text.split(' ').length, 0);
  out.density = { wordsOnFirstScreen: words, textRunsOnFirstScreen: first.length, targetsOnFirstScreen: T.filter((t) => t.firstScreen && !t.grid).length };
  return out;
}

function summarise(a, name, vp, quiet) {
  const rows = []; // [isProblem, text], in reading order
  const add = (problem, text) => rows.push([problem, text]);
  const fails = a.contrast.filter((c) => c.verdict === 'FAIL'), look = a.contrast.filter((c) => c.verdict === 'look'), unk = a.contrast.filter((c) => c.verdict.startsWith('unknown') || c.verdict.startsWith('game object'));
  const head = `\n=== ${name} @ ${vp} (${a.viewport}), ${a.screens} screen(s) tall ===`;
  if (a.scrollY) add(true, `NOTE: the page is scrolled ${a.scrollY}px down, so "first screen" below is not the top. Add a "top" step, or ask why the page scrolled itself.`);
  if (a.stepError) add(true, `STEP FAILED: ${a.stepError}. The shot shows whatever was on screen.`);
  if (a.coveredTextRuns) add(false, `(${a.coveredTextRuns} text run(s) are covered by an overlay and were left out: this audit describes the top layer)`);
  add(fails.length > 0, `Contrast: ${fails.length} failing style(s), ${look.length} to check by eye, ${unk.length} unmeasurable, of ${a.contrast.length}`);
  for (const c of fails.slice(0, 10)) add(true, `  FAIL  ${c.wcag}:1 Lc${c.apca}  ${c.fg} on ${c.bg}  ${c.size}px/${c.weight}${c.opacity < 1 ? ' opacity ' + c.opacity : ''}  ×${c.count}  "${c.text}"`);
  for (const c of look.slice(0, 4)) add(false, `  look  ${c.wcag}:1 passes, but APCA Lc${c.apca} is low for ${c.size}px/${c.weight}  ${c.fg} on ${c.bg}  "${c.text}"`);
  const bad = a.targets.filter((t) => t.verdict !== 'ok');
  add(bad.length > 0, `Tap targets: ${bad.length} of ${a.targets.length} under 44px`);
  for (const g of a.grids) {
    add(g.verdict !== 'ok', `  grid: ${g.count} cells of ${g.cell}: ${g.verdict}`);
    if (g.closest) add(g.closest.d < 10, `    ${g.fills.length} cell fills on screen now: ${g.fills.join(' ')}; closest pair ${g.closest.a} vs ${g.closest.b}, distance ${g.closest.normal} normal, ${g.closest.d} worst colour-blind (filled squares: under 6 is the same square, under 10 needs a second cue)`);
  }
  // Same-sized controls are one decision: report each size once, smallest first.
  const groups = new Map();
  for (const t of bad) { const k = `${t.verdict}|${t.w}x${t.h}`; const g = groups.get(k) || { ...t, n: 0, labels: [] }; g.n++; if (g.labels.length < 3) g.labels.push(t.label); g.gap = Math.min(g.gap == null ? 999 : g.gap, t.gap == null ? 999 : t.gap); groups.set(k, g); }
  for (const g of [...groups.values()].sort((x, y) => Math.min(x.w, x.h) - Math.min(y.w, y.h)).slice(0, 10)) add(true, `  ${g.verdict.padEnd(18)} ${g.w}x${g.h}  ×${g.n}  nearest gap ${g.gap}  ${g.labels.map((l) => `"${l}"`).join(', ')}`);
  if (bad.length) add(true, '  (visual size only: a native hitSlop is not visible here. Check the code before reporting.)');
  const o = a.overflow, ov = [];
  if (o.horizontalScroll) ov.push(`PAGE IS ${o.pageWidth}px WIDE ON A ${o.screenWidth}px SCREEN`);
  for (const sc of o.innerScroll) ov.push(`THE SCREEN SCROLLS: ${sc.content}px of content in a ${sc.visible}px area (${sc.content - sc.visible}px hidden). Fine for a list or a document, a fault on a play screen`);
  if (o.cutOffByContainer.length) ov.push('content cut off by its container: ' + o.cutOffByContainer.slice(0, 3).map((c) => `last ${c.by}px of "${c.label}" hidden by ${c.container}`).join(', '));
  if (o.offscreen.length) ov.push('past the screen edge: ' + o.offscreen.map((w) => `"${w.label}" to x=${w.right}`).slice(0, 4).join(', '));
  if (o.sidewaysScrollers.length) ov.push('sideways scroller(s), check there is a cue: ' + o.sidewaysScrollers.map((w) => `"${w.label}" ${w.contentWidth}px in ${w.visibleWidth}px`).slice(0, 3).join(', '));
  if (o.clippedText.length) ov.push(`${o.clippedText.length} clipped text run(s): ` + o.clippedText.slice(0, 3).map((x) => `"${x}"`).join(', '));
  add(ov.length > 0, 'Overflow: ' + (ov.length ? ov.join('; ') : 'none'));
  const t = a.type, wf = t.webFonts, notLoaded = wf.declared.filter((f) => !wf.loaded.includes(f));
  add(false, `Type: ${t.distinctSizes} sizes [${t.sizes.map((x) => `${x.value}px ${(x.share * 100).toFixed(0)}%`).join(', ')}]; most common ${t.commonSize}px; largest is ${t.largestToCommon}x that; declared families: ${t.families.map((f) => f.value).join(', ')}${wf.declared.length ? `; web fonts loaded: ${wf.loaded.join(', ') || 'none'}` : '; no web fonts (a system font was drawn, and it differs per device)'}; weights: ${t.weights.map((w) => w.value).join('/')}`);
  if (t.onBoard.length) add(false, `  on the board (left out of the type figures): ${t.onBoard.join(', ')}px`);
  if (notLoaded.length) add(true, `  web fonts declared but NOT loaded here (the shot may show a fallback): ${notLoaded.join(', ')}`);
  if (t.tightSteps.length) add(true, `  sizes too close to read as different levels: ${t.tightSteps.join(', ')}`);
  if (t.tinyText.length) add(true, `  under 11px: ${t.tinyText.slice(0, 5).join('; ')}`);
  if (t.longLines.length) add(true, `  long lines: ${t.longLines.slice(0, 2).join('; ')}`);
  if (t.tightLeading.length) add(true, `  tight line-height on paragraphs: ${t.tightLeading.slice(0, 2).join('; ')}`);
  const al = a.alignment;
  add(false, `Alignment (first screen): ${al.leftEdges} left edges for ${al.textRuns} text runs, ${al.strayEdges} used once; ${al.centredText} centred runs`);
  add(false, `Density (first screen): ${a.density.wordsOnFirstScreen} words, ${a.density.targetsOnFirstScreen} tappable things`);
  const shown = quiet ? rows.filter((r) => r[0]) : rows;
  return [head, ...(shown.length ? shown.map((r) => r[1]) : ['(no measured problems)'])].join('\n');
}

const CVD_FILTER = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0"><filter id="vd-deutan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0"/></filter><filter id="vd-protan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0"/></filter></svg>`;

async function clickText(page, arg, timeout) {
  const exact = page.getByText(arg, { exact: true }).first();
  if (await exact.count()) return exact.click({ timeout });
  const loose = page.getByText(new RegExp('^\\s*' + arg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i')).first(); // text-transform: the DOM may hold another case
  if (await loose.count()) return loose.click({ timeout });
  let css; try { css = page.locator(arg).first(); if (!(await css.count())) css = null; } catch { css = null; }
  if (!css) throw new Error('nothing on screen matches');
  return css.click({ timeout });
}

/* Take the three pictures and the audit of whatever is on screen. Usable from your own Playwright script. */
async function shoot(page, base, want, opt = {}) {
  await page.screenshot({ path: base + '.png', fullPage: !!opt.full });
  let a = null;
  if (!opt.noAudit) { a = score(await page.evaluate(collect), want); fs.writeFileSync(base + '.audit.json', JSON.stringify(a, null, 2)); }
  await page.evaluate((svg) => { if (!document.getElementById('vd-deutan')) document.body.insertAdjacentHTML('beforeend', svg); document.documentElement.style.filter = 'grayscale(1) blur(5px)'; }, CVD_FILTER);
  await page.screenshot({ path: base + '.squint.png', fullPage: !!opt.full, scale: 'css' });
  for (const k of ['deutan', 'protan']) {
    await page.evaluate((id) => { document.documentElement.style.filter = `url(#vd-${id})`; }, k);
    await page.screenshot({ path: `${base}.${k}.png`, fullPage: !!opt.full, scale: 'css' });
  }
  await page.evaluate(() => { document.documentElement.style.filter = ''; });
  return a;
}

async function runSteps(page, steps, onShot) {
  for (const raw of steps.split(';').map((s) => s.trim()).filter(Boolean)) {
    const i = raw.indexOf(':'), verb = i < 0 ? raw : raw.slice(0, i), arg = i < 0 ? '' : raw.slice(i + 1).trim();
    try {
      if (verb === 'wait') await page.waitForTimeout(+arg);
      else if (verb === 'press') await page.keyboard.press(arg);
      else if (verb === 'scroll') await page.mouse.wheel(0, +arg);
      else if (verb === 'top') await page.evaluate(() => window.scrollTo(0, 0));
      else if (verb === 'eval') await page.evaluate(arg);
      else if (verb === 'tap') { const [x, y] = arg.split(',').map(Number); await page.mouse.click(x, y); }
      else if (verb === 'shot') await onShot(arg);
      else if (verb === 'fill') { const j = arg.indexOf('='); await page.fill(arg.slice(0, j), arg.slice(j + 1), { timeout: 4000 }); }
      else if (verb === 'click') await clickText(page, arg, 4000);
      else if (verb === 'click?') { try { await clickText(page, arg, 800); } catch { /* optional */ } }
      else throw new Error('unknown step');
    } catch (e) { return `"${raw}": ${String(e.message).split('\n')[0].slice(0, 140)}`; }
    await page.waitForTimeout(250);
  }
  return null;
}

async function sheet(browser, out, vp, rows) {
  // One picture of every page at this viewport: normal, squint, colour-blind. Makes "look at every image" feasible.
  const cell = (f, cap) => `<figure><img src="file://${path.resolve(f)}"><figcaption>${cap}</figcaption></figure>`;
  const html = `<style>body{margin:16px;font:12px system-ui;background:#888;color:#fff}section{display:flex;gap:8px;margin-bottom:20px;align-items:flex-start}figure{margin:0}img{width:220px;display:block;background:#fff}h2{font-size:14px;margin:0 0 4px}</style>` +
    rows.map((r) => `<h2>${r.name}</h2><section>${cell(r.base + '.png', 'as seen')}${cell(r.base + '.squint.png', 'squint')}${cell(r.base + '.deutan.png', 'colour-blind (deutan)')}${cell(r.base + '.protan.png', 'colour-blind (protan)')}</section>`).join('');
  const tmp = path.join(out, `sheet.${vp}.html`);
  fs.writeFileSync(tmp, html);
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } }), page = await ctx.newPage();
  await page.goto('file://' + path.resolve(tmp)); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, `sheet.${vp}.png`), fullPage: true });
  await ctx.close(); fs.unlinkSync(tmp);
  console.log(`  wrote ${path.join(out, `sheet.${vp}.png`)}`);
}

async function main() {
  const o = args();
  if (!o._.length && !o.serve) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].split('/*')[1]); process.exit(2); }
  const { chromium } = require('playwright');
  let srv = null, pages;
  const slug = (u) => (u.replace(/^[a-z]+:\/\//, '').replace(/#.*$/, '').replace(/\/index\.html?/, '').replace(/\.html?/, '').split('/').filter(Boolean).slice(-2).join('-').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '')) || 'page';
  if (o.serve) { srv = await serve(o.serve); pages = [{ url: srv.origin + (o.path || '/'), name: o.name || path.basename(path.resolve(o.serve)) + (o.path || '').replace(/\W+/g, '-') }]; }
  else pages = o._.map((t) => {
    const url = /^[a-z]+:\/\//.test(t) ? t : 'file://' + path.resolve(t.split('?')[0]) + (t.includes('?') ? '?' + t.split('?').slice(1).join('?') : '');
    return { url, name: o._.length === 1 && o.name ? o.name : (o.name ? o.name + '-' : '') + slug(url) };
  });
  const vps = o.viewports.split(',').map((v) => {
    const m = v.match(/^(\d+)x(\d+)$/);
    if (m) return { key: v, size: { width: +m[1], height: +m[2] } };
    if (!VIEWPORTS[v]) { console.error(`unknown viewport "${v}"`); process.exit(2); }
    return { key: v, size: VIEWPORTS[v] };
  });
  const init = o['init-script'] ? fs.readFileSync(o['init-script'], 'utf8') : null;
  const css = o.css ? fs.readFileSync(o.css, 'utf8') : null;
  fs.mkdirSync(o.out, { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  for (const vp of vps) {
    const rows = [];
    for (const pg of pages) {
      const wide = vp.size.width >= 1000;
      const ctx = await browser.newContext({ viewport: vp.size, deviceScaleFactor: 2, isMobile: !wide, hasTouch: !wide, colorScheme: o.dark ? 'dark' : o.light ? 'light' : 'no-preference' });
      try {
        const page = await ctx.newPage();
        if (init) await page.addInitScript(init);
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
        await page.goto(pg.url, { waitUntil: 'load' });
        await page.waitForTimeout(+o.wait);
        if (css) await page.addStyleTag({ content: css });
        const report = (a, nm) => { if (!a) return; a.url = pg.url; a.pageErrors = errors; fs.writeFileSync(path.join(o.out, `${nm}.${vp.key}.audit.json`), JSON.stringify(a, null, 2)); console.log(summarise(a, nm, vp.key, !!o.quiet)); };
        const opt = { full: !!o.full, noAudit: !!o['no-audit'] };
        const onShot = async (nm) => { const b2 = path.join(o.out, `${pg.name}-${nm}.${vp.key}`); report(await shoot(page, b2, vp.size, opt), `${pg.name}-${nm}`); rows.push({ name: `${pg.name}-${nm}`, base: b2 }); };
        const stepError = o.do ? await runSteps(page, o.do, onShot) : null;
        const base = path.join(o.out, `${pg.name}.${vp.key}`);
        const a = await shoot(page, base, vp.size, opt);
        if (a) { a.stepError = stepError; report(a, pg.name); if (errors.length) console.log('Page errors: ' + errors.slice(0, 3).join(' | ')); }
        else if (stepError) console.log(`STEP FAILED on ${pg.name}: ${stepError}`);
        if (!o.quiet) console.log(`  wrote ${base}.png, .squint.png, .deutan.png, .protan.png${o['no-audit'] ? '' : ', .audit.json'}`);
        rows.push({ name: pg.name, base });
        if (stepError) failed = true;
      } catch (e) { console.error(`shoot failed on ${pg.name} @ ${vp.key}: ${String(e.message).split('\n')[0]}`); failed = true; }
      await ctx.close();
    }
    if (o.sheet && rows.length) await sheet(browser, o.out, vp.key, rows);
  }
  await browser.close();
  if (srv) srv.server.close();
  process.exit(failed ? 1 : 0);
}

if (require.main === module) main();
module.exports = { shoot, collect, score, summarise, runSteps, VIEWPORTS };
