const path = require('path');
const fs = require('fs');

// pdfjs-dist is ESM-only, so it's loaded via dynamic import() from this CommonJS module.
// It's actively maintained and handles modern PDF exports (Word/Google Docs/Canva/LinkedIn)
// far more reliably than older, unmaintained text-extraction libraries.
async function extractPdfText(filePath) {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(filePath));
  const standardFontDataUrl = path.join(path.dirname(require.resolve('pdfjs-dist/package.json')), 'standard_fonts') + path.sep;

  const doc = await pdfjsLib.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    standardFontDataUrl,
  }).promise;

  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item) => item.str).join(' ') + '\n';
  }
  return text;
}

module.exports = { extractPdfText };
