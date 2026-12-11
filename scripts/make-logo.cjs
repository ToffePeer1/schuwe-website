// Turns the logo's two words into SVG outlines (Space Grotesk), placed exactly where the brand
// artwork (1200 x 600) has them. Writes src/components/logoPaths.ts.
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const project = process.argv[2];
const files = path.join(project, 'node_modules/@fontsource/space-grotesk/files');
const load = (f) => { const b = fs.readFileSync(path.join(files, f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const bold = load('space-grotesk-latin-700-normal.woff');
const light = load('space-grotesk-latin-300-normal.woff');

/** Outline of `text` with its left edge at x, baseline at y, scaled so it spans `width`. */
function outline(font, text, x, y, width, trackingEm) {
  const size = 100;
  const glyphs = font.stringToGlyphs(text);
  // Natural advance width with tracking at size 100.
  let advance = 0;
  glyphs.forEach((g, i) => {
    advance += (g.advanceWidth / font.unitsPerEm) * size;
    if (i < glyphs.length - 1) advance += trackingEm * size;
  });
  // Ink width: from the first glyph's left bearing to the last glyph's right edge.
  const first = glyphs[0].getBoundingBox();
  const last = glyphs[glyphs.length - 1];
  const lastBox = last.getBoundingBox();
  const lsb = (first.x1 / font.unitsPerEm) * size;
  const rsb = ((last.advanceWidth - lastBox.x2) / font.unitsPerEm) * size;
  const ink = advance - lsb - rsb;
  const scale = width / ink;
  const fontSize = size * scale;
  let pen = x - lsb * scale;
  const parts = [];
  glyphs.forEach((g) => {
    parts.push(g.getPath(pen, y, fontSize).toPathData(2));
    pen += (g.advanceWidth / font.unitsPerEm) * fontSize + trackingEm * fontSize;
  });
  return { d: parts.join(''), fontSize: Math.round(fontSize * 10) / 10 };
}

// Positions measured on the brand artwork: "Schuwe" ink from x 170 to 855 on baseline 310,
// "Lichtoplossingen" from x 248 to 950 on baseline 420. Brand guide: Schuwe tracking slightly tight.
const name = outline(bold, 'Schuwe', 170, 310, 685, -0.01);
const sub = outline(light, 'Lichtoplossingen', 248, 420, 702, 0);

const ts = `// Generated from Space Grotesk by scripts/make-logo.cjs (npm run logo): the logo's words as outlines,
// so the logo is a real vector drawing and does not depend on a loaded font.
// Coordinates are those of the 1200 x 600 brand artwork.
export const NAME_PATH = '${name.d}';
export const SUBTITLE_PATH = '${sub.d}';
`;
fs.writeFileSync(path.join(project, 'src/components/logoPaths.ts'), ts);

console.log(`Wrote src/components/logoPaths.ts (Schuwe ${name.fontSize}px, Lichtoplossingen ${sub.fontSize}px at 1200 x 600)`);
