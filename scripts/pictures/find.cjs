// Look up candidate artworks for each slot in open-access museum collections and Wikimedia Commons.
// usage: node find.cjs spec.json outDir   → outDir/cands.json and outDir/thumbs/<slot>-<n>.jpg
const fs = require('fs'), path = require('path');
const UA = 'quote-atlas-image-fetch/1.0';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, asJson = true, tries = 5) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': asJson ? 'application/json' : '*/*' }, signal: AbortSignal.timeout(45000) });
      if (r.status === 429 || r.status >= 500) { await sleep(1500 * (i + 1)); continue; }
      if (!r.ok) return null;
      return asJson ? await r.json() : Buffer.from(await r.arrayBuffer());
    } catch (e) { await sleep(1200 * (i + 1)); }
  }
  return null;
}
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();

const sources = {
  async met(q, n) {
    const s = await get(`https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&isPublicDomain=true&limit=${n}&q=${encodeURIComponent(q)}`);
    const out = [];
    for (const id of (s && s.objectIDs || []).slice(0, n)) {
      const o = await get(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`);
      if (!o || !o.isPublicDomain || !o.primaryImage) continue;
      out.push({ src: 'met', id: String(id), title: o.title, maker: o.artistDisplayName || o.culture || '', makerBio: o.artistDisplayBio || '', date: o.objectDate, culture: o.culture || o.period || '', medium: o.medium,
        museum: 'The Metropolitan Museum of Art, New York', credit: o.creditLine, page: o.objectURL, thumb: o.primaryImageSmall, full: o.primaryImage, license: 'CC0 (Met Open Access)' });
    }
    return out;
  },
  async metid(q) {
    const o = await get(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${q}`);
    if (!o || !o.isPublicDomain || !o.primaryImage) return [];
    return [{ src: 'met', id: String(q), title: o.title, maker: o.artistDisplayName || o.culture || '', makerBio: o.artistDisplayBio || '', date: o.objectDate, culture: o.culture || o.period || '', medium: o.medium,
      museum: 'The Metropolitan Museum of Art, New York', credit: o.creditLine, page: o.objectURL, thumb: o.primaryImageSmall, full: o.primaryImage, license: 'CC0 (Met Open Access)' }];
  },
  async aic(q, n) {
    const f = 'id,title,artist_display,date_display,is_public_domain,image_id,place_of_origin,medium_display,credit_line,thumbnail';
    const s = await get(`https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(q)}&limit=${n}&fields=${f}&query[term][is_public_domain]=true`);
    return (s && s.data || []).filter(o => o.is_public_domain && o.image_id).map(o => ({ src: 'aic', id: String(o.id), title: o.title, maker: strip(o.artist_display).replace(/\n/g, ', '), date: o.date_display, culture: o.place_of_origin || '', medium: o.medium_display,
      museum: 'Art Institute of Chicago', credit: o.credit_line, page: `https://www.artic.edu/artworks/${o.id}`, thumb: `https://www.artic.edu/iiif/2/${o.image_id}/full/400,/0/default.jpg`, full: `https://www.artic.edu/iiif/2/${o.image_id}/full/1686,/0/default.jpg`, license: 'CC0 (Art Institute of Chicago)', alt: o.thumbnail && o.thumbnail.alt_text }));
  },
  async cma(q, n) {
    const s = await get(`https://openaccess-api.clevelandart.org/api/artworks/?q=${encodeURIComponent(q)}&cc0=1&has_image=1&limit=${n}`);
    return (s && s.data || []).filter(o => o.images && o.images.web).map(o => ({ src: 'cma', id: String(o.id), title: o.title, maker: (o.creators || []).map(c => c.description).join('; '), date: o.creation_date, culture: (o.culture || []).join('; '), medium: o.technique,
      museum: 'The Cleveland Museum of Art', credit: o.creditline, page: o.url, thumb: o.images.web.url, full: (o.images.print || o.images.web).url, license: 'CC0 (Cleveland Museum of Art Open Access)' }));
  },
  async commons(q, n) {
    const s = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=${n}&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=400`);
    const pages = Object.values(s && s.query && s.query.pages || {}).sort((a, b) => a.index - b.index);
    return pages.map(p => { const ii = p.imageinfo && p.imageinfo[0]; if (!ii) return null; const m = ii.extmetadata || {}; const v = k => strip(m[k] && m[k].value);
      return { src: 'commons', id: p.title, title: v('ObjectName') || p.title.replace(/^File:|\.\w+$/g, ''), maker: v('Artist'), date: v('DateTimeOriginal'), culture: '', medium: '', museum: v('Credit'), credit: '', page: ii.descriptionurl, thumb: ii.thumburl, full: ii.url, w: ii.width, h: ii.height,
        license: v('LicenseShortName'), licenseUrl: v('LicenseUrl'), usage: v('UsageTerms'), desc: v('ImageDescription').slice(0, 300) }; }).filter(Boolean);
  },
  async commonsfile(q) { return (await sources.commonsTitles([q])); },
  async commonsTitles(titles) {
    const s = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(titles.map(t => t.startsWith('File:') ? t : 'File:' + t).join('|'))}&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=400`);
    return Object.values(s && s.query && s.query.pages || {}).map(p => { const ii = p.imageinfo && p.imageinfo[0]; if (!ii) return null; const m = ii.extmetadata || {}; const v = k => strip(m[k] && m[k].value);
      return { src: 'commons', id: p.title, title: v('ObjectName') || p.title.replace(/^File:|\.\w+$/g, ''), maker: v('Artist'), date: v('DateTimeOriginal'), culture: '', medium: '', museum: v('Credit'), credit: '', page: ii.descriptionurl, thumb: ii.thumburl, full: ii.url, w: ii.width, h: ii.height,
        license: v('LicenseShortName'), licenseUrl: v('LicenseUrl'), usage: v('UsageTerms'), desc: v('ImageDescription').slice(0, 300) }; }).filter(Boolean);
  },
};

(async () => {
  const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = process.argv[3];
  fs.mkdirSync(path.join(out, 'thumbs'), { recursive: true });
  const file = path.join(out, 'cands.json');
  const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const [slot, queries] of Object.entries(spec)) {
    if (all[slot] && !process.argv.includes('--redo')) continue;
    const found = [], seen = new Set();
    for (const [src, q, n = 2] of queries) {
      let got = [];
      try { got = await sources[src](q, n); } catch (e) { console.log('ERR', slot, src, q, e.message); }
      for (const c of got) { const k = c.src + ':' + c.id; if (seen.has(k)) continue; seen.add(k); c.query = `${src}: ${q}`; found.push(c); }
      await sleep(src.startsWith('commons') ? 500 : 120);
    }
    for (let i = 0; i < found.length; i++) {
      const c = found[i], f = path.join(out, 'thumbs', `${slot}-${i}.jpg`);
      const buf = await get(c.thumb, false);
      if (buf && buf.length > 2000) { fs.writeFileSync(f, buf); c.thumbFile = f; }
      await sleep(c.src === 'commons' ? 400 : 80);
    }
    all[slot] = found;
    fs.writeFileSync(file, JSON.stringify(all, null, 1));
    console.log(slot.padEnd(26), found.length, found.map(c => `${c.src}:${(c.title || '').slice(0, 34)}`).join(' | '));
  }
})();
