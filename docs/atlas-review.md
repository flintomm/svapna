# Svapna atlas review · December 19, 2026

## What the site became

The README still describes a dream yoga course. The public homepage offers a rotating quotation, an answer prompt, three projects, 23 questions, 30 topics, occasion pages and two curricula. The existing /world/ view lets a reader answer a question or play through an accumulating history. Its compressed time scale makes recent records easier to explore but makes two intervals of equal length appear different. The most useful interaction for historical inquiry was missing from the front door. Who was writing around the same time, where, and with what evidence?

The redesign opens on 500–400 BCE. Compare Confucius at Qufu and the Buddha at Sarnath, then move the timeline forward to the time of Mencius. Follow a relationship to see why it was recorded. The original question globe, reading pages, permanent passage links, data downloads, dream course and astrology pages remain reachable. The dedicated lessons retain their own layouts. A static export adds the map endpoint and uses the same archived passages as the reading pages.

## What the archive supports

Baseline commit 3829b3458e0b52660f1fb31cda1b592bd1d62df0. The live /next/data.js and repository copy matched byte for byte. Counts below are archive diagnostics, not independent verification.

| Measure | Result | Consequence |
| --- | ---: | --- |
| Passage IDs | 5,385 | 5,327 distinct excerpt strings. Review duplicates in context before merging. |
| Thinkers and texts | 1,203 | Includes anonymous works, collective voices and reports of others. |
| Source hosts | 182 | Gutenberg mirror and Internet Archive together supply 3,217 entries. Coverage reflects digitization. |
| Source match flags | 5,384 | George Herbert Mead, Mind, Self, and Society §18, has an unreachable flag. Preserve the record and retry against an identified edition. |
| Distinct coordinate pairs | 1,256 | Multiple voices may be present at one point. |
| Documented writing locations | 834 | A further 1,148 traditional associations and 368 narrative settings illustrate why place type matters. |
| Passages dated 1800 onward | 2,406 | Raw density overstates the relative visibility of recent writing. |
| Questions | 23 | Each has three scored choices and unscored material. Preserve separate dimensions. |
| Existing connections | 33 | The atlas adds four separately sourced relationships. The baseline export remains unchanged. |

The profile comparison counts one match per shared question when any scored passage agrees. It shows a denominator and permits conflicting views. This optimistic rule differs from the smoothed distance on /you/. Agreement is a reading aid. Answers stay in browser storage. There is no new visitor-location collection. A later voluntary community layer would require separate consent, broad self-selected geography, suppression of small groups, deletion controls and a sample-size display. Do not infer beliefs for a region from its visitors.

## Evidence and design decisions

- Dates represent the passage's sorting year. The atlas keeps the original date wording in the reader. The historical window is inclusive. Endpoints truncate at the collection boundaries.
- Regions use the existing broad coordinate rules. Halos encode passage counts at rounded coordinates. Shared locations can have multiple positions. A representative color is drawn for a group. Open the group to inspect its members.
- The list puts a short editorial selection first and otherwise uses passage count. Neither measure estimates worldwide influence. Arcs link representative archive locations across periods. They encode a relationship, never a territorial radius. The existing 33 summaries lack individual bibliographic URLs in the map feed and should get a citation review before large-scale expansion.
- New relationship sources cover [the Academy](https://plato.stanford.edu/entries/aristotle/), [Mencius](https://plato.stanford.edu/entries/mencius/), [Xunzi](https://plato.stanford.edu/entries/xunzi/) and [Arabic philosophy in the Latin West](https://plato.stanford.edu/entries/arabic-islamic-influence/). New edges are undated pending event-level evidence.
- The question positions are machine readings. Translation, periodization and source survival can change distributions. Open each region to read examples. Keep a separate count of unscored excerpts. Try the documented-writing filter and see how the sample changes.

## First resource comparison

In Compare, choose a question, then compare by cropland. For happiness in 500–400 BCE there are only 11 passages. Three lack a matching estimate, three are in the lowest band and five in the middle band. That is a useful demonstration of missingness. It cannot establish a relationship between prosperity and beliefs.

HYDE 3.5 (PBL Netherlands Environmental Assessment Agency, 2025), [cropland area via Our World in Data](https://ourworldindata.org/grapher/cropland-use-over-the-long-term), indicator 1269904, accessed December 19, 2026. Source [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). This research layer is for noncommercial use. Resolve rights or replace this layer before commercial use. [Natural Earth](https://www.naturalearthdata.com/) modern administrative units and Gray Earth shaded relief at 1:50m. The relief was resized, sharpened and encoded as WebP.

For each coordinate, locate the containing modern polygon, round crop hectares, and divide by spherical polygon area in hectares. This includes inland water where included in the polygon. Nearest available observation within 500 years of the passage, earlier observation on ties. No extrapolation outside that tolerance. Of 1,256 unique coordinate pairs, 1,190 matched a territory with data. There are 352 passages without a territory match. No nearest-country substitution for coastal or disputed locations. The bins at 5% and 20% are exploratory. Cropland share measures land use, not fertility, local wealth, per-capita resources or food security.

To regenerate after a full Astro build, run `node scripts/atlas-cropland.mjs ne_50m_admin_0_countries.geojson cropland-use-over-the-long-term.csv` and rebuild. Inputs are the [Natural Earth file](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson) and [OWID CSV](https://ourworldindata.org/grapher/cropland-use-over-the-long-term.csv). Run `node --test test/atlas.test.js` after the build.

## Source expansion

Start with a source rather than a search for memorable wording. Preserve the quotation in its original language, the edition and translator, a stable passage locator, a short context note, a rights decision, the location basis and a second review. For every relationship store direction, verb, evidence passage, dates and uncertainty.

| Research lane | Where to look | Admission rule |
| --- | --- | --- |
| Candidate quotations | [Wikiquote](https://en.wikiquote.org/), [Goodreads](https://www.goodreads.com/quotes), [BrainyQuote](https://www.brainyquote.com/), [Quote.org](https://www.quote.org/about), [Bartlett](https://www.gutenberg.org/ebooks/27889) | Treat wording and author as leads until traced to an edition. |
| Attribution disputes | [Quote Investigator](https://quoteinvestigator.com/), [Wikiquote layout and sourcing](https://en.wikiquote.org/wiki/Wikiquote:Guide_to_layout) | Separate earliest located use, later paraphrase and unsupported attribution. |
| South and East Asian texts | [SuttaCentral](https://suttacentral.net/methodology?lang=en), [Chinese Text Project](https://ctext.org/search.pl?if=en), [GRETIL](https://gretil.sub.uni-goettingen.de/) | Preserve sutta or chapter number, textual witness, language and translation. Distinguish reported speech and composition. |
| Editions and scans | [Perseus](https://www.perseus.tufts.edu/), [Sefaria](https://www.sefaria.org/), [Wikisource](https://wikisource.org/), [Gutenberg](https://www.gutenberg.org/), [Internet Archive](https://archive.org/) | Link to the relevant section or scan. Check edition-specific permissions. |
| Missing voices | [Library of Congress](https://www.loc.gov/), [Digital Benin](https://digitalbenin.org/), [Trove](https://trove.nla.gov.au/), [Papers Past](https://paperspast.natlib.govt.nz/) | Look for named speakers and first-person testimony. Record collectors, restrictions and community permissions. |
| Networks | [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/), [King Institute](https://kinginstitute.stanford.edu/), [ORBIS](https://orbis.stanford.edu/) | Find letters, citations and translations. A feasible route supports a hypothesis only. |

This is a working source directory. No bulk-imported aggregator quotations were added. Prioritize independent verification of the Mead item, the repeated excerpt strings, and the highest-exposure placements before increasing volume.
