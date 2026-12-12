# Book Makers (OceanFinder upsell)

Small web tools that make print-ready KDP paperback interiors. Six kinds of book, each with its own page and command.

| Kind | State |
|---|---|
| Log books | ready (`logbook/`, `make-logbook.js`) |
| Journals & planners | ready (`journal/`, `make-journal.js`): lined, dot grid, graph, guided journal with prompts, daily, weekly, monthly |
| Puzzle books | ready (`puzzle/`, `make-puzzle.js`): sudoku, word search from your own word lists, mazes; solutions at the back |
| Coloring books | ready (`coloring/`, `make-coloring.js`): mandalas and geometric patterns drawn by the tool, or the customer's own PNG/JPG line art; one picture per sheet |
| Kids workbooks | ready (`workbook/`, `make-workbook.js`): letter, number and word tracing on handwriting lines; addition, subtraction, multiplication and division practice with answers at the back |
| Kids activity books | ready (`activity/`, `make-activity.js`): mazes, dot to dots, pictures to color, counting, word searches, patterns, lines to trace, small sudoku; answers at the back |

## What the customer gets
A PDF interior that follows KDP's paperback rules: exact trim size (no bleed), mirrored margins with the
gutter KDP asks for at that page count, an even page count between 24 and the limit of the trim size,
embedded fonts, lines of 0.75 pt or more, text of 7 pt or more. The page also shows what to type into KDP
(trim size, bleed, page count) and the spine width and full cover size for the cover.

Every book also gets the pages around it, each one optional: the author's name on the title page, a copyright
page, a how-to page (a ready text or the customer's own), a contents page (puzzle books, workbooks and activity books), and a last page with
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
node make-coloring.js --title "Calm Mandalas" --source mandala --level medium --count 40 --out "<folder>"
node make-coloring.js --title "Ocean Animals Coloring Book" --source own --images "<folder of PNG or JPG files>" --out "<folder>"
node make-workbook.js --title "Alphabet Tracing Workbook" --type letters --out "<folder>"
node make-workbook.js --title "Addition to 20" --type add --level medium --count 60 --out "<folder>"
node make-activity.js --title "Ocean Activity Book for Kids" --count 60 --level easy --lists-file "<lists.txt>" --out "<folder>"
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
```
coloring/index.html?source=mandala&title=...&level=detailed&count=40&seed=42&trim=8.5x11&sides=2&border=1&test=0&numbers=1
```
```
workbook/index.html?type=add&title=...&level=medium&count=60&seed=42&answers=0&trim=8.5x11
workbook/index.html?type=letters&size=large&each=2&case=both      ?type=numbers&upto=20      ?type=words&words=cat, dog, sun
```
```
activity/index.html?title=...&activities=maze,dots,color&level=easy&count=60&seed=42&answers=0&lists=Animals: lion, tiger, zebra;Fruits: apple, pear, plum
```
The `link` each command prints is already in this form. A link cannot carry the customer's own pictures: they add the files on the page.

## Coloring books: what the tool draws and what it does not
It draws abstract designs only: mandalas and geometric patterns, three levels of detail, a new set each run.
It does not draw animals, people, scenes or characters, and it does not call any picture service. For those the
customer brings line art they drew or have the right to sell (PNG or JPG, about 2288 x 3030 pixels for a full
8.5 x 11 page). The page warns about pictures under 300 dpi. Pictures stay in the browser; nothing is uploaded.

## Kids workbooks: what is in them and what is not
Tracing letters and numbers are drawn by the tool as plain print letters (lines and circles), solid as the model
and dashed to trace, on three handwriting lines. English letters, numbers and `- ' . , ! ?` only. There are no
stroke-order arrows and no pictures (no "A is for apple" drawings). Math pages are made fresh each run from a
seed; every answer at the back is worked out by the tool and checked by `test/check.mjs`.

## Kids activity books: what is in them and what is not
Eight kinds of page that take turns: mazes, dot to dots, pictures to color, count the shapes, word searches,
what comes next, lines to trace, small sudoku (1 to 4). All of it is drawn by the tool from a seed. The dot to
dots are 12 simple outlines (star, heart, house, boat, fish, tree, rocket, crown, sun, cat, mushroom, arrow)
and come back after 12 pages. The pictures to color are simple mandalas and patterns. There are no characters,
animals or scenes, and the only way to give the book a theme is the word lists and the title.

## Check
```
node test/check.mjs
```
Takes about five minutes. Builds 91 log books, journals, puzzle books, coloring books, kids workbooks and kids activity books into `test/out/` and checks page count, page size, margins, font size and embedded fonts, and that every puzzle answer is right (one solution per sudoku, every word where the solution shows it, no maze path through a wall), that coloring pictures sit on right-hand pages with an empty back, that every math answer in a workbook is right, and that every activity answer is right.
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
