import { describe, expect, it } from 'vitest';
import { crc32, createZip } from './zip';

describe('zip writer', () => {
  it('computes CRC32 for known data', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it('writes local headers, central directory and end record', () => {
    const zip = createZip(
      [
        { name: 'a.txt', content: 'hello' },
        { name: 'dir/b.bin', content: new Uint8Array([1, 2, 3]) },
      ],
      new Date(2026, 0, 2, 3, 4, 6)
    );
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const firstNameLen = view.getUint16(26, true);
    expect(new TextDecoder().decode(zip.slice(30, 30 + firstNameLen))).toBe('a.txt');
    expect(view.getUint32(14, true)).toBe(crc32(new TextEncoder().encode('hello')));
    expect(zip.slice(30 + firstNameLen, 30 + firstNameLen + 5)).toEqual(new TextEncoder().encode('hello'));

    const eocd = zip.length - 22;
    expect(view.getUint32(eocd, true)).toBe(0x06054b50);
    expect(view.getUint16(eocd + 10, true)).toBe(2);
    const centralOffset = view.getUint32(eocd + 16, true);
    expect(view.getUint32(centralOffset, true)).toBe(0x02014b50);
    expect(view.getUint32(centralOffset + 42, true)).toBe(0);
  });
});
