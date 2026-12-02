// Score each page on things a machine can measure, at desktop and phone size. Prints one line per page with problems found.
const { chromium } = require('playwright');
const pages = process.argv.slice(2);
const lum = c => { const a = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
(async () => { const b = await chromium.launch(); const out = {};
  for (const [w, h, tag, mode] of [[1280, 800, 'desk', 'light'], [390, 844, 'phone', 'light'], [390, 844, 'phone-dark', 'night']]) { const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 }); const p = await ctx.newPage(); await p.addInitScript(m => { try { localStorage.setItem('svapna_mode', m); } catch (e) {} }, mode);
    for (const u of pages) { const errs = []; const onErr = e => errs.push(e.message.slice(0, 80)); p.on('pageerror', onErr); let bytes = 0; const onResp = async r => { try { const l = +(r.headers()['content-length'] || 0); bytes += l; } catch (e) {} }; p.on('response', onResp);
      const t0 = Date.now(); await p.goto('http://localhost:4399' + u, { waitUntil: 'load' }); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
        const res = { overflow: document.documentElement.scrollWidth > innerWidth + 1, h1: document.querySelectorAll('h1').length, len: Math.round(document.documentElement.scrollHeight / innerHeight * 10) / 10 };
        res.noAlt = [...document.images].filter(i => !i.hasAttribute('alt')).length; res.broken = [...document.images].filter(i => i.complete && !i.naturalWidth && i.loading !== 'lazy').length;
        const taps = [...document.querySelectorAll('main a, main button, main summary, main input, main select')].filter(vis); res.smallTaps = innerWidth < 500 ? taps.filter(e => { const r = e.getBoundingClientRect(); return r.height < 28 && r.width < 200 && !e.closest('p,li,figcaption,blockquote,span.small') ; }).length : 0;
        const texts = []; const walk = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT); let n; while ((n = walk.nextNode())) { const e = n.parentElement; if (!e || n.textContent.trim().length < 3 || !vis(e) || e.closest('svg,script,style')) continue; texts.push(e); }
        const uniq = [...new Set(texts)]; res.tiny = uniq.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12).length;
        const parse = c => { const m = c.match(/[\d.]+/g).map(Number); const k = /^color\(/.test(c) ? 255 : 1; return { rgb: m.slice(0, 3).map(v => v * k), a: m.length > 3 ? m[3] : 1 }; };
        const bgOf = e => { let cur = e; while (cur) { const c = parse(getComputedStyle(cur).backgroundColor); if (c.a > .9) return c.rgb; cur = cur.parentElement; } return parse(getComputedStyle(document.body).backgroundColor).rgb; };
        res.contrastSamples = uniq.slice(0, 400).map(e => { const s = getComputedStyle(e), f = parse(s.color), bg = bgOf(e); const mix = f.rgb.map((v, i) => v * f.a + bg[i] * (1 - f.a)); return [mix, bg, parseFloat(s.fontSize), +s.fontWeight, e.tagName + '.' + (e.className || '').toString().slice(0, 24)]; });
        const fold = [...document.querySelectorAll('main h1, main .lede, main img, main blockquote, main button, main .go, main canvas, main svg')].filter(vis).filter(e => e.getBoundingClientRect().top < innerHeight); res.foldKinds = [...new Set(fold.map(e => e.tagName))].join(',');
        const lede = document.querySelector('main .lede'); res.ledeWords = lede ? lede.innerText.split(/\s+/).length : 0;
        const first = (document.querySelector('main') || document.body).innerText.slice(0, 2000); res.wordsFirst = first.split(/\s+/).length;
        res.imgsTop = [...document.querySelectorAll('main img, main canvas, main svg')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight * 1.5 && r.width > 60; }).length;
        const para = [...document.querySelectorAll('main p')].filter(vis).filter(e => e.innerText.length > 200); res.wide = para.filter(e => e.getBoundingClientRect().width / parseFloat(getComputedStyle(e).fontSize) > 46).length; return res; });
      const low = r.contrastSamples.filter(([f, bg, size, wt]) => { const L1 = lum(f), L2 = lum(bg), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); return cr < (size >= 24 || (size >= 18.5 && wt >= 600) ? 3 : 4.5); });
      const key = u; out[key] = out[key] || {}; out[key][tag] = { ms: Date.now() - t0, kb: Math.round(bytes / 1024), errs: errs.length, overflow: r.overflow, h1: r.h1, screens: r.len, noAlt: r.noAlt, broken: r.broken, smallTaps: r.smallTaps, tiny: r.tiny, lowContrast: low.length, lowEx: [...new Set(low.map(l => l[4]))].slice(0, 4), imgsTop: r.imgsTop, wide: r.wide, ledeWords: r.ledeWords };
      p.off('pageerror', onErr); p.off('response', onResp); }
    await ctx.close(); }
  for (const [u, v] of Object.entries(out)) { const d = v.desk, m = v.phone, k = v['phone-dark']; const issues = [];
    if (d.errs || m.errs) issues.push('script errors'); if (d.overflow || m.overflow) issues.push('overflow'); if (d.h1 !== 1) issues.push('h1=' + d.h1); if (d.noAlt) issues.push('img without alt ' + d.noAlt); if (d.broken) issues.push('broken img ' + d.broken);
    if (m.smallTaps > 0) issues.push('small tap targets ' + m.smallTaps); if (m.tiny) issues.push('tiny text ' + m.tiny); if (m.lowContrast) issues.push('low contrast light ' + m.lowContrast + ' ' + m.lowEx.join('|')); if (k.lowContrast) issues.push('low contrast dark ' + k.lowContrast + ' ' + k.lowEx.join('|'));
    if (!d.imgsTop) issues.push('no visual near top'); if (d.wide) issues.push('long lines ' + d.wide); if (d.ledeWords > 45) issues.push('long intro ' + d.ledeWords + 'w'); if (m.screens > 40) issues.push('very long on phone ' + m.screens + ' screens'); if (m.kb > 900) issues.push('heavy ' + m.kb + 'KB');
    console.log(u.padEnd(34), String(m.screens).padStart(5), 'scr', String(m.kb).padStart(5) + 'KB |', issues.join('; ') || 'clean'); }
  await b.close(); })();
