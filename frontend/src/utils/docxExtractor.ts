/**
 * Zero-dependency browser & Node extractor for .docx, .xlsx, .txt, and .csv workout files.
 * Parses ZIP local/central directory headers natively and inflates deflate-raw entries
 * via the Web Compression Streams API (DecompressionStream) — 0 KB external dependencies.
 */

interface ZipEntry {
  name: string;
  compressionMethod: number;
  compressedData: Uint8Array;
}

function decodeBase64ToBytes(rawInput: string): Uint8Array {
  const base64 = rawInput.includes(',') ? rawInput.split(',')[1] : rawInput;
  const cleaned = base64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

/**
 * Parses a ZIP buffer via the End-of-Central-Directory (EOCD) record,
 * which reliably works even when local headers use data descriptors (bit 3, common in Word/Excel).
 */
function parseZipEntries(bytes: Uint8Array): ZipEntry[] {
  const textDecoder = new TextDecoder('utf-8');
  // Search backwards for EOCD signature 0x06054b50
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    return [];
  }

  const totalEntries = readUint16LE(bytes, eocdOffset + 10);
  const centralDirOffset = readUint32LE(bytes, eocdOffset + 16);
  const entries: ZipEntry[] = [];

  let cursor = centralDirOffset;
  for (let i = 0; i < totalEntries && cursor + 46 <= bytes.length; i += 1) {
    if (readUint32LE(bytes, cursor) !== 0x02014b50) break;

    const compressionMethod = readUint16LE(bytes, cursor + 10);
    const compressedSize = readUint32LE(bytes, cursor + 20);
    const fileNameLen = readUint16LE(bytes, cursor + 28);
    const extraLen = readUint16LE(bytes, cursor + 30);
    const commentLen = readUint16LE(bytes, cursor + 32);
    const localHeaderOffset = readUint32LE(bytes, cursor + 42);

    const nameBytes = bytes.subarray(cursor + 46, cursor + 46 + fileNameLen);
    const name = textDecoder.decode(nameBytes);

    if (localHeaderOffset + 30 <= bytes.length && readUint32LE(bytes, localHeaderOffset) === 0x04034b50) {
      const localNameLen = readUint16LE(bytes, localHeaderOffset + 26);
      const localExtraLen = readUint16LE(bytes, localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const dataEnd = Math.min(bytes.length, dataStart + compressedSize);
      entries.push({
        name,
        compressionMethod,
        compressedData: bytes.subarray(dataStart, dataEnd),
      });
    }

    cursor += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

async function readZipEntryText(entry: ZipEntry): Promise<string> {
  const decoder = new TextDecoder('utf-8');
  if (entry.compressionMethod === 0) {
    return decoder.decode(entry.compressedData);
  }
  if (entry.compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(entry.compressedData.byteLength);
    copy.set(entry.compressedData);
    writer.write(copy).catch(() => {});
    writer.close().catch(() => {});
    const response = new Response(ds.readable);
    const buf = await response.arrayBuffer();
    return decoder.decode(buf);
  }
  return '';
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Extracts clean line-by-line workout text from a .docx binary buffer,
 * preserving paragraph breaks and joining table cells with ` | `.
 */
export async function extractDocxTextFromBytes(bytes: Uint8Array): Promise<string> {
  const entries = parseZipEntries(bytes);
  const docEntry = entries.find((e) => e.name.toLowerCase() === 'word/document.xml');
  if (!docEntry) return '';

  const xml = await readZipEntryText(docEntry);
  if (!xml) return '';

  // Convert Word tables cleanly: cells separated by ` | `, rows separated by newline
  const processed = xml
    .replace(/<w:tab[^>]*\/>/g, ' | ')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:tc>\s*<w:tc[^>]*>/g, ' | ')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '');

  const decoded = decodeXmlEntities(processed);
  return decoded
    .split('\n')
    .map((line) => line.replace(/\s*\|\s*/g, ' | ').replace(/[ \t]+/g, ' ').replace(/^\|\s*|\s*\|$/g, '').trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Extracts clean row-by-row text from an .xlsx workbook buffer.
 */
export async function extractXlsxTextFromBytes(bytes: Uint8Array): Promise<string> {
  const entries = parseZipEntries(bytes);
  const sharedEntry = entries.find((e) => e.name.toLowerCase() === 'xl/sharedstrings.xml');
  const sharedStrings: string[] = [];

  if (sharedEntry) {
    const sharedXml = await readZipEntryText(sharedEntry);
    const siMatches = sharedXml.match(/<si\b[^>]*>[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const textParts = Array.from(si.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)).map((m) =>
        decodeXmlEntities(m[1])
      );
      sharedStrings.push(textParts.join(''));
    }
  }

  const sheetEntries = entries
    .filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const lines: string[] = [];
  for (const sheet of sheetEntries) {
    const sheetXml = await readZipEntryText(sheet);
    const rowMatches = sheetXml.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) || [];
    for (const row of rowMatches) {
      const cellMatches = row.match(/<c\b[^>]*>[\s\S]*?<\/c>/g) || [];
      const rowValues: string[] = [];
      for (const cell of cellMatches) {
        const isShared = /\bt="s"/.test(cell);
        const isInline = /\bt="inlineStr"/.test(cell);
        if (isInline) {
          const inlineText = Array.from(cell.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g))
            .map((m) => decodeXmlEntities(m[1]))
            .join('');
          if (inlineText.trim()) rowValues.push(inlineText.trim());
        } else {
          const valMatch = cell.match(/<v>([\s\S]*?)<\/v>/);
          if (valMatch) {
            const rawVal = valMatch[1].trim();
            const resolved = isShared ? sharedStrings[parseInt(rawVal, 10)] || '' : rawVal;
            if (resolved.trim()) rowValues.push(resolved.trim());
          }
        }
      }
      if (rowValues.length > 0) {
        lines.push(rowValues.join(' | '));
      }
    }
  }

  return lines.join('\n');
}

/**
 * Extracts readable UTF-8 workout text from an uploaded Data URL or base64 payload
 * supporting .docx, .xlsx, .txt, and .csv files.
 */
export async function extractTextFromUploadedFile(
  fileBase64: string,
  fileName: string
): Promise<string> {
  const lower = (fileName || '').toLowerCase();
  const bytes = decodeBase64ToBytes(fileBase64);

  // Detect ZIP magic header PK\x03\x04
  const isZip = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

  if (lower.endsWith('.docx') || (isZip && !lower.endsWith('.xlsx'))) {
    const docxText = await extractDocxTextFromBytes(bytes);
    if (docxText.trim()) return docxText;
  }

  if (lower.endsWith('.xlsx') || isZip) {
    const xlsxText = await extractXlsxTextFromBytes(bytes);
    if (xlsxText.trim()) return xlsxText;
  }

  // Default: UTF-8 plain text (.txt, .csv, .md)
  return new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '').trim();
}
