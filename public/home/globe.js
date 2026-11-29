// The globe beside the home page's quote: the world in points, a light for every passage where it was written
// or taught, and a pin on the quote now showing. Drawn on a plain canvas, so nothing heavy is fetched for it.
(function () {
  var cv = document.getElementById('hg'), box = cv && cv.parentElement; if (!cv || !cv.getContext) return;
  var x = cv.getContext('2d'), root = document.documentElement, label = document.getElementById('hg-label');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, D = Math.PI / 180;
  var land = null, lights = [[], [], [], []], size = 0, dpr = 1, R = 0;
  var yaw = -1.2, tilt = .3, toYaw = yaw, toTilt = tilt, pin = null, text = '', seen = true, last = 0, born = 0;
  var unit = function (lat, lng) { var a = lat * D, o = lng * D, c = Math.cos(a); return [c * Math.sin(o), Math.sin(a), c * Math.cos(o)]; };

  // Every passage, as a light, grouped by the colour of its answer.
  // Passages from the same town share a light, so a few hundred are drawn and not a few thousand.
  try { var had = {}; JSON.parse(document.getElementById('lights').textContent).forEach(function (l) { var k = Math.min(3, l[2]), key = k + ':' + Math.round(l[0] / .7) + ':' + Math.round(l[1] / .7); if (had[key]) return; had[key] = 1; var v = unit(l[0], l[1]); lights[k].push(v[0], v[1], v[2]); }); } catch { /* no lights */ }

  // The land, sampled from the same map the other globes use, as evenly spaced points.
  var img = new Image(); img.onload = function () {
    var c = document.createElement('canvas'); c.width = 720; c.height = 360; var g = c.getContext('2d'); g.drawImage(img, 0, 0, 720, 360);
    var m = g.getImageData(0, 0, 720, 360).data, pts = [], step = 1.85;
    for (var lat = -56; lat <= 82; lat += step) { var n = Math.max(1, Math.round(360 * Math.cos(lat * D) / step));
      for (var i = 0; i < n; i++) { var lng = -180 + (i + (Math.round(lat / step) % 2) * .5) * 360 / n, px = Math.min(719, Math.floor((lng + 180) / 360 * 720)), py = Math.min(359, Math.floor((90 - lat) / 180 * 360));
        if (m[(py * 720 + px) * 4] > 120) { var v = unit(lat, lng); pts.push(v[0], v[1], v[2]); } } }
    land = new Float32Array(pts); kick();
  }; img.src = '/doors/land.png';

  function fit() { var w = box.clientWidth; if (!w || w === size) return; size = w; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = cv.height = Math.round(w * dpr); R = w * .43; }
  // Turn so the pinned place sits a little left of the middle, with the globe kept nearly upright.
  function aim(lat, lng) { var y = -(lng + 13) * D, d = y - toYaw; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; toYaw += d; toTilt = Math.max(-.42, Math.min(.5, lat * .6 * D)); }
  window.__globe = { to: function (lat, lng, t) { pin = unit(lat, lng); text = t || ''; aim(lat, lng); if (label) label.textContent = text; kick(); } };

  var cy, sy, ct, st;
  function turn(a, i, out) { var X = a[i], Y = a[i + 1], Z = a[i + 2], x1 = X * cy + Z * sy, z1 = -X * sy + Z * cy; out[0] = x1; out[1] = Y * ct - z1 * st; out[2] = Y * st + z1 * ct; }
  var buf = [new Float32Array(9000), new Float32Array(9000), new Float32Array(9000)], cnt = [0, 0, 0];
  function dots(a, r, back, front) {
    var h = size / 2, n = a.length; cnt[0] = cnt[1] = cnt[2] = 0;
    for (var i = 0; i < n; i += 3) { var X = a[i], Y = a[i + 1], Z = a[i + 2], z1 = -X * sy + Z * cy, z2 = Y * st + z1 * ct; if (z2 <= .02) continue;
      var k = z2 > .66 ? 2 : z2 > .33 ? 1 : 0, b = buf[k], c = cnt[k]; if (c > 8998) continue; b[c] = h + (X * cy + Z * sy) * R; b[c + 1] = h - (Y * ct - z1 * st) * R; cnt[k] = c + 2; }
    for (var j = 0; j < 3; j++) { var p = buf[j], m = cnt[j], s = r * (.62 + j * .19); if (!m) continue; x.globalAlpha = back + (front - back) * j / 2; x.beginPath();
      // the far, faint points are drawn as squares, which cost a fraction of a circle and look the same at that size
      if (j === 0) { for (var q = 0; q < m; q += 2) x.rect(p[q] - s, p[q + 1] - s, s * 2, s * 2); } else for (var u = 0; u < m; u += 2) { x.moveTo(p[u] + s, p[u + 1]); x.arc(p[u], p[u + 1], s, 0, 6.2832); }
      x.fill(); }
  }
  function draw(ts) {
    var night = root.dataset.mode !== 'light', h = size / 2, t = ts / 1000, sway = still ? 0 : Math.sin(t / 5.2) * .085;
    cy = Math.cos(yaw + sway); sy = Math.sin(yaw + sway); ct = Math.cos(tilt); st = Math.sin(tilt);
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, size, size); x.globalCompositeOperation = 'source-over';
    // the air around it, then the body of the globe
    var g = x.createRadialGradient(h, h, R * .82, h, h, R * 1.16); g.addColorStop(0, night ? 'rgba(111,143,255,.34)' : 'rgba(96,130,255,.20)'); g.addColorStop(.45, night ? 'rgba(39,211,168,.10)' : 'rgba(39,211,168,.09)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = born; x.fillStyle = g; x.fillRect(0, 0, size, size);
    var b = x.createRadialGradient(h - R * .34, h - R * .38, R * .1, h, h, R); if (night) { b.addColorStop(0, '#141d44'); b.addColorStop(1, '#060915'); } else { b.addColorStop(0, '#ffffff'); b.addColorStop(1, '#e9eefc'); }
    x.fillStyle = b; x.beginPath(); x.arc(h, h, R, 0, 6.2832); x.fill();
    x.fillStyle = night ? '#aab8ee' : '#1d2a66'; if (land) dots(land, size * .0045, (night ? .14 : .1) * born, (night ? .58 : .4) * born);
    // the passages
    var tone = night ? ['#7f9bff', '#ffc24a', '#27d3a8', '#aeb4c8'] : ['#2654ff', '#e09a00', '#00a383', '#7a8096'];
    if (night) x.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 4; k++) { x.fillStyle = tone[k]; dots(lights[k], size * (night ? .0074 : .0066), (night ? .2 : .26) * born, (night ? .78 : .82) * born); }
    x.globalCompositeOperation = 'source-over';
    // the quote now showing
    var pv = [0, 0, 0], on = false;
    if (pin) { turn(pin, 0, pv); if (pv[2] > .12) { on = true; var px = h + pv[0] * R, py = h - pv[1] * R, beat = still ? .5 : (t % 2.6) / 2.6, c = night ? '255,255,255' : '7,7,12';
      x.globalAlpha = born * (1 - beat) * .7; x.strokeStyle = 'rgb(' + c + ')'; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, 7 + beat * 24, 0, 6.2832); x.stroke();
      x.globalAlpha = born; x.fillStyle = night ? '#05060c' : '#ffffff'; x.beginPath(); x.arc(px, py, 7.5, 0, 6.2832); x.fill(); x.fillStyle = 'rgb(' + c + ')'; x.beginPath(); x.arc(px, py, 4.6, 0, 6.2832); x.fill();
      if (label) label.style.transform = 'translate(' + Math.round(px + 16) + 'px,' + Math.round(py - 12) + 'px)'; } }
    if (label) label.style.opacity = on && text ? born : 0;
    x.globalAlpha = 1;
  }
  var raf = 0;
  function frame(ts) {
    raf = 0; if (!seen || document.hidden) return; fit(); if (!size) return;
    var turning = Math.abs(toYaw - yaw) + Math.abs(toTilt - tilt) > .004 || born < 1;
    if (ts - last < (turning ? 30 : 62)) { raf = requestAnimationFrame(frame); return; }
    var dt = Math.min(.1, (ts - last) / 1000 || .016); last = ts; born = Math.min(1, born + dt * 1.4);
    var e = still ? 1 : 1 - Math.exp(-dt * 2.6), moving = Math.abs(toYaw - yaw) + Math.abs(toTilt - tilt) > .0004;
    yaw += (toYaw - yaw) * e; tilt += (toTilt - tilt) * e; draw(ts);
    if (!still || moving || born < 1) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) kick(); }).observe(box);
  document.addEventListener('visibilitychange', kick); addEventListener('resize', function () { size = 0; kick(); });
  new MutationObserver(kick).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  // Begin on the quote already chosen.
  var h0 = window.__hq; if (h0 && h0.P[h0.i]) { var q0 = h0.P[h0.i]; pin = unit(q0.la, q0.lo); text = q0.pl; aim(q0.la, q0.lo); yaw = toYaw - .5; tilt = toTilt; }
  kick();
})();
