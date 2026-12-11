// Turns the logo's two words into SVG outlines (Space Grotesk), placed exactly where the brand
// artwork (1200 x 600) has them. Writes src/components/logoPaths.ts and public/logo*.svg.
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

// Beams as in Logo.tsx.
const SRC = { x: 890, y: 312, r: 22 };
const beams = [[925, 178], [977, 195], [1012, 247], [1020, 312]].map(([x, y]) => {
  const dx = x - SRC.x, dy = y - SRC.y, len = Math.hypot(dx, dy), gap = SRC.r + 9;
  return `<line x1="${(SRC.x + (dx / len) * gap).toFixed(1)}" y1="${(SRC.y + (dy / len) * gap).toFixed(1)}" x2="${x}" y2="${y}"/>`;
}).join('');
const mark = (ink) => `<g stroke="#FF2E93" stroke-width="7" stroke-linecap="round">${beams}</g><circle cx="${SRC.x}" cy="${SRC.y}" r="${SRC.r}" fill="${ink}"/>`;
const svg = (viewBox, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="Schuwe Lichtoplossingen">${bg ? `<rect x="0" y="0" width="1200" height="600" fill="${bg}"/>` : ''}${body}</svg>\n`;

const full = (ink) => `<path fill="${ink}" d="${name.d}"/>${mark(ink)}<path fill="#25E5FF" d="${sub.d}"/>`;
fs.writeFileSync(path.join(project, 'public/logo.svg'), svg('160 160 880 285', full('#FFFFFF')));
fs.writeFileSync(path.join(project, 'public/logo-on-light.svg'), svg('160 160 880 285', full('#0B0B14')));
fs.writeFileSync(path.join(project, 'public/logo-card.svg'), svg('0 0 1200 600', full('#FFFFFF'), '#0B0B14'));
console.log('Schuwe font size', name.fontSize, '· Lichtoplossingen font size', sub.fontSize);
