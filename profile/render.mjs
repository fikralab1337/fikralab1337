// Draws every card (light + dark) into profile/cards/ and writes README.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const config = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const cardsDir = path.join(here, 'cards');
fs.mkdirSync(cardsDir, { recursive: true });

const THEMES = {
  light: { card: '#FBF6EA', border: '#E8D9B0', text: '#1A1408', sub: '#7A6A45', sq: ['#F1E8CF', '#F8E3A0', '#F2C14E', '#D99A0B', '#8A5A00'] },
  dark: { card: '#0F0C06', border: '#2B2410', text: '#FBF3DC', sub: '#A99B72', sq: ['#1F1A0C', '#5A4410', '#9A7414', '#E8A917', '#FFD255'] }
};

// ---------- data (real or sample) ----------
let data = null;
const dataFile = path.join(here, 'data/github.json');
if (fs.existsSync(dataFile)) data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const sample = !data;

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function sampleData() {
  const r = rng(7);
  const end = new Date(); end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end); start.setUTCDate(start.getUTCDate() - 52 * 7 - end.getUTCDay());
  const weeks = [];
  let total = 0, i = 0;
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1), i++) {
    if (d.getUTCDay() === 0) weeks.push({ days: [] });
    const inRun = i > 150 && i < 176;
    const count = inRun ? 1 + Math.floor(r() * 7) : r() < 0.45 ? 1 + Math.floor(r() * 8) : 0;
    total += count;
    weeks[weeks.length - 1].days.push({ date: d.toISOString().slice(0, 10), count, weekday: d.getUTCDay() });
  }
  return { followers: 0, commits: 412, prs: 37, issues: 21, stars: 9, repos: 14, calendar: { total, weeks },
    languages: [{ name: 'JavaScript', size: 38 }, { name: 'TypeScript', size: 27 }, { name: 'HTML', size: 14 }, { name: 'CSS', size: 11 }, { name: 'Python', size: 6 }, { name: 'Shell', size: 4 }] };
}
if (sample) data = sampleData();

// ---------- helpers ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const f1 = n => +n.toFixed(2);
const fit = (s, n) => (s.length > n ? s.slice(0, n - 1) + '.' : s);
function wrap(s, max) { const out = []; let line = ''; for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > max) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
const fontDir = path.join(root, 'node_modules/@fontsource/jetbrains-mono/files');
const fontFiles = { 400: fs.readFileSync(path.join(fontDir, 'jetbrains-mono-latin-400-normal.woff')), 700: fs.readFileSync(path.join(fontDir, 'jetbrains-mono-latin-700-normal.woff')) };
async function fontCss(text) {
  const chars = [...new Set(text + ' 0123456789')].join('');
  let css = '';
  for (const w of [400, 700]) {
    const buf = await subsetFont(fontFiles[w], chars, { targetFormat: 'woff2' });
    css += `@font-face{font-family:JB;font-weight:${w};src:url(data:font/woff2;base64,${buf.toString('base64')}) format('woff2')}`;
  }
  return css;
}

const BASE = `
text{font-family:JB,'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace}
.pop,.flip,.drop,.fade,.lit,.grow{transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:no-preference){
.pop{animation:pop var(--T) cubic-bezier(.2,.8,.2,1) var(--d,0s) infinite both}
.lit{animation:lit var(--T) cubic-bezier(.2,.8,.2,1) var(--d,0s) infinite both}
.flip{animation:flip var(--T) cubic-bezier(.2,.8,.2,1) var(--d,0s) infinite both}
.drop{animation:drop var(--T) cubic-bezier(.3,1.2,.4,1) var(--d,0s) infinite both}
.fade{animation:fade var(--T) ease-out var(--d,0s) infinite both}
.grow{transform-origin:top;animation:grow var(--T) ease-out var(--d,0s) infinite both}
}
@keyframes pop{0%{opacity:0;transform:scale(0)}3%{opacity:1;transform:scale(1.18)}4.5%{transform:scale(1)}86%{opacity:1;transform:scale(1)}92%,100%{opacity:0;transform:scale(0)}}
@keyframes lit{0%{opacity:0;transform:scale(.3)}3%{opacity:1;transform:scale(1)}80%{opacity:1}88%,100%{opacity:0}}
@keyframes flip{0%{opacity:0;transform:scaleX(0)}4%{opacity:1;transform:scaleX(1)}86%{opacity:1;transform:scaleX(1)}92%,100%{opacity:0;transform:scaleX(0)}}
@keyframes drop{0%{opacity:0;transform:translateY(-70px)}4%{opacity:1;transform:translateY(0)}86%{opacity:1;transform:translateY(0)}92%,100%{opacity:0;transform:translateY(-70px)}}
@keyframes fade{0%{opacity:0}4%{opacity:1}86%{opacity:1}92%,100%{opacity:0}}
@keyframes grow{0%{transform:scaleY(0)}10%{transform:scaleY(1)}86%{transform:scaleY(1)}93%,100%{transform:scaleY(0)}}
`;

const dl = d => `--d:${f1(d)}s`;
const R = (x, y, s, fill, { d, rx = 2, cls = '', stroke = '' } = {}) =>
  `<rect${cls ? ` class="${cls}"` : ''}${d !== undefined ? ` style="${dl(d)}"` : ''} x="${f1(x)}" y="${f1(y)}" width="${f1(s)}" height="${f1(s)}" rx="${rx}" fill="${fill}"${stroke}/>`;
const TX = (x, y, size, fill, str, { w = 400, anchor = '', cls = '', d } = {}) =>
  `<text${cls ? ` class="${cls}"` : ''}${d !== undefined ? ` style="${dl(d)}"` : ''} x="${f1(x)}" y="${f1(y)}" font-size="${size}" font-weight="${w}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(str)}</text>`;
const title = (th, name, cmd, d = 0) => `${R(40, 38, 14, th.sq[3], { rx: 3 })}${TX(64, 51, 20, th.text, name, { w: 700 })}${TX(64 + name.length * 12 + 14, 51, 15, th.sub, cmd)}`;

async function card({ id, w, h, t, body, css = '', T = 12, alt, sampleLabel = false }) {
  const th = THEMES[t];
  if (sampleLabel && sample) body += `<rect x="${w - 190}" y="30" width="150" height="28" rx="7" fill="none" stroke="${th.border}" stroke-width="1.5"/>${TX(w - 115, 49, 14, th.sub, 'Sample data', { anchor: 'middle' })}`;
  const text = unesc([...body.matchAll(/>([^<>]+)</g)].map(m => m[1]).join(''));
  const fonts = await fontCss(text);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}"><title>${esc(alt)}</title><style>svg{--T:${T}s}${fonts}${BASE}${css}</style><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="22" fill="${th.card}" stroke="${th.border}" stroke-width="1.5"/>${body}</svg>`;
  fs.writeFileSync(path.join(cardsDir, `${id}-${t}.svg`), svg);
  return svg;
}

// ---------- icons ----------
const LINE = {
  cube: 'M12 2l9 5v10l-9 5-9-5V7z M12 12l9-5 M12 12v10 M12 12L3 7',
  building: 'M4 21V4h10v17 M14 9h6v12 M8 8h2 M8 12h2 M8 16h2 M4 21h16',
  shield: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z M9 12l2 2 4-4',
  chip: 'M7 7h10v10H7z M10 10h4v4h-4z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
  layers: 'M12 3l9 4.5-9 4.5-9-4.5z M3 12l9 4.5 9-4.5 M3 16.5l9 4.5 9-4.5',
  network: 'M10 3h4v4h-4z M3 17h4v4H3z M17 17h4v4h-4z M12 7v5 M5 17v-5h14v5',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18 M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18'
};
const lum = hex => { const n = parseInt(hex, 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function icon(item, x, y, size, th, t) {
  const k = size / 24;
  if (item.icon && si[item.icon]) {
    const ic = si[item.icon];
    let col = '#' + ic.hex;
    const l = lum(ic.hex);
    if ((t === 'dark' && l < 0.55) || (t === 'light' && l > 0.8)) col = th.text;
    return `<path transform="translate(${f1(x)} ${f1(y)}) scale(${f1(k)})" d="${ic.path}" fill="${col}"/>`;
  }
  if (item.svg) {
    const raw = fs.readFileSync(path.join(root, item.svg), 'utf8');
    const vb = (raw.match(/viewBox="([^"]+)"/) || [, '0 0 24 24'])[1].split(/\s+/).map(Number);
    const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/currentColor/g, th.sq[3]);
    const kk = size / Math.max(vb[2], vb[3]);
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(kk)}) translate(${-vb[0]} ${-vb[1]})">${inner}</g>`;
  }
  return `<path transform="translate(${f1(x)} ${f1(y)}) scale(${f1(k)})" d="${LINE[item.line] || LINE.cube}" fill="none" stroke="${th.sq[3]}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// ---------- pixel font 5x7 ----------
const FONT = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#', B: '####./#...#/#...#/####./#...#/#...#/####.', C: '.####/#..../#..../#..../#..../#..../.####',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.', E: '#####/#..../#..../####./#..../#..../#####', F: '#####/#..../#..../####./#..../#..../#....',
  G: '.####/#..../#..../#.###/#...#/#...#/.###.', H: '#...#/#...#/#...#/#####/#...#/#...#/#...#', I: '#####/..#../..#../..#../..#../..#../#####',
  J: '..###/...#./...#./...#./...#./#..#./.##..', K: '#...#/#..#./#.#../##.../#.#../#..#./#...#', L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#', O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....', Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.', T: '#####/..#../..#../..#../..#../..#../..#..', U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..', W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '#####/....#/...#./..#../.#.../#..../#####',
  0: '.###./#...#/#..##/#.#.#/##..#/#...#/.###.', 1: '..#../.##../..#../..#../..#../..#../.###.', 2: '.###./#...#/....#/...#./..#../.#.../#####',
  3: '####./....#/....#/.###./....#/....#/####.', 4: '#...#/#...#/#...#/#####/....#/....#/....#', 5: '#####/#..../####./....#/....#/#...#/.###.',
  6: '.###./#..../#..../####./#...#/#...#/.###.', 7: '#####/....#/...#./..#../.#.../.#.../.#...', 8: '.###./#...#/#...#/.###./#...#/#...#/.###.',
  9: '.###./#...#/#...#/.####/....#/....#/.###.', '-': '...../...../...../#####/...../...../.....', '.': '...../...../...../...../...../.##../.##..'
};

// ---------- cards ----------
async function avatarGrid() {
  const img = sharp(path.join(root, config.avatar)).flatten({ background: '#ffffff' }).trim({ background: '#ffffff', threshold: 25 });
  const { data: px } = await img.resize(40, 40, { fit: 'contain', background: '#ffffff' }).raw().toBuffer({ resolveWithObject: true });
  const ch = px.length / 1600;
  const cells = [];
  for (let i = 0; i < 1600; i++) {
    const r = px[i * ch], g = px[i * ch + 1], b = px[i * ch + 2];
    const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (l > 0.93 && sat < 40) { cells.push(0); continue; }
    cells.push(Math.min(4, Math.max(1, 1 + Math.floor((1 - l) * 4.2))));
  }
  return cells;
}

async function header(t) {
  const th = THEMES[t];
  const W = 1280, H = 420;
  let body = '';
  // photo
  const cells = await avatarGrid();
  const pitch = 8.5, px0 = 56, py0 = 40;
  for (let i = 0; i < 1600; i++) {
    const lv = cells[i]; if (!lv) continue;
    const x = i % 40, y = Math.floor(i / 40);
    const level = t === 'dark' ? 5 - lv : lv;
    body += R(px0 + x * pitch, py0 + y * pitch, 7.2, th.sq[level], { d: (x + y) * 0.035, rx: 1.6, cls: 'pop' });
  }
  // name grid
  const name = config.name.toUpperCase().slice(0, 8);
  const cols = name.length * 6 + 1;
  const p = Math.min(30, Math.floor(790 / cols));
  const gx = 440, gy = 50, s = p - Math.max(3, p * 0.14);
  const rnd = rng(42);
  const lit = new Set();
  [...name].forEach((ch, i) => {
    const rows = (FONT[ch] || '...../...../...../...../...../...../.....').split('/');
    rows.forEach((row, ry) => [...row].forEach((c, cx) => { if (c === '#') lit.add((1 + i * 6 + cx) + ',' + ry); }));
  });
  let bg = '', nm = '', mask = '';
  for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < 7; ry++) {
    const x = gx + cx * p, y = gy + ry * p;
    if (lit.has(cx + ',' + ry)) {
      const lv = rnd() < 0.3 ? 3 : 4;
      nm += R(x, y, s, th.sq[lv], { d: 0.8 + cx * 0.06, rx: 3, cls: 'pop' });
      mask += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(s)}" height="${f1(s)}" rx="3"/>`;
    } else {
      const q = rnd();
      bg += R(x, y, s, th.sq[q < 0.72 ? 0 : 1], { rx: 3 });
    }
  }
  const gw = cols * p;
  body += bg + nm;
  body += `<defs><linearGradient id="sg"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="nm"><rect x="0" y="0" width="${W}" height="${H}" fill="#000"/><g fill="#fff">${mask}</g></mask></defs>`;
  body += `<g mask="url(#nm)"><rect class="sweep" x="${gx - 200}" y="${gy}" width="200" height="${7 * p}" fill="url(#sg)"/></g>`;
  const roleSize = Math.min(24, Math.floor(790 / (config.role.length * 0.6)));
  body += TX(gx, 305, roleSize, th.text, config.role, { w: 700, cls: 'fade', d: 1.5 });
  body += R(gx, 331, 11, th.sq[3], { rx: 2.5 }) + TX(gx + 22, 341, 17, th.sub, config.location, { cls: 'fade', d: 1.8 });
  const css = `@media (prefers-reduced-motion:no-preference){.sweep{animation:sweep var(--T) linear infinite}}@keyframes sweep{0%,22%{transform:translateX(0);opacity:0}24%{opacity:1}42%{transform:translateX(${gw + 200}px);opacity:1}44%,100%{transform:translateX(${gw + 200}px);opacity:0}}.sweep{opacity:0}@media (prefers-reduced-motion:reduce){.sweep{display:none}}`;
  return card({ id: 'header', w: W, h: H, t, body, css, T: 13, alt: `${config.name}: ${config.role}, ${config.location}` });
}

async function about(t) {
  const th = THEMES[t];
  const items = config.about;
  const W = 1280, rowH = 54, H = 104 + items.length * rowH + 14;
  let body = title(th, 'about', 'git log --graph');
  const x0 = 62, y0 = 110;
  body += `<rect class="grow" x="${x0 - 1.5}" y="${y0}" width="3" height="${(items.length - 1) * rowH}" fill="${th.sq[3]}"/>`;
  items.forEach((it, i) => {
    const y = y0 + i * rowH, d = 0.4 + i * 0.5;
    const hash = crypto.createHash('sha1').update(it.msg).digest('hex').slice(0, 7);
    const dot = i === 0 ? `<circle cx="${x0}" cy="${y}" r="8" fill="${th.card}" stroke="${th.sq[3]}" stroke-width="3"/>` : `<circle cx="${x0}" cy="${y}" r="8" fill="${th.sq[3]}"/>`;
    body += `<g class="fade" style="${dl(d)}">${dot}${TX(100, y + 6, 18, th.sub, hash)}`;
    let mx = 100 + 7 * 10.8 + 22;
    if (i === 0) { const tag = '(HEAD -> main)'; body += TX(mx, y + 6, 18, th.sq[3], tag, { w: 700 }); mx += (tag.length + 1) * 10.8; }
    body += TX(mx, y + 6, 18, th.text, fit(it.msg, Math.floor((1000 - mx) / 10.8))) + TX(1240, y + 6, 15, th.sub, it.date, { anchor: 'end' }) + '</g>';
  });
  return card({ id: 'about', w: W, h: H, t, body, T: 13, alt: 'About me as a git log: ' + items.map(i => i.msg).join('; ') });
}

async function stack(t) {
  const th = THEMES[t];
  const items = config.stack, per = 8, tw = 138, gap = 12, W = 1280;
  const rows = Math.ceil(items.length / per);
  const H = 100 + rows * (tw + gap) + 16;
  let body = title(th, 'stack', `ls ~/stack | wc -l  ${items.length}`);
  const x0 = (W - (per * tw + (per - 1) * gap)) / 2;
  items.forEach((it, i) => {
    const x = x0 + (i % per) * (tw + gap), y = 88 + Math.floor(i / per) * (tw + gap);
    body += `<g class="flip" style="${dl(0.3 + i * 0.18)}"><rect x="${f1(x)}" y="${y}" width="${tw}" height="${tw}" rx="14" fill="${th.sq[0]}" stroke="${th.border}" stroke-width="1.5"/>${icon(it, x + tw / 2 - 24, y + 28, 48, th, t)}${TX(x + tw / 2, y + 104, 15, th.text, fit(it.name, 14), { w: 700, anchor: 'middle' })}</g>`;
  });
  return card({ id: 'stack', w: W, h: H, t, body, T: 13, alt: 'Tools I use: ' + items.map(i => i.name).join(', ') });
}

async function stats(t) {
  const th = THEMES[t];
  const W = 630, H = 420;
  const list = [['commits', data.commits], ['PRs', data.prs], ['issues', data.issues], ['stars', data.stars], ['repos', data.repos]];
  const max = Math.max(...list.map(l => l[1]), 1);
  let body = title(th, 'stats', '--year');
  const cw = 102, x0 = (W - 5 * cw) / 2, base = 340;
  list.forEach(([label, v], c) => {
    const n = v > 0 ? Math.max(1, Math.round(Math.log10(v + 1) / Math.log10(max + 1) * 10)) : 0;
    const cx = x0 + c * cw;
    for (let k = 0; k < n; k++) {
      const lv = 1 + Math.min(3, Math.floor(k / 2.5));
      body += R(cx + 19, base - 18 - k * 20, 64, th.sq[lv], { rx: 4, cls: 'drop', d: 0.3 + c * 0.3 + k * 0.07 }).replace('width="64" height="64"', 'width="64" height="18"');
    }
    const top = base - n * 20 - 12;
    body += TX(cx + cw / 2, top, 26, th.text, String(v), { w: 700, anchor: 'middle', cls: 'fade', d: 0.8 + c * 0.3 });
    body += TX(cx + cw / 2, base + 32, 15, th.sub, label, { anchor: 'middle' });
  });
  return card({ id: 'stats', w: W, h: H, t, body, T: 12, sampleLabel: true, alt: `GitHub stats: ${list.map(l => l.join(' ')).join(', ')}` });
}

function percents(langs) {
  const total = langs.reduce((a, l) => a + l.size, 0) || 1;
  const top = langs.slice(0, 4);
  const other = langs.slice(4).reduce((a, l) => a + l.size, 0);
  const arr = [...top.map(l => ({ name: l.name, size: l.size })), ...(other > 0 || top.length === 4 ? [{ name: 'Other', size: other }] : [])];
  const raw = arr.map(a => a.size / total * 100);
  const out = raw.map(Math.floor);
  let rest = 100 - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest-- > 0) out[i]++; });
  return arr.map((a, i) => ({ name: a.name, pct: out[i] }));
}

async function languages(t) {
  const th = THEMES[t];
  const W = 630, H = 420;
  const ls = percents(data.languages);
  let body = title(th, 'languages', '1 square = 1%');
  const lvOf = i => (i >= 4 ? 0 : 4 - i);
  let n = 0;
  ls.forEach((l, li) => { for (let k = 0; k < l.pct; k++, n++) { const x = n % 10, y = Math.floor(n / 10); body += R(40 + x * 30, 92 + y * 30, 25, th.sq[lvOf(li)], { rx: 4, cls: 'pop', d: 0.2 + n * 0.03, stroke: li === 4 ? ` stroke="${th.border}" stroke-width="1"` : '' }); } });
  ls.forEach((l, i) => {
    const y = 120 + i * 52, d = 1 + i * 0.4;
    body += `<g class="fade" style="${dl(d)}">${R(370, y - 14, 18, th.sq[lvOf(i)], { rx: 4, stroke: i === 4 ? ` stroke="${th.border}"` : '' })}${TX(398, y, 17, th.text, fit(l.name, 12), { w: 700 })}${TX(398, y + 22, 15, th.sub, l.pct + '%')}</g>`;
  });
  return card({ id: 'languages', w: W, h: H, t, body, T: 12, sampleLabel: true, alt: 'Languages: ' + ls.map(l => `${l.name} ${l.pct}%`).join(', ') });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtD = s => { const d = new Date(s + 'T00:00:00Z'); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };

function streaks(weeks) {
  const flat = [];
  weeks.forEach((w, wi) => w.days.forEach(d => flat.push({ ...d, wi })));
  let best = { len: 0, s: 0, e: -1 }, cur = null;
  flat.forEach((d, i) => { if (d.count > 0) { if (!cur) cur = { s: i, len: 0 }; cur.len++; if (cur.len > best.len) best = { len: cur.len, s: cur.s, e: i }; } else cur = null; });
  let i = flat.length - 1; if (i >= 0 && flat[i].count === 0) i--;
  let c = 0, ce = i; while (i >= 0 && flat[i].count > 0) { c++; i--; }
  return { flat, best, current: { len: c, s: i + 1, e: ce } };
}

async function streak(t) {
  const th = THEMES[t];
  const W = 1280, H = 480;
  const weeks = data.calendar.weeks;
  const { flat, best, current } = streaks(weeks);
  const nz = flat.map(d => d.count).filter(c => c > 0).sort((a, b) => a - b);
  const q = k => nz[Math.floor(nz.length * k)] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const lvl = c => (c === 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);
  let body = title(th, 'streak', 'last 12 months');
  const pitch = Math.min(22, Math.floor((W - 80) / weeks.length)), sq = pitch - 4, gx = 40, gy = 112;
  let last = -9;
  weeks.forEach((w, wi) => { const m = new Date(w.days[0].date + 'T00:00:00Z').getUTCMonth(); if (wi === 0 || (m !== new Date(weeks[wi - 1].days[0].date + 'T00:00:00Z').getUTCMonth() && wi - last >= 3)) { body += TX(gx + wi * pitch, 98, 13, th.sub, MONTHS[m]); last = wi; } });
  flat.forEach(d => { const r = d.weekday ?? new Date(d.date + 'T00:00:00Z').getUTCDay(); body += R(gx + d.wi * pitch, gy + r * pitch, sq, th.sq[lvl(d.count)], { rx: 3, cls: 'pop', d: d.wi * 0.04, stroke: lvl(d.count) === 0 ? ` stroke="${th.border}" stroke-width="1"` : '' }); });
  if (best.len > 1) for (let i = best.s; i <= best.e; i++) { const d = flat[i]; const r = d.weekday ?? new Date(d.date + 'T00:00:00Z').getUTCDay(); body += R(gx + d.wi * pitch + 1, gy + r * pitch + 1, sq - 2, th.sq[4], { rx: 3, cls: 'lit', d: 3.2 + (i - best.s) * 0.08, stroke: ` stroke="${th.text}" stroke-width="2"` }); }
  const cols = [[String(data.calendar.total), 'total contributions', 'in the last year'],
    [`${current.len} ${current.len === 1 ? 'day' : 'days'}`, 'current streak', current.len ? `${fmtD(flat[current.s].date)} - ${fmtD(flat[current.e].date)}` : 'start one today'],
    [`${best.len} ${best.len === 1 ? 'day' : 'days'}`, 'longest streak', best.len ? `${fmtD(flat[best.s].date)} - ${fmtD(flat[best.e].date)}` : '-']];
  cols.forEach(([big, label, dates], i) => {
    const x = 60 + i * 405;
    body += `<g class="fade" style="${dl(1.2 + i * 0.4)}">${TX(x, 340, 46, i === 2 ? th.sq[3] : th.text, big, { w: 700 })}${TX(x, 376, 18, th.text, label, { w: 700 })}${TX(x, 404, 15, th.sub, dates)}</g>`;
  });
  body += `<rect x="40" y="436" width="1200" height="1.5" fill="${th.border}"/>`;
  return card({ id: 'streak', w: W, h: H, t, body, T: 14, sampleLabel: true, alt: `Contributions: ${data.calendar.total} in the last year, longest streak ${best.len} days, current streak ${current.len} days` });
}

async function projectsHeading(t) {
  const th = THEMES[t];
  const body = title(th, 'projects', `ls ~/projects | wc -l  ${config.projects.length}`) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => R(900 + i * 40, 30 + (i % 2) * 0, 26, th.sq[1 + (i % 4)], { rx: 5, cls: 'pop', d: 0.2 + i * 0.15 })).join('');
  return card({ id: 'projects', w: 1280, h: 90, t, body, T: 12, alt: 'Projects' });
}

async function project(t, p, i) {
  const th = THEMES[t];
  const W = 630, H = 250;
  let body = TX(40, 66, 28, th.text, p.name, { w: 700 });
  wrap(p.desc, 38).slice(0, 3).forEach((ln, k) => { body += TX(40, 108 + k * 26, 17, th.sub, ln); });
  for (let k = 0; k < 12; k++) body += R(468 + (k % 4) * 30, 34 + Math.floor(k / 4) * 30, 24, th.sq[(k * 7 + i * 3) % 5], { rx: 4, cls: 'pop', d: 0.2 + k * 0.1 });
  body += `<circle cx="46" cy="196" r="6" fill="${th.sq[3]}"/>${TX(60, 201, 15, th.text, p.lang)}`;
  let x = 60 + p.lang.length * 9 + 24;
  p.tags.slice(0, 3).forEach(tag => { const w = tag.length * 8.4 + 22; if (x + w < W - 30) { body += `<rect x="${f1(x)}" y="180" width="${f1(w)}" height="30" rx="15" fill="none" stroke="${th.border}" stroke-width="1.5"/>${TX(x + w / 2, 200, 13, th.sub, tag, { anchor: 'middle' })}`; x += w + 10; } });
  return card({ id: `project-${i + 1}`, w: W, h: H, t, body, T: 12, alt: `${p.name}: ${p.desc}` });
}

async function links(t, l, i) {
  const th = THEMES[t];
  const W = 300, H = 96;
  const body = `<g class="flip" style="${dl(0.2 + i * 0.25)}">${icon(l, 30, 28, 40, th, t)}${TX(88, 47, 20, th.text, l.label, { w: 700 })}${TX(88, 71, 13, th.sub, fit(l.sub, 24))}</g>`;
  return card({ id: `link-${i + 1}`, w: W, h: H, t, body, T: 12, alt: `${l.label}: ${l.sub}` });
}

async function footer(t) {
  const th = THEMES[t];
  const W = 1280, H = 190;
  let body = TX(40, 62, 24, th.text, '$ git push origin main', { w: 700 });
  const n = 40, pitch = 29;
  for (let i = 0; i < n; i++) body += R(40 + i * pitch, 92, 24, th.sq[1 + Math.min(3, Math.floor(i / 10))], { rx: 4, cls: 'pop', d: 0.3 + i * 0.06 });
  body += TX(40, 160, 22, th.sq[3], 'Everything up-to-date', { w: 700, cls: 'fade', d: 3 }) + TX(1240, 160, 18, th.sub, '100%', { anchor: 'end', cls: 'fade', d: 3 });
  return card({ id: 'footer', w: W, h: H, t, body, T: 12, alt: 'git push origin main: Everything up-to-date' });
}

// ---------- build ----------
const out = {};
for (const t of ['light', 'dark']) {
  out[t] = {
    header: await header(t), about: await about(t), stack: await stack(t), stats: await stats(t), languages: await languages(t),
    streak: await streak(t), projects: await projectsHeading(t), footer: await footer(t),
    ...Object.fromEntries(await Promise.all(config.projects.map(async (p, i) => [`project-${i + 1}`, await project(t, p, i)]))),
    ...Object.fromEntries(await Promise.all(config.links.map(async (l, i) => [`link-${i + 1}`, await links(t, l, i)])))
  };
}

// ---------- README + preview ----------
const alts = {}; // reuse alt from svg
const altOf = id => (out.light[id].match(/aria-label="([^"]*)"/) || [, id])[1];
function pic(id, width, mode) {
  const alt = altOf(id);
  if (mode === 'readme') return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><img alt="${alt}" src="profile/cards/${id}-light.svg" width="${width}"></picture>`;
  return `<img alt="${alt}" src="data:image/svg+xml;base64,${Buffer.from(out[mode][id]).toString('base64')}" width="${width}">`;
}
function markup(mode) {
  const a = (url, inner) => `<a href="${url}">${inner}</a>`;
  const P = config.projects, L = config.links;
  const lines = [`<div align="center">`, '', pic('header', '100%', mode), pic('about', '100%', mode), pic('stack', '100%', mode),
    `<p align="center">${pic('stats', '49%', mode)} ${pic('languages', '49%', mode)}</p>`, pic('streak', '100%', mode), pic('projects', '100%', mode),
    `<p align="center">${P.map((p, i) => a(p.url, pic(`project-${i + 1}`, '49%', mode))).join(' ')}</p>`,
    `<p align="center">${L.map((l, i) => a(l.url, pic(`link-${i + 1}`, '23%', mode))).join(' ')}</p>`, pic('footer', '100%', mode), '', '</div>', ''];
  return lines.join('\n');
}
fs.writeFileSync(path.join(root, 'README.md'), markup('readme'));
console.log(`Rendered ${Object.keys(out.light).length * 2} cards${sample ? ' (sample data)' : ' (real data)'} and README.md`);

if (process.env.PREVIEW) {
  const pv = (m, bg, fg) => `<section style="background:${bg};color:${fg}"><h2>${m} mode</h2><div class="readme">${markup(m).replace(/<a href="[^"]*">/g, '<a>')}</div></section>`;
  fs.mkdirSync(path.join(here, 'preview'), { recursive: true });
  fs.writeFileSync(path.join(here, 'preview/index.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile preview</title><style>body{margin:0;font-family:system-ui,sans-serif}section{padding:24px 12px}h2{max-width:888px;margin:0 auto 16px;font-size:15px;opacity:.7}.readme{max-width:888px;margin:0 auto;border:1px solid #8884;border-radius:8px;padding:16px}.readme img{vertical-align:top;max-width:100%}.readme p{margin:0}.readme>div>img,.readme>div>p{display:block}</style>${pv('dark', '#0d1117', '#e6edf3')}${pv('light', '#f6f8fa', '#1f2328')}`);
  console.log('Preview written to profile/preview/index.html');
}
