import { expect, it } from 'vitest';
import { isRealFile } from './file-kind.js';

const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const zip = Buffer.from('PK\x03\x04');

it.each([
  ['a.pdf', Buffer.from('%PDF-1.7'), true],
  ['a.pdf', Buffer.from('\n\n%PDF-1.4'), true],
  ['a.pdf', Buffer.from('<html>'), false],
  ['a.pdf', Buffer.alloc(0), false],
  ['a.JPG', jpg, true],
  ['a.png', jpg, true],
  ['a.png', zip, false],
  ['a.docx', zip, true],
  ['a.xls', Buffer.from([0xd0, 0xcf, 0x11, 0xe0]), true],
  ['a.docx', Buffer.from('MZ'), false],
  ['a.exe', zip, false],
])('%s starting with %s: %s', (name, head, expected) => {
  expect(isRealFile(name, head)).toBe(expected);
});
