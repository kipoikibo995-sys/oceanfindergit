// Builds log books and journals and checks each PDF against the KDP rules in shared/kdp.js.
// Run: node test/check.mjs      (sample PDFs land in test/out/)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const PDFLib = require('../vendor/pdf-lib.min.js');
const fontkit = require('../vendor/fontkit.umd.min.js');
const fonts = require('../vendor/inter-font.js');
const KDP = require('../shared/kdp.js');
const Render = require('../shared/render.js');
const Logbook = require('../logbook/logbook.js');
const Journal = require('../journal/journal.js');
const Puzzle = require('../puzzle/puzzle.js');
const Gen = require('../puzzle/generate.js');

const out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });
let failed = 0;
const fail = (name, msg) => { failed++; console.log('FAIL ' + name + ': ' + msg); };

const cases = [];
for (const p of Logbook.PRESETS) cases.push({ ...p, trim: '6x9', pages: 120 });
for (const p of Journal.PRESETS) cases.push({ ...p, id: 'journal-' + p.id, maker: Journal, trim: '6x9', pages: 120 });
for (const st of Journal.STYLES) for (const trim of ['5x8', '8.5x11']) cases.push({ id: 'journal-' + st.id, maker: Journal, title: st.name, style: st.id, trim, pages: trim === '5x8' ? 24 : 590, weekStart: 'sun', spacing: 'narrow', prompts: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'] });
for (const p of Puzzle.PRESETS) for (const [trim, difficulty, seed] of [['6x9', 'medium', 11], ['5x8', 'easy', 12], ['8.5x11', 'hard', 13]]) cases.push({ ...p, id: 'puzzle-' + p.id + '-' + difficulty, maker: Puzzle, trim, difficulty, seed });
cases.push({ id: 'puzzle-few', maker: Puzzle, title: 'Tiny', type: 'wordsearch', seed: 5, trim: '6x9', lists: ['Pets: cat, dog, ox, hamster, a-very-long-word-that-cannot-fit-anywhere, cat', 'no title, just, some, words, here, okay'] });
cases.push({ id: 'puzzle-many', maker: Puzzle, title: 'Many', type: 'sudoku', count: 5000, seed: 6, trim: '8.5x11' });
cases.push({ id: 'puzzle-odd', maker: Puzzle, title: 'Odd', type: 'maze', count: 31, seed: 7, trim: '7x10', difficulty: 'hard' });
const full = { author: 'A Very Long Pen Name For An Author Of Many Books', year: 2026, about: ['First paragraph about the author, long enough to wrap over more than one line on a small page.', 'Second paragraph.'], alsoBy: ['Book one', 'Book two', 'Book three'] };
const bare = { copyrightPage: false, howTo: false, contentsPage: false, thanksPage: false };
cases.push({ ...Logbook.PRESETS[1], ...full, id: 'extras-full-log', trim: '5x8', pages: 24 });
cases.push({ ...Logbook.PRESETS[1], ...bare, id: 'extras-bare-log', trim: '6x9', pages: 24 });
cases.push({ ...Journal.PRESETS[3], ...full, howTo: ['My own how-to text.'], id: 'extras-full-journal', maker: Journal, trim: '8.5x11', pages: 50 });
cases.push({ ...Journal.PRESETS[5], ...bare, id: 'extras-bare-journal', maker: Journal, trim: '6x9', pages: 30 });
cases.push({ ...Puzzle.PRESETS[0], ...full, id: 'extras-full-puzzle', maker: Puzzle, trim: '5x8', count: 30, seed: 3 });
cases.push({ ...Puzzle.PRESETS[2], ...bare, id: 'extras-bare-puzzle', maker: Puzzle, trim: '6x9', count: 30, seed: 4 });
cases.push({ ...Logbook.PRESETS[1], trim: '8.5x11', pages: 200 });
cases.push({ ...Logbook.PRESETS[2], trim: '5x8', pages: 24 });
cases.push({ ...Logbook.PRESETS[3], trim: '8.5x11', pages: 9999 });   // must clamp to 590
cases.push({ ...Logbook.PRESETS[4], trim: '6x9', pages: 827 });       // must become even, widest gutter
cases.push({ id: 'long', title: 'The Extraordinarily Long Title Of A Very Specific Saltwater Kayak Fishing Log Book For Beginners', subtitle: 'A subtitle that also runs long enough to need more than a single line on the title page', fields: ['Date', 'Location', 'Weather', 'Tide', 'Moon', 'Partner'], columns: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'Notes | 3'], trim: '5x8', pages: 151, rows: 40 });

for (const c of cases) {
  const name = `${c.id} ${c.trim} ${c.pages || ''}`;
  const book = (c.maker || Logbook).build(c);
  const s = book.setup, t = s.trim;
  const { bytes, cut } = await Render.toPdf(book, { PDFLib, fontkit, fonts });
  fs.writeFileSync(path.join(out, c.id + '-' + book.fileName), bytes);
  if (book.pages.some((_, i) => i > 0 && Render.flat(book, i).length < 3)) fail(name, 'a page is almost empty');

  // 0. puzzles: every answer in the book is right
  for (const it of book.items || []) {
    if (book.type === 'sudoku') {
      if (Gen.sudokuSolve(it.puzzle.slice(), 2) !== 1) fail(name, 'a sudoku does not have exactly one solution');
      const full = it.puzzle.slice(); Gen.sudokuSolve(full, 1, () => 0.5);
      if (full.join('') !== it.solution.join('')) fail(name, 'a printed sudoku solution is wrong');
    } else if (book.type === 'wordsearch') {
      for (const p of it.placed) {
        let s = ''; for (let i = 0; i < p.len; i++) s += it.grid[(p.r + p.dr * i) * it.size + p.c + p.dc * i];
        if (s !== p.letters) fail(name, 'word ' + p.show + ' is not where the solution says');
      }
      if (it.grid.some(ch => !/^[A-Z]$/.test(ch))) fail(name, 'a word search square is empty');
    } else if (book.type === 'maze') {
      const n = it.cols * it.rows; let ok = it.path[0] === 0 && it.path[it.path.length - 1] === n - 1;
      for (let i = 1; i < it.path.length; i++) {
        const a = it.path[i - 1], b = it.path[i];
        const open = b === a + 1 ? !it.right[a] : b === a - 1 ? !it.right[b] : b === a + it.cols ? !it.down[a] : b === a - it.cols ? !it.down[b] : false;
        if (!open) ok = false;
      }
      if (!ok) fail(name, 'a maze solution walks through a wall');
    }
  }
  if (book.type && (book.items.length !== book.count || book.pages.length !== book.setup.pages)) fail(name, 'puzzle or page count mismatch');

  // 0b. the extra pages are where the book says, and switched-off ones are gone
  const ix = book.index || {};
  if (c.id.startsWith('extras-bare') && (ix.copyright != null || ix.howto != null || ix.contents != null || ix.last != null)) fail(name, 'a switched-off page is still there');
  if (c.id.startsWith('extras-full')) {
    if (ix.copyright !== 1 || ix.last !== book.pages.length - 1 || ix.howto == null) fail(name, 'an extra page is missing');
    const words = i => Render.flat(book, i).filter(o => o.t === 'text').map(o => o.s).join(' ');
    if (!words(0).includes(c.author) || !words(1).includes('2026') || !words(ix.last).includes('Book three')) fail(name, 'author, year or book list is not printed');
  }

  // 1. page count: even, 24..max for the trim
  if (s.pages % 2 || s.pages < 24 || s.pages > t.maxPages) fail(name, 'page count ' + s.pages);
  const pdf = await PDFLib.PDFDocument.load(bytes);
  if (pdf.getPageCount() !== s.pages) fail(name, `PDF has ${pdf.getPageCount()} pages, expected ${s.pages}`);

  // 2. every page is exactly the trim size (no bleed)
  for (const pg of pdf.getPages()) {
    const { width, height } = pg.getSize();
    if (Math.abs(width - t.w * 72) > 0.01 || Math.abs(height - t.h * 72) > 0.01) { fail(name, `page size ${width}x${height}`); break; }
  }

  // 3. nothing inside KDP's minimum margins; line weight and font size at or above the minimum
  const gut = KDP.minGutter(s.pages) * 72, edge = 0.25 * 72, W = t.w * 72, H = t.h * 72;
  book.pages.forEach((_, i) => {
    const steps = Render.flat(book, i);
    const right = i % 2 === 0;
    const minX = right ? gut : edge, maxX = W - (right ? edge : gut);
    for (const o of steps) {
      const xs = o.t === 'line' ? [o.x1, o.x2] : o.t === 'rect' ? [o.x, o.x + o.w] : o.t === 'dot' ? [o.x - o.r, o.x + o.r] : [o.x];
      const ys = o.t === 'line' ? [o.y1, o.y2] : o.t === 'rect' ? [o.y, o.y + o.h] : o.t === 'dot' ? [o.y - o.r, o.y + o.r] : [o.y - o.size, o.y];
      if (Math.min(...xs) < minX - 0.01 || Math.max(...xs) > maxX + 0.01 || Math.min(...ys) < edge - 0.01 || Math.max(...ys) > H - edge + 0.01) {
        fail(name, `page ${i + 1}: ${o.t} outside the margins`); return;
      }
      if (o.t === 'text' && o.size < KDP.MIN_FONT_PT) { fail(name, 'font under 7 pt'); return; }
    }
  });

  // 4. both fonts are embedded in the file
  let embedded = 0;
  for (const [, obj] of pdf.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFLib.PDFDict && obj.has(PDFLib.PDFName.of('FontFile2'))) embedded++;
  }
  if (embedded < 2) fail(name, 'fonts not embedded (' + embedded + ')');

  console.log(`ok   ${name} -> ${s.pages} pages, ${(bytes.length / 1024).toFixed(0)} KB, gutter ${book.margins.inside} in` +
    (cut.length ? `, CUT TEXT: ${[...new Set(cut)].join(' / ')}` : '') + (book.warnings.length ? `, warning: ${book.warnings[0]}` : ''));
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
