/* ArrowStudy AdSense (owner-approved setup, 2026-12-30).
   PASTE YOUR PUBLISHER ID BELOW after Google approves arrowstudy.online:
     1. Go to https://www.google.com/adsense -> your ca-pub-XXXXXXXXXXXXXXXX
     2. Set ADSENSE_CLIENT to that value (keep the quotes).
   Until then this file does nothing (no network calls, no layout shift):
   .ad-slot elements stay hidden on the landing page and Home only.
   Never place ad code inside Focus/Pet/Exam flows (policy + UX). */
(function () {
  'use strict';
  var ADSENSE_CLIENT = ''; // e.g. 'ca-pub-1234567890123456'
  if (!ADSENSE_CLIENT || !/^ca-pub-\d+$/.test(ADSENSE_CLIENT)) return;
  var slots = document.querySelectorAll('.ad-slot[data-ad-slot]');
  if (!slots.length) return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(ADSENSE_CLIENT);
  s.crossOrigin = 'anonymous';
  document.head.appendChild(s);
  function fill() {
    slots.forEach(function (el) {
      if (el.dataset.adFilled) return;
      el.dataset.adFilled = '1';
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', ADSENSE_CLIENT);
      ins.setAttribute('data-ad-slot', el.dataset.adSlot);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      el.appendChild(ins);
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
})();
