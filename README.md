# Book Makers (OceanFinder upsell)

Small web tools that make print-ready KDP paperback interiors. One kind of book at a time.

| Kind | State |
|---|---|
| Log books | ready (`logbook/`, `make-logbook.js`) |
| Journals & planners | ready (`journal/`, `make-journal.js`): lined, dot grid, graph, guided journal with prompts, daily, weekly, monthly |
| Puzzle books | ready (`puzzle/`, `make-puzzle.js`): sudoku, word search from your own word lists, mazes; solutions at the back |
| Coloring, kids workbooks, kids activity | not built yet (they need pictures) |

## What the customer gets
A PDF interior that follows KDP's paperback rules: exact trim size (no bleed), mirrored margins with the
gutter KDP asks for at that page count, an even page count between 24 and the limit of the trim size,
embedded fonts, lines of 0.75 pt or more, text of 7 pt or more. The page also shows what to type into KDP
(trim size, bleed, page count) and the spine width and full cover size for the cover.

Every book also gets the pages around it, each one optional: the author's name on the title page, a copyright
page, a how-to page (a ready text or the customer's own), a contents page (puzzle books), and a last page with
a thank-you note, about the author and the author's other books.

It does not make the cover or the listing.

## Run it
Static files, no server code and no build step.
- On a computer: open `index.html` in a browser.
- Deploy: upload the whole folder to any static host (GitHub Pages, Netlify, Vercel, cPanel).

## Make a book with one command (for the AI team)
```
node make-logbook.js --title "Kayak Fishing Log Book" --fields "Date;Launch site" --columns "Time;Species|2;Notes|3" --out "<folder>"
node make-journal.js --title "Gratitude Journal for Nurses" --style prompts --prompts "Today I am grateful for;A patient who made me smile" --out "<folder>"
node make-puzzle.js --title "Sudoku for Seniors" --type sudoku --difficulty easy --count 100 --out "<folder>"
```
Each writes the PDF and prints JSON (file, KDP values, warnings, the link that opens the same book in the web page).
Needs Node.js only, nothing to install. How to choose fields and columns: `TEAM-GUIDE.md`.

## Open a book already filled in (for the OceanFinder office)
```
logbook/index.html?title=Kayak Fishing Log Book&subtitle=...&fields=Date;Launch site&columns=Time;Species|2;Notes|3&trim=6x9&pages=120&rows=18
```
`fields` and `columns` are separated by `;`. `|3` makes a column three times wider. `preset=fishing` starts from a built-in layout
(blank, fishing, workout, mileage, bp, reading, visitor, expense, inventory). Encode the values as a URL.
```
journal/index.html?title=...&style=prompts&prompts=First;Second&spacing=college&weekStart=sun&dateLine=0&trim=6x9&pages=120
```
```
puzzle/index.html?type=wordsearch&title=...&difficulty=medium&seed=42&lists=Animals: lion, tiger;Fruits: apple, pear&trim=6x9
```
The `link` each command prints is already in this form.

## Check
```
node test/check.mjs
```
Takes about two and a half minutes. Builds 54 log books, journals and puzzle books into `test/out/` and checks page count, page size, margins, font size and embedded fonts, and that every puzzle answer is right (one solution per sudoku, every word where the solution shows it, no maze path through a wall).
`test/preview.html` shows the first three pages side by side.

## Files
- `shared/kdp.js`: KDP trim sizes, page limits, gutter table, spine formula. Read on 2026-12-11 from
  https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6 and https://kdp.amazon.com/en_US/help/topic/G201857950
- `shared/render.js`: turns pages into a PDF (pdf-lib) or a canvas preview. Every new maker reuses it.
- `shared/layout.js`: page frame, title page, book assembly. `shared/extras.js`: copyright, how-to, contents and thank-you pages. `shared/ui.js`: the web page parts. `shared/cli.js`: the command parts.
- `logbook/logbook.js`, `journal/journal.js`, `puzzle/puzzle.js`: lay out the pages of each kind. `puzzle/generate.js` makes the puzzles.
- `vendor/`: pdf-lib and fontkit (MIT), Inter font (SIL OFL 1.1). Licences are in the folder.

## Notes
- Independent tool, not affiliated with or endorsed by Amazon. KDP is a trademark of Amazon.com, Inc.
- KDP can change its rules: the customer should always look at KDP's Print Previewer before publishing.
- Not yet uploaded to a real KDP account: the first real upload is still to do.
