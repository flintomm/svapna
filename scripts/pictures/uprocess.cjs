// Give each oral tradition or recorded speaker without a picture an object made by that people, from an open museum collection.
const fs = require('fs'); const sharp = require('sharp'); const site = require('path').resolve(__dirname, '../..'); const UA = 'quote-atlas-image-fetch/1.0';
const slug = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
(async () => { const C = JSON.parse(fs.readFileSync('cultures.json')), picks = JSON.parse(fs.readFileSync('upicks.json')), cands = JSON.parse(fs.readFileSync('u/cands.json')); delete picks.iroquois;
  const P = JSON.parse(fs.readFileSync(site + '/src/data/portraits.json')), drop = new Set(JSON.parse(fs.readFileSync('p/drop.json')));
  const names = new Set(); const d = '/home/user/Globe-of-Thought/data/cards/'; for (const f of fs.readdirSync(d)) names.add(JSON.parse(fs.readFileSync(d + f)).name);
  const oral = /proverb|informant|describing|sayings|peoples?\b|tradition|elders|oral|folk|song|chant|riddle|tales|poems|aphorisms|listeners|recorded by|as reported|reported by|as told|collected by|maxims|narrator|hymn|martyrs|Cantares/i;
  fs.mkdirSync('u/full', { recursive: true }); let n = 0; const used = {};
  for (const [key, idx] of Object.entries(picks)) { const c = cands['u-' + key][idx], [re, , label] = C[key]; const rx = new RegExp(re, 'i'); const f = 'u/full/' + key + '.img';
    if (!fs.existsSync(f)) { const url = c.src === 'aic' ? c.full.replace('/full/1686,/', '/full/843,/') : c.thumb; const r = await fetch(url, { headers: { 'User-Agent': UA } }); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); await new Promise(r => setTimeout(r, 300)); }
    let buf; try { buf = await sharp(f).rotate().trim({ threshold: 18 }).toBuffer({ resolveWithObject: true }); } catch (e) { console.log('unreadable', key); continue; }
    const title = c.title.replace(/\s*\(.*?\)\s*/g, ' ').replace(/,? folio.*$/, '').replace(/\s+/g, ' ').trim(), date = (c.date || '').replace(/ CE$/, '');
    const standin = `${title.charAt(0).toLowerCase() + title.slice(1)}${date ? ', ' + date : ''}, from ${label}. ${c.museum.replace(', New York', '')}`;
    for (const name of names) { if (!oral.test(name) || !rx.test(name) || drop.has(name) || P[slug(name)]) continue; const s = slug(name), widths = [...new Set([240, 480].map(w => Math.min(w, buf.info.width)))];
      for (const w of widths) await sharp(buf.data).resize({ width: w }).webp({ quality: 76 }).toFile(`${site}/public/art/v/${s}-${w}.webp`);
      await sharp(buf.data).resize(72, 72, { fit: 'cover' }).webp({ quality: 70 }).toFile(`${site}/public/art/v/${s}-72.webp`);
      P[s] = { w: buf.info.width, h: buf.info.height, widths, license: 'CC0', url: c.page, standin, object: true }; n++; (used[key] = used[key] || []).push(name); } }
  fs.writeFileSync(site + '/src/data/portraits.json', JSON.stringify(P, null, 0).replace(/},"/g, '},\n"') + '\n');
  console.log('added', n, 'total', Object.keys(P).length); for (const [k, v] of Object.entries(used)) console.log(' ', k.padEnd(11), v.length, v.map(x => x.slice(0, 30)).join(' | ').slice(0, 170)); })();
