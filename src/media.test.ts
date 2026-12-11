// Every file in public/ must be used by the site, and every file the site refers to must exist.
// Keeps unused media out of the repository and the deploy.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clips, controllerScreen, stills } from './media';

const ROOT = join(__dirname, '..');
const PUBLIC = join(ROOT, 'public');
/** Read by Cloudflare, not served. */
const CONFIG_FILES = new Set(['/_headers']);

function publicFiles(dir = PUBLIC): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? publicFiles(full) : [`/${relative(PUBLIC, full).split(sep).join('/')}`];
  });
}

/** Paths the site requests: from media.ts, and root-relative URLs in index.html (favicon, share image). */
function referencedFiles(): Set<string> {
  const fromMedia = [
    ...Object.values(clips).flatMap((c) => [c.src, c.poster]),
    ...Object.values(stills).map((s) => s.src),
    controllerScreen.src,
  ];
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const fromHtml = [...html.matchAll(/(?:href|content)="(\/[^"/][^"]*\.[a-z0-9]+)"/g)].map((m) => m[1]);
  return new Set([...fromMedia, ...fromHtml]);
}

describe('public files', () => {
  const served = publicFiles().filter((f) => !CONFIG_FILES.has(f));
  const referenced = referencedFiles();

  it('has no file the site does not use', () => {
    expect(served.filter((f) => !referenced.has(f))).toEqual([]);
  });

  it('has every file the site refers to', () => {
    expect([...referenced].filter((f) => !served.includes(f))).toEqual([]);
  });
});
