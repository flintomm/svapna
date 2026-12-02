# Audit

Checks that need no person. Build the site, run `npx astro preview --port 4399`, then:

- `node scripts/audit/journeys.cjs` walks the site as eleven kinds of visitor (59 checks) and prints PASS or FAIL for each.
- `node scripts/audit/smoke.cjs` loads 26 pages and reports script errors and broken requests.
- `node scripts/audit/pages.cjs /you/ /questions/death/ …` scores pages at desktop and phone size, light and dark:
  overflow, one main heading, images with alt text, tap targets, tiny text, colour contrast, a picture near the top,
  line length, length of the introduction, length on a phone, and weight.

A page is rated out of 10 by these, one point each: (1) no script errors, (2) fits a phone, (3) passes contrast in both
modes, (4) tap targets and text are large enough, (5) says what it is in the first screen, (6) has a picture or drawing
near the top where the subject allows, (7) is under 30 screens on a phone or folds its long lists, (8) weighs under
600 KB, (9) every picture is credited and every quote sourced, (10) the next step is obvious on the first screen.
