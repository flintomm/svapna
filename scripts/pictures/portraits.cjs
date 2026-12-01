// Find a portrait for each voice: Wikidata entity (a human whose dates fit the passages) → its image on Wikimedia Commons → licence check → thumbnail.
// usage: node portraits.cjs <outDir> [stage]   stages: match, images, thumbs (default: all, resumable)
const fs = require('fs'), path = require('path');
const UA = 'quote-atlas-image-fetch/1.0';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = process.argv[2], stage = process.argv[3] || 'all';
fs.mkdirSync(path.join(out, 'thumbs'), { recursive: true });
const load = (f, d) => fs.existsSync(path.join(out, f)) ? JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')) : d;
const save = (f, d) => fs.writeFileSync(path.join(out, f), JSON.stringify(d, null, 1));
async function get(url, asJson = true, tries = 6) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(45000) });
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (i + 1)); continue; }
      if (!r.ok) return null;
      return asJson ? await r.json() : Buffer.from(await r.arrayBuffer());
    } catch (e) { await sleep(1500 * (i + 1)); }
  }
  return null;
}
const slugify = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// Voices and the years of their passages.
const cardDir = (process.env.GLOBE_DIR || require('path').resolve(__dirname, '../../../Globe-of-Thought')) + '/data/cards/';
const who = JSON.parse(fs.readFileSync((process.env.GLOBE_DIR || require('path').resolve(__dirname, '../../../Globe-of-Thought')) + '/data/thinkers.json', 'utf8'));
const voices = new Map();
for (const f of fs.readdirSync(cardDir)) { const c = JSON.parse(fs.readFileSync(cardDir + f, 'utf8'));
  const v = voices.get(c.name) || { name: c.name, slug: slugify(c.name), years: [], n: 0, about: (who[c.name] || {}).about || '' };
  v.years.push(c.sortYear); v.n++; voices.set(c.name, v); }
// A name to search for: drop "(recorded by …)", "(collected by …)" and similar; skip voices that are plainly not one person.
const notPerson = /proverb|informant|sayings of|describing |peoples?\b|tradition|elders|song of|hymn|anonymous|unknown|inscription|papyrus|\bbook of\b|sutra|sutta|upanishad|\bgita\b|purana|veda\b|talmud|mishnah|midrash|qur|bible|gospel|psalm|epic|edda|saga|dhammapada|analects|\btale\b|instructions? of|teaching of|a man and|dispute|dialogue|lament|chant|myth|oral|council|declaration|constitution|charter|treaty|code of|laws of|rule of|catechism|liturgy|prayer book|scripture|testament|apocrypha|folk|riddle|lullab|ballad/i;
const searchName = n => n.replace(/\s*\((recorded|collected|as told|told|reported|translated|quoted|written down|taken down|interpreted|edited|compiled|preserved|in |from |attributed|attrib)[^)]*\)\s*$/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
const year = t => { if (!t) return null; const m = /^([+-])0*(\d+)-/.exec(t); return m ? (m[1] === '-' ? -1 : 1) * Number(m[2]) : null; };
const claimYear = (e, p) => { const c = e.claims && e.claims[p]; if (!c) return null; for (const s of c) { const v = s.mainsnak && s.mainsnak.datavalue && s.mainsnak.datavalue.value; const y = v && year(v.time); if (y !== null && y !== undefined) return y; } return null; };
const claimIds = (e, p) => (e.claims && e.claims[p] || []).map(s => s.mainsnak && s.mainsnak.datavalue && s.mainsnak.datavalue.value && s.mainsnak.datavalue.value.id).filter(Boolean);
const claimStr = (e, p) => { const c = e.claims && e.claims[p]; if (!c) return null; const best = c.find(s => s.rank === 'preferred') || c[0]; return best.mainsnak && best.mainsnak.datavalue && best.mainsnak.datavalue.value; };

(async () => {
  // Stage 1: match each voice to a Wikidata human.
  const match = load('match.json', {});
  if (stage === 'all' || stage === 'match') {
    let done = 0;
    for (const v of voices.values()) {
      if (match[v.name]) continue;
      const q = searchName(v.name);
      if (notPerson.test(v.name) || q.length < 3) { match[v.name] = { skip: 'not one person' }; continue; }
      const s = await get(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&uselang=en&type=item&limit=6&search=${encodeURIComponent(q)}`);
      const ids = (s && s.search || []).map(x => x.id);
      if (!s) { console.log('search failed', v.name); continue; }
      if (!ids.length) { match[v.name] = { skip: 'no entity', q }; continue; }
      const e = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|descriptions|labels&languages=en&ids=${ids.join('|')}`);
      if (!e) { console.log('entities failed', v.name); continue; }
      const lo = Math.min(...v.years), hi = Math.max(...v.years);
      let best = null;
      ids.forEach((id, rank) => { const x = e.entities && e.entities[id]; if (!x || !claimIds(x, 'P31').includes('Q5')) return;
        const b = claimYear(x, 'P569'), d = claimYear(x, 'P570'), img = claimStr(x, 'P18');
        const slack = (b !== null ? b : d !== null ? d : 0) < 500 ? 120 : 15;
        let fits = null;
        if (b !== null && d !== null) fits = lo >= b - slack && lo <= d + Math.max(slack, 120);
        else if (b !== null) fits = lo >= b - slack && lo <= b + 110 + slack;
        else if (d !== null) fits = lo >= d - 110 - slack && lo <= d + Math.max(slack, 120);
        const label = x.labels && x.labels.en && x.labels.en.value || '';
        const cand = { id, rank, label, desc: x.descriptions && x.descriptions.en && x.descriptions.en.value || '', born: b, died: d, image: img || null, fits, exact: slugify(label) === slugify(q) };
        if (fits === false) return;
        const score = (fits ? 4 : 0) + (cand.exact ? 2 : 0) + (img ? 1 : 0) - rank * 0.3;
        if (!best || score > best.score) best = { ...cand, score };
      });
      match[v.name] = best ? { ...best, q, lo, hi } : { skip: 'no human whose dates fit', q, lo, hi };
      if (++done % 25 === 0) { save('match.json', match); console.log('matched', done); }
      await sleep(140);
    }
    save('match.json', match);
    const m = Object.values(match); console.log('voices', voices.size, 'humans', m.filter(x => x.id).length, 'with image', m.filter(x => x.image).length, 'dates unconfirmed', m.filter(x => x.id && x.fits === null).length);
  }
  // Stage 2: image details and licence from Commons.
  const images = load('images.json', {});
  if (stage === 'all' || stage === 'images') {
    const need = Object.entries(match).filter(([n, m]) => m.image && !images[m.image]).map(([n, m]) => m.image);
    for (let i = 0; i < need.length; i += 40) {
      const batch = need.slice(i, i + 40);
      const s = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=640&iiextmetadatalanguage=en&titles=${encodeURIComponent(batch.map(t => 'File:' + t).join('|'))}`);
      if (!s) { console.log('imageinfo failed at', i); continue; }
      const norm = {}; for (const n of (s.query.normalized || [])) norm[n.to] = n.from;
      for (const p of Object.values(s.query.pages || {})) { const ii = p.imageinfo && p.imageinfo[0]; const key = (norm[p.title] || p.title).replace(/^File:/, '');
        if (!ii) { images[key] = { missing: true }; continue; } const m = ii.extmetadata || {}, v = k => strip(m[k] && m[k].value);
        images[key] = { title: p.title, page: ii.descriptionurl, thumb: ii.thumburl, w: ii.width, h: ii.height, mime: ii.mime, license: v('LicenseShortName'), licenseUrl: v('LicenseUrl'), artist: v('Artist').slice(0, 200), credit: v('Credit').slice(0, 200), date: v('DateTimeOriginal').slice(0, 80), desc: v('ImageDescription').slice(0, 400), object: v('ObjectName').slice(0, 160), restrictions: v('Restrictions'), copyrighted: v('Copyrighted') }; }
      save('images.json', images); await sleep(400);
    }
    console.log('image records', Object.keys(images).length);
  }
  // Stage 3: thumbnails for review and processing.
  if (stage === 'all' || stage === 'thumbs') {
    const ok = l => /^(public domain|pd|cc0|cc by(-sa)? \d|no restrictions|cc-pd|pdm)/i.test(l || '');
    let n = 0, got = 0;
    for (const [name, m] of Object.entries(match)) { if (!m.image) continue; const im = images[m.image]; if (!im || im.missing || !ok(im.license) || !/jpe?g|png|tiff|webp/i.test(im.mime || '')) continue;
      const f = path.join(out, 'thumbs', slugify(name) + '.jpg'); n++;
      if (fs.existsSync(f)) { got++; continue; }
      const buf = await get(im.thumb, false);
      if (buf && buf.length > 1500) { fs.writeFileSync(f, buf); got++; } else console.log('thumb failed', name);
      await sleep(350);
      if (got % 50 === 0) console.log('thumbs', got, '/', n);
    }
    console.log('usable licences', n, 'thumbnails', got);
  }
})();
