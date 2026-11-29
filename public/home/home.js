// The home page's first two parts: the quote that changes, and the question answered on the spot.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  // Another quote, and copying one with its citation.
  var hq = window.__hq, next = $('hq-next'), copy = $('hq-copy');
  if (hq && next) next.addEventListener('click', function () { hq.i = (hq.i + 1) % hq.P.length; hq.put(hq.P[hq.i]); var f = document.querySelector('.hq'); f.classList.remove('in'); void f.offsetWidth; f.classList.add('in'); });
  if (copy) copy.addEventListener('click', function () { var was = copy.textContent, done = function (m) { copy.textContent = m; setTimeout(function () { copy.textContent = was; }, 2200); };
    if (navigator.clipboard) navigator.clipboard.writeText(copy.dataset.copy).then(function () { done('Copied'); }, function () { done('Could not copy'); }); else done('Could not copy'); });

  // The question. Answers are kept on this device, in the same place the globe keeps them.
  var box = $('ask'); if (!box) return;
  var Q; try { Q = JSON.parse($('ask-data').textContent); } catch { return; }
  var mine = function () { try { return JSON.parse(localStorage.getItem('svapna_answers') || '{}') || {}; } catch { return {}; } };
  var you = $('you-link'), opts = $('ask-opts'), out = $('ask-out'), at = 0;
  function count() { var n = Object.keys(mine()).length; if (you && n) { you.hidden = false; you.textContent = 'Your answers · ' + n; } return n; }
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }
  function show(q, step, fresh) {
    [].forEach.call(opts.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.step === step.id)); }); opts.classList.add('done');
    // How the voices divide, with the chosen answer marked.
    var bar = $('ask-bar'); bar.textContent = ''; q.steps.forEach(function (x) { var i = el('i', x.id === step.id ? 'on' : ''); i.style.flex = String(x.n); i.style.setProperty('--c', 'var(--' + x.tone + ')'); i.append(el('span', '', x.n + ' ' + x.a.toLowerCase())); bar.append(i); });
    var n = $('ask-n'); n.textContent = ''; n.append(el('b', '', step.n + ' of the ' + q.total + ' voices'), ' gathered here on this question said the same. ' + (step.v.length === 3 ? 'Three of them:' : 'Among them:'));
    var v = $('ask-voices'); v.textContent = '';
    step.v.forEach(function (c) { var f = el('figure', 'voice'); f.style.setProperty('--vc', 'var(--' + step.tone + ')'); var cap = el('figcaption'), a = el('a', '', c.n); a.href = c.h; cap.append(a, c.d); f.append(el('blockquote', '', '“' + c.t + '”'), cap); v.append(f); });
    $('ask-world').href = '/world/#' + q.id; $('ask-all').href = '/questions/' + q.id + '/#' + step.id; out.hidden = false;
    if (fresh) { try { var m = mine(); m[q.id] = step.id; localStorage.setItem('svapna_answers', JSON.stringify(m)); } catch { /* private mode */ } if (window.pirsch) { try { window.pirsch('home_answer', { meta: { question: q.id } }); } catch { /* analytics blocked */ } } }
    var left = Q.filter(function (x) { return !mine()[x.id]; }).length; $('ask-next').hidden = !left; count();
  }
  function ask(i) {
    at = i; var q = Q[i]; $('ask-q').textContent = q.p; opts.textContent = ''; opts.classList.remove('done'); out.hidden = true;
    q.steps.forEach(function (s) { var a = el('a', 'opt'); a.href = '/questions/' + q.id + '/#' + s.id; a.dataset.step = s.id; a.style.setProperty('--c', 'var(--' + s.tone + ')'); a.setAttribute('role', 'button'); a.setAttribute('aria-pressed', 'false'); a.append(el('span', 'dot'), s.a); opts.append(a); });
  }
  opts.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.opt'); if (!b) return; e.preventDefault(); var q = Q[at], s = q.steps.filter(function (x) { return x.id === b.dataset.step; })[0]; if (s) show(q, s, true); });
  $('ask-next').addEventListener('click', function () { var m = mine(), i = -1; for (var k = 1; k <= Q.length; k++) { var j = (at + k) % Q.length; if (!m[Q[j].id]) { i = j; break; } } if (i < 0) return; ask(i); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  // Someone who has answered before is met with the first question they have not answered.
  var m0 = mine(), first = 0; for (var i = 0; i < Q.length; i++) if (!m0[Q[i].id]) { first = i; break; }
  if (count() && Object.keys(m0).length >= Q.length && Q.every(function (x) { return m0[x.id]; })) { $('ask-eyebrow').textContent = 'You have answered every question here.'; ask(0); var s0 = Q[0].steps.filter(function (x) { return x.id === m0[Q[0].id]; })[0]; if (s0) show(Q[0], s0, false); }
  else { ask(first); if (first) $('ask-eyebrow').textContent = 'Your next question. Pick an answer to see who said the same.'; }
})();
