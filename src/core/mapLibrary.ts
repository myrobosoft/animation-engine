import type { TileMap } from './types';
import { createTileMap } from './tileMap';

export interface MapPaletteEntry {
  name: string;
  color: string;
  accent: string;
}

export interface MapPresetConfig {
  groundTop: number;
  groundDepth: number;
  topTile: number;
  fillTile: number;
  bgTile?: number;
  platformRows: number[];
  platformTile: number;
  platformCount: number;
  seed: number;
  decorTile?: number;
  decorCount?: number;
}

export interface MapPreset {
  id: string;
  name: string;
  description: string;
  palette: MapPaletteEntry[];
  config: MapPresetConfig;
}

export const DEFAULT_MAP_PALETTE: MapPaletteEntry[] = [
  { name: 'چمن', color: '#386b3d', accent: '#82c653' },
  { name: 'خاک', color: '#764a33', accent: '#bd8152' },
  { name: 'آجر', color: '#893b43', accent: '#ce6660' },
  { name: 'سنگ', color: '#536371', accent: '#a1b2be' },
  { name: 'آب', color: '#28588d', accent: '#64bbf5' },
  { name: 'شن', color: '#aa824d', accent: '#ebc77b' },
];

function makeRng(seed: number): () => number {
  let state = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/** یک نقشهٔ کاشی ۳۲×۱۸ با زمین، سکوهای دارای برخورد، پس‌زمینه و تزئینات می‌سازد. */
export function buildLibraryMap(config: MapPresetConfig): TileMap {
  const map = createTileMap(32, 18, 32);
  const { columns, rows } = map;
  const rng = makeRng(config.seed);
  const setCell = (layer: 'background' | 'midground' | 'foreground' | 'collision', row: number, col: number, value: number) => {
    if (row < 0 || row >= rows || col < 0 || col >= columns) return;
    map.layers[layer].cells[row * columns + col] = value;
  };

  // پس‌زمینه در پایین نقشه
  if (config.bgTile) {
    for (let row = config.groundTop + config.groundDepth; row < rows; row++) {
      for (let col = 0; col < columns; col++) setCell('background', row, col, config.bgTile);
    }
    map.layers.background.parallax = 0.5;
  }

  // زمین اصلی + برخورد
  for (let depth = 0; depth < config.groundDepth; depth++) {
    const row = config.groundTop + depth;
    for (let col = 0; col < columns; col++) {
      setCell('midground', row, col, depth === 0 ? config.topTile : config.fillTile);
      setCell('collision', row, col, 1);
    }
  }

  // سکوهای معلق (میدگراند + برخورد)
  if (config.platformRows.length && config.platformCount > 0) {
    for (let i = 0; i < config.platformCount; i++) {
      const row = config.platformRows[i % config.platformRows.length];
      if (row >= config.groundTop - 1) continue;
      const length = 3 + Math.floor(rng() * 4);
      const start = 1 + Math.floor(rng() * Math.max(1, columns - length - 2));
      for (let col = start; col < start + length && col < columns - 1; col++) {
        setCell('midground', row, col, config.platformTile);
        setCell('collision', row, col, 1);
      }
    }
  }

  // تزئینات فورگراند روی سطح زمین
  if (config.decorTile && config.decorCount) {
    const order = Array.from({ length: columns }, (_, col) => col);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const col of order.slice(0, Math.min(config.decorCount, columns))) {
      setCell('foreground', config.groundTop - 1, col, config.decorTile);
    }
  }

  return map;
}

function preset(
  id: string,
  name: string,
  description: string,
  palette: MapPaletteEntry[],
  config: MapPresetConfig
): MapPreset {
  return { id, name, description, palette, config };
}


export const MAP_PRESETS: MapPreset[] = [
  preset('meadow', 'دشت سبز', 'چمن، گل‌ها و سکوهای چوبی', [
    { name: 'چمن', color: '#3f7d3a', accent: '#93d75d' },
    { name: 'خاک', color: '#6f4a35', accent: '#b98257' },
    { name: 'سنگ', color: '#6b7783', accent: '#b2c0cc' },
    { name: 'چوب', color: '#8a5a2b', accent: '#e0b06a' },
    { name: 'آب', color: '#2c6fa3', accent: '#7fd2ff' },
    { name: 'گل', color: '#b4497a', accent: '#ffb3d4' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [7, 8], platformTile: 4, platformCount: 4, seed: 11, decorTile: 6, decorCount: 7 }),
  preset('forest', 'جنگل', 'درختان انبوه و سکوی چوبی', [
    { name: 'علف جنگل', color: '#2f5d33', accent: '#6fb85a' },
    { name: 'خاک رس', color: '#5b3a2a', accent: '#9c6b4c' },
    { name: 'تنه', color: '#4b3220', accent: '#8a6542' },
    { name: 'شاخه', color: '#33523a', accent: '#7bb170' },
    { name: 'باتلاق', color: '#2b4d43', accent: '#5c9c87' },
    { name: 'قارچ', color: '#a13f3f', accent: '#f2a0a0' },
  ], { groundTop: 11, groundDepth: 4, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [6, 8, 9], platformTile: 3, platformCount: 6, seed: 22, decorTile: 3, decorCount: 10 }),
  preset('desert', 'بیابان', 'شن روان و ستون‌های سنگی', [
    { name: 'کاکتوس', color: '#4d7a3a', accent: '#8fc46a' },
    { name: 'شن', color: '#b9874b', accent: '#f0cb86' },
    { name: 'ماسه‌سنگ', color: '#a3633c', accent: '#dc9a6c' },
    { name: 'سنگ خشک', color: '#8a6a4a', accent: '#c9a57e' },
    { name: 'واحه', color: '#2f7c8c', accent: '#74cfe0' },
    { name: 'آفتاب', color: '#c9983c', accent: '#ffe08a' },
  ], { groundTop: 12, groundDepth: 3, topTile: 6, fillTile: 2, bgTile: 6, platformRows: [8, 9, 10], platformTile: 3, platformCount: 5, seed: 33, decorTile: 1, decorCount: 5 }),
  preset('snowfield', 'دشت برفی', 'برف، یخ و سکوهای یخ‌زده', [
    { name: 'برف', color: '#c9dce8', accent: '#ffffff' },
    { name: 'زمین یخ‌زده', color: '#7f9bad', accent: '#bcd6e6' },
    { name: 'یخ', color: '#6fa3c4', accent: '#c6ecff' },
    { name: 'سنگ سرد', color: '#5c6b78', accent: '#a9bccb' },
    { name: 'آب سرد', color: '#3d6f96', accent: '#8ed0f5' },
    { name: 'برف شیشه‌ای', color: '#a9c7d9', accent: '#eef8ff' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [7, 8, 9], platformTile: 3, platformCount: 6, seed: 44, decorTile: 6, decorCount: 8 }),
  preset('beach', 'ساحل', 'ساحل شنی و آب آبی', [
    { name: 'چمن ساحلی', color: '#4c8a54', accent: '#9cd98a' },
    { name: 'ماسه', color: '#c9a15d', accent: '#f5d996' },
    { name: 'صخره', color: '#7d6a55', accent: '#c0a98c' },
    { name: 'چوب', color: '#91633a', accent: '#dfb078' },
    { name: 'دریا', color: '#2575a8', accent: '#7ad4ff' },
    { name: 'صدف', color: '#d9a6a6', accent: '#ffe0e0' },
  ], { groundTop: 12, groundDepth: 2, topTile: 2, fillTile: 3, bgTile: 5, platformRows: [8, 9], platformTile: 4, platformCount: 4, seed: 55, decorTile: 6, decorCount: 9 }),
  preset('cave', 'غار', 'غار تاریک با سنگ‌های آویزان', [
    { name: 'خزه غار', color: '#2f5a4a', accent: '#6ea88c' },
    { name: 'سنگ غار', color: '#4b4b55', accent: '#8d8d9e' },
    { name: 'کریستال', color: '#6c4f9e', accent: '#c3a6ff' },
    { name: 'سنگ چکنده', color: '#3c3f4a', accent: '#7a8094' },
    { name: 'آب زیرزمینی', color: '#1f4a6b', accent: '#4b9fd1' },
    { name: 'قارچ درخشان', color: '#3b7a6a', accent: '#7dffd8' },
  ], { groundTop: 11, groundDepth: 4, topTile: 2, fillTile: 4, bgTile: 5, platformRows: [5, 7, 9], platformTile: 4, platformCount: 7, seed: 66, decorTile: 6, decorCount: 6 }),
  preset('volcano', 'آتشفشان', 'گدازه و سنگ‌های سوخته', [
    { name: 'خاکستر', color: '#3b2a2a', accent: '#7a4f45' },
    { name: 'سنگ آتشفانی', color: '#5a2f28', accent: '#a85a45' },
    { name: 'گدازه', color: '#b33a1f', accent: '#ffb347' },
    { name: 'بازالت', color: '#42343a', accent: '#85707a' },
    { name: 'ماگما', color: '#c94b1e', accent: '#ffd36a' },
    { name: 'دود', color: '#4b4548', accent: '#9a8f92' },
  ], { groundTop: 12, groundDepth: 3, topTile: 2, fillTile: 3, bgTile: 5, platformRows: [6, 8, 10], platformTile: 4, platformCount: 6, seed: 77, decorTile: 5, decorCount: 8 }),
  preset('castle', 'قلعه', 'آجرهای سنگی و برج‌های بلند', [
    { name: 'چمن قلعه', color: '#3f6b46', accent: '#86c47f' },
    { name: 'آجر', color: '#7d3f47', accent: '#c77777' },
    { name: 'سنگ تراشیده', color: '#69717c', accent: '#b3becb' },
    { name: 'سنگ برج', color: '#4e5763', accent: '#98a3b1' },
    { name: 'خندق', color: '#285b80', accent: '#6cb8e6' },
    { name: 'پرچم', color: '#9b3b4d', accent: '#e88a9a' },
  ], { groundTop: 11, groundDepth: 4, topTile: 3, fillTile: 4, bgTile: 5, platformRows: [5, 7, 8], platformTile: 3, platformCount: 6, seed: 88, decorTile: 4, decorCount: 7 }),
  preset('city', 'شهر', 'ساختمان‌ها و سقف‌های شهری', [
    { name: 'چمن شهری', color: '#4b7f58', accent: '#8bc79a' },
    { name: 'آسفالت', color: '#3f444d', accent: '#6f7785' },
    { name: 'آجر شهری', color: '#8a5148', accent: '#cc8d7d' },
    { name: 'بتن', color: '#6d737a', accent: '#b0b7bf' },
    { name: 'استخر', color: '#2c6f95', accent: '#71c3ef' },
    { name: 'چراغ', color: '#c9a13b', accent: '#ffe28f' },
  ], { groundTop: 12, groundDepth: 3, topTile: 2, fillTile: 3, bgTile: 5, platformRows: [6, 8, 9], platformTile: 4, platformCount: 7, seed: 99, decorTile: 6, decorCount: 5 }),
  preset('space', 'فضا', 'سکوی فلزی در خلأ', [
    { name: 'فلز فضایی', color: '#4a5b7a', accent: '#9ec0ff' },
    { name: 'بدنه سفینه', color: '#3f4b66', accent: '#7f93b8' },
    { name: 'پنل انرژی', color: '#2f6f8f', accent: '#6fe0ff' },
    { name: 'سنگ فضایی', color: '#5a5470', accent: '#a59ac9' },
    { name: 'ستاره', color: '#1f2a44', accent: '#8fb2ff' },
    { name: 'چراغ هشدار', color: '#a83f52', accent: '#ff8a9e' },
  ], { groundTop: 11, groundDepth: 2, topTile: 1, fillTile: 2, platformRows: [7, 9], platformTile: 4, platformCount: 6, seed: 111, decorTile: 6, decorCount: 9 }),
  preset('underwater', 'زیر آب', 'مرجان‌ها و حباب‌ها', [
    { name: 'جلبک', color: '#2f7a5f', accent: '#6fdcb0' },
    { name: 'ماسه بستر', color: '#9c8a5f', accent: '#e0cc9a' },
    { name: 'مرجان', color: '#b04b6a', accent: '#ff9ab8' },
    { name: 'صخره مرجانی', color: '#3c6d84', accent: '#79c1de' },
    { name: 'اقیانوس', color: '#1f5a8a', accent: '#5db8ef' },
    { name: 'حباب', color: '#a6cfe0', accent: '#eefaff' },
  ], { groundTop: 12, groundDepth: 4, topTile: 2, fillTile: 3, bgTile: 5, platformRows: [7, 9], platformTile: 3, platformCount: 5, seed: 121, decorTile: 6, decorCount: 10 }),
  preset('jungle', 'جنگل استوایی', 'پیچک‌ها و درختان بلند', [
    { name: 'علف استوایی', color: '#2d6a3f', accent: '#79d97a' },
    { name: 'خاک جنگل', color: '#5a3b28', accent: '#a17552' },
    { name: 'تاوان', color: '#3c5a33', accent: '#86b06b' },
    { name: 'لیانا', color: '#487a3f', accent: '#a4d67f' },
    { name: 'رودخانه', color: '#2b6b78', accent: '#6fc5d1' },
    { name: 'گل استوایی', color: '#c74b72', accent: '#ffa8c4' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [5, 7, 9], platformTile: 4, platformCount: 6, seed: 131, decorTile: 6, decorCount: 11 }),
  preset('swamp', 'باتلاق', 'آب گل‌آلود و درختان مرده', [
    { name: 'خزه باتلاق', color: '#3a5a3a', accent: '#7a9a5a' },
    { name: 'گل سیاه', color: '#4a4035', accent: '#83715a' },
    { name: 'چوب پوسیده', color: '#5a4635', accent: '#9c8062' },
    { name: 'سنگ خزه‌گرفته', color: '#4f6353', accent: '#93b09a' },
    { name: 'آب باتلاق', color: '#3c5338', accent: '#7a9a5a' },
    { name: 'نیلوفر', color: '#6d7a45', accent: '#c9d67a' },
  ], { groundTop: 12, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [8, 9, 10], platformTile: 3, platformCount: 5, seed: 141, decorTile: 6, decorCount: 9 }),
  preset('graveyard', 'قبرستان', 'سنگ‌قبرهای مرموز', [
    { name: 'علف خشک', color: '#4a5a45', accent: '#8a9a7a' },
    { name: 'خاک قبرستان', color: '#4a403a', accent: '#83736a' },
    { name: 'سنگ قبر', color: '#61656e', accent: '#a8adb8' },
    { name: 'سنگ مورب', color: '#525761', accent: '#9aa0ad' },
    { name: 'مه', color: '#3a4052', accent: '#7f8aa8' },
    { name: 'شمع', color: '#a88a3f', accent: '#ffe6a0' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [7, 8, 9], platformTile: 3, platformCount: 6, seed: 151, decorTile: 6, decorCount: 8 }),
  preset('candy', 'سرزمین شیرینی', 'آبنبات و شکلات', [
    { name: 'آب‌نبات', color: '#d95a8a', accent: '#ff9ec4' },
    { name: 'شکلات', color: '#6b4226', accent: '#b57a4a' },
    { name: 'کیک', color: '#c98a9c', accent: '#ffc2d1' },
    { name: 'ماکادمیا', color: '#a66a4a', accent: '#e0a882' },
    { name: 'شربت', color: '#8a6fc9', accent: '#c2adff' },
    { name: 'پاستیل', color: '#3f9e8a', accent: '#8be0cf' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [6, 8, 9], platformTile: 4, platformCount: 6, seed: 161, decorTile: 6, decorCount: 10 }),
  preset('ice', 'یخچال', 'یخ‌های لغزنده و قندیل‌ها', [
    { name: 'یخ سبک', color: '#6fb6c9', accent: '#c6f1ff' },
    { name: 'یخ عمیق', color: '#4a7f99', accent: '#9cd6eb' },
    { name: 'یخ تیره', color: '#3f5f7a', accent: '#8cb2cc' },
    { name: 'قندیل', color: '#7fc4d9', accent: '#e0f8ff' },
    { name: 'آب سرد', color: '#2d5f8a', accent: '#6fb8e6' },
    { name: 'دانه برف', color: '#a3cfe0', accent: '#f0fbff' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [6, 8, 9], platformTile: 4, platformCount: 7, seed: 171, decorTile: 6, decorCount: 9 }),
  preset('factory', 'کارخانه', 'لوله‌ها و سکوی فلزی', [
    { name: 'کف کارخانه', color: '#4b5563', accent: '#8c9aab' },
    { name: 'فلز زنگ‌زده', color: '#6a5548', accent: '#ad8e78' },
    { name: 'آجر صنعتی', color: '#7a4b3f', accent: '#bd7e6a' },
    { name: 'لوله', color: '#5a6470', accent: '#9eaab8' },
    { name: 'مخزن', color: '#3f5b6b', accent: '#79a6bd' },
    { name: 'چراغ صنعتی', color: '#b08a3f', accent: '#ffe09a' },
  ], { groundTop: 12, groundDepth: 3, topTile: 4, fillTile: 3, bgTile: 5, platformRows: [6, 8, 9], platformTile: 4, platformCount: 7, seed: 181, decorTile: 6, decorCount: 7 }),
  preset('mountain', 'کوهستان', 'قله‌های سنگی و مه', [
    { name: 'علف کوهی', color: '#4f7a4a', accent: '#93c47a' },
    { name: 'سنگ کوه', color: '#66707a', accent: '#aeb9c4' },
    { name: 'صخره', color: '#565f68', accent: '#949fa9' },
    { name: 'قله برفی', color: '#c2d1db', accent: '#f5fbff' },
    { name: 'مه', color: '#4b5f73', accent: '#8fa9bf' },
    { name: 'پرچم', color: '#9c4b4b', accent: '#e89292' },
  ], { groundTop: 11, groundDepth: 4, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [5, 7, 9], platformTile: 3, platformCount: 7, seed: 191, decorTile: 6, decorCount: 6 }),
  preset('sky', 'آسمان', 'ابرها و سکوهای شناور', [
    { name: 'چمن ابری', color: '#6ba8c9', accent: '#c6ecff' },
    { name: 'ابر', color: '#b7d4e6', accent: '#ffffff' },
    { name: 'سنگ آسمانی', color: '#6d7f9c', accent: '#b0c4e0' },
    { name: 'سکوی بادی', color: '#8aa6c4', accent: '#d6ebff' },
    { name: 'آسمان', color: '#3f7fbf', accent: '#9ccfff' },
    { name: 'ستاره', color: '#c9b45a', accent: '#fff0a0' },
  ], { groundTop: 12, groundDepth: 2, topTile: 1, fillTile: 2, platformRows: [6, 8, 9], platformTile: 4, platformCount: 8, seed: 201, decorTile: 6, decorCount: 10 }),
  preset('farm', 'مزرعه', 'مزارع، حصار و انبار', [
    { name: 'علف مزرعه', color: '#5a8a3f', accent: '#a8d66a' },
    { name: 'خاک مزرعه', color: '#7a5a3a', accent: '#bd9362' },
    { name: 'حصار چوبی', color: '#8a6a3f', accent: '#d6ad72' },
    { name: 'سنگ انبار', color: '#6f6a5a', accent: '#b3ac9a' },
    { name: 'آب‌انبار', color: '#3a6f8a', accent: '#7fc0dc' },
    { name: 'کاه', color: '#b89a4a', accent: '#ffe08a' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [7, 8, 9], platformTile: 3, platformCount: 5, seed: 211, decorTile: 6, decorCount: 9 }),
  preset('mines', 'معدن', 'ریل‌ها و تونل سنگی', [
    { name: 'خزه معدن', color: '#3f5a45', accent: '#7a9a7a' },
    { name: 'سنگ معدن', color: '#554f4a', accent: '#938a80' },
    { name: 'چوب ریل', color: '#7a5a3a', accent: '#c49a6a' },
    { name: 'سنگ تیره', color: '#454041', accent: '#81767a' },
    { name: 'آب معدن', color: '#2f5f7a', accent: '#6fb2d1' },
    { name: 'طلای خام', color: '#a88a3f', accent: '#ffe08a' },
  ], { groundTop: 11, groundDepth: 4, topTile: 4, fillTile: 2, bgTile: 5, platformRows: [6, 8, 9], platformTile: 3, platformCount: 6, seed: 221, decorTile: 6, decorCount: 8 }),
  preset('ruins', 'ویرانه‌ها', 'ستون‌های باستانی و خزه', [
    { name: 'خزه باستانی', color: '#4a6b45', accent: '#8fb87f' },
    { name: 'سنگ باستانی', color: '#6f6a5f', accent: '#b3ab9a' },
    { name: 'آجر ویران', color: '#7d5a4a', accent: '#bd9078' },
    { name: 'ستون', color: '#5f5a52', accent: '#9e978c' },
    { name: 'آب ویرانه', color: '#356a7f', accent: '#7ab8cc' },
    { name: 'سنگ نوشته', color: '#9a8a5a', accent: '#e0d09a' },
  ], { groundTop: 11, groundDepth: 3, topTile: 2, fillTile: 3, bgTile: 5, platformRows: [5, 7, 9], platformTile: 4, platformCount: 6, seed: 231, decorTile: 6, decorCount: 8 }),
  preset('cyberpunk', 'سایبرپانک', 'نئون و سکوهای دیجیتال', [
    { name: 'چمن نئون', color: '#2f7a6a', accent: '#6fffe0' },
    { name: 'بتن سایبری', color: '#2f3545', accent: '#6f7fa8' },
    { name: 'نئون بنفش', color: '#7a3f9a', accent: '#d68fff' },
    { name: 'فلز تیره', color: '#3a4050', accent: '#7f8aa8' },
    { name: 'شب', color: '#1a2035', accent: '#5f7fd6' },
    { name: 'چراغ نئون', color: '#c93f7a', accent: '#ff9ec4' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [5, 7, 8], platformTile: 3, platformCount: 7, seed: 241, decorTile: 6, decorCount: 11 }),
  preset('autumn', 'پاییز', 'برگ‌های طلایی و جنگل پاییزی', [
    { name: 'علف پاییزی', color: '#8a7a3f', accent: '#d9b85a' },
    { name: 'خاک پاییزی', color: '#6b4a2f', accent: '#b08455' },
    { name: 'تنه پاییز', color: '#5a3f2a', accent: '#96704a' },
    { name: 'سنگ', color: '#6f6a60', accent: '#b0a898' },
    { name: 'رودخانه', color: '#3a6a7a', accent: '#7fb8c9' },
    { name: 'برگ نارنجی', color: '#c96a2f', accent: '#ffb06a' },
  ], { groundTop: 11, groundDepth: 3, topTile: 1, fillTile: 2, bgTile: 5, platformRows: [6, 8, 9], platformTile: 4, platformCount: 6, seed: 251, decorTile: 6, decorCount: 10 }),
];

/** نقشهٔ آماده را از روی شناسه می‌سازد (نسخهٔ تازه و مستقل). */
export function createLibraryMap(presetId: string): TileMap {
  const found = MAP_PRESETS.find((p) => p.id === presetId);
  if (!found) throw new Error(`نقشهٔ آمادهٔ «${presetId}» پیدا نشد`);
  return buildLibraryMap(found.config);
}

export function getMapPreset(id: string): MapPreset | undefined {
  return MAP_PRESETS.find((p) => p.id === id);
}
