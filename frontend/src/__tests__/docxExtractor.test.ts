import { describe, expect, it } from 'vitest';
import { extractDocxTextFromBytes, extractTextFromUploadedFile } from '../utils/docxExtractor';

/**
 * Builds a minimal valid uncompressed (method 0) ZIP buffer containing a single file,
 * matching the standard ZIP/DOCX structure so tests verify real binary parsing.
 */
function buildStoredZip(fileName: string, contentUtf8: string): Uint8Array {
  const encoder = new TextEncoder();
  const nameBytes = encoder.encode(fileName);
  const dataBytes = encoder.encode(contentUtf8);

  const localHeader = new Uint8Array(30 + nameBytes.length);
  const ldv = new DataView(localHeader.buffer);
  ldv.setUint32(0, 0x04034b50, true);
  ldv.setUint16(4, 20, true);
  ldv.setUint16(8, 0, true); // stored (no compression)
  ldv.setUint32(18, dataBytes.length, true);
  ldv.setUint32(22, dataBytes.length, true);
  ldv.setUint16(26, nameBytes.length, true);
  localHeader.set(nameBytes, 30);

  const centralOffset = localHeader.length + dataBytes.length;
  const centralHeader = new Uint8Array(46 + nameBytes.length);
  const cdv = new DataView(centralHeader.buffer);
  cdv.setUint32(0, 0x02014b50, true);
  cdv.setUint16(4, 20, true);
  cdv.setUint16(6, 20, true);
  cdv.setUint16(10, 0, true);
  cdv.setUint32(20, dataBytes.length, true);
  cdv.setUint32(24, dataBytes.length, true);
  cdv.setUint16(28, nameBytes.length, true);
  cdv.setUint32(42, 0, true);
  centralHeader.set(nameBytes, 46);

  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  edv.setUint32(0, 0x06054b50, true);
  edv.setUint16(8, 1, true);
  edv.setUint16(10, 1, true);
  edv.setUint32(12, centralHeader.length, true);
  edv.setUint32(16, centralOffset, true);

  const full = new Uint8Array(localHeader.length + dataBytes.length + centralHeader.length + eocd.length);
  let pos = 0;
  full.set(localHeader, pos); pos += localHeader.length;
  full.set(dataBytes, pos); pos += dataBytes.length;
  full.set(centralHeader, pos); pos += centralHeader.length;
  full.set(eocd, pos);
  return full;
}

describe('docxExtractor', () => {
  it('extracts Arabic & English paragraphs and tables from a real .docx ZIP buffer', async () => {
    const sampleDocXml = `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:t>اليوم 1: صدر وترايسبس</w:t></w:r></w:p>
          <w:tbl>
            <w:tr>
              <w:tc><w:p><w:r><w:t>Bench Press</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:t>4</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:t>8-10</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
          <w:p><w:r><w:t>Incline DB Press &amp; Cable Fly</w:t></w:r></w:p>
        </w:body>
      </w:document>`;

    const zipBytes = buildStoredZip('word/document.xml', sampleDocXml);
    const extracted = await extractDocxTextFromBytes(zipBytes);

    expect(extracted).toContain('اليوم 1: صدر وترايسبس');
    expect(extracted).toContain('Bench Press');
    expect(extracted).toContain('Incline DB Press & Cable Fly');
  });

  it('extracts plain UTF-8 Arabic & English .txt Data URLs accurately', async () => {
    const sampleTxt = 'اليوم 1: ظهر\nسحب عالي للظهر | 4 | 12';
    const utf8Bytes = new TextEncoder().encode(sampleTxt);
    let binary = '';
    utf8Bytes.forEach((b) => { binary += String.fromCharCode(b); });
    const dataUrl = `data:text/plain;base64,${btoa(binary)}`;

    const result = await extractTextFromUploadedFile(dataUrl, 'plan.txt');
    expect(result).toBe(sampleTxt);
  });
});
