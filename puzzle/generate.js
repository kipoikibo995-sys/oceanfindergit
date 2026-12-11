/* Puzzle generators: sudoku, word search, maze. No drawing here.
   Every generator takes a random function made from a seed, so the same seed gives the same book. */
(function (root) {
  'use strict';

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  // ---------------------------------------------------------------- sudoku
  var CLUES = { easy: 42, medium: 34, hard: 28 };
  function bits(m) { var n = 0; while (m) { m &= m - 1; n++; } return n; }

  // Fills the empty cells of g (81 numbers, 0 = empty). Counts solutions up to limit;
  // with order (a random function) it stops at the first one and leaves it in g.
  function sudokuSolve(g, limit, order) {
    var rows = [0, 0, 0, 0, 0, 0, 0, 0, 0], cols = rows.slice(), boxes = rows.slice(), i, count = 0;
    for (i = 0; i < 81; i++) if (g[i]) { var bit = 1 << g[i]; rows[(i / 9) | 0] |= bit; cols[i % 9] |= bit; boxes[((i / 27) | 0) * 3 + (((i % 9) / 3) | 0)] |= bit; }
    function go() {
      var best = -1, bestMask = 0, bestN = 10;
      for (var k = 0; k < 81; k++) {
        if (g[k]) continue;
        var m = ~(rows[(k / 9) | 0] | cols[k % 9] | boxes[((k / 27) | 0) * 3 + (((k % 9) / 3) | 0)]) & 0x3FE, n = bits(m);
        if (n === 0) return false;
        if (n < bestN) { best = k; bestMask = m; bestN = n; if (n === 1) break; }
      }
      if (best < 0) { count++; return true; }
      var r = (best / 9) | 0, c = best % 9, b = ((best / 27) | 0) * 3 + ((c / 3) | 0);
      var vals = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      if (order) shuffle(vals, order);
      for (var v = 0; v < 9; v++) {
        var bt = 1 << vals[v];
        if (!(bestMask & bt)) continue;
        g[best] = vals[v]; rows[r] |= bt; cols[c] |= bt; boxes[b] |= bt;
        var found = go();
        if (found && order) return true;
        g[best] = 0; rows[r] &= ~bt; cols[c] &= ~bt; boxes[b] &= ~bt;
        if (count >= limit) return false;
      }
      return false;
    }
    go();
    return count;
  }

  // -> { puzzle: [81], solution: [81], clues } with exactly one solution
  function sudoku(r, difficulty) {
    var solution = new Array(81).fill(0);
    sudokuSolve(solution, 1, r);
    var puzzle = solution.slice(), clues = 81, target = CLUES[difficulty] || CLUES.medium;
    var order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), r);
    for (var i = 0; i < 81 && clues > target; i++) {
      var k = order[i], keep = puzzle[k];
      puzzle[k] = 0;
      if (sudokuSolve(puzzle.slice(), 2) === 1) clues--; else puzzle[k] = keep;
    }
    return { puzzle: puzzle, solution: solution, clues: clues };
  }

  // ---------------------------------------------------------------- word search
  var SIZE = { easy: 12, medium: 15, hard: 17 };
  var DIRS = {
    easy: [[0, 1], [1, 0]],
    medium: [[0, 1], [1, 0], [1, 1], [-1, 1]],
    hard: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]
  };
  var MAX_SIZE = 20, MAX_WORDS = 24;

  // "Ice cream" -> { show: 'ICE CREAM', letters: 'ICECREAM' }
  function cleanWord(w) {
    var show = String(w).toUpperCase().replace(/[^A-Z '\-]/g, '').replace(/\s+/g, ' ').trim();
    return { show: show, letters: show.replace(/[^A-Z]/g, '') };
  }

  // words: strings -> { size, grid: [size*size letters], placed: [{show, r, c, dr, dc, len}], dropped: [strings] }
  function wordSearch(r, words, difficulty) {
    var dirs = DIRS[difficulty] || DIRS.medium, dropped = [], seen = {};
    var list = [];
    words.forEach(function (w) {
      var c = cleanWord(w);
      if (c.letters.length < 3 || seen[c.letters]) { if (c.letters.length && !seen[c.letters]) dropped.push(c.show); return; }
      if (c.letters.length > MAX_SIZE || list.length >= MAX_WORDS) { dropped.push(c.show); return; }
      seen[c.letters] = true; list.push(c);
    });
    var longest = list.reduce(function (m, c) { return Math.max(m, c.letters.length); }, 0);
    var size = Math.max(SIZE[difficulty] || SIZE.medium, longest);
    var grid = new Array(size * size).fill(''), placed = [];
    list.slice().sort(function (a, b) { return b.letters.length - a.letters.length; }).forEach(function (w) {
      var L = w.letters.length;
      for (var tries = 0; tries < 300; tries++) {
        var d = dirs[Math.floor(r() * dirs.length)], dr = d[0], dc = d[1];
        var r0 = Math.floor(r() * size), c0 = Math.floor(r() * size);
        var r1 = r0 + dr * (L - 1), c1 = c0 + dc * (L - 1);
        if (r1 < 0 || r1 >= size || c1 < 0 || c1 >= size) continue;
        var ok = true, i;
        for (i = 0; i < L; i++) { var ch = grid[(r0 + dr * i) * size + c0 + dc * i]; if (ch && ch !== w.letters[i]) { ok = false; break; } }
        if (!ok) continue;
        for (i = 0; i < L; i++) grid[(r0 + dr * i) * size + c0 + dc * i] = w.letters[i];
        placed.push({ show: w.show, letters: w.letters, r: r0, c: c0, dr: dr, dc: dc, len: L });
        return;
      }
      dropped.push(w.show);
    });
    for (var k = 0; k < grid.length; k++) if (!grid[k]) grid[k] = String.fromCharCode(65 + Math.floor(r() * 26));
    placed.sort(function (a, b) { return a.show < b.show ? -1 : 1; });
    return { size: size, grid: grid, placed: placed, dropped: dropped };
  }

  // ---------------------------------------------------------------- maze
  var MAZE_COLS = { easy: 10, medium: 16, hard: 24 };

  // -> { cols, rows, right: [cell has a wall on its right], down: [...], path: [cell indexes from start to finish] }
  // Start is the top-left cell (open at the top), finish the bottom-right cell (open at the bottom).
  function maze(r, cols, rows) {
    var n = cols * rows, right = new Array(n).fill(true), down = new Array(n).fill(true);
    var seen = new Array(n).fill(false), stack = [0];
    seen[0] = true;
    while (stack.length) {
      var cur = stack[stack.length - 1], cr = (cur / cols) | 0, cc = cur % cols, opts = [];
      if (cr > 0 && !seen[cur - cols]) opts.push(cur - cols);
      if (cr < rows - 1 && !seen[cur + cols]) opts.push(cur + cols);
      if (cc > 0 && !seen[cur - 1]) opts.push(cur - 1);
      if (cc < cols - 1 && !seen[cur + 1]) opts.push(cur + 1);
      if (!opts.length) { stack.pop(); continue; }
      var nx = opts[Math.floor(r() * opts.length)];
      if (nx === cur + 1) right[cur] = false;
      else if (nx === cur - 1) right[nx] = false;
      else if (nx === cur + cols) down[cur] = false;
      else down[nx] = false;
      seen[nx] = true; stack.push(nx);
    }
    // shortest way through, breadth first
    var from = new Array(n).fill(-1), queue = [0], qi = 0;
    from[0] = 0;
    while (qi < queue.length) {
      var q = queue[qi++], qr = (q / cols) | 0, qc = q % cols;
      if (q === n - 1) break;
      var next = [];
      if (qc < cols - 1 && !right[q]) next.push(q + 1);
      if (qc > 0 && !right[q - 1]) next.push(q - 1);
      if (qr < rows - 1 && !down[q]) next.push(q + cols);
      if (qr > 0 && !down[q - cols]) next.push(q - cols);
      next.forEach(function (x) { if (from[x] < 0) { from[x] = q; queue.push(x); } });
    }
    var path = [n - 1];
    while (path[path.length - 1] !== 0) path.push(from[path[path.length - 1]]);
    path.reverse();
    return { cols: cols, rows: rows, right: right, down: down, path: path };
  }

  var api = { rng: rng, shuffle: shuffle, sudoku: sudoku, sudokuSolve: sudokuSolve, wordSearch: wordSearch, cleanWord: cleanWord, maze: maze, MAZE_COLS: MAZE_COLS, MAX_WORDS: MAX_WORDS };
  root.OceanPuzzleGen = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
