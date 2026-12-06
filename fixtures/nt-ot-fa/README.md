# The New Testament quoting the Old, in Persian

The Old Persian Version New Testament against its Old Testament. The gold set is Swete's tables of
New Testament quotations, renumbered for a Bible translated from the Hebrew. `../nt-ot-fr/README.md`
gives the gold's origin, how it was renumbered, and the problems every fixture of this family shares.

- `source.jsonl`: 7,951 New Testament verses, ref `BOOK.chapter.verse` (USFM codes). The Old Persian
  Version (ترجمه قدیم, "pesOPV"), Robert Bruce's 1895 revision of Henry Martyn's translation, from
  [eBible.org](https://ebible.org/pesOPV/) (`pesOPV_usfx.zip`, generated 2026-11-03 from source files
  dated 2025-12-12). Section headings and psalm titles are dropped.
- `target.jsonl`: 23,137 Old Testament verses: the same Bible. It numbers every chapter nearly as the
  KJV does, and psalm titles are headings, not verses (Ps. 3:1 is "O LORD, how are they increased").
- `gold.jsonl`: 269 links from 241 NT verses, the same links as `../nt-ot-ar`; `note` gives Swete's
  table and reference and the LXX ref it came from.
- `fixture.json` sets both languages to `fa`.

**Licence:** Public Domain, per eBible.org's copyright page (`copr.htm` in the zip). CrossWire's copy
of the same text asks that it be used non-commercially until its legal status is clearer; this
fixture is for evaluation only. The script is Perso-Arabic: Persian ی (U+06CC) 198,336 times and ک
(U+06A9) 65,879 times, with Arabic ي 5,479 times and ك 4 times, and 23,953 zero-width non-joiners.

```
ligatura eval fixtures/nt-ot-fa --neighbours 1
```

## Results

Of 269 links (fa → fa). Run 2026-11-15 on a Mac mini (Apple M2 Pro, 10 CPU cores), bge-m3 q8, no reranker, `--neighbours 1`. Time: 12 min.

| Stage | R@1 | R@3 | R@5 | R@10 |
|---|---|---|---|---|
| Embedding only | 120 | 152 | 164 | 184 |
| Overlap only | 89 | 125 | 142 | 156 |
| Retrieval (embedding + overlap) | 140 | 166 | 182 | 198 |

Fusion beats both lists at every cutoff. Overlap is weak here (the text often runs words together),
so the embedder carries Persian. Fusion votes are the defaults.

## Where the gold links come from

`scripts/build.py` reads `../nt-ot-fr-en/gold.jsonl`, the 269 Swete links already renumbered for the
KJV (see `../nt-ot-fr/README.md`), and keeps those whose verses exist here. The Persian Bible needs no
psalm-title shift, but it does not number every verse as the KJV does:

- 24 chapters have a different verse count (the KJV has 31,102 verses and this Bible 31,088):
  19 chapters hold one verse fewer, mostly where two KJV verses are joined (Gen. 15:19–20,
  Matt. 2:17–18, Ps. 94:4–5, John 5:3–4 by the alignment), and 5 hold one more (2 Chr. 14,
  Exod. 29, Ps. 68, Dan. 6, Rev. 15). Job 35 and 40 lack verse 1.
- Each chapter was aligned verse by verse against the KJV by length, and the gold verses whose
  alignment moved were read. Three move: **Matt. 2:18 is 2:17** (the Jeremiah quotation),
  **Ps. 94:11 is 94:10**, and **Ps. 94:14 is 94:13**. Their `note` says so. The other 266 links
  keep the KJV's numbers.
- No gold verse is missing; nothing is dropped.

`python3 -I scripts/build.py` prints the chapters that differ, the verses either Bible lacks, and
every gold link whose chapter has a different verse count.

## Rebuild

```
scripts/fetch.sh                 # downloads the zip and the KJV into raw/ (git-ignored)
python3 -I scripts/build.py      # writes source, target, gold and fixture.json here
```

`scripts/build.py` loads the readers from `../nt-ot-fr/scripts/build.py` and changes no sibling file.
`fetch.sh` checks the SHA-256 of the zip used (downloaded 2026-11-15) and warns if a later download
differs; eBible.org regenerates its zips. The KJV (seven1m/open-bibles) is used only to compare
verse numbering.

## Known problems

- **One translator on both sides.** The same team translated both Testaments, so quotations often
  match their Old Testament wording (compare `../nt-ot-fr`).
- **The quoted text is the LXX's, the target the Hebrew's.** Where they differ, the Old Testament
  verse here doesn't say what the New Testament quotes. Heb. 1:6 / Deut. 32:43 is left out for this.
- **Words run together.** The 1895 text often omits the space after a word ending in a non-joining
  letter (خداروشنایی, درشریعت), and writes the verb prefix می both joined and spaced. A profile
  that splits on spaces and zero-width non-joiners sees these as one word or two, which costs overlap.
- **Short overlap.** 58 of the 269 gold pairs share fewer than two content words after `getLang('fa')`
  folding and the stop list: loose quotations, Greek-Hebrew differences, and the spelling above.
- **Verse boundaries move.** Where the Persian joins or splits verses, the quoted words may sit in the
  next verse, so `--neighbours 1` matters.
- **A range keeps its first verse.** "Isa. xl. 3–5" is one link to ISA.40.3.
- **Formal quotations only.** Swete leaves out allusions.
- **Gold numbering of 24 chapters was checked by length alignment, not by a Persian reader.** The
  three renumbered links were read; chapters with no gold link were not.
- **One verse has no words:** ACT.8.1 is "می بود." and reads as empty after the stop list.
