#!/usr/bin/env node
/* Makes a puzzle book interior PDF from the command line (same engine as the web page).

   node make-puzzle.js --title "Sudoku for Seniors" --type sudoku --difficulty easy --count 100 --out "<folder>"
   node make-puzzle.js --title "Fishing Word Search" --type wordsearch --lists-file lists.txt --out "<folder>"
   node make-puzzle.js --title "Mazes for Rainy Days" --type maze --count 60 --out "<folder>"

   Prints one JSON object: { ok, file, pages, puzzles, seed, kdp, warnings, link }.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const fs = require('fs');
const { run } = require('./shared/cli.js');
const Puzzle = require('./puzzle/puzzle.js');

const types = Puzzle.TYPES.map(t => t.id);

run({
  page: 'puzzle/index.html',
  presets: Puzzle.PRESETS,
  options: ['type', 'difficulty', 'count', 'lists', 'lists-file', 'seed'],
  noPages: true,
  build: Puzzle.build,
  help: `Usage: node make-puzzle.js --title "..." --type <type> [options]
  --type       ${types.join(', ')}
  --difficulty ${Puzzle.LEVELS.join(', ')}   (default medium)
  --count      sudoku and maze: how many puzzles   (default 100 sudoku, 60 mazes; 300 at most)
  --lists      word search: one puzzle per list, lists separated by ;   "Animals: lion, tiger, zebra; Fruits: apple, pear"
  --lists-file word search: a text file with one "Title: word, word, word" per line (best for a whole book)
  --seed       a number; the same seed makes the same puzzles again   (default: a new one each run)
  --preset     start from: ${Puzzle.PRESETS.map(p => p.id).join(', ')}
  The page count is worked out from the number of puzzles (one per page, plus solutions).`,
  fill(a, o) {
    if (a.type != null) {
      if (!types.includes(a.type)) throw new Error('Unknown type "' + a.type + '". Use one of: ' + types.join(', '));
      if (a.type !== o.type) { delete o.lists; delete o.count; }
      o.type = a.type;
    }
    if (!o.type) throw new Error('--type is missing (or use --preset).');
    if (a.difficulty != null) {
      if (!Puzzle.LEVELS.includes(a.difficulty)) throw new Error('--difficulty is easy, medium or hard.');
      o.difficulty = a.difficulty;
    }
    if (a.count != null) { o.count = parseInt(a.count, 10); if (!(o.count > 0)) throw new Error('--count must be a number.'); }
    if (a['lists-file'] != null) {
      if (!fs.existsSync(a['lists-file'])) throw new Error('--lists-file not found: ' + a['lists-file']);
      o.lists = fs.readFileSync(a['lists-file'], 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
    } else if (a.lists != null) o.lists = a.lists.split(';');
    if (o.type === 'wordsearch') {
      if (!Puzzle.parseLists(o.lists).length) throw new Error('Word search needs --lists or --lists-file with at least one "Title: word, word, word".');
      if (a.count != null) throw new Error('--count is not used for word search: there is one puzzle per list.');
    }
    o.seed = a.seed != null ? parseInt(a.seed, 10) : (Date.now() % 2147483647) + 1;
    if (!(o.seed > 0)) throw new Error('--seed must be a number above 0.');
    return [];
  },
  report(o, book) { return { puzzles: book.count, seed: book.seed }; },
  query(o, book) {
    const q = { type: book.type, difficulty: book.level, seed: String(book.seed) };
    if (book.type === 'wordsearch') q.lists = Puzzle.parseLists(o.lists).map(l => (l.title ? l.title + ': ' : '') + l.words.join(', ')).join(';');
    else q.count = String(book.count);
    return q;
  }
});
