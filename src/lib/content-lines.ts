// Text escaping and UTF-8 line folding shared by calendar exports and the office contact card.
export function escapeText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|[\r\n]/g, '\\n');
}

const utf8 = new TextEncoder();

export function fold(line: string): string {
  const lines: string[] = [];
  let chunk = '';
  let bytes = 0;
  // Iteration is by Unicode code point rather than UTF-16 code unit.
  for (const char of line) {
    const size = utf8.encode(char).length;
    if (bytes + size > 75) {
      lines.push(chunk);
      chunk = ' ';
      bytes = 1;
    }
    chunk += char;
    bytes += size;
  }
  return [...lines, chunk].join('\r\n');
}
