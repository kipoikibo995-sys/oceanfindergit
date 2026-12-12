#!/usr/bin/env node
/* Makes a coloring book interior PDF from the command line (same engine as the web page).

   node make-coloring.js --title "Calm Mandalas" --source mandala --level medium --count 40 --out "<folder>"
   node make-coloring.js --title "Ocean Animals Coloring Book" --source own --images "<folder with PNG or JPG files>" --out "<folder>"

   Prints one JSON object: { ok, file, pages, pictures, seed, kdp, warnings, link }.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const fs = require('fs');
const path = require('path');
const { run } = require('./shared/cli.js');
const Coloring = require('./coloring/coloring.js');

const sources = Coloring.SOURCES.map(s => s.id);

run({
  page: 'coloring/index.html',
  presets: Coloring.PRESETS,
  options: ['source', 'level', 'count', 'images', 'seed'],
  flags: ['two-sided', 'border', 'no-test-page', 'numbers'],
  noPages: true,
  trim: '8.5x11',
  build: Coloring.build,
  help: `Usage: node make-coloring.js --title "..." --source <source> [options]
  --source     ${sources.join(', ')}   (own = the customer's pictures; the others are drawn by this tool)
  --level      ${Coloring.LEVELS.join(', ')}   (default medium; simple = thick lines and big areas, for children)
  --count      mandala, pattern, mix: how many pictures   (default 40; ${Coloring.MAX_PICTURES} at most)
  --images     own: a folder of PNG or JPG files, one picture per page, in file-name order
  --seed       a number; the same seed draws the same pictures again   (default: a new one each run)
  --two-sided  print a picture on both sides of each sheet   (default: one side, empty back)
  --border     a frame around every picture
  --no-test-page  leave out the page for trying colors
  --numbers    print page numbers   (default: none)
  --preset     start from: ${Coloring.PRESETS.map(p => p.id).join(', ')}
  The page count is worked out from the number of pictures.`,
  fill(a, o) {
    if (a.source != null) {
      if (!sources.includes(a.source)) throw new Error('Unknown source "' + a.source + '". Use one of: ' + sources.join(', '));
      o.source = a.source;
    }
    if (!o.source) o.source = a.images ? 'own' : null;
    if (!o.source) throw new Error('--source is missing (or use --preset).');
    if (a.level != null) {
      if (!Coloring.LEVELS.includes(a.level)) throw new Error('--level is ' + Coloring.LEVELS.join(', ') + '.');
      o.level = a.level;
    }
    if (o.source === 'own') {
      if (a.count != null) throw new Error('--count is not used with your own pictures: there is one page per file.');
      if (!a.images) throw new Error('--images is missing: the folder with the PNG or JPG files.');
      if (!fs.existsSync(a.images) || !fs.statSync(a.images).isDirectory()) throw new Error('--images folder not found: ' + a.images);
      const names = fs.readdirSync(a.images).filter(n => /\.(png|jpe?g)$/i.test(n)).sort((x, y) => x.localeCompare(y, 'en', { numeric: true }));
      if (!names.length) throw new Error('No PNG or JPG files in ' + a.images);
      o.images = names.map(n => ({ name: n, bytes: new Uint8Array(fs.readFileSync(path.join(a.images, n))) }));
    } else {
      if (a.images) throw new Error('--images goes with --source own.');
      if (a.count != null) { o.count = parseInt(a.count, 10); if (!(o.count > 0)) throw new Error('--count must be a number.'); }
    }
    o.seed = a.seed != null ? parseInt(a.seed, 10) : (Date.now() % 2147483647) + 1;
    if (!(o.seed > 0)) throw new Error('--seed must be a number above 0.');
    o.oneSided = !a['two-sided'];
    o.border = !!a.border;
    o.testPage = !a['no-test-page'];
    o.pageNumbers = !!a.numbers;
    return [];
  },
  report(o, book) { return book.source === 'own' ? { pictures: book.count } : { pictures: book.count, seed: book.seed }; },
  query(o, book) {
    const q = { source: book.source };
    if (book.source !== 'own') { q.level = book.level; q.count = String(book.count); q.seed = String(book.seed); }
    if (!book.oneSided) q.sides = '2';
    if (o.border) q.border = '1';
    if (!o.testPage) q.test = '0';
    if (o.pageNumbers) q.numbers = '1';
    return q;
  }
});
