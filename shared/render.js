/* Turns a book (a list of pages, each a list of drawing steps) into a print PDF
   or a canvas preview. Every maker builds pages with the same few steps:
     { t: 'line', x1, y1, x2, y2, w, gray, dash }      dash: [on, off] in points, for a dashed line
     { t: 'rect', x, y, w, h, line, gray, fill }       fill/gray: 0 = black, 1 = white
     { t: 'dot',  x, y, r, gray }
     { t: 'text', x, y, s, size, bold, align, maxW, gray }   y is the baseline
     { t: 'tpl',  key }      draws book.templates[key]; in the PDF its lines are stored once
     { t: 'path', d, w, gray, box, dash }   d: an SVG path in page points (M L Q C Z, absolute); box: [x0, y0, x1, y1]
     { t: 'image', key, x, y, w, h }  draws book.images[key]: { bytes, type: 'png' | 'jpg', bitmap (preview only) }
   Units are points, origin at the top left of the page. */
(function (root) {
  'use strict';
  var KDP = root.OceanKDP || (typeof require !== 'undefined' ? require('./kdp.js') : null);

  function bytes(b64) {
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Shrink text to fit maxW, never below KDP's minimum size; cut it only as a last resort.
  function fit(measure, s, size, maxW) {
    s = String(s == null ? '' : s);
    if (!maxW || measure(s, size) <= maxW) return { s: s, size: size, cut: false };
    while (size > KDP.MIN_FONT_PT && measure(s, size) > maxW) size = Math.max(KDP.MIN_FONT_PT, size - 0.5);
    var cut = false;
    while (s.length > 1 && measure(s, size) > maxW) { s = s.slice(0, -1); cut = true; }
    return { s: s, size: size, cut: cut };
  }

  function lineW(w) { return Math.max(KDP.MIN_LINE_PT, w || KDP.MIN_LINE_PT); }

  // Every step of one page, with templates opened up.
  function flat(book, index) {
    var out = [];
    (book.pages[index] || []).forEach(function (o) {
      if (o.t === 'tpl') Array.prototype.push.apply(out, (book.templates || {})[o.key] || []);
      else out.push(o);
    });
    return out;
  }

  // book: { wPt, hPt, pages: [[step...]], templates, images }  ->  { bytes, cut: [texts that had to be cut], seeThrough: pictures with a see-through background }
  async function toPdf(book, libs) {
    libs = libs || {};
    var PDFLib = libs.PDFLib || root.PDFLib, fontkit = libs.fontkit || root.fontkit, fonts = libs.fonts || root.OCEAN_FONTS;
    var doc = await PDFLib.PDFDocument.create();
    doc.registerFontkit(fontkit);
    // Full fonts are embedded (KDP rejects files with fonts that are not embedded).
    var reg = await doc.embedFont(bytes(fonts.regular), { subset: false });
    var bold = await doc.embedFont(bytes(fonts.bold), { subset: false });
    var g = PDFLib.grayscale, H = book.hPt, cut = [];

    // pictures the customer brought: each file goes into the PDF once
    var pics = {}, names = Object.keys(book.images || {});
    for (var n = 0; n < names.length; n++) {
      var im = book.images[names[n]];
      pics[names[n]] = im.type === 'jpg' ? await doc.embedJpg(im.bytes) : await doc.embedPng(im.bytes);
    }

    function shapes(page, steps) {
      var round = false;
      for (var i = 0; i < steps.length; i++) {
        var o = steps[i];
        if (o.t === 'path') {
          if (!round) { page.pushOperators(PDFLib.setLineJoin(PDFLib.LineJoinStyle.Round)); round = true; }
          var po = { x: 0, y: H, borderWidth: lineW(o.w), borderColor: g(o.gray || 0), borderLineCap: PDFLib.LineCapStyle.Round };
          if (o.dash) { po.borderDashArray = o.dash; po.borderDashPhase = 0; }
          page.drawSvgPath(o.d, po);
        } else if (o.t === 'image') {
          if (pics[o.key]) page.drawImage(pics[o.key], { x: o.x, y: H - o.y - o.h, width: o.w, height: o.h });
        } else if (o.t === 'line') {
          var lo = { start: { x: o.x1, y: H - o.y1 }, end: { x: o.x2, y: H - o.y2 }, thickness: lineW(o.w), color: g(o.gray || 0) };
          if (o.dash) { lo.dashArray = o.dash; lo.dashPhase = 0; }
          page.drawLine(lo);
        } else if (o.t === 'rect') {
          var r = { x: o.x, y: H - o.y - o.h, width: o.w, height: o.h };
          if (o.fill != null) r.color = g(o.fill);
          if (o.line !== 0) { r.borderWidth = lineW(o.line); r.borderColor = g(o.gray || 0); }
          page.drawRectangle(r);
        } else if (o.t === 'dot') {
          page.drawCircle({ x: o.x, y: H - o.y, size: o.r, color: g(o.gray || 0) });
        }
      }
    }
    function texts(page, steps) {
      for (var i = 0; i < steps.length; i++) {
        var o = steps[i];
        if (o.t !== 'text') continue;
        var f = o.bold ? bold : reg;
        var m = fit(function (s, z) { return f.widthOfTextAtSize(s, z); }, o.s, o.size, o.maxW);
        if (m.cut && cut.indexOf(o.s) < 0) cut.push(o.s);
        if (!m.s) continue;
        var w = f.widthOfTextAtSize(m.s, m.size);
        var x = o.align === 'center' ? o.x - w / 2 : o.align === 'right' ? o.x - w : o.x;
        page.drawText(m.s, { x: x, y: H - o.y, size: m.size, font: f, color: g(o.gray || 0) });
      }
    }

    // The lines of each template go into the file once and are stamped on every page that uses it.
    var keys = Object.keys(book.templates || {}), stamp = {};
    if (keys.length) {
      var tdoc = await PDFLib.PDFDocument.create();
      keys.forEach(function (k) { shapes(tdoc.addPage([book.wPt, book.hPt]), book.templates[k]); });
      var embedded = await doc.embedPdf(await tdoc.save(), keys.map(function (k, i) { return i; }));
      keys.forEach(function (k, i) { stamp[k] = embedded[i]; });
    }

    for (var p = 0; p < book.pages.length; p++) {
      var page = doc.addPage([book.wPt, book.hPt]);
      var steps = book.pages[p];
      for (var i = 0; i < steps.length; i++) {
        if (steps[i].t === 'tpl' && stamp[steps[i].key]) {
          page.drawPage(stamp[steps[i].key], { x: 0, y: 0 });
          texts(page, book.templates[steps[i].key]);
        }
      }
      shapes(page, steps);
      texts(page, steps);
    }
    var out = await doc.save(), seeThrough = 0;
    if (names.length) doc.context.enumerateIndirectObjects().forEach(function (pair) { // pictures that kept a see-through background
      if (pair[1] && pair[1].dict && pair[1].dict.has(PDFLib.PDFName.of('SMask'))) seeThrough++;
    });
    return { bytes: out, cut: cut, seeThrough: seeThrough };
  }

  // Browser only: load the same font the PDF uses, so the preview matches the print.
  var fontReady = null;
  function loadPreviewFont() {
    if (fontReady) return fontReady;
    var F = root.OCEAN_FONTS;
    fontReady = Promise.all([
      new FontFace('OceanInter', bytes(F.regular), { weight: '400' }).load(),
      new FontFace('OceanInter', bytes(F.bold), { weight: '700' }).load()
    ]).then(function (faces) { faces.forEach(function (f) { document.fonts.add(f); }); });
    return fontReady;
  }

  // Draws one page on a canvas. Returns the texts that had to be cut.
  function toCanvas(canvas, book, pageIndex, cssWidth) {
    var dpr = root.devicePixelRatio || 1;
    var k = cssWidth / book.wPt;
    canvas.style.width = cssWidth + 'px';
    canvas.style.height = Math.round(book.hPt * k) + 'px';
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(book.hPt * k * dpr);
    var c = canvas.getContext('2d');
    c.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, book.wPt, book.hPt);
    var gray = function (v) { var n = Math.round((v || 0) * 255); return 'rgb(' + n + ',' + n + ',' + n + ')'; };
    var steps = flat(book, pageIndex), cut = [];
    for (var i = 0; i < steps.length; i++) {
      var o = steps[i];
      if (o.t === 'path') {
        c.strokeStyle = gray(o.gray); c.lineWidth = lineW(o.w); c.lineJoin = 'round'; c.lineCap = 'round';
        c.setLineDash(o.dash || []);
        c.stroke(new Path2D(o.d));
        c.setLineDash([]); c.lineJoin = 'miter'; c.lineCap = 'butt';
      } else if (o.t === 'image') {
        var im = (book.images || {})[o.key];
        if (im && im.bitmap) c.drawImage(im.bitmap, o.x, o.y, o.w, o.h);
        else { c.fillStyle = '#eee'; c.fillRect(o.x, o.y, o.w, o.h); }
      } else if (o.t === 'line') {
        c.strokeStyle = gray(o.gray); c.lineWidth = lineW(o.w);
        c.setLineDash(o.dash || []);
        c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.stroke();
        c.setLineDash([]);
      } else if (o.t === 'rect') {
        if (o.fill != null) { c.fillStyle = gray(o.fill); c.fillRect(o.x, o.y, o.w, o.h); }
        if (o.line !== 0) { c.strokeStyle = gray(o.gray); c.lineWidth = lineW(o.line); c.strokeRect(o.x, o.y, o.w, o.h); }
      } else if (o.t === 'dot') {
        c.fillStyle = gray(o.gray); c.beginPath(); c.arc(o.x, o.y, o.r, 0, Math.PI * 2); c.fill();
      } else if (o.t === 'text') {
        var font = function (z) { return (o.bold ? '700 ' : '400 ') + z + 'px OceanInter, Arial, sans-serif'; };
        var m = fit(function (s, z) { c.font = font(z); return c.measureText(s).width; }, o.s, o.size, o.maxW);
        if (m.cut && cut.indexOf(o.s) < 0) cut.push(o.s);
        c.font = font(m.size); c.fillStyle = gray(o.gray);
        c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic';
        c.fillText(m.s, o.x, o.y);
      }
    }
    return cut;
  }

  var api = { toPdf: toPdf, toCanvas: toCanvas, loadPreviewFont: loadPreviewFont, fit: fit, flat: flat };
  root.OceanRender = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
