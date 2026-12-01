// "Your signs": one birth date, placed in five traditions. Everything is computed here in the browser.
(function () {
  var S = window.Sky, $ = function (id) { return document.getElementById(id); }, form = $('signs-form'), out = $('signs-out'); if (!form || !S) return;
  var W = [['Aries', 'the ram', 'cardinal fire', 'Mars', 'bold, quick to begin and impatient', 'Mesha'], ['Taurus', 'the bull', 'fixed earth', 'Venus', 'steady, fond of comfort and slow to change', 'Vrishabha'], ['Gemini', 'the twins', 'mutable air', 'Mercury', 'curious, talkative and changeable', 'Mithuna'], ['Cancer', 'the crab', 'cardinal water', 'the Moon', 'protective, attached to home and moody', 'Karka'], ['Leo', 'the lion', 'fixed fire', 'the Sun', 'proud, generous and fond of attention', 'Simha'], ['Virgo', 'the maiden', 'mutable earth', 'Mercury', 'careful, practical and critical', 'Kanya'], ['Libra', 'the scales', 'cardinal air', 'Venus', 'fair-minded, sociable and slow to decide', 'Tula'], ['Scorpio', 'the scorpion', 'fixed water', 'Mars', 'intense, private and determined', 'Vrishchika'], ['Sagittarius', 'the archer', 'mutable fire', 'Jupiter', 'frank, restless and hopeful', 'Dhanu'], ['Capricorn', 'the sea-goat', 'cardinal earth', 'Saturn', 'ambitious, disciplined and reserved', 'Makara'], ['Aquarius', 'the water-bearer', 'fixed air', 'Saturn', 'independent, inventive and detached', 'Kumbha'], ['Pisces', 'the fishes', 'mutable water', 'Jupiter', 'dreamy, sympathetic and easily swayed', 'Meena']];
  var GL = '♈♉♊♋♌♍♎♏♐♑♒♓', glyph = function (i) { return '<span class="gl" aria-hidden="true">' + GL.charAt(i) + '\uFE0E</span> '; };
  var NAK = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
  var AN = [['Rat', '子', 'quick-witted and resourceful'], ['Ox', '丑', 'patient and dependable'], ['Tiger', '寅', 'brave and impulsive'], ['Rabbit', '卯', 'gentle and cautious'], ['Dragon', '辰', 'confident and ambitious'], ['Snake', '巳', 'shrewd and private'], ['Horse', '午', 'energetic and independent'], ['Goat', '未', 'mild and artistic'], ['Monkey', '申', 'clever and mischievous'], ['Rooster', '酉', 'observant and outspoken'], ['Dog', '戌', 'loyal and honest'], ['Pig', '亥', 'generous and easy-going']];
  var STEM = '甲乙丙丁戊己庚辛壬癸', PH = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  var MAYA = [['Imix', 'the crocodile, the surface of the earth'], ['Ik’', 'wind and breath'], ['Ak’bal', 'night and darkness'], ['K’an', 'the maize seed'], ['Chikchan', 'the snake'], ['Kimi', 'death'], ['Manik’', 'the deer'], ['Lamat', 'the star, Venus'], ['Muluk', 'water'], ['Ok', 'the dog'], ['Chuwen', 'the monkey'], ['Eb', 'the road'], ['Ben', 'the reed'], ['Ix', 'the jaguar'], ['Men', 'the eagle'], ['Kib', 'the vulture'], ['Kaban', 'the earth'], ['Etz’nab', 'flint'], ['Kawak', 'the storm'], ['Ajaw', 'the lord, the sun']];
  var BUR = [['Sunday', 'the garuda, a mythical bird', 'the Sun', 'north-east', 'red'], ['Monday', 'the tiger', 'the Moon', 'east', 'yellow'], ['Tuesday', 'the lion', 'Mars', 'south-east', 'pink'], ['Wednesday', 'the elephant', 'Mercury', 'south', 'green'], ['Thursday', 'the rat', 'Jupiter', 'west', 'orange'], ['Friday', 'the guinea pig', 'Venus', 'north', 'light blue'], ['Saturday', 'the naga, a serpent-dragon', 'Saturn', 'south-west', 'purple']];
  var off = $('s-off'), here = Math.round(-new Date().getTimezoneOffset() / 30) / 2;
  for (var h = -12; h <= 14; h += .5) { var o = document.createElement('option'), a = Math.abs(h); o.value = h; o.textContent = h === 0 ? 'The same as Greenwich (UTC)' : (Math.floor(a) + (a % 1 ? ':30' : ':00') + (h > 0 ? ' ahead' : ' behind')); if (h === here) o.selected = true; off.appendChild(o); }
  // The sky for one moment, drawn: the Western zodiac as the outer ring, the Indian zodiac inside it and slipped back by the ayanamsa,
  // with the sun and moon where they stood. Aries begins at the left and the signs run anticlockwise, as on a chart.
  function wheel(J, when) {
    var R = Math.PI / 180, P = function (lon, r) { var a = (180 + lon) * R; return (r * Math.cos(a)).toFixed(1) + ',' + (-r * Math.sin(a)).toFixed(1); };
    var sun = S.sunLon(J), moon = S.moonLon(J), ay = S.ayanamsa(J), g = '', i;
    g += '<circle r="170"/><circle r="138"/><circle r="108"/>';
    for (i = 0; i < 12; i++) {
      g += '<path d="M' + P(i * 30, 138) + 'L' + P(i * 30, 170) + '"/><path class="in" d="M' + P(i * 30 + ay, 108) + 'L' + P(i * 30 + ay, 138) + '"/>';
      var a = P(i * 30 + 15, 154).split(','), b = P(i * 30 + 15 + ay, 123).split(',');
      g += '<text class="gl" x="' + a[0] + '" y="' + a[1] + '">' + GL.charAt(i) + '︎</text><text class="sk" x="' + b[0] + '" y="' + b[1] + '">' + W[i][5] + '</text>';
    }
    var body = function (lon, r, ch, cls) { var c = P(lon, r).split(','); return '<path class="ray ' + cls + '" d="M0,0L' + P(lon, 108) + '"/><circle class="dot ' + cls + '" cx="' + c[0] + '" cy="' + c[1] + '" r="13"/><text class="bd" x="' + c[0] + '" y="' + c[1] + '">' + ch + '︎</text>'; };
    g += body(moon, 62, '☽', 'mo') + body(sun, 88, '☉', 'su');
    return '<figure class="sky-wheel"><svg viewBox="-180 -180 360 360" role="img" aria-label="A wheel of the twelve signs with the sun in ' + W[Math.floor(sun / 30)][0] + ' and the moon in ' + W[Math.floor(moon / 30)][0] + '. The inner ring, the Indian zodiac, sits about ' + Math.round(ay) + ' degrees behind the outer one.">' + g + '</svg>' +
      '<figcaption>The sky ' + when + '. The outer ring is the Western zodiac. The inner ring is the Indian one, measured from the stars, which now sits about ' + Math.round(ay) + ' degrees behind it. <b>☉︎</b> is the sun and <b>☽︎</b> the moon, as seen from the earth at the centre.</figcaption></figure>';
  }
  // The sixty-year cycle as a ring of sixty marks with this year's filled, and the 260-day count as a grid of 13 numbers by 20 signs with this day's filled.
  function ring60(k) { var g = '', i, R = Math.PI / 180; for (i = 0; i < 60; i++) { var a = (i * 6 - 90) * R, on = i === k; g += '<circle cx="' + (50 * Math.cos(a)).toFixed(1) + '" cy="' + (50 * Math.sin(a)).toFixed(1) + '" r="' + (on ? 4.2 : 1.5) + '"' + (on ? ' class="on"' : '') + '/>'; }
    return '<figure class="cyc"><svg viewBox="-58 -58 116 116" role="img" aria-label="A ring of sixty marks, one for each year of the cycle, with year ' + (k + 1) + ' filled in.">' + g + '<text y="1">' + (k + 1) + ' of 60</text></svg></figure>'; }
  function grid260(num, sign) { var g = '', r, c; for (r = 0; r < 13; r++) for (c = 0; c < 20; c++) { var on = r === num - 1 && c === sign; g += '<circle cx="' + (c * 7 + 4) + '" cy="' + (r * 7 + 4) + '" r="' + (on ? 3.2 : 1.2) + '"' + (on ? ' class="on"' : '') + '/>'; }
    return '<figure class="cyc cyc-wide"><svg viewBox="0 0 142 93" role="img" aria-label="A grid of 260 dots, thirteen numbers down and twenty day signs across, with this day filled in.">' + g + '</svg><figcaption>Thirteen numbers down, twenty signs across: 260 days.</figcaption></figure>'; }
  function pic(kind, i, alt) { return '<img class="sign-pic" src="/art/signs/' + kind + '-' + i + '.webp" alt="' + alt + '" loading="lazy" decoding="async">'; }
  function row(head, sub, body) { return '<div><b>' + head + '<small>' + sub + '</small></b><div>' + body + '</div></div>'; }
  function an(w) { return /^[AEIOU]/.test(w) ? 'an ' + w : 'a ' + w; }
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function compute(y, m, d, time, tz) {
    // With no time, the whole local day is considered. With a time, twenty minutes either side, which covers the error of the arithmetic.
    var J0 = S.jd(y, m, d, (time == null ? 0 : time) - tz), J1 = J0 + 1, r = {}; if (time != null) { J1 = J0 + 20 / 1440; J0 -= 20 / 1440; }
    var sg = function (lon) { return Math.floor(S.n360(lon) / 30); };
    r.sun = [sg(S.sunLon(J0)), sg(S.sunLon(J1))]; r.moon = [sg(S.moonLon(J0)), sg(S.moonLon(J1))];
    var ay = S.ayanamsa(J0), nk = function (lon) { return Math.floor(S.n360(lon - ay) / (360 / 27)); };
    r.ssun = [sg(S.sunLon(J0) - ay), sg(S.sunLon(J1) - ay)]; r.smoon = [sg(S.moonLon(J0) - ay), sg(S.moonLon(J1) - ay)]; r.nak = [nk(S.moonLon(J0)), nk(S.moonLon(J1))];
    // The Chinese year by the lunar new year, and by the start of spring (taken as a day in China, eight hours ahead of Greenwich).
    var c = S.cny(y), before = c && (m < c.m || (m === c.m && d < c.d)), cy = before ? y - 1 : y;
    var lj = S.sunAt(y, 315, 1 + (1)), ld = new Date((lj + 8 / 24 - 2440587.5) * 864e5), lm = ld.getUTCMonth() + 1, ldd = ld.getUTCDate(), beforeL = m < lm || (m === lm && d < ldd);
    r.cy = cy; r.cnyDate = c; r.ly = beforeL ? y - 1 : y; r.lichun = { m: lm, d: ldd };
    var n = Math.round(S.jd(y, m, d, 12)) - 584283; r.tz = [((n + 3) % 13 + 13) % 13 + 1, ((n + 19) % 20 + 20) % 20];
    r.dow = ((Math.round(S.jd(y, m, d, 12)) + 1) % 7 + 7) % 7; r.pm = time == null ? null : time >= 12;
    return r;
  }
  window.svapnaSigns = compute;

  function chinese(yr) { var s = ((yr - 4) % 10 + 10) % 10, b = ((yr - 4) % 12 + 12) % 12; return { name: PH[s >> 1] + ' ' + AN[b][0], han: STEM.charAt(s) + AN[b][1], yin: s % 2 ? 'yin' : 'yang', a: AN[b], ph: PH[s >> 1] }; }

  function render(y, m, d, time, tz, example) {
    var r = compute(y, m, d, time, tz), h = '', timed = time != null, need = timed ? ' The change came within about twenty minutes of the time given, which is closer than this page can resolve.' : ' <a href="#s-date" class="signs-add">Add the time of birth</a> to settle it.';
    var asked = false, ask = function () { if (asked) return timed ? '' : ' The time of birth settles this as well.'; asked = true; return need; };
    // Western
    var w = W[r.sun[0]], b;
    if (r.sun[0] === r.sun[1]) b = '<p class="sign">' + glyph(r.sun[0]) + 'Sun in ' + w[0] + ', ' + w[1] + '</p><p>' + w[0] + ' is a sign of ' + w[2] + ', ruled by ' + w[3] + '. Western handbooks describe people born under it as ' + w[4] + '.</p>';
    else b = '<p class="sign">Sun in ' + w[0] + ' or ' + W[r.sun[1]][0] + '</p><p>The sun moved from ' + w[0] + ' into ' + W[r.sun[1]][0] + ' on this date' + (timed ? '.' : ', and the hour of birth decides which.') + ask() + '</p>';
    b += r.moon[0] === r.moon[1] ? '<p>The moon was in ' + W[r.moon[0]][0] + '. In a Western chart the moon’s sign is read for feeling and habit, and the sun’s for the conscious self.</p>' : '<p>The moon moved from ' + W[r.moon[0]][0] + ' into ' + W[r.moon[1]][0] + ' during this day.' + ask() + '</p>';
    if (r.sun[0] === r.sun[1]) b = pic('w', r.sun[0], 'The constellation ' + w[0] + ' on a star card of 1824') + b;
    h += row('Western', 'Zodiac measured from the spring equinox', b);
    // Indian
    var v = W[r.ssun[0]];
    b = r.smoon[0] === r.smoon[1] ? '<p class="sign">Moon in ' + W[r.smoon[0]][5] + ' (' + W[r.smoon[0]][0] + ')</p><p>This is the <em>rashi</em>, the sign an Indian astrologer asks for first.' + (r.nak[0] === r.nak[1] ? ' The moon’s station, the birth <em>nakshatra</em>, was ' + NAK[r.nak[0]] + ', number ' + (r.nak[0] + 1) + ' of twenty-seven.' : ' The moon passed from the nakshatra ' + NAK[r.nak[0]] + ' into ' + NAK[r.nak[1]] + ' during this day.' + ask()) + '</p>'
      : '<p class="sign">Moon in ' + W[r.smoon[0]][5] + ' or ' + W[r.smoon[1]][5] + '</p><p>The moon’s sign, the <em>rashi</em>, is what an Indian astrologer asks for first. On this day the moon moved from ' + W[r.smoon[0]][5] + ' (' + W[r.smoon[0]][0] + ') into ' + W[r.smoon[1]][5] + ' (' + W[r.smoon[1]][0] + ').' + ask() + '</p>';
    b += r.ssun[0] === r.ssun[1] ? '<p>The sun was in ' + v[5] + ' (' + v[0] + ')' + (r.sun[0] === r.sun[1] && r.ssun[0] !== r.sun[0] ? ', one sign back from the Western ' + W[r.sun[0]][0] + ', because this zodiac is measured from the stars' : r.ssun[0] === r.sun[0] ? ', the same sign as in the Western zodiac, which is true of dates in the last week or so of each sign' : '') + '. Jyotisha uses the same rulers and much the same characters for the twelve signs as the West.</p>' : '<p>The sun moved from ' + v[5] + ' into ' + W[r.ssun[1]][5] + ' on this date.</p>';
    if (r.smoon[0] === r.smoon[1]) b = pic('w', r.smoon[0], 'The constellation ' + W[r.smoon[0]][0] + ' on a star card of 1824') + b;
    else if (r.ssun[0] === r.ssun[1]) b = pic('w', r.ssun[0], 'The constellation ' + v[0] + ' on a star card of 1824') + b;
    h += row('Indian', 'Jyotisha: zodiac measured from the stars', b);
    // Chinese
    var c = chinese(r.cy), c2 = chinese(r.ly), cd = r.cnyDate;
    b = '<p class="sign">Year of the ' + c.name + ' <span lang="zh">' + c.han + '</span></p><p>In ' + y + ' the Chinese new year fell on ' + cd.d + ' ' + MON[cd.m - 1] + (r.cy < y ? ', after this date, so the date belongs to the year that began in ' + r.cy : ', so the date belongs to the year that began then') + '. It is ' + an(c.a[0]) + ' year, in the phase of ' + c.ph.toLowerCase() + ', and a ' + c.yin + ' year. Almanacs describe people born in ' + an(c.a[0]) + ' year as ' + c.a[2] + '.</p>';
    if (r.ly !== r.cy) b += '<p>The Four Pillars method starts the year at <em>lichun</em>, the start of spring, which fell on ' + r.lichun.d + ' ' + MON[r.lichun.m - 1] + '. By that reckoning this date belongs to the year of the ' + c2.name + ' <span lang="zh">' + c2.han + '</span>. A fortune-teller would use that one.</p>';
    else b += '<p>A full reading would also take the month, day and hour of birth: the eight characters of the Four Pillars.</p>';
    b = pic('c', ((r.cy - 4) % 12 + 12) % 12, 'Jade figure with the head of ' + an(c.a[0].toLowerCase())) + b;
    b += ring60(((r.cy - 4) % 60 + 60) % 60);
    h += row('Chinese', 'The cycle of sixty years', b);
    // Maya
    var my = MAYA[r.tz[1]];
    h += row('Maya', 'The count of 260 days', pic('m', r.tz[1], 'The Maya glyph for the day ' + my[0]) + '<p class="sign">' + r.tz[0] + ' ' + my[0] + '</p><p>The day sign ' + my[0] + ' stands for ' + my[1] + ', and the number ' + r.tz[0] + ' is its place in the run of thirteen. The same pairing returns every 260 days. A daykeeper reads a person’s nature from the sign and number of the birth day.</p>' + grid260(r.tz[0], r.tz[1]));
    // Burmese
    var bu = BUR[r.dow], animal = bu[1];
    if (r.dow === 3) animal = r.pm == null ? 'the elephant: with tusks for a birth before noon, without tusks for a birth after noon, when the day belongs to the shadow planet Rahu' : r.pm ? 'the elephant without tusks, since from noon the day belongs to the shadow planet Rahu' : 'the elephant with tusks';
    h += row('Burmese', 'The day of the week', '<p class="sign">' + bu[0] + '-born</p><p>In Burma the birth day’s animal is ' + animal + '. Its planet is ' + (r.dow === 3 && r.pm ? 'Rahu' : bu[2]) + ', and its shrine stands at the ' + (r.dow === 3 && r.pm ? 'north-west' : bu[3]) + ' corner of a pagoda. In Thailand the colour of ' + bu[0] + ' is ' + bu[4] + '.</p>');
    var short = function (x) { x = x.replace(/^the /, '').split(',')[0].split(':')[0]; return x.charAt(0).toUpperCase() + x.slice(1); };
    var T5 = [['Western', GL.charAt(r.sun[0]) + '\uFE0E', r.sun[0] === r.sun[1] ? w[0] : w[0] + ' or ' + W[r.sun[1]][0], 'low'], ['Indian', GL.charAt(r.ssun[0]) + '\uFE0E', v[5] + ' (' + v[0] + ')', 'mid'], ['Chinese', c.han.charAt(1), c.name, 'high'], ['Maya', String(r.tz[0]), r.tz[0] + ' ' + my[0], 'low'], ['Burmese', bu[0].slice(0, 3), short(bu[1]), 'mid']];
    var tiles = '<div class="tiles">' + T5.map(function (t) { return '<div class="tile"><span class="sym" style="color:var(--' + t[3] + ')" aria-hidden="true">' + t[1] + '</span><b>' + t[2] + '</b><small>' + t[0] + '</small></div>'; }).join('') + '</div>';
    out.innerHTML = '<h2>' + (example ? '<span class="small eg">An example</span>' : '') + d + ' ' + MON[m - 1] + ' ' + y + '</h2>' + tiles + wheel(S.jd(y, m, d, (timed ? time : 12) - tz), timed ? 'at the time given' : 'at midday on this date') + '<div class="steps">' + h + '</div><p class="def">Five systems, five different answers for one day, each following its own rules exactly. On whether a sign says anything about a person, see <a href="/stars/horoscopes#tests">what tests have found</a>.</p><p class="small">The pictures are star cards of 1824, jade figures in the Metropolitan Museum of Art, and drawings of Maya glyphs. <a href="/pictures#signs">Their credits</a>.</p>';
    [].forEach.call(out.querySelectorAll('.signs-add'), function (a) { a.addEventListener('click', function (e) { e.preventDefault(); form.querySelector('details').open = true; $('s-time').focus(); }); });
  }

  function show(v, t, scroll) {
    var p = v.split('-').map(Number); if (p[0] < 1900 || p[0] > 2100) { out.innerHTML = '<p class="def">This page covers dates from 1900 to 2100.</p>'; return; }
    var time = t ? Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60 : null;
    render(p[0], p[1], p[2], time, Number(off.value));
    try { history.replaceState(null, '', location.pathname + '?d=' + v); } catch { /* a sandboxed page cannot rewrite its address */ }
    if (scroll) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = $('s-date').value; if (v) show(v, $('s-time').value, true); });
  // A date in the link is shown at once; otherwise an example shows what the page gives.
  var d0 = (new URLSearchParams(location.search).get('d') || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(d0) && !isNaN(Date.parse(d0))) { $('s-date').value = d0; show(d0, '', false); }
  else render(1990, 7, 15, null, 0, true);
})();
