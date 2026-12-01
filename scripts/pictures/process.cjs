// Trim, crop and resize the chosen artworks into the site, and write the catalogue the pages read.
const fs = require('fs'), path = require('path'); const sharp = require('sharp');
const site = require('path').resolve(__dirname, '../..');
(async () => {
  const cat = JSON.parse(fs.readFileSync('catalogue.json', 'utf8')), chosen = JSON.parse(fs.readFileSync('chosen.json', 'utf8'));
  const outDir = path.join(site, 'public/art'); fs.mkdirSync(outDir, { recursive: true });
  const data = {}; let bytes = 0;
  for (const [slot, e] of Object.entries(cat)) {
    const c = chosen[slot], name = slot.replace('/', '-'), src = path.join('orig', name + '.img');
    let img = sharp(src, { limitInputPixels: false }).rotate();
    let buf = await img.trim({ threshold: 18 }).toBuffer({ resolveWithObject: true }).catch(async () => sharp(src).rotate().toBuffer({ resolveWithObject: true }));
    let w = buf.info.width, h = buf.info.height, base = buf.data;
    if (e.crop) { const [l, t, r, b] = e.crop; const box = { left: Math.round(l * w), top: Math.round(t * h), width: Math.round((r - l) * w), height: Math.round((b - t) * h) };
      const cb = await sharp(base).extract(box).toBuffer({ resolveWithObject: true }); base = cb.data; w = cb.info.width; h = cb.info.height; }
    const widths = [480, 960].filter((x, i, a) => x <= w || (i > 0 ? a[i - 1] < w : true)).map(x => Math.min(x, w)).filter((x, i, a) => a.indexOf(x) === i);
    for (const x of widths) { const f = path.join(outDir, `${name}-${x}.webp`); await sharp(base).resize({ width: x }).webp({ quality: 80, effort: 5 }).toFile(f); bytes += fs.statSync(f).size; }
    const st = await sharp(base).resize(64).stats(); const d = st.dominant; const hex = '#' + [d.r, d.g, d.b].map(v => v.toString(16).padStart(2, '0')).join('');
    let date = e.date; if (slot === 't/work') date = '';
    let maker = e.maker; if (slot === 't/work') maker = `Copy by Charles K. Wilkinson, 1922, of an Egyptian tomb painting of ${String(c.date).replace(/^.*original\s*/, '').replace('ca.', 'c.')}`;
    data[slot] = { file: name, widths, w, h, bg: hex, title: e.title, maker, date, holder: e.holder, license: e.license, ...(e.via ? { via: e.via } : {}), ...(e.detail ? { detail: true } : {}), ...(e.focus ? { focus: e.focus } : {}), url: c.page, alt: e.alt };
    console.log(slot.padEnd(24), `${w}×${h}`, widths.join(','), hex);
  }
  fs.writeFileSync(path.join(site, 'src/data/art.json'), JSON.stringify(data, null, 1) + '\n');
  console.log('total', (bytes / 1e6).toFixed(1) + 'MB in', fs.readdirSync(outDir).length, 'files');
})();
