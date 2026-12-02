# Pictures

How the artworks and portraits on the site were gathered. Nothing here runs during the site build: the build only reads
`src/data/art.json`, `src/data/portraits.json` and the files in `public/art`.

## Artworks (question and topic pages)

1. `node find.cjs spec.json out` searches the open collections of the Metropolitan Museum of Art, the Art Institute of
   Chicago and the Cleveland Museum of Art, and Wikimedia Commons. A spec maps a slot to searches:
   `{ "q/death": [["met", "Island of the Dead", 1], ["commons", "Thomas Cole Voyage of Life", 2]] }`.
   `node sheet.cjs out sheets/x` makes contact sheets of the candidates for choosing by eye.
2. `data/chosen.json` holds the museum record of each chosen work; `data/catalogue.json` holds its credit, alt text,
   optional crop (fractions of the trimmed image: left, top, right, bottom) and thumbnail focus.
3. `node fetch.cjs data/chosen.json orig` downloads the originals; `node process.cjs` (run beside `orig`, with
   `catalogue.json` and `chosen.json` in the working folder) trims, crops, resizes into `public/art` and writes
   `src/data/art.json`.

Only works a museum has released as CC0, or that are in the public domain, are used. Every credit links to its source.

## Portraits (thinker pages)

1. `node pmatch.cjs p` matches each voice to a person on Wikidata by name, requiring that the dates of the passages fall
   within that person's life. `node portraits.cjs p images` and `node portraits.cjs p thumbs` fetch each image's licence
   and a thumbnail from Wikimedia Commons. Only public-domain, CC0, CC BY and CC BY-SA images are kept.
2. Every candidate is then checked by eye. `data/portrait-drop.json` lists voices that must have no portrait: wrong
   matches, images that are not portraits, and the Prophet Muhammad, the Báb and Bahá’u’lláh.
   `data/portrait-match.json` records the Wikidata match used for each voice.
3. `node pprocess.cjs` resizes into `public/art/v` and writes `src/data/portraits.json`.

The scripts expect the atlas repository beside this one, or its path in `GLOBE_DIR`.

## Stand-ins

`standin.cjs` looks up each unpictured voice under the name Wikipedia uses (`data/standin-alias.json`) and takes the image of that entry: a person, a copy of a text, or the collection a text belongs to. Every candidate is checked by eye. `sprocess.cjs` adds the accepted ones to `src/data/portraits.json` with `standin` set, so the page says what the picture is.
