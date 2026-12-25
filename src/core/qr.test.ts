import { describe, expect, it } from 'vitest';
import { QrCapacityError, encodeQr, getQrDataCapacity, qrToSvg } from './qr';

const HELLO_L_ROWS = [
  '111111100101101111111',
  '100000100111001000001',
  '101110101101101011101',
  '101110100101001011101',
  '101110100010101011101',
  '100000100000101000001',
  '111111101010101111111',
  '000000001101100000000',
  '111011111111011000100',
  '000100001000001000010',
  '101000100010100011111',
  '110010001010001000010',
  '101001100110101010100',
  '000000001101010100110',
  '111111101001011100111',
  '100000101111110110000',
  '101110101001011100111',
  '101110100010001100110',
  '101110101110100010101',
  '100000101100001010010',
  '111111101100101100111',
];

describe('QR code encoder', () => {
  it('matches known byte-mode capacities', () => {
    expect(getQrDataCapacity(1, 'L')).toBe(17);
    expect(getQrDataCapacity(1, 'M')).toBe(14);
    expect(getQrDataCapacity(1, 'Q')).toBe(11);
    expect(getQrDataCapacity(1, 'H')).toBe(7);
    expect(getQrDataCapacity(10, 'L')).toBe(271);
    expect(getQrDataCapacity(40, 'L')).toBe(2953);
    expect(getQrDataCapacity(40, 'M')).toBe(2331);
    expect(getQrDataCapacity(40, 'Q')).toBe(1663);
    expect(getQrDataCapacity(40, 'H')).toBe(1273);
    expect(getQrDataCapacity(0, 'L')).toBe(0);
    expect(getQrDataCapacity(41, 'L')).toBe(0);
  });

  it('encodes HELLO at level L to the standard version 1 matrix', () => {
    const matrix = encodeQr('HELLO', { errorLevel: 'L' });
    expect(matrix.version).toBe(1);
    expect(matrix.size).toBe(21);
    expect(matrix.errorLevel).toBe('L');
    expect(matrix.mask).toBeGreaterThanOrEqual(0);
    expect(matrix.mask).toBeLessThan(8);
    expect(matrix.modules.map((row) => row.map((v) => (v ? '1' : '0')).join(''))).toEqual(HELLO_L_ROWS);
    // گوشه‌های finder pattern باید تیره باشند
    expect(matrix.modules[0][0]).toBe(true);
    expect(matrix.modules[0][6]).toBe(true);
    expect(matrix.modules[6][0]).toBe(true);
    expect(matrix.modules[20][20]).toBe(true);
    // خانهٔ تیرهٔ ثابت
    expect(matrix.modules[matrix.size - 8][8]).toBe(true);
  });

  it('chooses the smallest version automatically and honors forceVersion', () => {
    const short = encodeQr('HELLO', { errorLevel: 'M' });
    expect(short.version).toBe(1);
    const medium = encodeQr('A'.repeat(100), { errorLevel: 'M' });
    expect(medium.version).toBeGreaterThan(1);
    expect(medium.size).toBe(medium.version * 4 + 17);
    expect(medium.modules.every((row) => row.length === medium.size)).toBe(true);
    const forced = encodeQr('HELLO', { errorLevel: 'M', forceVersion: 5 });
    expect(forced.version).toBe(5);
    expect(forced.size).toBe(37);
    expect(() => encodeQr('A'.repeat(500), { errorLevel: 'L', forceVersion: 1 })).toThrow(QrCapacityError);
    expect(() => encodeQr('HI', { forceVersion: 41 })).toThrow(QrCapacityError);
  });

  it('encodes UTF-8 text and rejects payloads beyond version 40-L', () => {
    const persian = encodeQr('سلام دنیا 🎮', { errorLevel: 'M' });
    expect(persian.text).toBe('سلام دنیا 🎮');
    expect(persian.version).toBeGreaterThanOrEqual(2);
    expect(encodeQr('', { errorLevel: 'L' }).version).toBe(1);
    expect(() => encodeQr('x'.repeat(2954), { errorLevel: 'L' })).toThrow(QrCapacityError);
    const max = encodeQr('x'.repeat(2953), { errorLevel: 'L' });
    expect(max.version).toBe(40);
    expect(max.size).toBe(177);
  });

  it('renders a crisp SVG with the right dimensions and one path per dark module', () => {
    const matrix = encodeQr('HELLO', { errorLevel: 'L' });
    const svg = qrToSvg(matrix, { moduleSize: 4, quietZone: 2 });
    const total = (matrix.size + 4) * 4;
    expect(svg).toContain(`viewBox="0 0 ${total} ${total}"`);
    expect(svg).toContain('shape-rendering="crispEdges"');
    const dark = matrix.modules.flat().filter(Boolean).length;
    expect((svg.match(/M\d+ \d+h4/g) || []).length).toBe(dark);
    expect(qrToSvg(matrix)).toContain('fill="#000"');
  });
});
