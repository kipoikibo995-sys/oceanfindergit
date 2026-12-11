/* The part of the page every maker shares: live preview, the "Type this into KDP" table,
   warnings, the Download button and the "Author and extra pages" box.
   A maker page gives build(options) and read() -> options. */
(function (root) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var EXTRAS = '<details class="extras"><summary>Author and extra pages</summary>' +
    '<label>Author name <span class="hint">(title page and copyright page)</span><input id="x_author" type="text" maxlength="80"></label>' +
    '<div class="row checks">' +
    '<label><input id="x_copyright" type="checkbox" checked> Copyright page</label>' +
    '<label><input id="x_howToOn" type="checkbox" checked> How-to page</label>' +
    '<label id="x_contentsBox"><input id="x_contents" type="checkbox" checked> Contents page</label>' +
    '<label><input id="x_thanks" type="checkbox" checked> Thank-you page</label></div>' +
    '<label>Copyright year<input id="x_year" type="number" min="1901" max="2199"></label>' +
    '<label>How-to text <span class="hint">(leave empty to use the ready text; one paragraph per line)</span><textarea id="x_howTo" rows="3"></textarea></label>' +
    '<label>About the author <span class="hint">(optional, printed on the last page)</span><textarea id="x_about" rows="3"></textarea></label>' +
    '<label>Your other books <span class="hint">(optional, one title per line, printed on the last page)</span><textarea id="x_alsoBy" rows="3"></textarea></label>' +
    '</details>';

  // Fills the box and reads the link (?author=...&year=2026&copyright=0&howto=0&contents=0&thanks=0
  // &howTo=First paragraph|Second&about=One|Two&alsoBy=Title one;Title two)
  function extrasBox(hasContents) {
    if (!$('extras')) return;
    $('extras').innerHTML = EXTRAS;
    $('x_contentsBox').hidden = !hasContents;
    $('x_year').value = new Date().getFullYear();
    var q = new URLSearchParams(location.search), off = function (k) { return q.get(k) === '0' || q.get(k) === 'false'; };
    if (q.get('author')) $('x_author').value = q.get('author');
    if (parseInt(q.get('year'), 10)) $('x_year').value = parseInt(q.get('year'), 10);
    $('x_copyright').checked = !off('copyright'); $('x_howToOn').checked = !off('howto');
    $('x_contents').checked = !off('contents'); $('x_thanks').checked = !off('thanks');
    if (q.get('howTo')) $('x_howTo').value = q.get('howTo').split('|').join('\n');
    if (q.get('about')) $('x_about').value = q.get('about').split('|').join('\n');
    if (q.get('alsoBy')) $('x_alsoBy').value = q.get('alsoBy').split(';').join('\n');
    if (q.get('author') || q.get('about') || q.get('alsoBy')) $('extras').firstChild.open = true;
  }
  function extras() {
    if (!$('x_author')) return {};
    return {
      author: $('x_author').value, year: $('x_year').value, copyrightPage: $('x_copyright').checked,
      howTo: $('x_howToOn').checked ? $('x_howTo').value : false, contentsPage: $('x_contents').checked,
      thanksPage: $('x_thanks').checked, about: $('x_about').value, alsoBy: $('x_alsoBy').value
    };
  }
  // A tab name -> the page it shows (undefined when the book has no such page).
  function pageOf(name, book) {
    var ix = book.index || {};
    if (name === 'left') return ix.first % 2 ? ix.first : ix.first + 1;
    if (name === 'right') return ix.first % 2 ? ix.first + 1 : ix.first;
    return ix[name];
  }

  function mount(maker) {
    extrasBox(!!maker.hasContents);
    var first = $('tabs').querySelector('.on');
    var page = first ? first.dataset.page : 'title';
    var options = function () { return Object.assign(maker.read(), extras()); };

    function draw() {
      var book = maker.build(options());
      // tabs for pages this book does not have are hidden
      Array.prototype.forEach.call($('tabs').children, function (b) { b.hidden = pageOf(b.dataset.page, book) == null; });
      if (pageOf(page, book) == null) {
        page = 'title';
        Array.prototype.forEach.call($('tabs').children, function (b) { b.classList.toggle('on', b.dataset.page === page); });
      }
      var holder = $('canvas').parentNode;
      var width = Math.min(holder.clientWidth - 2, 520, (window.innerHeight - 170) * book.wPt / book.hPt);
      var index = pageOf(page, book);
      var cut = OceanRender.toCanvas($('canvas'), book, index, Math.max(240, width));
      var s = book.setup, n = function (v) { return v.toFixed(3); };
      $('setup').innerHTML =
        '<tr><th>Ink and paper</th><td>Black &amp; white interior, white paper</td></tr>' +
        '<tr><th>Trim size</th><td>' + s.trim.label + '</td></tr>' +
        '<tr><th>Bleed</th><td>No Bleed</td></tr>' +
        '<tr><th>Page count</th><td>' + s.pages + '</td></tr>' +
        '<tr><th>Spine width (for your cover)</th><td>' + n(s.spine) + ' in</td></tr>' +
        '<tr><th>Full cover size with bleed</th><td>' + n(s.coverW) + ' x ' + n(s.coverH) + ' in</td></tr>';
      var notes = book.warnings.slice();
      if ($('pages') && String(s.pages) !== String($('pages').value)) notes.push('Page count set to ' + s.pages + ' (KDP needs 24 to ' + s.trim.maxPages + ' pages for this size, and an even number).');
      cut.forEach(function (c) { notes.push('"' + c + '" does not fit and is cut. Shorten it or give it more room.'); });
      $('warnings').innerHTML = '';
      notes.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; $('warnings').appendChild(li); });
    }

    $('form').addEventListener('input', draw);
    $('form').addEventListener('submit', function (e) { e.preventDefault(); });
    window.addEventListener('resize', draw);
    $('tabs').addEventListener('click', function (e) {
      if (!e.target.dataset.page) return;
      page = e.target.dataset.page;
      Array.prototype.forEach.call(this.children, function (b) { b.classList.toggle('on', b === e.target); });
      draw();
    });

    $('download').addEventListener('click', async function () {
      var btn = this;
      btn.disabled = true; $('status').textContent = 'Making your PDF...';
      try {
        var b = maker.build(options());
        if ($('pages')) $('pages').value = b.setup.pages;
        draw();
        var res = await OceanRender.toPdf(b);
        var url = URL.createObjectURL(new Blob([res.bytes], { type: 'application/pdf' }));
        var a = document.createElement('a'); a.href = url; a.download = b.fileName;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        $('status').textContent = 'Saved ' + b.fileName + ' (' + b.setup.pages + ' pages). Upload it as the manuscript in KDP.';
        root.__lastPdf = { name: b.fileName, size: res.bytes.length, pages: b.setup.pages };
      } catch (err) {
        $('status').textContent = 'The PDF could not be made: ' + err.message;
      }
      btn.disabled = false;
    });

    OceanKDP.TRIMS.forEach(function (t) { $('trim').add(new Option(t.label, t.id)); });
    $('trim').value = '6x9';
    if ($('pages')) $('pages').value = 120;
    return {
      draw: draw,
      // first draw, and again when the print font is ready
      start: function () { draw(); OceanRender.loadPreviewFont().then(draw, draw); }
    };
  }

  root.OceanUI = { mount: mount, $: $ };
})(typeof globalThis !== 'undefined' ? globalThis : this);
