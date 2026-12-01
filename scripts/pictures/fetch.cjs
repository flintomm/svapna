// Download the chosen artworks at a good size. usage: node fetch.cjs chosen.json origDir
const fs = require('fs'), path = require('path');
const UA = 'quote-atlas-image-fetch/1.0';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, asJson, tries = 6) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(180000) });
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (i + 1)); continue; }
      if (!r.ok) { console.log('HTTP', r.status, url.slice(0, 110)); return null; }
      return asJson ? await r.json() : Buffer.from(await r.arrayBuffer());
    } catch (e) { await sleep(2000 * (i + 1)); }
  }
  return null;
}
(async () => {
  const chosen = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), dir = process.argv[3];
  fs.mkdirSync(dir, { recursive: true });
  for (const [slot, c] of Object.entries(chosen)) {
    const f = path.join(dir, slot.replace('/', '-') + '.img');
    if (fs.existsSync(f) && fs.statSync(f).size > 20000) continue;
    let url = c.full;
    if (c.src === 'commons') {
      const s = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size&iiurlwidth=1920&titles=${encodeURIComponent(c.id)}`, true);
      const ii = s && Object.values(s.query.pages)[0].imageinfo; url = ii && (ii[0].width <= 1920 ? ii[0].url : ii[0].thumburl) || c.full;
      await sleep(500);
    }
    if (c.src === 'cma') url = c.full;
    const buf = await get(url, false);
    if (buf && buf.length > 20000) { fs.writeFileSync(f, buf); console.log(slot.padEnd(24), (buf.length / 1e6).toFixed(1) + 'MB'); } else console.log('FAILED', slot, url);
    await sleep(c.src === 'commons' ? 800 : 150);
  }
})();
