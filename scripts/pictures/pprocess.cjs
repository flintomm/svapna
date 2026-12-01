// Resize the kept portraits into the site and write the credits the thinker pages read.
const fs = require('fs'), path = require('path'); const sharp = require('sharp');
const UA = 'quote-atlas-image-fetch/1.0', site = require('path').resolve(__dirname, '../..');
const slugify = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const override = { 'Confucius': 'Konfuzius-1770.jpg' };
const cleanBy = a => { let s = strip(a).replace(/\s*\(\s*\)\s*/g, ' ').trim();
  const half = s.slice(0, s.length / 2); if (s.length % 2 === 0 && half === s.slice(s.length / 2)) s = half;            // "Unknown authorUnknown author"
  s = s.replace(/^(creator|author|artist|photographer|painter)\s*:\s*/i, '').replace(/\s+/g, ' ').trim();
  if (!s || /^(unknown|anonymous|not stated|see description|unbekannt|desconocido|inconnu|sconosciuto|неизвест)/i.test(s) || /https?:|www\.|\.(com|org|net)\b/i.test(s) || /^user:/i.test(s) === false && /[{}|<>]/.test(s)) return '';
  s = s.replace(/^user:/i, '');
  if (s.length > 64) s = s.slice(0, 64).replace(/[\s,;:(]+\S*$/, '') + '…';
  return s; };
const licName = l => /^(public domain|pd|pdm|no restrictions|cc-pd)/i.test(l) ? 'Public domain' : l;
(async () => {
  const match = JSON.parse(fs.readFileSync('p/match.json')), images = JSON.parse(fs.readFileSync('p/images.json')), drop = new Set(JSON.parse(fs.readFileSync('p/drop.json')));
  for (const [name, file] of Object.entries(override)) {
    const s = await (await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=640&iiextmetadatalanguage=en&titles=${encodeURIComponent('File:' + file)}`, { headers: { 'User-Agent': UA } })).json();
    const p = Object.values(s.query.pages)[0], ii = p.imageinfo[0], m = ii.extmetadata, v = k => strip(m[k] && m[k].value);
    images[file] = { title: p.title, page: ii.descriptionurl, thumb: ii.thumburl, w: ii.width, h: ii.height, mime: ii.mime, license: v('LicenseShortName'), licenseUrl: v('LicenseUrl'), artist: v('Artist').slice(0, 200) };
    const buf = Buffer.from(await (await fetch(ii.thumburl, { headers: { 'User-Agent': UA } })).arrayBuffer()); fs.writeFileSync('p/thumbs/' + slugify(name) + '.jpg', buf); match[name].image = file; console.log('override', name, file, buf.length);
  }
  const outDir = path.join(site, 'public/art/v'); fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  const data = {}; let bytes = 0, n = 0;
  for (const [name, x] of Object.entries(match)) { if (!x.image || drop.has(name)) continue; const slug = slugify(name), src = 'p/thumbs/' + slug + '.jpg', im = images[x.image]; if (!fs.existsSync(src) || !im) continue;
    let meta; try { meta = await sharp(src).metadata(); } catch (e) { console.log('unreadable', name); continue; }
    const st = await sharp(src).stats(); if (st.channels.every(c => c.mean < 6)) { console.log('black image', name); continue; }
    const widths = [...new Set([240, 480].map(w => Math.min(w, meta.width)))];
    for (const w of widths) { const f = path.join(outDir, `${slug}-${w}.webp`); await sharp(src).rotate().resize({ width: w }).webp({ quality: 76, effort: 5 }).toFile(f); bytes += fs.statSync(f).size; }
    const lic = licName(im.license), by = cleanBy(im.artist);
    data[slug] = { w: meta.width, h: meta.height, widths, ...(by ? { by } : {}), license: lic, ...(lic !== 'Public domain' && lic !== 'CC0' && im.licenseUrl ? { licenseUrl: im.licenseUrl } : {}), url: im.page.replace(/\?.*$/, ''), ...((x.born ?? 9999) < 1400 || (x.born == null && x.lo < 1400) ? { old: true } : {}) };
    n++; }
  fs.writeFileSync(path.join(site, 'src/data/portraits.json'), JSON.stringify(data, null, 0).replace(/},"/g, '},\n"') + '\n');
  console.log('portraits', n, (bytes / 1e6).toFixed(1) + 'MB');
  const lic = {}; for (const d of Object.values(data)) lic[d.license] = (lic[d.license] || 0) + 1; console.log(lic);
  console.log(Object.entries(data).filter(([k, d]) => d.by).slice(0, 400).map(([k, d]) => d.by).filter((v, i, a) => a.indexOf(v) === i).slice(0, 70).join(' | '));
})();
