// What people do on a page, counted anonymously. A page view alone cannot tell a reader who stayed from one who left,
// because most of this site happens on one page. Each event is a name with no personal data, sent to the same
// cookieless analytics as page views, at most once per page view.
(function () {
  var sent = {};
  function ev(name) { if (sent[name]) return; sent[name] = 1; try { if (window.pirsch) window.pirsch(name); } catch { /* analytics must never break a page */ } }
  window.svapnaEvent = ev;
  // Answers and kept passages are saved in the browser; saving one is the signal.
  try {
    var count = function (v) { try { return Object.keys(JSON.parse(v) || {}).length; } catch { return 0; } };
    var last = count(localStorage.getItem('svapna_answers')), keptLast = (localStorage.getItem('svapna_kept') || '').length, set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      set.apply(this, arguments);
      if (this !== window.localStorage) return;
      if (k === 'svapna_answers') { var n = count(v); if (n > last) { ev('question_answered'); if (n >= 3 && last < 3) ev('match_reached'); } last = n; }
      if (k === 'svapna_kept') { if (String(v).length > keptLast) ev('passage_kept'); keptLast = String(v).length; }
    };
  } catch { /* storage can be blocked; the page works without it */ }
  var CLICK = [['.fold-more', 'list_opened'], ['[data-copy]', 'citation_copied'], ['[data-say]', 'passage_listened'], ['[data-about]', 'correction_started'], ['[data-card]', 'card_made'],
    ['#share, #share-compare', 'match_shared'], ['#share-pic', 'match_picture_saved'], ['.deeper', 'dream_deeper'], ['.night-line a, .gauge a', 'dream_depth_jump'], ['.picgrid a', 'picture_followed'], ['.az a', 'letter_jump'], ['.you-match > summary', 'match_opened'], ['.you-duo-one', 'match_followed']];
  document.addEventListener('click', function (e) { if (!e.target.closest) return; for (var i = 0; i < CLICK.length; i++) if (e.target.closest(CLICK[i][0])) ev(CLICK[i][1]); });
  document.addEventListener('toggle', function (e) { var d = e.target; if (!d.open || !d.matches) return;
    if (d.matches('.pq-more')) ev('passage_details'); else if (d.matches('.you-words')) ev('their_words_opened'); else if (d.matches('.toc, .you-all, .child-set, #find-fold')) ev('section_opened'); }, true);
  document.addEventListener('submit', function (e) { if (e.target.id === 'signs-form') ev('signs_shown'); }, true);
  document.addEventListener('input', function (e) { var t = e.target; if (t.type === 'search' || t.id === 'find-q' || t.id === 'q') { if ((t.value || '').length >= 3) ev('searched'); } else if (t.closest && t.closest('.find')) ev('filter_used'); });
  // Reading: half the page scrolled, or thirty seconds with the page in view.
  var seen = 0, tick = setInterval(function () { if (document.visibilityState === 'visible') seen++; if (seen >= 30) { clearInterval(tick); ev('stayed_30s'); } }, 1000);
  addEventListener('scroll', function () { var h = document.documentElement; if (h.scrollHeight > innerHeight * 1.6 && scrollY + innerHeight >= h.scrollHeight * 0.5) ev('read_half'); }, { passive: true });
})();
