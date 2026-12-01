// Faster matching of voices to Wikidata humans: English Wikipedia titles in batches, a name search for the rest, then one compact facts query per 80 entities.
// usage: node pmatch.cjs <outDir>   → outDir/match.json
const fs = require('fs'), path = require('path');
const UA = 'quote-atlas-image-fetch/1.0';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
async function get(url, tries = 6) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json' }, signal: AbortSignal.timeout(60000) });
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (i + 1)); continue; }
      if (!r.ok) return null; return await r.json();
    } catch (e) { await sleep(1500 * (i + 1)); }
  }
  return null;
}
const slugify = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const cardDir = (process.env.GLOBE_DIR || require('path').resolve(__dirname, '../../../Globe-of-Thought')) + '/data/cards/';
const voices = new Map();
for (const f of fs.readdirSync(cardDir)) { const c = JSON.parse(fs.readFileSync(cardDir + f, 'utf8'));
  const v = voices.get(c.name) || { name: c.name, years: [] }; v.years.push(c.sortYear); voices.set(c.name, v); }
const notPerson = /proverb|informant|sayings of|describing |peoples?\b|tradition|elders|song of|hymn|anonymous|unknown|inscription|papyrus|\bbook of\b|sutra|sutta|upanishad|\bgita\b|purana|veda\b|talmud|mishnah|midrash|qur|bible|gospel|psalm|epic|edda|saga|dhammapada|analects|\btale\b|instructions? of|teaching of|a man and|dispute|dialogue|lament|chant|myth|oral|council|declaration|constitution|charter|treaty|code of|laws of|rule of|catechism|liturgy|prayer book|scripture|testament|apocrypha|folk|riddle|lullab|ballad/i;
const searchName = n => n.replace(/\s*\([^)]*\)\s*$/, '').trim();
const yr = t => { if (!t) return null; const m = /^(-?)0*(\d+)-/.exec(t); return m ? (m[1] ? -1 : 1) * Number(m[2]) : null; };

(async () => {
  const list = [...voices.values()].map(v => ({ ...v, q: searchName(v.name), lo: Math.min(...v.years), hi: Math.max(...v.years) }));
  const people = list.filter(v => !notPerson.test(v.name) && v.q.length >= 3);
  console.log('voices', list.length, 'possible people', people.length);
  // 1. English Wikipedia titles.
  const cache = fs.existsSync(path.join(out, 'ids.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'ids.json'), 'utf8')) : {};
  const todo = people.filter(v => !(v.name in cache));
  for (let i = 0; i < todo.length; i += 45) {
    const batch = todo.slice(i, i + 45);
    const s = await get(`https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item|disambiguation&titles=${encodeURIComponent(batch.map(v => v.q).join('|'))}`);
    if (!s) { console.log('titles failed at', i); continue; }
    const hop = {}; for (const n of (s.query.normalized || [])) hop[n.from] = n.to; const red = {}; for (const n of (s.query.redirects || [])) red[n.from] = n.to;
    const byTitle = {}; for (const p of Object.values(s.query.pages || {})) byTitle[p.title] = p;
    for (const v of batch) { let t = hop[v.q] || v.q; t = red[t] || t; const p = byTitle[t]; const pp = p && p.pageprops;
      cache[v.name] = { wiki: pp && pp.wikibase_item && !('disambiguation' in pp) ? [pp.wikibase_item] : [], title: p && !p.missing ? p.title : null }; }
    await sleep(250);
  }
  // 2. A name search for every possible person, so that a wrong article can be outvoted by a better-fitting entity.
  let n = 0;
  for (const v of people) { const c = cache[v.name]; if (!c || c.search) continue;
    const s = await get(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&uselang=en&type=item&limit=5&search=${encodeURIComponent(v.q)}`);
    if (!s) { console.log('search failed', v.name); continue; }
    c.search = (s.search || []).map(x => x.id);
    if (++n % 100 === 0) { fs.writeFileSync(path.join(out, 'ids.json'), JSON.stringify(cache)); console.log('searched', n); }
    await sleep(110);
  }
  fs.writeFileSync(path.join(out, 'ids.json'), JSON.stringify(cache));
  // 3. Facts for every candidate entity.
  const facts = fs.existsSync(path.join(out, 'facts.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'facts.json'), 'utf8')) : {};
  const ids = [...new Set(people.flatMap(v => { const c = cache[v.name] || {}; return [...(c.wiki || []), ...(c.search || [])]; }))].filter(id => !facts[id]);
  for (let i = 0; i < ids.length; i += 80) {
    const batch = ids.slice(i, i + 80);
    const q = `SELECT ?item ?itemLabel ?itemDescription ?human ?born ?died ?image WHERE { VALUES ?item { ${batch.map(x => 'wd:' + x).join(' ')} } OPTIONAL{?item wdt:P31 wd:Q5. BIND(true AS ?human)} OPTIONAL{?item wdt:P569 ?born} OPTIONAL{?item wdt:P570 ?died} OPTIONAL{?item wdt:P18 ?image} SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`;
    const s = await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q));
    if (!s) { console.log('facts failed at', i); continue; }
    for (const id of batch) facts[id] = { id };
    for (const b of s.results.bindings) { const id = b.item.value.split('/').pop(), f = facts[id];
      f.label = f.label || (b.itemLabel && b.itemLabel.value) || ''; f.desc = f.desc || (b.itemDescription && b.itemDescription.value) || '';
      if (b.human) f.human = true; if (b.born && f.born == null) f.born = yr(b.born.value); if (b.died && f.died == null) f.died = yr(b.died.value);
      if (b.image && !f.image) f.image = decodeURIComponent(b.image.value.split('Special:FilePath/')[1] || '').replace(/_/g, ' '); }
    fs.writeFileSync(path.join(out, 'facts.json'), JSON.stringify(facts));
    if ((i / 80) % 5 === 0) console.log('facts', i + batch.length, '/', ids.length);
    await sleep(600);
  }
  // 4. Choose.
  const match = {};
  for (const v of list) {
    if (notPerson.test(v.name) || v.q.length < 3) { match[v.name] = { skip: 'not one person' }; continue; }
    const c = cache[v.name] || {}; const cand = [...new Set([...(c.wiki || []), ...(c.search || [])])];
    let best = null;
    cand.forEach((id, rank) => { const x = facts[id]; if (!x || !x.human) return; const b = x.born ?? null, d = x.died ?? null;
      const slack = (b !== null ? b : d !== null ? d : 0) < 500 ? 120 : 15;
      let fits = null;
      if (b !== null && d !== null) fits = v.lo >= b - slack && v.lo <= d + Math.max(slack, 120);
      else if (b !== null) fits = v.lo >= b - slack && v.lo <= b + 110 + slack;
      else if (d !== null) fits = v.lo >= d - 110 - slack && v.lo <= d + Math.max(slack, 120);
      if (fits === false) return;
      const exact = slugify(x.label || '') === slugify(v.q), viaWiki = (c.wiki || []).includes(id);
      const score = (fits ? 4 : 0) + (exact ? 2 : 0) + (viaWiki ? 1.5 : 0) + (x.image ? 0.5 : 0) - rank * 0.2;
      if (!best || score > best.score) best = { id, label: x.label, desc: x.desc, born: b, died: d, image: x.image || null, fits, exact, viaWiki, score };
    });
    match[v.name] = best ? { ...best, q: v.q, lo: v.lo, hi: v.hi } : { skip: cand.length ? 'no human whose dates fit' : 'no entity', q: v.q, lo: v.lo, hi: v.hi };
  }
  fs.writeFileSync(path.join(out, 'match.json'), JSON.stringify(match, null, 1));
  const m = Object.values(match);
  console.log('humans matched', m.filter(x => x.id).length, '| with an image', m.filter(x => x.image).length, '| dates could not be confirmed', m.filter(x => x.id && x.fits === null).length, '| name not exact', m.filter(x => x.id && !x.exact).length);
})();
