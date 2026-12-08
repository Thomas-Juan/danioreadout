/* DanioReadout — site script. No dependencies, no cookies, no storage. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = window.matchMedia('(max-width: 999px)');

  /* ------------------------------------------------------------------
     The side panel. On a computer it is always there and needs no script.
     On a phone or a narrow window it folds away behind the menu button:
     it opens and closes on the button, and closes on Escape, on choosing
     a page, and when the window becomes wide again.
     ------------------------------------------------------------------ */
  var toggle = document.querySelector('.nav-toggle');
  var side = document.getElementById('side');
  var setNav = function (open) {
    if (!toggle || !side) return;
    root.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      var here = side.querySelector('[aria-current="page"]');
      if (here && here.scrollIntoView) here.scrollIntoView({ block: 'nearest' });
    }
  };
  if (toggle && side) {
    toggle.addEventListener('click', function () { setNav(!root.classList.contains('nav-open')); });
    side.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
    narrow.addEventListener('change', function () { setNav(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('nav-open')) { setNav(false); toggle.focus(); }
    });
  }

  /* ------------------------------------------------------------------
     Sections fade in as they arrive. Nothing moves the page itself.
     ------------------------------------------------------------------ */
  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  /* ------------------------------------------------------------------
     Figures open larger when clicked.
     ------------------------------------------------------------------ */
  var zoomable = document.querySelectorAll('figure.fig img');
  if (zoomable.length && window.HTMLDialogElement) {
    var dlg = document.createElement('dialog');
    dlg.className = 'zoom';
    dlg.setAttribute('aria-label', 'Enlarged figure');
    dlg.innerHTML = '<img alt=""><div class="zoom-bar"><p></p><button type="button" class="zoom-close">Close</button></div>';
    document.body.appendChild(dlg);
    var big = dlg.querySelector('img');
    var cap = dlg.querySelector('p');
    dlg.querySelector('.zoom-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    var openZoom = function (img) {
      var fc = img.closest('figure').querySelector('figcaption');
      big.src = img.getAttribute('src');
      big.alt = img.alt;
      cap.textContent = fc ? fc.textContent : img.alt;
      dlg.showModal();
    };
    zoomable.forEach(function (img) {
      img.setAttribute('data-zoom', '');
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Enlarge image: ' + img.alt);
      img.addEventListener('click', function () { openZoom(img); });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openZoom(img); }
      });
    });
  }

  /* ------------------------------------------------------------------
     Enquiry form: writes the e-mail in the visitor's own mail program.
     Nothing is sent to, or kept by, this website.
     ------------------------------------------------------------------ */
  var form = document.getElementById('enquiry');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      var lines = [val('enq-message'), ''];
      if (val('enq-name')) lines.push('Name: ' + val('enq-name'));
      if (val('enq-org')) lines.push('Organisation: ' + val('enq-org'));
      if (val('enq-type')) lines.push('Type of organisation: ' + val('enq-type'));
      if (val('enq-service')) lines.push('Interested in: ' + val('enq-service'));
      var subject = 'Project enquiry' + (val('enq-service') ? ': ' + val('enq-service') : '');
      window.location.href = 'mailto:' + form.getAttribute('data-to') +
        '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    });
  }

  var printBtn = document.getElementById('print-page');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  /* ------------------------------------------------------------------
     Source numbers open the folded source list before jumping to it.
     ------------------------------------------------------------------ */
  var sources = document.getElementById('sources');
  if (sources) {
    document.querySelectorAll('a.ref').forEach(function (a) {
      a.addEventListener('click', function () { sources.open = true; });
    });
    if (/^#src-/.test(window.location.hash)) sources.open = true;
  }

  /* ------------------------------------------------------------------
     Publications: a selection is shown first. Typing searches every
     paper (title, authors, journal, year); the buttons choose a period.
     Only a few are shown at a time. Without this script the page lists
     every paper.
     ------------------------------------------------------------------ */
  var pubFinder = document.getElementById('pub-finder');
  var pubQ = document.getElementById('pub-q');
  var pubList = document.getElementById('pub-list');
  var pubStatus = document.getElementById('pub-status');
  var pubMore = document.getElementById('pub-more');
  if (pubFinder && pubQ && pubList && pubStatus && pubMore) {
    var PUB_STEP = 8;
    var pubItems = Array.prototype.slice.call(pubList.children);
    var pubChips = Array.prototype.slice.call(pubFinder.querySelectorAll('.pub-chip'));
    /* so that "Gorniok" finds "Górniok" */
    var fold = function (s) {
      s = s.toLowerCase();
      return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s;
    };
    var pubTexts = pubItems.map(function (li) { return fold(li.textContent); });
    var pubView = 'pick';
    var pubLimit = PUB_STEP;
    var drawPubs = function () {
      var words = fold(pubQ.value).split(/\s+/).filter(Boolean);
      var span = pubView.split('-');
      var hits = 0;
      pubItems.forEach(function (li, i) {
        var ok = words.every(function (w) { return pubTexts[i].indexOf(w) !== -1; });
        if (ok && pubView === 'pick') ok = li.classList.contains('is-pick');
        else if (ok && pubView !== 'all') {
          var y = Number(li.getAttribute('data-year'));
          ok = y >= Number(span[0]) && y <= Number(span[1]);
        }
        if (ok) hits += 1;
        li.hidden = !ok || hits > pubLimit;
      });
      pubChips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === pubView)); });
      pubList.hidden = hits === 0;
      pubMore.hidden = hits <= pubLimit;
      if (hits > pubLimit) pubMore.textContent = 'Show ' + Math.min(PUB_STEP, hits - pubLimit) + ' more';
      var shown = Math.min(hits, pubLimit);
      if (!hits) pubStatus.textContent = 'No paper matches. Try one word, such as an author’s family name or a gene.';
      else if (pubView === 'pick') pubStatus.textContent = 'A selection of ' + hits + ' of the ' + pubItems.length + ' papers. Search, or choose a period, to see the others.';
      else pubStatus.textContent = (shown < hits ? 'Showing ' + shown + ' of ' + hits : hits) + (hits === 1 ? ' paper' : ' papers') + (words.length ? ' matching your search' : '') + ', newest first.';
    };
    pubQ.addEventListener('input', function () {
      if (pubView === 'pick' && pubQ.value.trim()) pubView = 'all';
      pubLimit = PUB_STEP;
      drawPubs();
    });
    pubChips.forEach(function (b) {
      b.addEventListener('click', function () {
        pubView = b.getAttribute('data-view');
        if (pubView === 'pick') pubQ.value = '';
        pubLimit = PUB_STEP;
        drawPubs();
      });
    });
    pubMore.addEventListener('click', function () {
      var first = pubItems.filter(function (li) { return li.hidden; });
      pubLimit += PUB_STEP;
      drawPubs();
      /* keep the keyboard where the new papers begin */
      var next = first.filter(function (li) { return !li.hidden; })[0];
      var link = next && next.querySelector('a');
      if (link) link.focus({ preventScroll: true });
    });
    drawPubs();
    pubFinder.classList.add('is-ready');
  }

  /* ------------------------------------------------------------------
     History timeline: hovering, focusing or tapping a year shows its
     details in the panel under the line. The arrows step through the years.
     ------------------------------------------------------------------ */
  var hList = document.getElementById('history-list');
  var hPanel = document.getElementById('history-panel');
  var hPrev = document.getElementById('history-prev');
  var hNext = document.getElementById('history-next');
  if (hList && hPanel && hPrev && hNext) {
    var hItems = Array.prototype.slice.call(hList.children);
    var hNow = -1;
    var showYear = function (i, bringIntoView) {
      if (i < 0 || i >= hItems.length || i === hNow) return;
      hNow = i;
      hItems.forEach(function (li, n) {
        li.classList.toggle('is-active', n === i);
        li.querySelector('.h-item').setAttribute('aria-pressed', String(n === i));
      });
      var li = hItems[i];
      hPanel.className = 'history-panel' +
        (li.classList.contains('h-uppsala') ? ' is-uppsala' : '') +
        (li.classList.contains('h-future') ? ' is-future' : '');
      hPanel.innerHTML = '<span class="hp-year">' + li.querySelector('.h-year').textContent + '</span>' +
        li.querySelector('.h-detail').innerHTML;
      hPrev.disabled = i === 0;
      hNext.disabled = i === hItems.length - 1;
      if (bringIntoView && li.scrollIntoView) {
        li.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      }
    };
    hItems.forEach(function (li, i) {
      var btn = li.querySelector('.h-item');
      btn.addEventListener('mouseenter', function () { showYear(i, false); });
      btn.addEventListener('focus', function () { showYear(i, false); });
      btn.addEventListener('click', function () { showYear(i, false); });
    });
    hPrev.addEventListener('click', function () { showYear(hNow - 1, true); });
    hNext.addEventListener('click', function () { showYear(hNow + 1, true); });
    showYear(0, false);
  }
})();
