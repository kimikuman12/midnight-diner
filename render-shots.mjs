// MIDNIGHT DINER screenshot renderer — Node standard library only.
// Paints the three poster screenshots with the same scene language as the
// game (twin panels, big passenger face, ringed finds, caption banner),
// rasterised at 2x and box-downsampled for anti-aliasing, PNG via zlib.
// Run: node render-shots.mjs   (writes screenshots/*.png + /tmp thumbnails)
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const W = 1280, H = 720, SS = 2;
let buf = new Uint8ClampedArray(W * SS * H * SS * 3);

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function px(x, y, c) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W * SS || y >= H * SS) return;
  const i = (y * W * SS + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function blendPx(x, y, c, a) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W * SS || y >= H * SS) return;
  const i = (y * W * SS + x) * 3;
  buf[i] += (c[0] - buf[i]) * a; buf[i + 1] += (c[1] - buf[i + 1]) * a; buf[i + 2] += (c[2] - buf[i + 2]) * a;
}
/* primitives in final-frame coordinates */
function rect(x, y, w, h, col) {
  const c = hex(col);
  for (let j = Math.round(y * SS); j < Math.round((y + h) * SS); j++)
    for (let i = Math.round(x * SS); i < Math.round((x + w) * SS); i++) px(i, j, c);
}
function circ(x, y, r, col) { ell(x, y, r, r, col); }
function ell(x, y, rx, ry, col) {
  const c = hex(col);
  for (let j = Math.floor((y - ry) * SS); j <= Math.ceil((y + ry) * SS); j++)
    for (let i = Math.floor((x - rx) * SS); i <= Math.ceil((x + rx) * SS); i++) {
      const dx = (i / SS - x) / rx, dy = (j / SS - y) / ry;
      if (dx * dx + dy * dy <= 1) px(i, j, c);
    }
}
function tri(x1, y1, x2, y2, x3, y3, col) {
  const c = hex(col);
  const minx = Math.floor(Math.min(x1, x2, x3) * SS), maxx = Math.ceil(Math.max(x1, x2, x3) * SS);
  const miny = Math.floor(Math.min(y1, y2, y3) * SS), maxy = Math.ceil(Math.max(y1, y2, y3) * SS);
  const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  for (let j = miny; j <= maxy; j++) for (let i = minx; i <= maxx; i++) {
    const X = i / SS, Y = j / SS;
    const a = ((y2 - y3) * (X - x3) + (x3 - x2) * (Y - y3)) / d;
    const b = ((y3 - y1) * (X - x3) + (x1 - x3) * (Y - y3)) / d;
    if (a >= 0 && b >= 0 && a + b <= 1) px(i, j, c);
  }
}
function line(x1, y1, x2, y2, w, col) {
  const c = hex(col), r = w / 2;
  const minx = Math.floor((Math.min(x1, x2) - r) * SS), maxx = Math.ceil((Math.max(x1, x2) + r) * SS);
  const miny = Math.floor((Math.min(y1, y2) - r) * SS), maxy = Math.ceil((Math.max(y1, y2) + r) * SS);
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
  for (let j = miny; j <= maxy; j++) for (let i = minx; i <= maxx; i++) {
    const X = i / SS, Y = j / SS;
    let t = ((X - x1) * dx + (Y - y1) * dy) / len2; t = Math.max(0, Math.min(1, t));
    if (Math.hypot(X - (x1 + t * dx), Y - (y1 + t * dy)) <= r) px(i, j, c);
  }
}
function ring(x, y, r, w, col) {
  const c = hex(col);
  for (let j = Math.floor((y - r - w) * SS); j <= Math.ceil((y + r + w) * SS); j++)
    for (let i = Math.floor((x - r - w) * SS); i <= Math.ceil((x + r + w) * SS); i++)
      if (Math.abs(Math.hypot(i / SS - x, j / SS - y) - r) <= w / 2) px(i, j, c);
}
function rrect(x, y, w, h, r, col) {
  rect(x + r, y, w - 2 * r, h, col); rect(x, y + r, w, h - 2 * r, col);
  circ(x + r, y + r, r, col); circ(x + w - r, y + r, r, col);
  circ(x + r, y + h - r, r, col); circ(x + w - r, y + h - r, r, col);
}
function glow(x, y, r, col, a) {
  const c = hex(col);
  for (let j = Math.floor((y - r) * SS); j <= Math.ceil((y + r) * SS); j++)
    for (let i = Math.floor((x - r) * SS); i <= Math.ceil((x + r) * SS); i++) {
      const d = Math.hypot(i / SS - x, j / SS - y) / r;
      if (d < 1) blendPx(i, j, c, a * (1 - d));
    }
}

/* 5x7 bitmap font, authored for this entry. Rows top-to-bottom. */
const FONT = {
  A:'01110 10001 10001 11111 10001 10001 10001', B:'11110 10001 10001 11110 10001 10001 11110',
  C:'01110 10001 10000 10000 10000 10001 01110', D:'11100 10010 10001 10001 10001 10010 11100',
  E:'11111 10000 10000 11110 10000 10000 11111', F:'11111 10000 10000 11110 10000 10000 10000',
  G:'01110 10001 10000 10111 10001 10001 01111', H:'10001 10001 10001 11111 10001 10001 10001',
  I:'01110 00100 00100 00100 00100 00100 01110', J:'00111 00010 00010 00010 00010 10010 01100',
  K:'10001 10010 10100 11000 10100 10010 10001', L:'10000 10000 10000 10000 10000 10000 11111',
  M:'10001 11011 10101 10101 10001 10001 10001', N:'10001 11001 10101 10011 10001 10001 10001',
  O:'01110 10001 10001 10001 10001 10001 01110', P:'11110 10001 10001 11110 10000 10000 10000',
  Q:'01110 10001 10001 10001 10101 10010 01101', R:'11110 10001 10001 11110 10100 10010 10001',
  S:'01111 10000 10000 01110 00001 00001 11110', T:'11111 00100 00100 00100 00100 00100 00100',
  U:'10001 10001 10001 10001 10001 10001 01110', V:'10001 10001 10001 10001 10001 01010 00100',
  W:'10001 10001 10001 10101 10101 10101 01010', X:'10001 01010 00100 00100 00100 01010 10001',
  Y:'10001 10001 01010 00100 00100 00100 00100', Z:'11111 00001 00010 00100 01000 10000 11111',
  '0':'01110 10001 10011 10101 11001 10001 01110', '1':'00100 01100 00100 00100 00100 00100 01110',
  '2':'01110 10001 00001 00010 00100 01000 11111', '3':'11111 00010 00100 00010 00001 10001 01110',
  '4':'00010 00110 01010 10010 11111 00010 00010', '5':'11111 10000 11110 00001 00001 10001 01110',
  '6':'00110 01000 10000 11110 10001 10001 01110', '7':'11111 00001 00010 00100 01000 01000 01000',
  '8':'01110 10001 10001 01110 10001 10001 01110', '9':'01110 10001 10001 01111 00001 00010 01100',
  ' ':'00000 00000 00000 00000 00000 00000 00000', '!':'00100 00100 00100 00100 00100 00000 00100',
  '/':'00001 00001 00010 00100 01000 10000 10000', '-':'00000 00000 00000 01110 00000 00000 00000',
  "'":'00100 00100 01000 00000 00000 00000 00000', '.':'00000 00000 00000 00000 00000 00000 00100',
  ':':'00000 00100 00000 00000 00000 00100 00000', '?':'01110 10001 00001 00110 00100 00000 00100',
};
const textW = (t, s) => t.length * 6 * s - s;
function text(t, x, y, s, col) {
  [...t.toUpperCase()].forEach((ch, n) => {
    const glyph = (FONT[ch] || FONT['?']).split(' ');
    glyph.forEach((row, j) => [...row].forEach((bit, i) => {
      if (bit === '1') rect(x + (n * 6 + i) * s, y + j * s, s * 1.18, s * 1.18, col);
    }));
  });
}
function textC(t, cx, y, s, col) { text(t, cx - textW(t, s) / 2, y, s, col); }

/* ---------- scene painting (panel-local coords, 604x500) ---------- */
function dish(kind, x, y, col) {
  if (kind === 'teapot') {
    ell(x, y + 8, 50, 38, col); tri(x + 42, -2 + y, x + 76, y - 22, x + 50, y + 20, col);
    tri(x - 44, y - 6, x - 70, y - 30, x - 38, y + 14, col);
    circ(x, y - 34, 10, '#f2a541'); ell(x - 10, y, 16, 10, '#ffffff');
    ring(x + 58, y + 4, 18, 9, col);
  } else if (kind === 'cake') {
    rect(x - 48, y - 4, 96, 46, '#f7c8d8'); rect(x - 48, y - 18, 96, 16, '#fff3f6');
    [-30, 0, 30].forEach(dx => { circ(x + dx, y - 30, 12, '#c0392b'); rect(x + dx - 2, y - 52, 4, 14, '#2e7d5b'); });
    rect(x - 4, y + 42, 8, 18, '#8a6a4a'); ell(x, y + 62, 42, 8, '#8a6a4a');
  } else if (kind === 'fruit') {
    tri(x - 56, y - 6, x + 56, y - 6, x, y + 40, '#14667a');
    circ(x - 28, y - 24, 20, '#f28c28'); circ(x + 4, y - 34, 21, '#e4572e');
    circ(x + 32, y - 22, 19, '#7ac74f'); circ(x - 2, y - 14, 17, '#ffc857');
    rect(x - 4, y + 38, 8, 18, '#8a6a4a'); ell(x, y + 58, 40, 8, '#8a6a4a');
  } else if (kind === 'bottle') {
    rect(x - 19, y - 52, 38, 96, col); rect(x - 8, y - 74, 16, 24, col);
    rect(x - 19, y - 20, 38, 30, '#fff3d6'); circ(x, y - 5, 9, '#e4572e');
  } else if (kind === 'pie') {
    ell(x, y + 24, 62, 16, '#c9ccd6'); ell(x, y + 4, 52, 27, col);
    [-28, 0, 28].forEach(dx => circ(x + dx, y - 8, 8, '#7a2e4a'));
  } else { /* fish plate */
    ell(x, y + 18, 64, 17, '#eef6f8'); ell(x - 4, y, 46, 20, col);
    tri(x + 34, y, x + 66, y - 20, x + 66, y + 18, col); circ(x - 30, y - 6, 6, '#12303a');
  }
}

function passenger(x, y, fur, scarf, species, scale = 1) {
  const s = scale, X = dx => x + dx * s, Y = dy => y + dy * s;
  ell(x, Y(140), 68 * s, 84 * s, fur);
  ell(x, Y(164), 42 * s, 56 * s, '#fdf3dd');
  line(X(-92), Y(196), X(-118), Y(120), 26 * s, fur);           // tail
  if (species === 'owl') {
    tri(X(-52), Y(-52), X(-30), Y(-92), X(-8), Y(-58), fur);
    tri(X(52), Y(-52), X(30), Y(-92), X(8), Y(-58), fur);
  } else {
    tri(X(-62), Y(-36), X(-48), Y(-104), X(-12), Y(-56), fur);
    tri(X(62), Y(-36), X(48), Y(-104), X(12), Y(-56), fur);
    tri(X(-52), Y(-48), X(-45), Y(-84), X(-26), Y(-56), '#f2a7b8');
    tri(X(52), Y(-48), X(45), Y(-84), X(26), Y(-56), '#f2a7b8');
  }
  circ(x, y, 72 * s, fur);
  if (species === 'owl') { circ(X(-28), Y(-8), 27 * s, '#fdf3dd'); circ(X(28), Y(-8), 27 * s, '#fdf3dd'); }
  ell(x, Y(28), 37 * s, 26 * s, '#fdf3dd');
  /* happy closed eyes */
  [-30, 30].forEach(dx => {
    for (let a = Math.PI * 1.1; a < Math.PI * 1.9; a += 0.08)
      circ(X(dx) + Math.cos(a) * 14 * s, Y(-4) + Math.sin(a) * 14 * s, 3.4 * s, '#2b1c10');
  });
  if (species === 'owl') tri(X(-10), Y(8), X(10), Y(8), x, Y(26), '#f2a541');
  else tri(X(-10), Y(14), X(10), Y(14), x, Y(28), '#c0392b');
  [-12, 12].forEach(dx => {
    for (let a = Math.PI * 0.15; a < Math.PI * 0.85; a += 0.08)
      circ(X(dx) + Math.cos(a) * 12 * s, Y(28) + Math.sin(a) * 12 * s, 3 * s, '#2b1c10');
  });
  [-1, 1].forEach(sd => [-6, 5].forEach(dy =>
    line(X(sd * 32), Y(22 + dy), X(sd * 84), Y(15 + dy * 2), 3.4 * s, '#ffffff')));
  [-26, 0, 26].forEach(dx => line(X(dx), Y(-68), X(dx), Y(-46), 8 * s, '#a85a28'));
  rrect(X(-60), Y(56), 120 * s, 36 * s, 17 * s, scarf);
  rrect(X(20), Y(86), 32 * s, 62 * s, 11 * s, scarf);
  ell(X(-36), Y(218), 28 * s, 14 * s, fur); ell(X(36), Y(218), 28 * s, 14 * s, fur);
}

function panel(ox, oy, o) {
  const P = (x, y) => [ox + x, oy + y];
  rrect(ox, oy, 604, 500, 20, o.wall);
  rect(ox + 4, oy + 372, 596, 76, o.trim);
  rect(ox + 4, oy + 448, 596, 48, o.floor);
  /* window */
  rrect(ox + 56, oy + 42, 200, 272, 14, '#0d2b45');
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 30; i++) circ(ox + 70 + rnd() * 172, oy + 56 + rnd() * 238, 2.6, '#ffe9bd');
  if (o.star) { line(ox + 240, oy + 62, ox + 186, oy + 102, 7, '#ffc857'); circ(ox + 182, oy + 105, 8, '#fff3d6'); }
  circ(ox + 168, oy + 118, 36, '#f7e3a1');
  if (o.crescent) circ(ox + 188, oy + 105, 32, '#0d2b45');
  tri(ox + 68, oy + 314, ox + 150, oy + 226, ox + 198, oy + 314, '#14424a');
  tri(ox + 150, oy + 314, ox + 218, oy + 244, ox + 256, oy + 314, '#0e343c');
  tri(ox + 56, oy + 42, ox + 106, oy + 42, ox + 84, oy + 304, o.curtain);
  tri(ox + 256, oy + 42, ox + 206, oy + 42, ox + 228, oy + 304, o.curtain);
  rect(ox + 56, oy + 42, 200, 13, '#5a3a22');
  /* lamp */
  rect(ox + 329, oy, 7, 42, '#5a3a22');
  tri(ox + 286, oy + 98, ox + 378, oy + 98, ox + 350, oy + 42, o.lamp);
  tri(ox + 286, oy + 98, ox + 314, oy + 42, ox + 350, oy + 42, o.lamp);
  circ(ox + 332, oy + 108, 18, o.bulb);
  /* clock */
  circ(ox + 502, oy + 100, 48, '#5a3a22'); circ(ox + 502, oy + 100, 40, '#fdf6e3');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
    circ(ox + 502 + Math.sin(a) * 31, oy + 100 - Math.cos(a) * 31, 3.4, '#5a3a22'); }
  line(ox + 502, oy + 100, ox + 502 + Math.sin(o.hour) * 21, oy + 100 - Math.cos(o.hour) * 21, 8, '#2b1c10');
  line(ox + 502, oy + 100, ox + 502 + Math.sin(o.min) * 31, oy + 100 - Math.cos(o.min) * 31, 6, '#2b1c10');
  circ(ox + 502, oy + 100, 7, '#c0392b');
  /* picture */
  rect(ox + 282, oy + 178, 100, 86, '#5a3a22'); rect(ox + 291, oy + 187, 82, 68, '#bfe3ea');
  if (o.picture === 'sea') {
    circ(ox + 332, oy + 210, 16, '#ffc857'); rect(ox + 291, oy + 230, 82, 25, '#1593a2');
    tri(ox + 308, oy + 230, ox + 332, oy + 208, ox + 356, oy + 230, '#fdf6e3');
  } else {
    tri(ox + 291, oy + 255, ox + 324, oy + 202, ox + 350, oy + 255, '#2e7d5b');
    tri(ox + 326, oy + 255, ox + 354, oy + 216, ox + 373, oy + 255, '#1f5c40');
  }
  /* plant / telescope */
  if (o.prop === 'telescope') {
    line(ox + 30, oy + 420, ox + 96, oy + 330, 26, '#d4af37');
    line(ox + 84, oy + 344, ox + 112, oy + 308, 17, '#8a6a2a');
    line(ox + 52, oy + 396, ox + 30, oy + 462, 9, '#5a3a22');
    line(ox + 52, oy + 396, ox + 84, oy + 462, 9, '#5a3a22');
  } else {
    tri(ox + 22, oy + 456, ox + 86, oy + 456, ox + 74, oy + 400, '#c1553b');
    tri(ox + 22, oy + 456, ox + 34, oy + 400, ox + 74, oy + 400, '#a8462f');
    [[36, 368], [60, 346], [80, 372], [48, 386], [72, 394]].forEach(p =>
      ell(ox + p[0], oy + p[1], 21, 27, o.leaf));
    if (o.bloom) [[44, 354], [70, 364]].forEach(p => {
      circ(ox + p[0], oy + p[1], 11, '#e88ca0'); circ(ox + p[0], oy + p[1], 5, '#ffc857'); });
  }
  /* table */
  ell(ox + 268, oy + 394, 198, 43, '#fdf6e3');
  rect(ox + 90, oy + 394, 356, 68, '#f3e6c8');
  if (o.cloth === 'dots') for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++)
    circ(ox + 124 + i * 48, oy + 412 + j * 30, 6.5, o.accent);
  else { rect(ox + 90, oy + 406, 356, 11, o.accent); rect(ox + 90, oy + 434, 356, 11, o.accent); }
  dish(o.dishA[0], ox + 140, oy + 350, o.dishA[1]);
  if (o.dishB) dish(o.dishB[0], ox + 292, oy + 340, o.dishB[1]);
  /* cup */
  rrect(ox + 386, oy + 356, 50, 42, 9, o.cup);
  ring(ox + 444, oy + 377, 16, 9, o.cup);
  ell(ox + 411, oy + 356, 25, 8, '#5a3a22');
  /* bag */
  rrect(ox + 176, oy + 432, 126, 58, 15, '#1593a2');
  rect(ox + 226, oy + 432, 27, 58, o.bagStripe);
  for (let a = Math.PI; a < Math.PI * 2; a += 0.1)
    circ(ox + 239 + Math.cos(a) * 27, oy + 434 + Math.sin(a) * 27, 5, '#5a3a22');
  /* hero passenger */
  passenger(ox + 502, oy + 266, o.fur, o.scarf, o.species);
  /* frame */
  ring(ox + 302, oy + 250, 0, 0, '#000000'); // no-op keep order clear
  rect(ox, oy, 604, 7, '#f2a541'); rect(ox, oy + 493, 604, 7, '#f2a541');
  rect(ox, oy, 7, 500, '#f2a541'); rect(ox + 597, oy, 7, 500, '#f2a541');
  return P;
}

function foundRing(x, y, r) {
  ring(x, y, r, 12, '#e63946');
  circ(x + r * 0.74, y - r * 0.74, 19, '#2e9e6b');
  line(x + r * 0.74 - 9, y - r * 0.74, x + r * 0.74 - 2, y - r * 0.74 + 8, 7, '#ffffff');
  line(x + r * 0.74 - 2, y - r * 0.74 + 8, x + r * 0.74 + 11, y - r * 0.74 - 9, 7, '#ffffff');
}
function header(counter) {
  rect(0, 0, W, H, '#06222b');
  text('MIDNIGHT DINER', 26, 20, 7.4, '#ffc857');
  const w = textW(counter, 8.6) + 56;
  rrect(W - 26 - w, 12, w, 66, 33, '#ffc857');
  textC(counter, W - 26 - w / 2, 24, 8.6, '#17301f');
}
function caption(t, s) {
  rect(0, 606, W, 114, '#ffc857');
  textC(t, W / 2, 606 + (114 - 7 * s) / 2, s, '#17301f');
}
function arrow(x1, y1, x2, y2) {
  line(x1, y1, x2, y2, 22, '#ffc857');
  const a = Math.atan2(y2 - y1, x2 - x1);
  tri(x2 + Math.cos(a) * 34, y2 + Math.sin(a) * 34,
      x2 + Math.cos(a + 2.5) * 38, y2 + Math.sin(a + 2.5) * 38,
      x2 + Math.cos(a - 2.5) * 38, y2 + Math.sin(a - 2.5) * 38, '#ffc857');
  ring(x1, y1, 24, 10, '#ffffff'); circ(x1, y1, 15, '#e4572e');
}

/* ---------- shot 1: dining car, core loop ---------- */
function shot1() {
  header('4 OF 9');
  const base = { wall:'#f6e3bb', trim:'#0e6b6e', floor:'#7a4a21', accent:'#e4572e', curtain:'#e4572e',
    picture:'hills', leaf:'#2e9e6b', cloth:'dots', cup:'#1593a2', bagStripe:'#ffc857',
    fur:'#e8893a', species:'cat', hour:0.2, min:0 };
  panel(20, 92, { ...base, lamp:'#e4572e', bulb:'#ffc857', dishA:['teapot', '#1593a2'],
    dishB:['cake', '#f7c8d8'], scarf:'#c0392b' });
  panel(656, 92, { ...base, lamp:'#1593a2', bulb:'#c9d6df', crescent:true, picture:'sea',
    dishA:['teapot', '#e4572e'], dishB:['fruit', '#14667a'], scarf:'#2456c8', hour:2.6, min:3.4 });
  [[332, 80], [140, 350], [292, 338], [502, 340]].forEach(p => {
    foundRing(20 + p[0], 92 + p[1], 64); foundRing(656 + p[0], 92 + p[1], 64);
  });
  arrow(640, 330, 782, 238);           // mid-found: pointing at the swapped moon
  caption('FIND 9 BEFORE DAWN!', 9.4);
}

/* ---------- shot 2: observatory, hint firefly ---------- */
function shot2() {
  header('2 OF 11');
  const base = { wall:'#d9dcf2', trim:'#3b3f7a', floor:'#4a3a63', accent:'#8e6cc8', curtain:'#3b3f7a',
    picture:'sea', prop:'telescope', cloth:'stripes', cup:'#8e6cc8', bagStripe:'#e4572e',
    fur:'#8a6a4a', species:'owl', hour:5.2, min:1.2, star:false };
  panel(20, 92, { ...base, lamp:'#8e6cc8', bulb:'#ffc857', dishA:['bottle', '#2e7d5b'],
    dishB:['pie', '#e8a13a'], scarf:'#f2a541' });
  panel(656, 92, { ...base, lamp:'#f2a541', bulb:'#c9d6df', crescent:true, star:true,
    picture:'hills', dishA:['bottle', '#c0392b'], dishB:['fish', '#1593a2'], scarf:'#2e9e6b',
    hour:0.9, min:4.4, cloth:'dots' });
  [[332, 80], [502, 340]].forEach(p => {
    foundRing(20 + p[0], 92 + p[1], 64); foundRing(656 + p[0], 92 + p[1], 64);
  });
  /* firefly hint circling the swapped moon on the right panel */
  glow(656 + 168, 92 + 118, 120, '#ffe66d', 0.55);
  for (let a = 0; a < Math.PI * 2; a += 0.16)
    if ((a * 10 | 0) % 2 === 0)
      circ(656 + 168 + Math.cos(a) * 74, 92 + 118 + Math.sin(a) * 74, 6, '#ffc857');
  circ(656 + 168, 92 + 20, 13, '#ffe66d'); circ(656 + 168, 92 + 20, 22, '#fff3b0');
  ell(656 + 150, 92 + 8, 16, 8, '#ffffff'); ell(656 + 186, 92 + 8, 16, 8, '#ffffff');
  caption('THE DARK SWAPPED IT!', 9.2);
}

/* ---------- shot 3: rank ladder, gold whistle ---------- */
function shot3() {
  rect(0, 0, W, H, '#06222b');
  /* casebook wallpaper: varied framed mini-scenes behind the hero */
  const walls = ['#f6e3bb', '#d9dcf2', '#dff0d2', '#f7dfe0', '#d2ecf5', '#fbe8c8'];
  const accents = ['#e4572e', '#8e6cc8', '#2e9e6b', '#e88ca0', '#f28c28', '#c0392b'];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) {
    const x = 24 + col * 156, y = 24 + row * 142;
    rrect(x, y, 138, 122, 10, walls[(row * 8 + col) % 6]);
    rect(x, y, 138, 8, '#b97e2e'); rect(x, y + 114, 138, 8, '#b97e2e');
    const k = row * 8 + col;
    if (k % 3 === 0) { circ(x + 96, y + 38, 17, '#e8d194'); tri(x + 12, y + 104, x + 58, y + 52, x + 96, y + 104, accents[k % 6]); }
    else if (k % 3 === 1) { circ(x + 69, y + 52, 30, accents[k % 6]); circ(x + 58, y + 46, 6, '#12303a'); circ(x + 80, y + 46, 6, '#12303a');
      tri(x + 62, y + 60, x + 76, y + 60, x + 69, y + 70, '#c0392b'); }
    else { ell(x + 69, y + 74, 44, 20, accents[k % 6]); circ(x + 69, y + 40, 18, '#e8b84e'); }
  }
  /* big conductor foreground */
  glow(430, 330, 330, '#ffc857', 0.35);
  passenger(430, 252, '#e8893a', '#c0392b', 'cat', 1.45);
  ell(430, 168, 92, 20, '#123c4a'); rrect(372, 92, 116, 82, 14, '#123c4a');
  rect(372, 146, 116, 22, '#ffc857'); circ(430, 126, 18, '#ffc857');
  circ(430, 126, 9, '#17301f');
  /* gold whistle on a cord, held high */
  line(520, 330, 612, 262, 7, '#c0392b');
  ell(640, 252, 42, 30, '#f2c14e'); rect(668, 232, 44, 20, '#f2c14e');
  circ(628, 246, 13, '#b97e2e'); circ(640, 252, 30, '#ffe9a1');
  ell(640, 252, 42, 30, '#f2c14e'); circ(626, 244, 12, '#8a5f1a');
  /* rank ladder ascending right */
  for (let i = 0; i < 12; i++) {
    const x = 770 + (i % 2) * 8, y = 556 - i * 42;
    rrect(x, y, 300 - i * 9, 34, 9, i === 11 ? '#ffc857' : (i % 2 ? '#14667a' : '#0e6b6e'));
    circ(x + 24, y + 17, 11, i === 11 ? '#17301f' : '#ffc857');
    text(String(i + 1), x + 46, y + 7, 3.4, i === 11 ? '#17301f' : '#ffe9bd');
    if (i >= 8) [0, 1, 2].forEach(k =>
      circ(x + 130 + k * 34, y + 17, 9, i === 11 ? '#17301f' : '#ffc857'));
  }
  rect(0, 0, W, 88, '#06222b');
  const w = textW('RANK 12', 8.6) + 56;
  rrect(W - 26 - w, 12, w, 66, 33, '#ffc857');
  textC('RANK 12', W - 26 - w / 2, 24, 8.6, '#17301f');
  text('MIDNIGHT DINER', 26, 20, 7.4, '#ffc857');
  caption('EARN THE GOLD WHISTLE!', 8.6);
}

/* ---------- PNG encode + downsample ---------- */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0;
});
function crc32(b) { let c = 0xffffffff; for (const v of b) c = CRC_TABLE[(c ^ v) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function downsample(factor) {
  const w = W / factor, h = H / factor, out = Buffer.alloc(w * h * 3), src = W * SS;
  const step = SS * factor;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) {
      const p = ((y * step + j) * src + x * step + i) * 3;
      r += buf[p]; g += buf[p + 1]; b += buf[p + 2];
    }
    const o = (y * w + x) * 3, n = step * step;
    out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n;
  }
  return { w, h, rgb: out };
}

mkdirSync(join(here, 'screenshots'), { recursive: true });
mkdirSync('/tmp/md-thumbs', { recursive: true });
for (const [name, fn] of [['1-play.png', shot1], ['2-cars.png', shot2], ['3-ranks.png', shot3]]) {
  buf = new Uint8ClampedArray(W * SS * H * SS * 3);
  fn();
  const full = downsample(1);
  const png = encodePNG(full.w, full.h, full.rgb);
  writeFileSync(join(here, 'screenshots', name), png);
  const thumb = downsample(8);
  writeFileSync(join('/tmp/md-thumbs', name), encodePNG(thumb.w, thumb.h, thumb.rgb));
  console.log(name, full.w + 'x' + full.h, png.length, 'bytes');
}
