const fs = require('fs'); const sharp = require('sharp'); const UA = 'quote-atlas-image-fetch/1.0';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (u, json) => { for (let i = 0; i < 6; i++) { try { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (r.ok) return json ? r.json() : Buffer.from(await r.arrayBuffer()); } catch (e) {} await sleep(2500 * (i + 1)); } return null; };
const W = ['Aries and Musca Borealis', 'Taurus', 'Gemini', 'Cancer', 'Leo Major and Leo Minor', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius and Corona Australis, Microscopium, and Telescopium', 'Capricornus', 'Aquarius, Piscis Australis & Ballon Aerostatique', 'Pisces'].map(n => `File:Sidney Hall - Urania's Mirror - ${n}.jpg`);
const M = ['01-Imix', '02-Ik', '03-Akbal', '04-Kan', '05-Chikchan', '06-Kimi', '07-Manik', '08-Lamat', '09-Muluk', '10-Ok_b', '11-Chuwen', '12-Eb', '13-Ben', '14-Ix', '15-Men', '16-Kib', '17-Kaban', '18-Etznab', '19-Kawak', '20-Ajaw'].map(n => `File:MAYA-g-log-cal-D${n}.svg`);
(async () => { const out = require('path').resolve(__dirname, '../../public/art/signs'); fs.mkdirSync(out, { recursive: true }); const rec = { w: [], m: [] };
  for (const [key, list, width] of [['w', W, 960], ['m', M, 500]]) { const s = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=${width}&titles=${encodeURIComponent(list.join('|'))}`, true);
    const norm = {}; for (const n of (s.query.normalized || [])) norm[n.from] = n.to; const by = {}; for (const p of Object.values(s.query.pages)) by[p.title] = p;
    for (let i = 0; i < list.length; i++) { const p = by[norm[list[i]] || list[i]]; if (!p || !p.imageinfo) { console.log('MISSING', list[i]); continue; } const ii = p.imageinfo[0]; const f = `signs/${key}-${i}.src`;
      if (!fs.existsSync(f)) { const b = await get(ii.thumburl); if (!b) { console.log('FAILED', list[i]); continue; } fs.writeFileSync(f, b); await sleep(700); }
      rec[key].push({ i, page: ii.descriptionurl.replace(/\?.*$/, ''), license: ii.extmetadata.LicenseShortName.value });
      let img = sharp(f); if (key === 'm') img = img.flatten({ background: '#f4efe4' }).extend({ top: 24, bottom: 24, left: 24, right: 24, background: '#f4efe4' }); else img = img.trim({ threshold: 20 });
      const info = await img.resize({ width: 480 }).webp({ quality: 78 }).toFile(`${out}/${key}-${i}.webp`); rec[key][rec[key].length - 1].wh = [info.width, info.height]; } }
  // The twelve jade figures, cut from the one museum photograph, in zodiac order.
  const src = 'orig/s-traditions.img', meta = await sharp(src).metadata(), k = meta.width / 1400; const cx = [300, 558, 815, 1070], cy = [270, 565, 895];
  for (let i = 0; i < 12; i++) { const x = cx[i % 4], y = cy[Math.floor(i / 4)]; await sharp(src).extract({ left: Math.round((x - 128) * k), top: Math.round((y - 165) * k), width: Math.round(256 * k), height: Math.round(330 * k) }).resize({ width: 480 }).webp({ quality: 78 }).toFile(`${out}/c-${i}.webp`); }
  fs.writeFileSync('signs/rec.json', JSON.stringify(rec, null, 1)); console.log(fs.readdirSync(out).length, 'files', rec.w.length, rec.m.length, [...new Set([...rec.w, ...rec.m].map(r => r.license))]);
  // review sheet
  const files = fs.readdirSync(out).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })), layers = []; let n = 0; for (const f of files) { const b = await sharp(`${out}/${f}`).resize(146, 146, { fit: 'contain', background: '#ccc' }).jpeg().toBuffer(); layers.push({ input: b, left: (n % 8) * 150, top: Math.floor(n / 8) * 150 }); n++; }
  await sharp({ create: { width: 1200, height: Math.ceil(n / 8) * 150, channels: 3, background: '#888' } }).composite(layers).jpeg({ quality: 72 }).toFile('sheets/signs.jpg'); console.log(files.join(' ')); })();
