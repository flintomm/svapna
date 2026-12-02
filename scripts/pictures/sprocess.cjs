const fs = require('fs'); const sharp = require('sharp'); const site = require('path').resolve(__dirname, '../..');
const slug = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const strip = s => String(s || '').replace(/\s+/g, ' ').trim();
(async () => { const res = JSON.parse(fs.readFileSync('s/found.json')), info = JSON.parse(fs.readFileSync('s/images.json')), fam = JSON.parse(fs.readFileSync('s/family.json')), M = JSON.parse(fs.readFileSync('missing.json')), drop = new Set(JSON.parse(fs.readFileSync('p/drop.json')));
  const bad = new Set(['Babylonian Talmud', 'Rav Zutra bar Toviya (Babylonian Talmud)', 'Niyazi', 'Pipa', 'Vatsyayana', 'Makkhali Gosala (as reported in the Samaññaphala Sutta)', 'Huineng (Platform Sutra)', 'Dom Pedro V of Kongo (as reported by W. Holman Bentley)']);
  const likeness = new Set(['Amos', 'Micah', 'Isaiah', 'Jeremiah', 'Perpetua']); const FAMOK = { pali: 'the Pali Canon, the collection this text belongs to', upa: 'an Upanishad manuscript', jain: 'a Jain manuscript', sumer: 'a Sumerian inscription' };
  const P = JSON.parse(fs.readFileSync(site + '/src/data/portraits.json')); let n = 0, kinds = {};
  for (const name of Object.keys(M.names)) { if (name[0] === '@' || drop.has(name) || bad.has(name) || P[slug(name)]) continue; let r = res[name], kind, src = 's/thumbs/' + slug(name) + '.jpg', note;
    if (r && r.image && fs.existsSync(src)) { kind = (r.human || likeness.has(name)) ? 'person' : 'text'; }
    else if (fam[name] && FAMOK[fam[name]]) { r = res['@' + fam[name]]; src = 's/thumbs/' + fam[name] + '.jpg'; kind = 'family'; note = FAMOK[fam[name]]; if (!fs.existsSync(src)) { const t = 's/thumbs/' + slug('@' + fam[name]) + '.jpg'; if (fs.existsSync(t)) src = t; else continue; } }
    else continue;
    const im = info[r.image]; let meta; try { meta = await sharp(src).metadata(); } catch (e) { continue; }
    const s = slug(name), widths = [...new Set([240, 480].map(w => Math.min(w, meta.width)))];
    for (const w of widths) await sharp(src).rotate().resize({ width: w }).webp({ quality: 76 }).toFile(`${site}/public/art/v/${s}-${w}.webp`);
    await sharp(src).rotate().resize(72, 72, { fit: 'cover', position: kind === 'person' ? 'top' : 'centre' }).webp({ quality: 70 }).toFile(`${site}/public/art/v/${s}-72.webp`);
    const lic = /^(public domain|pd|pdm|no restrictions)/i.test(im.license) ? 'Public domain' : im.license; let by = strip(im.artist).replace(/^user:/i, ''); if (/^unknown|^anonymous/i.test(by) || /https?:|[{}|<>]/.test(by)) by = ''; if (by.length > 64) by = by.slice(0, 64).replace(/[\s,;:(]+\S*$/, '') + '…';
    const cc = lic !== 'Public domain' && lic !== 'CC0';
    P[s] = { w: meta.width, h: meta.height, widths, ...(cc ? { by: by || 'author named on the file page', licenseUrl: im.licenseUrl } : {}), license: lic, url: im.page.replace(/\?.*$/, ''), ...(kind === 'person' ? { old: true } : { standin: note || 'a copy of the text' }) }; n++; kinds[kind] = (kinds[kind] || 0) + 1; }
  fs.writeFileSync(site + '/src/data/portraits.json', JSON.stringify(P, null, 0).replace(/},"/g, '},\n"') + '\n'); console.log('added', n, kinds, 'total', Object.keys(P).length); })();
