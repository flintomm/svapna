const { chromium, devices } = require('playwright'); const B = 'http://localhost:4399';
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const R = []; const ok = (who, what, pass, note = '') => R.push((pass ? 'PASS ' : 'FAIL ') + who.padEnd(26) + what + (note ? ' — ' + note : ''));
 const d = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); const errs = []; d.on('pageerror', e => errs.push(d.url().replace(B, '') + ' ' + e.message));
 const m = await (await b.newContext({ ...devices['iPhone 14'] })).newPage(); m.on('pageerror', e => errs.push('m ' + m.url().replace(B, '') + ' ' + e.message));
 // first-time visitor: home doors -> a question in two taps
 await m.goto(B + '/', { waitUntil: 'load' }); await m.waitForTimeout(1500); ok('First-time visitor', 'home shows three doors', await m.locator('#door-q').count() === 1 && await m.locator('#door-d').count() === 1 && await m.locator('#door-s').count() === 1);
 await m.locator('#door-q').click(); await m.waitForURL(/world/); await m.waitForTimeout(2500); ok('First-time visitor', 'one tap reaches a question with answers', await m.locator('#ask-answers button').count() === 3, await m.locator('#ask-q').innerText());
 await m.locator('#ask-answers button').first().click(); await m.waitForTimeout(3000); ok('First-time visitor', 'answering shows who agreed', /voices/.test(await m.locator('main#stage').innerText()));
 // returning visitor: greeting
 await m.goto(B + '/world/', { waitUntil: 'load' }); await m.waitForTimeout(2500); ok('Jordan, returning', 'is greeted with progress', /answered 1 of \d+/i.test(await m.locator('body').innerText()), (await m.locator('#ask-count').innerText()).slice(0, 60));
 // old deep links
 await d.goto(B + '/#death', { waitUntil: 'load' }); await d.waitForTimeout(2500); ok('Old shared links', '/#death still opens the death question', /world\/#death/.test(d.url()) && /die/i.test(await d.locator('#ask-q').innerText()));
 // death page features
 await d.goto(B + '/questions/death/', { waitUntil: 'load' }); await d.waitForTimeout(500);
 const total = await d.locator('article.row').count(); await d.locator('#find-fold > summary').click(); await d.locator('#find-short').check(); const short = await d.locator('article.row:visible').count(); ok('Miriam, chaplain', 'read-aloud filter works', short > 50 && short < total, short + ' of ' + total); await d.locator('#find-short').uncheck();
 ok('Theo, with a child', 'children\'s set is present', await d.locator('details.child-set article, details.child-set blockquote').count() >= 5);
 ok('Anyone in distress', 'gentle note with helpline', await d.locator('p.gentle a[href*="findahelpline"]').count() === 1);
 ok('Sam, sceptic', 'each passage carries its second-reading note, one tap away', await d.locator('article.row .pq-check').count() >= total, (await d.locator('article.row .pq-check').count()) + ' of ' + total);
 ok('Researcher', 'filters by tradition and region exist', await d.locator('.find select option').count() > 5 && await d.locator('.find-eras button').count() > 8);
 // thinker page
 await d.goto(B + '/thinkers/epictetus/', { waitUntil: 'load' }); const tx = await d.locator('main').innerText(); ok('Jordan, returning', 'thinker page ends with Read next', /Read next/.test(tx)); ok('Bea, librarian', 'check date one tap away, cite line shown', /against the source on \d{4}/.test(await d.locator('main').textContent()) && /To cite:/.test(tx));
 // keep + handout
 await d.locator('.pq-more summary').first().click(); await d.locator('[data-keep]').first().click(); await d.goto(B + '/you/', { waitUntil: 'load' }); await d.waitForTimeout(600); ok('Marcus, teacher', 'kept passage appears with handout link', /handout/i.test(await d.locator('main').innerText()));
 ok('You page', 'lists every live question', await d.locator('.you-opts').count() >= 15);
 // support & how it works
 await d.goto(B + '/support/', { waitUntil: 'load' }); ok('Helen, donor', 'names Flint and what it costs', /Flint/.test(await d.locator('main').innerText()) && /costs/.test(await d.locator('main').innerText()));
 await d.goto(B + '/how-it-works/', { waitUntil: 'load' }); ok('Sam, sceptic', 'how it works explains the checking', /second/i.test(await d.locator('main').innerText()));
 // search
 await d.goto(B + '/search/?q=kyoto', { waitUntil: 'load' }); await d.waitForTimeout(2500); ok('Searcher', 'search by place returns passages', /\d+ passage/.test(await d.locator('#sn').innerText()), await d.locator('#sn').innerText());
 // data download
 const r = await d.request.get(B + '/data/atlas.csv'); ok('Researcher', 'data download works', r.status() === 200);
 // dreaming
 await m.goto(B + '/dream/', { waitUntil: 'load' }); await m.waitForTimeout(2000); ok('Dreaming reader', 'page loads with rail and lessons link', await m.locator('#rail').count() === 1 && /lesson/i.test(await m.locator('body').innerText()));
 await d.goto(B + '/dream/lessons/', { waitUntil: 'load' }); ok('Dreaming reader', 'lesson list present', await d.locator('main a[href*="/curriculum/"]').count() > 30);
 // phone: tap targets and no sideways scroll on key pages
 for (const u of ['/questions/death/', '/thinkers/', '/you/', '/quotes/', '/quotes/for/a-funeral/']) { await m.goto(B + u, { waitUntil: 'load' }); await m.waitForTimeout(300); const sw = await m.evaluate(() => document.documentElement.scrollWidth); ok('Carmen / Nia, on a phone', u + ' fits the screen', sw <= 390, 'width ' + sw); }
 // new: funeral filter, larger text
 await m.goto(B + '/quotes/for/a-funeral/', { waitUntil: 'load' }); await m.locator('#o-views button[data-v="ends"]').click(); ok('Dolores, eulogy', 'can keep only "it ends"', await m.locator('#o-rows .row:visible').count() === 7, (await m.locator('#o-rows .row:visible .name').allInnerTexts()).join(', '));
 await d.goto(B + '/quotes/for/someone-grieving/', { waitUntil: 'load' }); const f0 = await d.evaluate(() => document.querySelector('.pq-by').getBoundingClientRect().height); await d.locator('#big').scrollIntoViewIfNeeded(); await d.locator('#big').click(); const f1 = await d.evaluate(() => document.querySelector('.pq-by').getBoundingClientRect().height); ok('Walter, letters', 'Larger text enlarges the page', f1 > f0 * 1.2, f0.toFixed(0) + ' → ' + f1.toFixed(0)); await d.reload(); ok('Walter, letters', 'the choice is remembered', await d.evaluate(() => document.documentElement.dataset.big === '1')); await d.locator('#big').click();
 // the sky
 await m.goto(B + '/', { waitUntil: 'load' }); await m.locator('#door-s').click(); await m.waitForURL('**/stars/'); ok('Sky reader', 'third door opens the astrology section', /read in the stars/.test(await m.locator('h1').innerText()));
 for (const u of ['/stars/', '/stars/history/', '/stars/traditions/', '/stars/horoscopes/', '/stars/your-signs/']) { await m.goto(B + u, { waitUntil: 'load' }); const sw = await m.evaluate(() => document.documentElement.scrollWidth); ok('Sky reader', u + ' fits a phone', sw <= 390 && await m.locator('main h1').count() === 1, 'width ' + sw); }
 await d.goto(B + '/stars/your-signs/', { waitUntil: 'load' }); await d.fill('#s-date', '2012-12-21'); await d.click('#signs-form button[type=submit]'); let st = await d.locator('#signs-out').innerText();
 ok('Sky reader', '21 Dec 2012 is 4 Ajaw, Water Dragon, Sagittarius, Friday', /4 Ajaw/.test(st) && /Water Dragon/.test(st) && /Sun in Sagittarius/.test(st) && /Friday-born/.test(st));
 await d.fill('#s-date', '2026-02-10'); await d.click('#signs-form button[type=submit]'); st = await d.locator('#signs-out').innerText(); ok('Sky reader', 'a date before the lunar new year gets the old year, and the lichun note', /Wood Snake/.test(st) && /Fire Horse/.test(st) && /Makara/.test(st));
 // quote first: what a stranger from a search sees
 { const f = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const s1 = await f.newPage();
   await s1.goto(B + '/thinkers/jean-paul-sartre/', { waitUntil: 'load' });
   ok('Stranger from a search', 'a first visit is told what the site is', await s1.locator('#what').isVisible() && /free library/.test(await s1.locator('#what').innerText()));
   const top = await s1.evaluate(() => document.querySelector('.rows .row blockquote').getBoundingClientRect().top);
   ok('Stranger from a search', 'the first quote is on the first screen', top < 760, 'at ' + Math.round(top) + 'px');
   ok('Student', 'Sartre opens with his lead passage and links no unauthorised copy', /no excuses behind us/.test(await s1.locator('.rows .row blockquote').first().innerText()) && !/marxists\.org/.test(await s1.content()));
   ok('Student', 'copy with citation and the source are in plain view', await s1.locator('.rows .row').first().locator('[data-copy]').isVisible() && await s1.locator('.rows .row').first().locator('a.src:has-text("Source")').isVisible());
   ok('Stranger from a search', 'the working is folded away until asked for', !(await s1.locator('.rows .row').first().locator('.pq-more > div').isVisible()));
   await s1.locator('.rows .row').first().locator('.pq-more summary').click();
   ok('Sam, sceptic', 'one tap shows how it was placed and what it does not show', /What it doesn’t show/.test(await s1.locator('.rows .row').first().locator('.pq-more').innerText()) && /readings/.test(await s1.locator('.rows .row').first().locator('.pq-more').innerText()));
   await s1.goto(B + '/quotes/for/a-funeral/', { waitUntil: 'load' });
   ok('Stranger from a search', 'the line about the site is shown once only', !(await s1.locator('#what').isVisible()));
   const n1 = await s1.evaluate(() => [].filter.call(document.querySelectorAll('#o-rows .row blockquote'), q => q.getBoundingClientRect().bottom < innerHeight).length);
   ok('Dolores, eulogy', 'at least two quotes fit on the first phone screen', n1 >= 2, n1 + ' quotes');
   await s1.goto(B + '/', { waitUntil: 'load' }); await s1.waitForTimeout(800);
   ok('First-time visitor', 'home says in a sentence what Svapna is', /free library/.test(await s1.locator('h1.kicker').innerText()) && await s1.locator('h1.kicker').isVisible());
   ok('First-time visitor', 'each door has a plain line on a phone', (await s1.locator('.door .sub:visible').count()) === 3);
   await s1.goto(B + '/stars/', { waitUntil: 'load' }); await s1.fill('#hub-date', '2012-12-21'); await s1.locator('.stars-go button[type=submit]').click(); await s1.waitForURL(/your-signs\/\?d=/); await s1.waitForTimeout(400);
   ok('Sky reader', 'a birthday entered on the astrology page shows its signs', /4 Ajaw/.test(await s1.locator('#signs-out').innerText()) && !/An example/.test(await s1.locator('#signs-out').innerText()));
   await s1.goto(B + '/stars/your-signs/', { waitUntil: 'load' }); await s1.waitForTimeout(300);
   ok('Sky reader', 'the tool shows an example before a date is entered', /An example/.test(await s1.locator('#signs-out').innerText()) && /Metal Horse/.test(await s1.locator('#signs-out').innerText()));
   await f.close(); }
 // the home page: a quote first, then a question
 { const f = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const h1 = await f.newPage(); const reqs = []; h1.on('request', r => reqs.push(r.url()));
   await h1.goto(B + '/', { waitUntil: 'load' }); await h1.waitForTimeout(900);
   const box = await h1.evaluate(() => ({ q: document.getElementById('hq-t').getBoundingClientRect().bottom, s: document.querySelector('.hs input').getBoundingClientRect().bottom, n: document.getElementById('hq-n').textContent, t: document.getElementById('hq-t').textContent }));
   ok('First-time visitor', 'the first phone screen shows a quote, who said it and a search box', box.q < 844 && box.s < 844 && box.n.length > 2 && box.t.length > 20, 'quote ends ' + Math.round(box.q) + 'px, search ' + Math.round(box.s) + 'px');
   ok('First-time visitor', 'the 3D library is not fetched for the first screen', !reqs.some(u => /three\.min/.test(u)));
   const g0 = await h1.evaluate(() => { const c = document.getElementById('hg'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4000) if (d[i] > 0) n++; return [n, document.getElementById('hq-p').textContent]; });
   ok('First-time visitor', 'a globe is drawn beside the quote and names its place', g0[0] > 50 && g0[1].length > 2, g0[0] + ' samples drawn, ' + g0[1]);
   await h1.locator('#hq-next').click(); ok('First-time visitor', '“Another quote” brings a different one', (await h1.locator('#hq-t').textContent()) !== box.t);
   ok('First-time visitor', 'topics on the first screen start with love, not loss', /^love/.test((await h1.locator('.chips a').first().innerText()).trim()) && !/funeral|grief|death/i.test(await h1.locator('.hero').innerText()));
   await h1.locator('#ask-opts .opt').nth(2).click(); await h1.waitForTimeout(200);
   ok('First-time visitor', 'answering on the home page shows three voices who said the same', (await h1.locator('#ask-voices .voice').count()) === 3 && /of the \d+ voices/.test(await h1.locator('#ask-n').innerText()));
   ok('Jordan, returning', 'the answer given on the home page is kept', await h1.evaluate(() => !!JSON.parse(localStorage.getItem('svapna_answers') || '{}').happiness) && /Your answers · 1/.test(await h1.locator('#you-link').innerText()));
   await h1.locator('#ask-next').click(); await h1.waitForTimeout(300); ok('First-time visitor', '“Another question” asks a new one', !/happiness/.test(await h1.locator('#ask-q').innerText()) && (await h1.locator('#ask-out').isHidden()));
   await h1.locator('.rooms').scrollIntoViewIfNeeded(); await h1.waitForTimeout(1500); ok('First-time visitor', 'the three sections bring their figures when scrolled to', reqs.some(u => /three\.min/.test(u)) && (await h1.locator('.door').count()) === 3);
   await h1.goto(B + '/', { waitUntil: 'load' }); await h1.fill('.hs input', 'kyoto'); await h1.locator('.hs button').click(); await h1.waitForURL(/\/search\/\?q=kyoto/); await h1.waitForTimeout(2500);
   ok('Searcher', 'the home page search box searches the quotes', /\d+ passage/.test(await h1.locator('#sn').innerText()));
   const ov = await h1.evaluate(() => 0); await h1.goto(B + '/', { waitUntil: 'load' }); ok('Carmen / Nia, on a phone', 'home fits the screen', (await h1.evaluate(() => document.documentElement.scrollWidth)) <= 390);
   await f.close(); }
 console.log(R.join('\n')); console.log('page errors:', errs); await b.close(); })();
