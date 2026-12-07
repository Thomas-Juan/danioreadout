/* DanioReadout — site script. No dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     The menu, which collapses behind a button on narrow screens.
     ------------------------------------------------------------------ */
  var toggle = document.querySelector('.nav-toggle');
  var side = document.getElementById('sidenav');
  if (toggle && side) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      side.classList.toggle('open', !open);
    });
    side.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        toggle.setAttribute('aria-expanded', 'false');
        side.classList.remove('open');
      }
    });
  }

  /* ------------------------------------------------------------------
     Source numbers open the folded source list before jumping to it.
     ------------------------------------------------------------------ */
  var sources = document.getElementById('sources');
  if (sources) {
    document.querySelectorAll('a.ref').forEach(function (a) {
      a.addEventListener('click', function () { sources.open = true; });
    });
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
