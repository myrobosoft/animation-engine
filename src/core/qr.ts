/** رندر QR Code (حالت byte، نسخه‌های ۱ تا ۴۰، سطوح خطای L/M/Q/H) — بدون وابستگی خارجی. */

export type QrErrorLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrMatrix {
  text: string;
  version: number;
  size: number;
  errorLevel: QrErrorLevel;
  mask: number;
  /** modules[row][col] — true یعنی خانهٔ تیره */
  modules: boolean[][];
}

export class QrCapacityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QrCapacityError';
  }
}

// جدول بلوک‌های Reed-Solomon استاندارد ISO/IEC 18004 برای هر نسخه و سطح خطا.
// ترتیب سطوح در جدول: L, M, Q, H. هر ردیف: [تعداد بلوک, کل کدواژه, کدواژهٔ داده, ...]
const RS_BLOCK_TABLE: number[][] = [
  [1,26,19],
  [1,26,16],
  [1,26,13],
  [1,26,9],
  [1,44,34],
  [1,44,28],
  [1,44,22],
  [1,44,16],
  [1,70,55],
  [1,70,44],
  [2,35,17],
  [2,35,13],
  [1,100,80],
  [2,50,32],
  [2,50,24],
  [4,25,9],
  [1,134,108],
  [2,67,43],
  [2,33,15,2,34,16],
  [2,33,11,2,34,12],
  [2,86,68],
  [4,43,27],
  [4,43,19],
  [4,43,15],
  [2,98,78],
  [4,49,31],
  [2,32,14,4,33,15],
  [4,39,13,1,40,14],
  [2,121,97],
  [2,60,38,2,61,39],
  [4,40,18,2,41,19],
  [4,40,14,2,41,15],
  [2,146,116],
  [3,58,36,2,59,37],
  [4,36,16,4,37,17],
  [4,36,12,4,37,13],
  [2,86,68,2,87,69],
  [4,69,43,1,70,44],
  [6,43,19,2,44,20],
  [6,43,15,2,44,16],
  [4,101,81],
  [1,80,50,4,81,51],
  [4,50,22,4,51,23],
  [3,36,12,8,37,13],
  [2,116,92,2,117,93],
  [6,58,36,2,59,37],
  [4,46,20,6,47,21],
  [7,42,14,4,43,15],
  [4,133,107],
  [8,59,37,1,60,38],
  [8,44,20,4,45,21],
  [12,33,11,4,34,12],
  [3,145,115,1,146,116],
  [4,64,40,5,65,41],
  [11,36,16,5,37,17],
  [11,36,12,5,37,13],
  [5,109,87,1,110,88],
  [5,65,41,5,66,42],
  [5,54,24,7,55,25],
  [11,36,12],
  [5,122,98,1,123,99],
  [7,73,45,3,74,46],
  [15,43,19,2,44,20],
  [3,45,15,13,46,16],
  [1,135,107,5,136,108],
  [10,74,46,1,75,47],
  [1,50,22,15,51,23],
  [2,42,14,17,43,15],
  [5,150,120,1,151,121],
  [9,69,43,4,70,44],
  [17,50,22,1,51,23],
  [2,42,14,19,43,15],
  [3,141,113,4,142,114],
  [3,70,44,11,71,45],
  [17,47,21,4,48,22],
  [9,39,13,16,40,14],
  [3,135,107,5,136,108],
  [3,67,41,13,68,42],
  [15,54,24,5,55,25],
  [15,43,15,10,44,16],
  [4,144,116,4,145,117],
  [17,68,42],
  [17,50,22,6,51,23],
  [19,46,16,6,47,17],
  [2,139,111,7,140,112],
  [17,74,46],
  [7,54,24,16,55,25],
  [34,37,13],
  [4,151,121,5,152,122],
  [4,75,47,14,76,48],
  [11,54,24,14,55,25],
  [16,45,15,14,46,16],
  [6,147,117,4,148,118],
  [6,73,45,14,74,46],
  [11,54,24,16,55,25],
  [30,46,16,2,47,17],
  [8,132,106,4,133,107],
  [8,75,47,13,76,48],
  [7,54,24,22,55,25],
  [22,45,15,13,46,16],
  [10,142,114,2,143,115],
  [19,74,46,4,75,47],
  [28,50,22,6,51,23],
  [33,46,16,4,47,17],
  [8,152,122,4,153,123],
  [22,73,45,3,74,46],
  [8,53,23,26,54,24],
  [12,45,15,28,46,16],
  [3,147,117,10,148,118],
  [3,73,45,23,74,46],
  [4,54,24,31,55,25],
  [11,45,15,31,46,16],
  [7,146,116,7,147,117],
  [21,73,45,7,74,46],
  [1,53,23,37,54,24],
  [19,45,15,26,46,16],
  [5,145,115,10,146,116],
  [19,75,47,10,76,48],
  [15,54,24,25,55,25],
  [23,45,15,25,46,16],
  [13,145,115,3,146,116],
  [2,74,46,29,75,47],
  [42,54,24,1,55,25],
  [23,45,15,28,46,16],
  [17,145,115],
  [10,74,46,23,75,47],
  [10,54,24,35,55,25],
  [19,45,15,35,46,16],
  [17,145,115,1,146,116],
  [14,74,46,21,75,47],
  [29,54,24,19,55,25],
  [11,45,15,46,46,16],
  [13,145,115,6,146,116],
  [14,74,46,23,75,47],
  [44,54,24,7,55,25],
  [59,46,16,1,47,17],
  [12,151,121,7,152,122],
  [12,75,47,26,76,48],
  [39,54,24,14,55,25],
  [22,45,15,41,46,16],
  [6,151,121,14,152,122],
  [6,75,47,34,76,48],
  [46,54,24,10,55,25],
  [2,45,15,64,46,16],
  [17,152,122,4,153,123],
  [29,74,46,14,75,47],
  [49,54,24,10,55,25],
  [24,45,15,46,46,16],
  [4,152,122,18,153,123],
  [13,74,46,32,75,47],
  [48,54,24,14,55,25],
  [42,45,15,32,46,16],
  [20,147,117,4,148,118],
  [40,75,47,7,76,48],
  [43,54,24,22,55,25],
  [10,45,15,67,46,16],
  [19,148,118,6,149,119],
  [18,75,47,31,76,48],
  [34,54,24,34,55,25],
  [20,45,15,61,46,16],
];

const PATTERN_POSITION_TABLE: number[][] = [
  [],
  [6,18],
  [6,22],
  [6,26],
  [6,30],
  [6,34],
  [6,22,38],
  [6,24,42],
  [6,26,46],
  [6,28,50],
  [6,30,54],
  [6,32,58],
  [6,34,62],
  [6,26,46,66],
  [6,26,48,70],
  [6,26,50,74],
  [6,30,54,78],
  [6,30,56,82],
  [6,30,58,86],
  [6,34,62,90],
  [6,28,50,72,94],
  [6,26,50,74,98],
  [6,30,54,78,102],
  [6,28,54,80,106],
  [6,32,58,84,110],
  [6,30,58,86,114],
  [6,34,62,90,118],
  [6,26,50,74,98,122],
  [6,30,54,78,102,126],
  [6,26,52,78,104,130],
  [6,30,56,82,108,134],
  [6,34,60,86,112,138],
  [6,30,58,86,114,142],
  [6,34,62,90,118,146],
  [6,30,54,78,102,126,150],
  [6,24,50,76,102,128,154],
  [6,28,54,80,106,132,158],
  [6,32,58,84,110,136,162],
  [6,26,54,82,110,138,166],
  [6,30,58,86,114,142,170],
];

const LEVEL_TABLE_INDEX: Record<QrErrorLevel, number> = { L: 0, M: 1, Q: 2, H: 3 };
const LEVEL_FORMAT_BITS: Record<QrErrorLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

interface RsBlock {
  totalCount: number;
  dataCount: number;
}

function getRsBlocks(version: number, level: QrErrorLevel): RsBlock[] {
  const entry = RS_BLOCK_TABLE[(version - 1) * 4 + LEVEL_TABLE_INDEX[level]];
  if (!entry) throw new QrCapacityError(`نسخهٔ QR نامعتبر: ${version}`);
  const blocks: RsBlock[] = [];
  for (let i = 0; i + 2 < entry.length; i += 3) {
    const count = entry[i];
    const totalCount = entry[i + 1];
    const dataCount = entry[i + 2];
    for (let c = 0; c < count; c++) blocks.push({ totalCount, dataCount });
  }
  return blocks;
}

/** حداکثر تعداد بایت‌های قابل کدگذاری در حالت byte برای نسخه و سطح خطای داده‌شده. */
export function getQrDataCapacity(version: number, level: QrErrorLevel = 'M'): number {
  if (version < 1 || version > 40) return 0;
  const totalData = getRsBlocks(version, level).reduce((sum, b) => sum + b.dataCount, 0);
  const headerBits = 4 + (version <= 9 ? 8 : 16);
  return Math.floor((totalData * 8 - headerBits) / 8);
}

// ─── میدان گالوا GF(256) با چندجمله‌ای 0x11d ───
const GF_EXP = new Array<number>(256).fill(0);
const GF_LOG = new Array<number>(256).fill(0);
(function initGalois(): void {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  GF_EXP[255] = GF_EXP[0];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a] + GF_LOG[b]) % 255];
}

function rsGeneratorPoly(ecCount: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i % 255];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeEcc(data: number[], ecCount: number): number[] {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Array<number>(ecCount).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

// ─── بیت‌استریم ───
class BitBuffer {
  bits: number[] = [];
  put(value: number, length: number): void {
    for (let i = length - 1; i >= 0; i--) this.bits.push((value >>> i) & 1);
  }
  get length(): number {
    return this.bits.length;
  }
  toBytes(): number[] {
    const bytes: number[] = [];
    for (let i = 0; i < this.bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | (this.bits[i + j] || 0);
      bytes.push(b);
    }
    return bytes;
  }
}

function buildDataCodewords(bytes: number[], version: number, level: QrErrorLevel): number[] {
  const blocks = getRsBlocks(version, level);
  const totalData = blocks.reduce((sum, b) => sum + b.dataCount, 0);
  const buffer = new BitBuffer();
  buffer.put(4, 4); // حالت byte
  buffer.put(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) buffer.put(b, 8);
  const capacityBits = totalData * 8;
  if (buffer.length > capacityBits) {
    throw new QrCapacityError(`داده برای QR نسخهٔ ${version} با سطح ${level} بیش از حد طولانی است`);
  }
  if (buffer.length + 4 <= capacityBits) buffer.put(0, 4);
  while (buffer.length % 8 !== 0) buffer.put(0, 1);
  const data = buffer.toBytes();
  let padIndex = 0;
  while (data.length < totalData) {
    data.push(padIndex % 2 === 0 ? 0xec : 0x11);
    padIndex++;
  }

  const dcBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (const block of blocks) {
    const dc = data.slice(offset, offset + block.dataCount);
    offset += block.dataCount;
    dcBlocks.push(dc);
    ecBlocks.push(computeEcc(dc, block.totalCount - block.dataCount));
  }
  const maxDc = Math.max(...dcBlocks.map((b) => b.length));
  const maxEc = Math.max(...ecBlocks.map((b) => b.length));
  const result: number[] = [];
  for (let i = 0; i < maxDc; i++) {
    for (const dc of dcBlocks) if (i < dc.length) result.push(dc[i]);
  }
  for (let i = 0; i < maxEc; i++) {
    for (const ec of ecBlocks) if (i < ec.length) result.push(ec[i]);
  }
  return result;
}

// ─── BCH و ماسک ───
function bchDigit(data: number): number {
  let digit = 0;
  let value = data;
  while (value !== 0) {
    digit++;
    value >>>= 1;
  }
  return digit;
}

function bchTypeInfo(data: number): number {
  const G15 = 0x537;
  const G15_MASK = 0x5412;
  let d = data << 10;
  while (bchDigit(d) - bchDigit(G15) >= 0) d ^= G15 << (bchDigit(d) - bchDigit(G15));
  return ((data << 10) | d) ^ G15_MASK;
}

function bchTypeNumber(data: number): number {
  const G18 = 0x1f25;
  let d = data << 12;
  while (bchDigit(d) - bchDigit(G18) >= 0) d ^= G18 << (bchDigit(d) - bchDigit(G18));
  return (data << 12) | d;
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0: return (row + col) % 2 === 0;
    case 1: return row % 2 === 0;
    case 2: return col % 3 === 0;
    case 3: return (row + col) % 3 === 0;
    case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5: return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7: return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
    default: return false;
  }
}

type Grid = (boolean | null)[][];

function setupFinder(grid: Grid, top: number, left: number): void {
  const size = grid.length;
  for (let r = -1; r <= 7; r++) {
    if (top + r < 0 || top + r >= size) continue;
    for (let c = -1; c <= 7; c++) {
      if (left + c < 0 || left + c >= size) continue;
      const inner =
        (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
        (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
        (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      grid[top + r][left + c] = inner;
    }
  }
}

function setupAlignment(grid: Grid, version: number): void {
  const positions = PATTERN_POSITION_TABLE[version - 1];
  for (const row of positions) {
    for (const col of positions) {
      if (grid[row][col] !== null) continue;
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          grid[row + r][col + c] = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        }
      }
    }
  }
}

function setupTiming(grid: Grid): void {
  const size = grid.length;
  for (let i = 8; i < size - 8; i++) {
    if (grid[i][6] === null) grid[i][6] = i % 2 === 0;
    if (grid[6][i] === null) grid[6][i] = i % 2 === 0;
  }
}

function setupFormat(grid: Grid, level: QrErrorLevel, mask: number): void {
  const size = grid.length;
  const bits = bchTypeInfo((LEVEL_FORMAT_BITS[level] << 3) | mask);
  for (let v = 0; v < 15; v++) {
    const bit = ((bits >> v) & 1) === 1;
    if (v < 6) grid[v][8] = bit;
    else if (v < 8) grid[v + 1][8] = bit;
    else grid[size - 15 + v][8] = bit;
  }
  for (let h = 0; h < 15; h++) {
    const bit = ((bits >> h) & 1) === 1;
    if (h < 8) grid[8][size - h - 1] = bit;
    else if (h < 9) grid[8][15 - h] = bit;
    else grid[8][14 - h] = bit;
  }
  grid[size - 8][8] = true;
}

function setupVersion(grid: Grid, version: number): void {
  if (version < 7) return;
  const size = grid.length;
  const bits = bchTypeNumber(version);
  for (let i = 0; i < 18; i++) {
    const bit = ((bits >> i) & 1) === 1;
    grid[Math.floor(i / 3)][(i % 3) + size - 11] = bit;
    grid[(i % 3) + size - 11][Math.floor(i / 3)] = bit;
  }
}

function mapData(grid: Grid, data: number[], mask: number): void {
  const size = grid.length;
  let row = size - 1;
  let inc = -1;
  let bitIndex = 7;
  let byteIndex = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    let scanning = true;
    while (scanning) {
      for (let c = 0; c < 2; c++) {
        if (grid[row][col - c] === null) {
          let dark = false;
          if (byteIndex < data.length) dark = ((data[byteIndex] >>> bitIndex) & 1) === 1;
          if (maskBit(mask, row, col - c)) dark = !dark;
          grid[row][col - c] = dark;
          bitIndex--;
          if (bitIndex === -1) {
            byteIndex++;
            bitIndex = 7;
          }
        }
      }
      row += inc;
      if (row < 0 || row >= size) {
        row -= inc;
        inc = -inc;
        scanning = false;
      }
    }
  }
}

function lostPoint(modules: boolean[][]): number {
  const size = modules.length;
  let penalty = 0;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      let same = 0;
      const dark = modules[row][col];
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          if (r === 0 && c === 0) continue;
          const rr = row + r;
          const cc = col + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          if (modules[rr][cc] === dark) same++;
        }
      }
      if (same > 5) penalty += 3 + same - 5;
    }
  }
  for (let row = 0; row < size - 1; row++) {
    for (let col = 0; col < size - 1; col++) {
      let count = 0;
      if (modules[row][col]) count++;
      if (modules[row + 1][col]) count++;
      if (modules[row][col + 1]) count++;
      if (modules[row + 1][col + 1]) count++;
      if (count === 0 || count === 4) penalty += 3;
    }
  }
  const finderLike = (a: boolean, b: boolean, c: boolean, d: boolean, e: boolean, f: boolean, g: boolean): boolean =>
    a && !b && c && d && e && !f && g;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size - 6; col++) {
      if (finderLike(modules[row][col], modules[row][col + 1], modules[row][col + 2], modules[row][col + 3], modules[row][col + 4], modules[row][col + 5], modules[row][col + 6])) penalty += 40;
    }
  }
  for (let col = 0; col < size; col++) {
    for (let row = 0; row < size - 6; row++) {
      if (finderLike(modules[row][col], modules[row + 1][col], modules[row + 2][col], modules[row + 3][col], modules[row + 4][col], modules[row + 5][col], modules[row + 6][col])) penalty += 40;
    }
  }
  let darkCount = 0;
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) if (modules[row][col]) darkCount++;
  const ratio = Math.abs((100 * darkCount) / size / size - 50) / 5;
  penalty += ratio * 10;
  return penalty;
}

function buildGrid(version: number, level: QrErrorLevel, data: number[], mask: number | null): boolean[][] {
  const size = version * 4 + 17;
  const grid: Grid = Array.from({ length: size }, () => new Array<boolean | null>(size).fill(null));
  setupFinder(grid, 0, 0);
  setupFinder(grid, size - 7, 0);
  setupFinder(grid, 0, size - 7);
  setupAlignment(grid, version);
  setupTiming(grid);
  if (version >= 7) setupVersion(grid, version);
  if (mask !== null) {
    setupFormat(grid, level, mask);
    mapData(grid, data, mask);
  } else {
    setupFormat(grid, level, 0);
  }
  return grid.map((row) => row.map((v) => v === true));
}

/** متن را به ماتریس QR تبدیل می‌کند. در صورت طولانی بودن، QrCapacityError پرتاب می‌شود. */
export function encodeQr(
  text: string,
  options: { errorLevel?: QrErrorLevel; forceVersion?: number } = {}
): QrMatrix {
  const level = options.errorLevel ?? 'M';
  const bytes = Array.from(new TextEncoder().encode(text));
  let version = options.forceVersion ?? 0;
  if (version) {
    if (version < 1 || version > 40) throw new QrCapacityError('نسخهٔ QR باید بین ۱ تا ۴۰ باشد');
    if (bytes.length > getQrDataCapacity(version, level)) {
      throw new QrCapacityError(`داده برای QR نسخهٔ ${version} با سطح ${level} بیش از حد طولانی است`);
    }
  } else {
    for (let v = 1; v <= 40; v++) {
      if (bytes.length <= getQrDataCapacity(v, level)) {
        version = v;
        break;
      }
    }
    if (!version) {
      throw new QrCapacityError('داده برای QR Code بیش از حد طولانی است (حداکثر ۲۹۵۳ بایت در سطح L)');
    }
  }
  const data = buildDataCodewords(bytes, version, level);
  let bestMask = 0;
  let bestPenalty = Infinity;
  let bestModules: boolean[][] = [];
  for (let mask = 0; mask < 8; mask++) {
    const grid = buildGrid(version, level, data, mask);
    const penalty = lostPoint(grid);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestModules = grid;
    }
  }
  return {
    text,
    version,
    size: version * 4 + 17,
    errorLevel: level,
    mask: bestMask,
    modules: bestModules,
  };
}

/** خروجی SVG برداری از ماتریس QR (با حاشیهٔ سفید). */
export function qrToSvg(matrix: QrMatrix, options: { moduleSize?: number; quietZone?: number } = {}): string {
  const moduleSize = options.moduleSize ?? 6;
  const quiet = options.quietZone ?? 4;
  const total = (matrix.size + quiet * 2) * moduleSize;
  const parts: string[] = [];
  for (let row = 0; row < matrix.size; row++) {
    for (let col = 0; col < matrix.size; col++) {
      if (!matrix.modules[row][col]) continue;
      const x = (col + quiet) * moduleSize;
      const y = (row + quiet) * moduleSize;
      parts.push(`M${x} ${y}h${moduleSize}v${moduleSize}h-${moduleSize}z`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${parts.join('')}" fill="#000"/></svg>`;
}
