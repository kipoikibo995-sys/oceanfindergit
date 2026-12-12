# Guide for the AI team: making a book for the customer

You make the book with one command, check the answer, then open the web page so the customer can look and change it.
Do not fill in the web form by hand and do not click Download yourself: the save window is not visible to you.

Three kinds are ready: log books (`make-logbook.js`, steps 1 to 4), journals & planners (`make-journal.js`) and puzzle books (`make-puzzle.js`), each with its own section at the end.
A log book is a table of entries; a journal is pages to write on; a planner is pages to plan a day, week or month.

## 1. Decide the book (from the niche the customer researched)
- **Title and subtitle**: use the customer's pick from the title ideas, or ask. Never use a brand, a character,
  a celebrity name or another author's title. If the trademark check flagged a word, leave it out.
- **Fields** (top of every page, filled in once per page): 1 to 3 short labels, the things that stay the same
  for the whole page. Examples: Date, Location, Weather, Vehicle, Week of.
- **Columns** (one row per entry): 4 to 7 on a 6x9 page, up to 9 on 8.5x11. Order them the way a person
  writes an entry: when, what, how much, notes last. Give text columns more width: `Notes|3`, `Description|4`.
  Number columns (Time, Weight, Amount) keep width 1.
- Keep every label short (one or two words). A long label is put on two lines; a label that still does not
  fit is cut and reported in `warnings`.
- **Trim**: `6x9` for most log books. `8.5x11` when there are 7 or more columns or the user writes a lot per row.
- **Pages**: 100 to 120 is usual. KDP needs 24 or more, and an even number.
- **Rows**: leave the default unless the customer asks. Fewer rows means more room to write.

## 2. Make the PDF
```
node make-logbook.js --title "Kayak Fishing Log Book" --subtitle "Every trip, catch and tide" --fields "Date;Launch site;Weather" --columns "Time;Species|2;Length;Weight;Bait / Lure|2;Notes|3" --trim 6x9 --pages 120 --out "<customer's niche folder>"
```
`--preset fishing` (blank, fishing, workout, mileage, bp, reading, visitor, expense, inventory) starts from a
ready layout; any option you add replaces that part. `node make-logbook.js --help` lists every option.

## 3. Read the answer (JSON)
- `ok: true` and exit code 0: the PDF is at `file`. Done.
- Exit code 2: the PDF was written, but `warnings` names something to fix (a cut label, rows too small, page
  count changed). Fix the options and run again; the file is replaced.
- `ok: false`, exit code 1: no PDF. `error` says which option is wrong.

## 4. Show the customer
- Open `link` from the answer (it is relative to this folder or to the site where it is deployed). The page
  shows the same book; the customer can change anything and download again.
- Tell the customer, from `kdp` in the answer: trim size, No Bleed, page count, black & white interior on
  white paper, and the spine width and full cover size for the cover.
- Say plainly: this is the interior only, the cover and the listing are separate; look at KDP's Print
  Previewer before publishing; nothing here promises sales.

## Journals and planners
```
node make-journal.js --title "Gratitude Journal for Nurses" --subtitle "Three minutes after every shift" --style prompts --prompts "Today I am grateful for;A patient who made me smile;How I will rest tonight" --trim 6x9 --pages 120 --out "<customer's niche folder>"
```
- `--style`: `lined`, `dotted`, `grid` (plain notebooks), `prompts` (guided journal), `daily`, `weekly`, `monthly` (undated planners).
- **Prompts** (only for `prompts`): 2 to 4 is best, 6 at most. Each is a short line a person can answer by hand
  every day, written for this niche. Write your own: never copy the prompts of a book that is on sale.
- One page style per book: every page after the title page is the same. A planner that mixes monthly and
  weekly pages cannot be made yet; say so if the customer asks.
- `--spacing wide|college|narrow` for lined and prompts pages, `--week-start mon|sun` for weekly and monthly,
  `--no-date` to drop the date line. `--preset` (lined, dotted, grid, gratitude, reflection, daily, weekly,
  monthly) starts from a ready book.
- Trim: `6x9` for journals, `8.5x11` for daily and weekly planners with a lot to write.
- The answer, the exit codes and what to tell the customer are the same as for a log book.

## Puzzle books
```
node make-puzzle.js --title "Sudoku for Seniors" --type sudoku --difficulty easy --count 100 --out "<customer's niche folder>"
node make-puzzle.js --title "Fishing Word Search" --type wordsearch --lists-file "<folder>/lists.txt" --out "<customer's niche folder>"
node make-puzzle.js --title "Mazes for Rainy Days" --type maze --difficulty medium --count 60 --out "<customer's niche folder>"
```
- One kind of puzzle per book, one puzzle per page, solutions at the back. The page count comes from the
  number of puzzles: do not pass `--pages`.
- **Sudoku and mazes**: you only choose `--difficulty` (easy, medium, hard) and `--count` (300 at most).
  100 sudoku make a 120-page book; 60 mazes make a 78-page book.
- **Word search**: this is where you do real work. Write a text file with one puzzle per line:
  `Title: word, word, word`. Use 10 to 18 words per line, all on the theme of that line, all from the
  customer's niche. 20 lists is the least for a 24-page book; 40 to 60 make a book worth buying.
  Words of 3 to 20 letters, letters only (spaces and hyphens are removed in the grid). No brand names, no
  character names, nothing rude. Check the spelling: a misspelled word is printed as it is.
- Every run makes new puzzles. The answer gives `seed`: pass `--seed <that number>` to get exactly the same
  book again (for example after fixing the title). The `link` already carries it.
- `warnings` tells you about words that were left out, puzzles with too few words, and books that needed
  note pages to reach 24 pages. Fix the lists and run again.
- The answer, the exit codes and what to tell the customer are the same as for a log book.

## The pages around the book (every kind)
Every book gets a title page, a copyright page, a how-to page and a thank-you page by itself; puzzle books
also get a contents page. You only add what is the customer's own:
- `--author "Pen Name"`: always ask the customer for it. It is printed on the title page and the copyright page.
  Without it the copyright line has no name.
- `--about "First paragraph|Second paragraph"` and `--also-by "Title one;Title two"`: only if the customer gives
  them. They go on the last page. Never invent a biography or book titles.
- `--how-to "Paragraph|Paragraph"`: only when the ready text does not fit this book. Plain lined, dot and
  graph notebooks have no how-to page unless you give one.
- `--year 2026` if the customer wants a year other than this one.
- `--no-copyright`, `--no-how-to`, `--no-contents`, `--no-thanks` leave a page out.
- The answer lists the pages that were added in `extraPages`. These pages count toward the page total.
- The thank-you note asks for an honest review and promises nothing in return. Do not change it into an
  offer of a gift or a discount for a review: stores forbid that.

## Coloring books
```
node make-coloring.js --title "Calm Mandalas for Adults" --source mandala --level detailed --count 40 --author "Pen Name" --out "<folder>"
node make-coloring.js --title "Ocean Animals Coloring Book" --source own --images "<folder of PNG or JPG files>" --author "Pen Name" --out "<folder>"
```
- `--source mandala`, `pattern` or `mix`: the tool draws the pictures. They are abstract designs (mandalas,
  geometric patterns). `--level simple` is for children (thick lines, big areas), `detailed` for adults.
- `--source own --images <folder>`: the customer's pictures, one file per page, in file-name order
  (name them 01.png, 02.png ...). Use this for any niche that needs a subject: animals, flowers, vehicles, holidays.
- This tool cannot draw a subject. If the niche needs one and the customer has no pictures, say so plainly;
  do not sell mandalas as "ocean animals". Never take pictures from the web or from another book: the customer
  must own them or have the right to sell them. Pictures in a known cartoon or brand style are not allowed.
- Pictures should be black lines on white, about 2288 x 3030 pixels for a full 8.5 x 11 page. Read the warnings:
  "under 300 dpi" means the picture can print blurry, "see-through background" means save it again on white.
- One-sided is the default (each picture alone on its sheet, the back empty). Keep it unless the customer asks:
  buyers of coloring books expect it. `--two-sided` halves the page count.
- 8.5x11 is the default size. At least 10 pictures are needed to reach KDP's 24 pages one-sided; 30 to 50 is usual.
- The answer gives `pictures` and, for drawn pictures, `seed`. The same seed with the same options draws the same book.
- The tips page says pencils work and markers can show through. Do not promise that markers will not bleed.

## Kids workbooks
```
node make-workbook.js --title "Alphabet Tracing Workbook" --type letters --author "Pen Name" --out "<folder>"
node make-workbook.js --title "Number Tracing 0 to 20" --type numbers --upto 20 --author "Pen Name" --out "<folder>"
node make-workbook.js --title "My First Words" --type words --words-file "<words.txt>" --author "Pen Name" --out "<folder>"
node make-workbook.js --title "Addition to 20" --type add --level medium --count 60 --author "Pen Name" --out "<folder>"
```
- Tracing: `--type letters`, `numbers` or `words`. `--size large` for the youngest children, `medium`, `small`
  for children who already write. `--each 2` gives two pages for each letter or number: one to trace, one to
  write alone. `--case upper` or `lower` for one kind of letter only.
- Words: you write the word list for the niche (animals, colors, family words, a child's own name), 40 to 100
  words, in a text file, one per line. English letters only: a word with an accent or another alphabet is
  left out and named in the warnings. Do not copy a published word list from a named program or a school.
- Math: `--type add`, `subtract`, `multiply`, `divide` or `mixed`; `--level easy`, `medium`, `hard` (the help text
  says what each means). `--count` is the number of practice pages; 50 to 100 is usual. Answers go at the back
  unless `--no-answers`. The answer gives `seed`: the same seed with the same options makes the same book.
- 8.5x11 is the default size and the one buyers of workbooks expect.
- The title and subtitle must say what is in the book ("Addition to 20", "Trace the letters A to Z"). Do not
  write an age, a school grade, "curriculum", "teacher approved", or a promise of what the child will learn
  unless the customer asks for it and takes responsibility for it. Never promise results.
- There are no stroke-order arrows and no pictures in these pages. If the customer wants "A is for apple"
  pictures, say plainly that this tool does not draw them.
- Read the warnings: "The book is short" means free practice pages were added to reach 24 pages; add words or pages.

## Kids activity books
```
node make-activity.js --title "Ocean Activity Book for Kids" --count 60 --level easy --lists-file "<lists.txt>" --author "Pen Name" --out "<folder>"
node make-activity.js --title "Mazes and Dot to Dots" --activities "maze, dots, color" --count 50 --author "Pen Name" --out "<folder>"
```
- `--activities`: maze, dots, color, count, wordsearch, pattern, lines, sudoku. Leave it out for all eight. The kinds
  take turns, page after page. `--count` is the number of activity pages; 50 to 80 is usual.
- `--level easy` for the youngest (big, few), `medium`, `hard` (smaller, more). Do not write an age on the book
  unless the customer asks for it.
- The theme of the book comes from the word searches. Write a lists file for the niche, one puzzle per line,
  `Title: word, word, word`, 6 to 10 short words each, as many lines as word search pages (about one page in
  eight). Without your own lists the 20 ready lists are used. When the lists run out, the other kinds fill in.
- Everything else is the same in every book: the mazes, shapes, patterns and the 12 dot-to-dot outlines are not
  themed. Do not promise "ocean mazes" or "dinosaur dot to dots": say plainly that only the word searches and
  the title carry the theme. For pictures of a subject the customer needs their own art and the coloring maker.
- The dot-to-dot outlines come back after 12 dot-to-dot pages. With all eight kinds that is about 96 pages, so
  a 60-page book has no repeat; a book of only dot to dots repeats after 12.
- Answers go at the back unless `--no-answers`. The answer gives `seed`: the same seed with the same options
  makes the same book.
- Pages are printed on both sides. The note for grown-ups says pencils and crayons; do not promise markers.
