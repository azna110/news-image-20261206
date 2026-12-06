// news-image-20261206: draws one 1024x1024 newspaper front page summing up the
// world news of Sunday 6 December 2026 and writes it to /output/entry.png.
// Pure TypeScript + Node standard library only (node:fs, node:path, node:zlib).
// All news is embedded below, researched on 6 December 2026 from BBC, Reuters,
// SCMP, Japan Today and WH News. The program runs with no network.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;
const WHITE: [number, number, number] = [255, 255, 255];
const INK: [number, number, number] = [18, 18, 18];
const GREY: [number, number, number] = [110, 110, 110];

// ---- canvas: row-major RGB bytes, white background ----
const px = new Uint8Array(W * H * 3).fill(255);
function setPixel(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}
function hline(x: number, y: number, w: number, t: number, c: [number, number, number] = INK): void {
  rect(x, y, w, t, c);
}
function circle(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    setPixel(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

// ---- 5x7 bitmap font (uppercase, digits, punctuation) ----
// Each glyph is 7 rows; each row is a 5-bit mask, bit 4 = leftmost column.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '-': [0, 0, 0, 0x1f, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
};

function charWidth(scale: number): number {
  return 5 * scale + scale; // 5 columns + 1 column spacing
}
function textWidth(text: string, scale: number): number {
  return text.length * charWidth(scale) - scale;
}
function drawChar(ch: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  const glyph = FONT[ch] ?? FONT['?']!;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      if ((glyph[row]! >> (4 - col)) & 1) {
        rect(x + col * scale, y + row * scale, scale, scale, c);
      }
    }
  }
}
function drawText(text: string, x: number, y: number, scale: number, c: [number, number, number] = INK): void {
  const clean = text.toUpperCase().replace(/[’‘]/g, "'").replace(/[—–]/g, '-');
  for (let i = 0; i < clean.length; i++) drawChar(clean[i]!, x + i * charWidth(scale), y, scale, c);
}
function drawTextCentered(text: string, y: number, scale: number, c: [number, number, number] = INK): void {
  drawText(text, Math.round((W - textWidth(text.toUpperCase(), scale)) / 2), y, scale, c);
}
function wrapText(text: string, maxWidth: number, scale: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (textWidth(trial, scale) <= maxWidth) {
      line = trial;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}
function drawParagraph(text: string, x: number, y: number, maxWidth: number, scale: number, lineGap = 4): number {
  const lines = wrapText(text, maxWidth, scale);
  const lineH = 7 * scale + lineGap;
  lines.forEach((ln, i) => drawText(ln, x, y + i * lineH, scale));
  return y + lines.length * lineH;
}

// ---- PNG encoder (8-bit RGB, filter 0, zlib deflate) ----
const CRC_TABLE = (() => {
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
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- the front page ----
const MX = 36; // margin
const CW = W - 2 * MX; // content width 952

// Masthead
drawTextCentered('THE WORLD TODAY', 26, 8);
hline(MX, 100, CW, 3);
drawTextCentered('SUNDAY, 6 DECEMBER 2026', 116, 3);
// small globe beside the dateline
circle(946, 128, 17, INK);
for (const yy of [118, 128, 138]) hline(931, yy, 30, 2, INK);
hline(MX, 152, CW, 3);

// Lead story
drawText('LEAD STORY  -  UNITED STATES', MX, 172, 2, GREY);
drawText('FORT HOOD SHOOTER', MX, 198, 4);
drawText('EXECUTED BY FIRING SQUAD', MX, 234, 4);
drawText('FIRST U.S. MILITARY EXECUTION SINCE 1961', MX, 276, 2);
const leadEnd = drawParagraph(
  "FORMER U.S. ARMY MAJ. NIDAL HASAN, 56, WAS EXECUTED BY FIRING SQUAD ON SATURDAY AT FORT HOOD, TEXAS, WHERE HE KILLED 13 PEOPLE IN 2009. HE WAS PRONOUNCED DEAD AT 1:17 P.M. CST. PRESIDENT TRUMP CALLED IT 'AN ACT OF JUSTICE'.",
  MX,
  306,
  CW,
  2,
);
hline(MX, leadEnd + 16, CW, 2);

// Four stories in a 2x2 grid
interface Story {
  kicker: string;
  headline: string;
  body: string;
}
const stories: Story[] = [
  {
    kicker: 'PAKISTAN',
    headline: 'EIGHT HOSTAGES KILLED IN PAKISTAN MINE ATTACK',
    body: "SEPARATIST GUNMEN ATTACKED BARRICK'S REKO DIQ COPPER-GOLD MINE IN BALOCHISTAN. EIGHT HOSTAGES WERE KILLED, AMONG THEM ONE AUSTRALIAN AND TWO SOUTH AFRICANS. SECURITY FORCES KILLED ALL SEVEN GUNMEN.",
  },
  {
    kicker: 'CHINA',
    headline: 'TUNNEL FIRE IN CHINA KILLS 26',
    body: 'A TRUCK CAUGHT FIRE IN AN EXPRESSWAY TUNNEL IN FUJIAN PROVINCE, EASTERN CHINA. STATE MEDIA REPORTED ON SATURDAY THAT 26 PEOPLE TRAPPED INSIDE WERE KILLED.',
  },
  {
    kicker: 'YEMEN  -  SAUDI ARABIA',
    headline: 'SAUDI COALITION HITS BACK AS HOUTHIS THREATEN RIYADH',
    body: "THE SAUDI-LED COALITION SAID IT LAUNCHED A 'DECISIVE MILITARY RESPONSE' TO HOUTHI ATTACKS ON SAUDI TERRITORY. THE HOUTHIS THREATENED SITES IN RIYADH IN TURN.",
  },
  {
    kicker: 'UKRAINE',
    headline: 'UK SPY CHIEF: 600,000 RUSSIAN TROOPS KILLED',
    body: "THE HEAD OF BRITAIN'S FOREIGN INTELLIGENCE SERVICE SAID MORE THAN 600,000 RUSSIAN TROOPS HAVE BEEN KILLED IN UKRAINE SINCE THE FULL-SCALE INVASION NEARLY FIVE YEARS AGO.",
  },
];
const colW = Math.floor((CW - 40) / 2);
const colX = [MX, MX + colW + 40];
const rowY = [leadEnd + 36, leadEnd + 286];
for (let i = 0; i < 4; i++) {
  const s = stories[i]!;
  const x = colX[i % 2]!;
  const y = rowY[Math.floor(i / 2)]!;
  rect(x, y + 2, 10, 10, INK);
  drawText(s.kicker, x + 18, y, 2, GREY);
  const headLines = wrapText(s.headline, colW, 3);
  headLines.forEach((ln, j) => drawText(ln, x, y + 24 + j * 25, 3));
  drawParagraph(s.body, x, y + 24 + headLines.length * 25 + 8, colW, 2);
}
hline(MX, leadEnd + 516, CW, 2);

// Bottom story: US politics
const bandY = leadEnd + 536;
rect(MX, bandY + 2, 10, 10, INK);
drawText('UNITED STATES  -  POLITICS', MX + 18, bandY, 2, GREY);
drawText('DEMOCRATS WIN 258 HOUSE SEATS', MX, bandY + 26, 3);
drawParagraph(
  'DEMOCRATS WIN 258 OF 435 HOUSE SEATS, THEIR LARGEST MAJORITY SINCE 1992.',
  MX,
  bandY + 58,
  CW,
  2,
);

// Footer: date + sources
hline(MX, 996, CW, 3);
drawTextCentered('SOURCES: BBC  -  REUTERS  -  SCMP  -  JAPAN TODAY  -  WH NEWS', 1008, 2, GREY);

// ---- write output ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`wrote entry.png: ${png.length} bytes, ${W}x${H} pixels`);
if (png.length > 1048576) console.error('picture cap: entry.png is over 1 MiB');
