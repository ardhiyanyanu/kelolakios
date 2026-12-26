import { printFileExtension } from '@kelolakios/shared';

/** How many bytes `isRealFile` needs. */
export const HEAD_BYTES = 1024;

const JPG = Buffer.from([0xff, 0xd8, 0xff]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
const OLD_OFFICE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0]);

/**
 * Whether the start of a file fits its name. A photo or an Office file with the
 * ending of another kind of photo or Office file still opens, so it passes.
 */
export function isRealFile(name: string, head: Buffer): boolean {
  const startsWith = (...starts: Buffer[]) =>
    starts.some((start) => head.subarray(0, start.length).equals(start));
  switch (printFileExtension(name)) {
    case 'pdf':
      // Some programs write a few bytes before it.
      return head.subarray(0, HEAD_BYTES).includes('%PDF-');
    case 'jpg':
    case 'jpeg':
    case 'png':
      return startsWith(JPG, PNG);
    case undefined:
      return false;
    default:
      return startsWith(ZIP, OLD_OFFICE);
  }
}
