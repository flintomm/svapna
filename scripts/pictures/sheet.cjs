// Contact sheets of candidate thumbnails, labelled, for review.
// usage: node sheet.cjs <dir with cands.json> <outPrefix> [perSheet=12] [slotFilter-regex]
const fs = require('fs'), path = require('path');
const sharp = require('sharp');
const esc = s => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
(async () => {
  const dir = process.argv[2], prefix = process.argv[3], per = Number(process.argv[4]) || 12, re = process.argv[5] ? new RegExp(process.argv[5]) : null;
  const all = JSON.parse(fs.readFileSync(path.join(dir, 'cands.json'), 'utf8'));
  const items = [];
  for (const [slot, cs] of Object.entries(all)) { if (re && !re.test(slot)) continue; cs.forEach((c, i) => c.thumbFile && fs.existsSync(c.thumbFile) && items.push({ slot, i, c })); }
  const W = 300, H = 250, LH = 46, cols = 4;
  for (let s = 0; s * per < items.length; s++) {
    const chunk = items.slice(s * per, (s + 1) * per), rows = Math.ceil(chunk.length / cols), layers = [];
    for (let k = 0; k < chunk.length; k++) {
      const { slot, i, c } = chunk[k], x = (k % cols) * W, y = Math.floor(k / cols) * (H + LH);
      try {
        const img = await sharp(c.thumbFile).resize(W - 8, H - 8, { fit: 'inside' }).jpeg().toBuffer({ resolveWithObject: true });
        layers.push({ input: img.data, left: x + Math.round((W - img.info.width) / 2), top: y + Math.round((H - img.info.height) / 2) });
      } catch (e) {}
      const label = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${LH}"><rect width="100%" height="100%" fill="#fff"/><text x="4" y="14" font-family="sans-serif" font-size="12" font-weight="700" fill="#b00">${esc(slot)} #${i} ${esc(c.src)}</text><text x="4" y="28" font-family="sans-serif" font-size="11" fill="#000">${esc((c.title || '').slice(0, 46))}</text><text x="4" y="41" font-family="sans-serif" font-size="10" fill="#444">${esc(((c.maker || '') + ' ' + (c.date || '')).slice(0, 52))}</text></svg>`;
      layers.push({ input: Buffer.from(label), left: x, top: y + H });
    }
    const out = `${prefix}-${String(s + 1).padStart(2, '0')}.jpg`;
    await sharp({ create: { width: W * cols, height: rows * (H + LH), channels: 3, background: '#e8e8e8' } }).composite(layers).jpeg({ quality: 72 }).toFile(out);
    console.log(out, chunk.length);
  }
})();
