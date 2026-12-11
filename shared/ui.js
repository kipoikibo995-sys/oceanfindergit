/* The part of the page every maker shares: live preview, the "Type this into KDP" table,
   warnings and the Download button. A maker page gives build(options) and read() -> options. */
(function (root) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  function mount(maker) {
    var first = $('tabs').querySelector('.on');
    var page = first ? first.dataset.page : '0'; // a page number, or a name the maker turns into one

    function draw() {
      var book = maker.build(maker.read());
      var holder = $('canvas').parentNode;
      var width = Math.min(holder.clientWidth - 2, 520, (window.innerHeight - 170) * book.wPt / book.hPt);
      var index = maker.page ? maker.page(page, book) : Number(page);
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
        var b = maker.build(maker.read());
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
