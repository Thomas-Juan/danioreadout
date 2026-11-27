/* DanioReadout — site script. No dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Header: shadow once scrolled, mobile menu, active section
     ------------------------------------------------------------------ */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('menu');

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      menu.classList.toggle('open', !open);
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        toggle.setAttribute('aria-expanded', 'false');
        menu.classList.remove('open');
      }
    });
  }

  var links = Array.prototype.slice.call(document.querySelectorAll('#menu a[href^="#"]'));
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  // The active section is the last one whose top has passed a line just under the header.
  function markActive() {
    var line = (header ? header.offsetHeight : 0) + 24;
    var current = null;
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s; });
    links.forEach(function (a) {
      var on = current && a.getAttribute('href') === '#' + current.id && !a.classList.contains('nav-cta');
      a.classList.toggle('active', !!on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
    markActive();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', markActive);
  onScroll();

  /* ------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------ */
  var reveal = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveal.forEach(function (el) { io.observe(el); });
  } else {
    reveal.forEach(function (el) { el.classList.add('in'); });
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
     Service tabs. Without this script every panel is simply shown.
     ------------------------------------------------------------------ */
  var tabs = document.querySelector('[data-tabs]');
  if (tabs) {
    var buttons = Array.prototype.slice.call(tabs.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(tabs.querySelectorAll('[role="tabpanel"]'));

    var select = function (key, focus) {
      buttons.forEach(function (b) {
        var on = b.getAttribute('data-key') === key;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      panels.forEach(function (p) { p.hidden = p.id !== 'p-' + key; });
    };

    buttons.forEach(function (b, i) {
      b.addEventListener('click', function () { select(b.getAttribute('data-key')); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % buttons.length;
        else if (e.key === 'ArrowLeft') n = (i - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = buttons.length - 1;
        if (n !== null) { e.preventDefault(); select(buttons[n].getAttribute('data-key'), true); }
      });
    });

    // Links from the "what we do" cards open the matching tab.
    document.querySelectorAll('[data-tab]').forEach(function (a) {
      a.addEventListener('click', function () { select(a.getAttribute('data-tab')); });
    });

    select('genome');
  }
})();
