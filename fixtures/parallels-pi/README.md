# Pali parallels: Majjhima and Saṃyutta paragraphs in Dīgha and Aṅguttara (Pali to Pali)

Paragraphs of the Majjhima and Saṃyutta Nikāyas against the paragraphs of the Dīgha and Aṅguttara
Nikāyas, with SuttaCentral's own list of shared passages as the gold set. The first Pali fixture:
the `pi` profile has no measured result yet. Pali repeats itself by design (stock formulas, the
same teaching in several suttas), so this is quotation and near-quotation inside one tradition.

- `source.jsonl`: 106 paragraphs (52 of MN, 54 of SN), IAST, ref `mn39:8` (sutta, colon, paragraph). Only paragraphs in a gold link.
- `target.jsonl`: 8,299 paragraphs: every unit of DN (1,486) and AN (6,813), in sutta order. 104 are gold targets; the rest are distractors. About 410,000 words.
- `gold.jsonl`: 417 links, each source paragraph to one of the paragraphs SuttaCentral lists as its full parallel. 106 sources, 104 targets.
- `fixture.json` sets both languages to `pi`.

**Unit: a paragraph.** The segments of one sutta that share an id up to the last dot (`mn39:8.1`,
`mn39:8.2` are paragraph `mn39:8`). Median 50 words in the source, 39 in the target; units outside
10–400 words are dropped from both files (titles and one-line frames mostly). Why a
paragraph: the parallels data names passages by segment id, and a segment is one clause, too short
to embed alone. A paragraph is the smallest unit the ids resolve to, and it is the size of a
verse group or a stock formula. A whole sutta is too long (MN suttas run to thousands of words).

```
ligatura eval fixtures/parallels-pi --neighbours 1
```

`--neighbours 1` is wanted: it forgives the next or previous paragraph, which absorbs a passage that
starts one paragraph off. Neighbours are the file's order, so across a sutta boundary it is the next
sutta's paragraph.

## Source and license

- **Text:** [bilara-data](https://github.com/suttacentral/bilara-data) `root/pli/ms`, the Mahāsaṅgīti edition of the Pali canon on SuttaCentral. Its `LICENSE.md` dedicates the repository to CC0.
- **Gold:** [sc-data](https://github.com/suttacentral/sc-data) `relationship/new_parallels.json`. **Licence not verified:** sc-data has no top-level licence file, and GitHub reports it as "other". Its `sc_bilara_data/LICENSE.md` and the SuttaCentral code repo say CC0, and SuttaCentral's licensing page is the statement to check; the site would not load for the build. Only the built links are in this repo, not the file.
- Built from bilara-data `baa73bb` and sc-data `c7bba0f` (both 2026-11-14).

## How gold was derived

Nothing is judged by hand. `build.py` reads the `sections` of each sutta in `new_parallels.json`,
which map a passage (`mn2#18.1`) to its `full` parallels (`an4.114#9.1`). A passage is a segment, a
segment range, or a paragraph range. A link is kept when:

1. both ends are Pali suttas in `root/pli/ms`, one in MN or SN and the other in DN or AN (the sets must not overlap, or a paragraph would find itself);
2. both ends sit inside one paragraph (a single segment, or a range that starts and ends in one paragraph);
3. both paragraphs are units (10–400 words).

Dropped: `resembling`, `mentions` and `retells` relations (only `full`); whole-sutta parallels (no `#`);
ranges over several paragraphs, because the data does not say which paragraph pairs with which; links within one collection. Each pair is kept once,
whichever sutta listed it. The note on each gold line says how many parallels SuttaCentral lists for that
source paragraph.

## Rebuild

```
scripts/fetch.sh                  # shallow, sparse clones of both repos into raw/ (git-ignored)
python3 -I scripts/build.py       # writes source, target and gold
```

Both take a directory as their first argument (`scripts/fetch.sh DIR`, `build.py DIR`) to keep the
downloads outside the repo. `fetch.sh` prints the commits it got; the current heads move, so a later
rebuild can differ slightly.

## Results

Of 417 links (pi → pi). Run 2026-11-15 on a Mac mini (Apple M2 Pro, 10 CPU cores), bge-m3 q8, no reranker, `--neighbours 1`. Time: 62 min, embedding 8,299 target paragraphs.

| Stage | R@1 | R@3 | R@5 | R@10 |
|---|---|---|---|---|
| Embedding only | 60 | 115 | 139 | 194 |
| Overlap only | 111 | 151 | 178 | 235 |
| Character overlap only | 108 | 152 | 178 | 241 |
| Retrieval (embedding + both overlaps) | 65 | 136 | 169 | 237 |

With equal votes the fused ranking found 65 first against 111 for overlap alone, so the `pi`
profile gives the embedder no vote (`fusion: { dense: 0 }`), as Sanskrit and Arabic do. Re-run the
same day with that setting (embeddings cached, 5 s):

| Stage | R@1 | R@3 | R@5 | R@10 |
|---|---|---|---|---|
| Retrieval (both overlaps, no embedding vote) | 111 | 151 | 178 | 240 |

The setting was chosen on this fixture, so these numbers are in-sample. Read them against the
stock-formula problem below before trusting them.

## Known problems

- **Stock formulas dominate.** 15 source paragraphs (the sense-restraint formula of `mn39:8` is one) have 10 or more gold targets each and hold 270 of the 417 links; 63 sources have one. A formula is a near-identical text in dozens of suttas, and SuttaCentral lists only some. An unlisted copy can outrank a listed one, and a source with 18 gold targets cannot have all 18 in the top 3. Read R@10 against that; per-source recall is cleaner than per-link.
- **The gold set is not complete.** Pali repeats too widely for SuttaCentral to list every parallel. A correct retrieval of an unlisted one counts as a miss.
- **A single cited segment stands for its paragraph.** `mn39#8.1` is one segment; the unit is paragraph 8 around it. Where the formula is a few clauses in a long paragraph, the paragraph holds more than the link names.
- **Abbreviations.** The Mahāsaṅgīti text writes repeated lists as `…pe…`. A unit may be a fragment with the rest elsewhere, and two units that expand to the same list look unlike each other.
- **Number and heading prefixes.** Some units begin with a section label (`1.4. Kāyānupassanā…`). Both sides carry it, which helps retrieval a little.
- **Orthography differs between suttas.** Commas and clause punctuation vary between suttas that share a passage (`uddhaṁ pādatalā, adho kesamatthakā,` in `mn10:10`, no commas in `dn22:5`).
- **Direction is arbitrary.** The parallels data is symmetric; MN and SN are the source only to keep the sets disjoint.
- **Not covered:** parallels within one collection, whole-sutta parallels, the Khuddaka Nikāya, and the Chinese and Sanskrit parallels SuttaCentral also lists.
