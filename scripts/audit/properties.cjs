// Properties of the built site and of its pure code. Each "B" property is a past bug restated as a rule that must hold everywhere;
// each "I" property is something the site silently relies on. Static properties are checked on every built page, and the sky
// arithmetic on every day from 1900 to 2100, so a pass is a proof over that whole range. Failures print counterexamples.
// usage: npm run build && node scripts/audit/properties.cjs
const fs = require('fs'), path = require('path'); const R = path.resolve(__dirname, '../..'), D = R + '/dist';
let failed = 0; function prop(name, bad, note) { const ok = !bad.length; if (!ok) failed++; console.log((ok ? 'HOLDS ' : 'FAILS ') + name + (ok ? '' : `  — ${bad.length} counterexample(s): ${bad.slice(0, 5).join(' | ')}`) + (note ? `  [${note}]` : '')); }
const pages = []; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) pages.push(p); } })(D);
const html = p => fs.readFileSync(p, 'utf8'), rel = p => '/' + path.relative(D, p).replace(/index\.html$/, '');
const real = pages.filter(p => !/http-equiv="refresh"/i.test(html(p)));
const each = fn => { const bad = []; for (const p of real) { const r = fn(html(p), p); if (r) bad.push(rel(p) + (r === true ? '' : ' ' + r)); } return bad; };
const art = JSON.parse(fs.readFileSync(R + '/src/data/art.json')), P = JSON.parse(fs.readFileSync(R + '/src/data/portraits.json')), drop = JSON.parse(fs.readFileSync(R + '/scripts/pictures/data/portrait-drop.json'));
const slug = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// ---- bugs, as properties
prop('B1 no page links to the contact form with a passage in the address', each(h => /href="[^"]*\?about=/.test(h)));
{ const r = fs.readFileSync(D + '/robots.txt', 'utf8'); prop('B2 robots.txt keeps crawlers out of /api/ and ?about= addresses', [/Disallow: \/api\//.test(r) ? null : 'no /api/ rule', /Disallow: \/\*\?about=/.test(r) ? null : 'no ?about= rule'].filter(Boolean)); }
prop('B3 every picture file a page asks for exists', each(h => { const m = [...h.matchAll(/\/art\/[^"\s,)]+\.(?:webp|svg)/g)].map(x => x[0]).find(u => !fs.existsSync(D + decodeURI(u))); return m || false; }));
prop('B4 every artwork is shown with a credit that links to its source', each(h => { const f = [...h.matchAll(/<figure class="art[^"]*"[^>]*>([\s\S]*?)<\/figure>/g)].find(m => !/<figcaption>[\s\S]*<a href="https:\/\//.test(m[1])); return !!f; }));
prop('B5 the people left unpictured on purpose stay unpictured', drop.map(slug).filter(s => P[s]));
prop('B6 a Creative Commons portrait names its author and links its licence', Object.entries(P).filter(([, d]) => /^CC BY/.test(d.license) && !(d.by && d.licenseUrl)).map(([s]) => s));
prop('B7 a stand-in says what it is', Object.entries(P).filter(([, d]) => (d.object || 'standin' in d) && !(d.standin && d.standin.length > 8)).map(([s]) => s));
prop('B8 no museum object is credited to Wikimedia Commons', each(h => /In place of a portrait:[^<]*<a href="https:\/\/(www\.metmuseum|clevelandart|www\.artic)[^"]*"[^>]*>via Wikimedia/.test(h)));
prop('B9 no secret or key pattern appears in any published file', each(h => (h.match(/sb_secret_[A-Za-z0-9]+|service_role|re_[A-Za-z0-9]{24,}|sk_live_[A-Za-z0-9]+|-----BEGIN [A-Z ]*PRIVATE KEY/) || [false])[0]));
prop('B10 the only email address published is the admin address', each(h => { const m = (h.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g) || []).find(e => e !== 'admin@svapnaproject.org' && !/@(2x|3x)\.|example\./.test(e) && !/\.(png|jpg|webp|svg)$/.test(e)); return m || false; }));
prop('B11 pages load scripts, styles and images only from this site and the analytics host', each(h => { const m = [...h.matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)="(https?:\/\/[^"\/]+)/g)].map(x => x[1]).find(u => !/^https:\/\/(svapnaproject\.org|api\.pirsch\.io)$/.test(u)); return m || false; }));
prop('B12 accounts stay switched off in the published config', [/live:\s*false/.test(fs.readFileSync(D + '/account/config.js', 'utf8')) ? null : 'live is not false'].filter(Boolean));
{ const moved = JSON.parse(fs.readFileSync(R + '/src/data/moved.json')); prop('B13 every old thinker address forwards to a page that exists', Object.entries(moved).filter(([, to]) => !fs.existsSync(`${D}/thinkers/${to}/index.html`)).map(([f, t]) => f + '→' + t)); }
prop('B14 a long list of passages can be folded only where the page can unfold it', each(h => /class="rows"[^>]*data-fold/.test(h) && !/fold-more/.test(h)));
prop('B15 every dot on a where-and-when map sits inside the map', each(h => { const m = [...h.matchAll(/<svg class="where-map"[\s\S]*?<\/svg>/g)].flatMap(s => [...s[0].matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)"/g)]).find(c => +c[1] < 0 || +c[1] > 360 || +c[2] < 0 || +c[2] > 138); return m ? m[0] : false; }));
prop('B16 no internal link points at a page that does not exist', each(h => { const m = [...h.matchAll(/href="(\/[^"#?]*)/g)].map(x => decodeURI(x[1])).find(u => !fs.existsSync(D + u) && !fs.existsSync(D + u + '/index.html') && !u.startsWith('/api/')); return m || false; }));

// ---- invariants the site relies on
prop('I1 every page has exactly one main heading', each(h => { const n = (h.replace(/<noscript>[\s\S]*?<\/noscript>/g, '').match(/<h1[\s>]/g) || []).length; return n === 1 ? false : 'h1×' + n; }));
prop('I2 every page has a title and a description of its own', (() => { const seen = {}, bad = []; for (const p of real) { const h = html(p); if (/name="robots" content="noindex/.test(h)) continue; const t = (h.match(/<title>([^<]*)/) || [])[1], d = (h.match(/name="description" content="([^"]*)/) || [])[1]; if (!t || !d) bad.push(rel(p) + ' missing'); else if (seen[t]) bad.push(rel(p) + ' = ' + seen[t]); else seen[t] = rel(p); } return bad; })());
prop('I3 every page’s canonical address is its own, with a final slash', each((h, p) => { if (/name="robots" content="noindex/.test(h)) return false; const c = (h.match(/rel="canonical" href="https:\/\/svapnaproject\.org([^"]*)/) || [])[1]; const want = rel(p).replace(/404\.html$/, '404'); return c === undefined ? 'none' : (c.replace(/\/$/, '') === want.replace(/\/$/, '') && (c.endsWith('/') || /404$/.test(c)) ? false : c); }));
prop('I4 every image says what it is, or says it is decoration', each(h => /<img(?![^>]*\salt[\s=>])[^>]*>/.test(h)));
prop('I5 every artwork in the catalogue has a title, a holder or a host, a free licence, a source and a description', Object.entries(art).filter(([, a]) => !(a.title && (a.holder || a.via) && /^(CC0|Public domain|CC BY)/.test(a.license) && /^https:\/\//.test(a.url) && a.alt && a.alt.length > 20)).map(([k]) => k));
prop('I6 every artwork has all its sizes on disk', Object.values(art).flatMap(a => [160, 320, ...a.widths].filter(w => !fs.existsSync(`${R}/public/art/${a.file}-${w}.webp`)).map(w => a.file + '-' + w)));
prop('I7 every portrait has all its sizes on disk', Object.entries(P).flatMap(([s, d]) => [72, ...d.widths].filter(w => !fs.existsSync(`${R}/public/art/v/${s}-${w}.webp`)).map(w => s + '-' + w)));
prop('I8 every portrait belongs to a thinker page that exists', Object.keys(P).filter(s => !fs.existsSync(`${D}/thinkers/${s}/index.html`)), 'a counterexample is a picture nobody can see');
prop('I9 every quote on a thinker page links to the source it was checked against', (() => { const bad = []; for (const p of real.filter(p => /\/thinkers\/[^/]+\/index\.html$/.test(p))) { const h = html(p); const arts = h.split(/<article class="row/).slice(1).filter(a => /<blockquote/.test(a.split('</article>')[0])); const k = arts.filter(a => !/target="_blank"[^>]*>Source/.test(a.split('</article>')[0])).length; if (k) bad.push(rel(p) + ` ${k} of ${arts.length} without`); } return bad; })());
prop('I10 every address in the sitemap is a real page that search engines may index', (() => { const sm = fs.readdirSync(D).filter(f => /^sitemap-\d+\.xml$/.test(f)).flatMap(f => [...fs.readFileSync(D + '/' + f, 'utf8').matchAll(/<loc>https:\/\/svapnaproject\.org([^<]*)<\/loc>/g)].map(m => m[1])); return sm.filter(u => { const f = D + decodeURI(u) + (u.endsWith('/') ? '' : '/') + 'index.html'; return !fs.existsSync(f) || /http-equiv="refresh"|content="noindex/.test(html(f)); }); })());

// ---- the sky arithmetic, on every day from 1900 to 2100 (73,414 days): exhaustive, so a pass is a proof for that range
const S = (() => { const w = {}; new Function('window', fs.readFileSync(R + '/public/stars/sky.js', 'utf8'))(w); return w.Sky; })(); const n360 = S.n360, sg = l => Math.floor(n360(l) / 30);
{ const bad = { range: [], step: [], sid: [], tz: [], dow: [], moon: [], cny: [] }; let prev = null; const J0 = S.jd(1900, 1, 1, 12), J1 = S.jd(2100, 12, 31, 12);
  for (let J = J0, i = 0; J <= J1; J++, i++) { const d = new Date((J - 2440587.5) * 864e5), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, dd = d.getUTCDate(), tag = `${y}-${m}-${dd}`;
    const sun = S.sunLon(J), moon = S.moonLon(J), ay = S.ayanamsa(J), s = sg(sun), ss = sg(sun - ay);
    if (!(sun >= 0 && sun < 360 && moon >= 0 && moon < 360)) bad.range.push(tag);
    if (prev) { const adv = n360(sun - prev.sun); if (!(adv > 0.94 && adv < 1.03)) bad.step.push(tag + ' ' + adv.toFixed(3)); const ma = n360(moon - prev.moon); if (!(ma > 11.5 && ma < 15.5)) bad.moon.push(tag + ' ' + ma.toFixed(2)); }
    if (!(ss === s || ss === (s + 11) % 12)) bad.sid.push(tag);
    const n = Math.round(S.jd(y, m, dd, 12)) - 584283, num = ((n + 3) % 13 + 13) % 13 + 1, sign = ((n + 19) % 20 + 20) % 20; if (prev && !(num === prev.num % 13 + 1 && sign === (prev.sign + 1) % 20)) bad.tz.push(tag);
    const dow = ((Math.round(S.jd(y, m, dd, 12)) + 1) % 7 + 7) % 7; if (dow !== d.getUTCDay()) bad.dow.push(tag);
    prev = { sun, moon, num, sign }; }
  for (let y = 1900; y <= 2100; y++) { const c = S.cny(y); if (!c || !((c.m === 1 && c.d >= 20 && c.d <= 31) || (c.m === 2 && c.d >= 1 && c.d <= 21))) bad.cny.push(y + ' ' + JSON.stringify(c)); }
  prop('S1 the sun and moon always have a position between 0 and 360 degrees', bad.range);
  prop('S2 the sun moves forward about one degree a day, never back and never by a jump', bad.step);
  prop('S3 the moon moves forward between 11.5 and 15.5 degrees a day', bad.moon);
  prop('S4 the Indian sun sign is the Western one or the sign before it, as the page says', bad.sid);
  prop('S5 the Maya number and day sign each advance by one every day, and the pair repeats every 260 days', bad.tz);
  prop('S6 the weekday worked out for the Burmese sign is the true weekday', bad.dow);
  prop('S7 every year from 1900 to 2100 has a Chinese new year between 20 January and 21 February', bad.cny); }
console.log(failed ? `\n${failed} propert${failed === 1 ? 'y' : 'ies'} failed` : `\nall properties hold on ${real.length} pages`); process.exit(failed ? 1 : 0);
