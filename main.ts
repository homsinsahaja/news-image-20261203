// THE WORLD IN ONE IMAGE — Thursday 3 December 2026.
// A newspaper front page drawn entirely in code: a tiny RGB canvas, a
// hand-authored 5x7 bitmap font, and a hand-written PNG encoder (Node zlib).
// Node 22, standard library only, no network, fully deterministic: two runs
// write byte-identical output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- palette
const PAPER: RGB = [247, 242, 231];
const CARD: RGB = [255, 253, 246];
const INK: RGB = [17, 17, 17];
const RED: RGB = [163, 18, 18];
const BLUE: RGB = [26, 58, 107];
const GOLD: RGB = [176, 141, 60];
const GREY: RGB = [96, 92, 82];
const SAND: RGB = [232, 226, 211];
const DARK: RGB = [24, 24, 24];
const WHITE: RGB = [250, 250, 248];

type RGB = [number, number, number];

// ------------------------------------------------------- hand-made 5x7 font
// Each glyph is 7 rows of 5 bits ('1' = ink). Uppercase, digits and the
// punctuation this page needs. Text is uppercased before drawing.
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '*': ['00000', '10101', '01110', '10101', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
};

const CHAR_W = 6; // 5 glyph columns + 1 spacing column, in font units
const CHAR_H = 7;

function textWidth(text: string, scale: number): number {
  return text.length * CHAR_W * scale - scale; // no trailing spacing column
}

// ------------------------------------------------------------------- canvas
interface Box { x: number; y: number; w: number; h: number; label: string }

class Canvas {
  readonly w: number;
  readonly h: number;
  private readonly px: Uint8Array;
  readonly boxes: Box[] = [];

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2];
  }

  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }

  strokeRect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }

  hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
    this.fillRect(x0, y, x1 - x0, t, c);
  }

  vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
    this.fillRect(x, y0, t, y1 - y0, c);
  }

  // Bresenham line, for the starburst icon.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.fillRect(x, y, t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }

  fillCircle(cx: number, cy: number, r: number, c: RGB): void {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      this.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
    }
  }

  strokeCircle(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
      }
    }
  }

  // Draw one line of text at (x, y); returns its pixel width. Records the
  // bounding box so the page can be verified against its panel afterwards.
  text(x: number, y: number, raw: string, scale: number, c: RGB, label: string): number {
    const s = raw.toUpperCase();
    for (let i = 0; i < s.length; i++) {
      const g = FONT[s[i]!];
      if (g === undefined) throw new Error(`no glyph for ${JSON.stringify(s[i])} in ${JSON.stringify(raw)}`);
      const ox = x + i * CHAR_W * scale;
      for (let r = 0; r < CHAR_H; r++) {
        const row = g[r]!;
        for (let col = 0; col < 5; col++) {
          if (row[col] === '1') this.fillRect(ox + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    const w = textWidth(s, scale);
    this.boxes.push({ x, y, w, h: CHAR_H * scale, label });
    return w;
  }

  textCentred(cx: number, y: number, raw: string, scale: number, c: RGB, label: string): void {
    const w = textWidth(raw.toUpperCase(), scale);
    this.text(cx - Math.floor(w / 2), y, raw, scale, c, label);
  }

  // Greedy word wrap that never exceeds maxW pixels; throws if a single
  // word alone is too wide, so an overflow can never slip through silently.
  wrap(raw: string, scale: number, maxW: number): string[] {
    const words = raw.toUpperCase().split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      const trial = cur === '' ? word : `${cur} ${word}`;
      if (textWidth(trial, scale) <= maxW) {
        cur = trial;
      } else {
        if (cur !== '') lines.push(cur);
        if (textWidth(word, scale) > maxW) throw new Error(`word too wide: ${word}`);
        cur = word;
      }
    }
    if (cur !== '') lines.push(cur);
    return lines;
  }

  // Every recorded text box must sit inside its panel; throws otherwise.
  assertBoxesInside(panels: Box[]): void {
    for (const b of this.boxes) {
      const ok = panels.some((p) => b.x >= p.x && b.y >= p.y && b.x + b.w <= p.x + p.w && b.y + b.h <= p.y + p.h);
      if (!ok) throw new Error(`text overflows its panel: ${b.label} ${JSON.stringify(b)}`);
    }
  }

  // Raw scanlines with a zero filter byte per row, ready for zlib.
  scanlines(): Buffer {
    const out = Buffer.alloc((this.w * 3 + 1) * this.h);
    for (let y = 0; y < this.h; y++) {
      out[y * (this.w * 3 + 1)] = 0;
      // Uint8Array has no .copy (that is a Buffer method): use .set instead.
      out.set(this.px.subarray(y * this.w * 3, (y + 1) * this.w * 3), y * (this.w * 3 + 1) + 1);
    }
    return out;
  }
}

// ------------------------------------------------------------- PNG encoding
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePNG(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0);
  ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = deflateSync(cv.scanlines(), { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------ icons
// Small geometric motifs, one per story panel, drawn top-right of the panel.
// Kept to a 34x34 box in the kicker row (y+12..y+46) so they can never
// touch the headline lines below (which start at y+48).
function drawIcon(cv: Canvas, kind: string, x: number, y: number): void {
  if (kind === 'gate') {
    // Beijing gate: pillars, beam, roof.
    cv.fillRect(x + 4, y + 14, 5, 20, RED);
    cv.fillRect(x + 25, y + 14, 5, 20, RED);
    cv.fillRect(x, y + 10, 34, 4, RED);
    cv.fillRect(x + 5, y + 6, 24, 3, RED);
    cv.fillRect(x + 13, y + 18, 8, 16, GOLD);
  } else if (kind === 'parliament') {
    // Parliament house: roof, columns, base.
    cv.fillRect(x + 4, y + 6, 26, 4, BLUE);
    cv.fillRect(x + 2, y + 10, 30, 3, BLUE);
    for (const cx of [5, 12, 19, 26]) cv.fillRect(x + cx, y + 14, 3, 14, BLUE);
    cv.fillRect(x + 2, y + 28, 30, 3, BLUE);
  } else if (kind === 'blast') {
    // Air-strike burst: radiating lines from a centre.
    const cx = x + 17;
    const cy = y + 17;
    for (let a = 0; a < 12; a++) {
      const rad = (a * Math.PI) / 6;
      cv.line(cx, cy, Math.round(cx + 15 * Math.cos(rad)), Math.round(cy + 15 * Math.sin(rad)), RED, 2);
    }
    cv.fillCircle(cx, cy, 4, INK);
  } else if (kind === 'film') {
    // Film frame: dark strip with sprocket holes.
    cv.fillRect(x + 2, y + 6, 30, 22, INK);
    for (const hx of [5, 13, 21, 27]) {
      cv.fillRect(x + hx, y + 8, 3, 3, WHITE);
      cv.fillRect(x + hx, y + 23, 3, 3, WHITE);
    }
    cv.fillCircle(x + 17, y + 17, 4, GOLD);
  } else if (kind === 'chip') {
    // Microchip: square, pins, inner die.
    cv.strokeRect(x + 7, y + 7, 20, 20, BLUE, 2);
    for (const p of [11, 17, 23]) {
      cv.fillRect(x + p, y + 2, 3, 5, BLUE);
      cv.fillRect(x + p, y + 27, 3, 5, BLUE);
      cv.fillRect(x + 2, y + p, 5, 3, BLUE);
      cv.fillRect(x + 27, y + p, 5, 3, BLUE);
    }
    cv.fillRect(x + 13, y + 13, 8, 8, RED);
  } else if (kind === 'scales') {
    // Scales of justice: post, beam, two pans.
    cv.fillRect(x + 15, y + 5, 3, 24, GOLD);
    cv.fillRect(x + 5, y + 6, 24, 3, GOLD);
    cv.fillRect(x + 12, y + 29, 10, 2, GOLD);
    cv.fillRect(x + 4, y + 12, 8, 2, INK);
    cv.fillRect(x + 22, y + 12, 8, 2, INK);
    cv.line(x + 5, y + 9, x + 8, y + 12, INK, 1);
    cv.line(x + 11, y + 9, x + 8, y + 12, INK, 1);
    cv.line(x + 23, y + 9, x + 26, y + 12, INK, 1);
    cv.line(x + 29, y + 9, x + 26, y + 12, INK, 1);
  }
}

// ------------------------------------------------------------------- layout
const W = 1024;
const H = 1024;
const M = 28; // outer margin
const CW = W - 2 * M; // 968 content width

interface Panel {
  x: number; y: number; w: number; h: number;
  kicker: string; accent: RGB; icon: string;
  head: string[]; body: string[];
}

function drawPanel(cv: Canvas, p: Panel): void {
  cv.fillRect(p.x, p.y, p.w, p.h, CARD);
  cv.strokeRect(p.x, p.y, p.w, p.h, INK, 2);
  cv.fillRect(p.x, p.y, p.w, 8, p.accent);
  const ix = p.x + 16;
  let y = p.y + 22;
  cv.text(ix, y, p.kicker, 2, p.accent, `kicker ${p.kicker}`);
  drawIcon(cv, p.icon, p.x + p.w - 16 - 34, p.y + 12);
  y += 26;
  for (const line of p.head) {
    cv.text(ix, y, line, 3, INK, `headline ${line}`);
    y += 26;
  }
  y += 4;
  for (const line of p.body) {
    cv.text(ix, y, line, 2, INK, `body ${line}`);
    y += 18;
  }
}

function build(): Canvas {
  const cv = new Canvas(W, H, PAPER);
  const panels: Box[] = [
    { x: 0, y: 0, w: W, h: H, label: 'page' },
  ];

  // ---- masthead
  cv.hline(M, M + CW, 24, INK, 3);
  cv.textCentred(W / 2, 38, 'THE WORLD IN ONE IMAGE', 5, INK, 'masthead');
  cv.textCentred(W / 2, 84, 'THURSDAY 3 DECEMBER 2026', 3, RED, 'dateline');
  cv.hline(M, M + CW, 112, INK, 2);
  cv.hline(M, M + CW, 117, INK, 5);

  // ---- lead story: Buffett
  const lead: Box = { x: M, y: 126, w: CW, h: 300, label: 'lead' };
  panels.push(lead);
  cv.fillRect(lead.x, lead.y, lead.w, lead.h, CARD);
  cv.strokeRect(lead.x, lead.y, lead.w, lead.h, INK, 3);
  cv.fillRect(lead.x, lead.y, lead.w, 8, RED);
  cv.text(lead.x + 24, lead.y + 24, 'BERKSHIRE HATHAWAY - OBITUARY', 2, RED, 'lead kicker');
  cv.text(lead.x + 24, lead.y + 56, 'BUFFETT DIES', 6, INK, 'lead headline 1');
  cv.text(lead.x + 24, lead.y + 106, 'AT 96', 6, INK, 'lead headline 2');
  const deck = cv.wrap('Warren Buffett, the chairman of Berkshire Hathaway, has died at 96. Tributes pour in from around the world.', 2, 560);
  let dy = lead.y + 168;
  for (const line of deck) {
    cv.text(lead.x + 24, dy, line, 2, INK, `lead deck ${line}`);
    dy += 18;
  }
  // Portrait medallion: a dark disc with Buffett's initial.
  const mcx = lead.x + lead.w - 170;
  const mcy = lead.y + 150;
  cv.fillCircle(mcx, mcy, 92, INK);
  cv.strokeCircle(mcx, mcy, 92, GOLD, 4);
  cv.textCentred(mcx, mcy - 42, 'B', 12, GOLD, 'medallion B');
  cv.textCentred(mcx, lead.y + 252, 'WARREN BUFFETT, 1930-2026', 2, GREY, 'medallion caption');

  // ---- six story panels, 3 x 2
  const pw = 312;
  const ph = 210;
  const gap = 16;
  const rows: Panel[][] = [
    [
      { x: M, y: 448, w: pw, h: ph, kicker: 'CHINA', accent: RED, icon: 'gate',
        head: ['KIM IN BEIJING', 'AFTER 15 YEARS'],
        body: ['First state visit to', 'China in 15 years;', 'meets Xi Jinping.'] },
      { x: M + pw + gap, y: 448, w: pw, h: ph, kicker: 'INDIA', accent: BLUE, icon: 'parliament',
        head: ['INDIA EXPANDS', 'PARLIAMENT'],
        body: ['Lok Sabha passes bill;', 'House grows to 850', 'seats; 33% for women.'] },
      { x: M + 2 * (pw + gap), y: 448, w: pw, h: ph, kicker: 'UKRAINE', accent: RED, icon: 'blast',
        head: ['KYIV UNDER FIRE', '24 KILLED'],
        body: ['Massive air strikes', 'kill at least 24;', 'German embassy hit.'] },
    ],
    [
      { x: M, y: 674, w: pw, h: ph, kicker: 'CINEMA', accent: GOLD, icon: 'film',
        head: ['MICHAEL CAINE', 'DIES AT 93'],
        body: ['Two-time Oscar winner', 'dies at 93. Tributes', 'pour in worldwide.'] },
      { x: M + pw + gap, y: 674, w: pw, h: ph, kicker: 'TECH - USA', accent: BLUE, icon: 'chip',
        head: ['HUANG FACES', 'THE SENATE'],
        body: ['Nvidia chief testifies', 'to the US Senate on', 'chips sent to China.'] },
      { x: M + 2 * (pw + gap), y: 674, w: pw, h: ph, kicker: 'SYRIA - JUSTICE', accent: GOLD, icon: 'scales',
        head: ['SYRIA GENERAL', 'EXTRADITED'],
        body: ['Bassam Hassan sent to', 'France on war-crimes', 'charges; Ghouta sarin.'] },
    ],
  ];
  for (const row of rows) {
    for (const p of row) {
      panels.push({ x: p.x, y: p.y, w: p.w, h: p.h, label: `panel ${p.kicker}` });
      drawPanel(cv, p);
    }
  }

  // ---- ticker: the wire
  const tick: Box = { x: M, y: 900, w: CW, h: 100, label: 'ticker' };
  panels.push(tick);
  cv.fillRect(tick.x, tick.y, tick.w, tick.h, DARK);
  cv.fillRect(tick.x, tick.y, 132, 26, RED);
  cv.text(tick.x + 10, tick.y + 6, 'THE WIRE', 2, WHITE, 'ticker label');
  const wire = [
    "Epstein files bill heads to Trump's desk after Senate vote",
    'Trump seeks $1.5 trillion military budget * Yen past 160',
    'Boat disaster off Mauritania * Gukesh draws Game 7 in chess',
  ];
  let ty = tick.y + 34;
  for (const line of wire) {
    cv.text(tick.x + 14, ty, line, 2, WHITE, `ticker ${line}`);
    ty += 20;
  }

  // ---- verify: no text escapes its panel (the whole page is a panel too)
  cv.assertBoxesInside(panels);
  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG(build());
  if (png.length > 1048576) throw new Error(`entry.png is ${png.length} bytes, over the 1 MiB cap`);
  const out = join(outDir, 'entry.png');
  writeFileSync(out, png);
  console.log(`wrote ${out} (${png.length} bytes, 1024x1024)`);
}

main();
