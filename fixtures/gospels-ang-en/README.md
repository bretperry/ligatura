# West Saxon Gospels to Douay-Rheims (Old English to English)

The West Saxon Gospels (about 1000) against the English New Testament. Each Old English verse
should find its own verse among 7,949 English ones. This is translation retrieval for Old English,
and the first fixture to measure the `ang` profile.

**This fixture is partial: it is the Gospel of Mark, not the four Gospels.** The only openly
licensed machine-readable copy I could find is the ISWOC treebank's `wscp` file (13,061 annotated
tokens). It holds Mark 1-16 almost whole and nothing else of substance.

- `source.jsonl`: 669 Old English verses of Mark, ref `MRK.chapter.verse`.
- `target.jsonl`: 7,949 Douay-Rheims verses, the whole New Testament, same ref scheme. The 669
  gold verses are among them; the other 7,280 are distractors (8 more Mark verses, plus Matthew,
  Luke, John, Acts, the Epistles and Revelation). Copied from `../augustine-drc/target.jsonl`.
- `gold.jsonl`: 669 links, each Old English verse to the Douay verse of the same book, chapter and
  verse.
- `fixture.json` sets the source to `ang` and the target to `en`. Word overlap is left out of
  fusion across two languages, so retrieval is the embedder alone.

```
ligatura eval fixtures/gospels-ang-en --neighbours 1
```

## Source and license

- **Old English:** [ISWOC treebank](https://github.com/iswoc/iswoc-treebank) (Bech and Eide 2014,
  *The ISWOC corpus*, University of Oslo), file `wscp.xml`, **CC BY-NC-SA 3.0**. Its text was
  imported from the York-Toronto-Helsinki Parsed Corpus of Old English Prose (YCOE). This fixture
  copies and adapts that text, so `source.jsonl` and `gold.jsonl` carry the same license:
  attribution, non-commercial use, share-alike. The treebank notes releases have moved to
  [syntacticus-treebank-data](https://github.com/syntacticus/syntacticus-treebank-data).
- **English:** Douay-Rheims (Challoner revision), public domain, from
  [jam963/parallel-catholic-bible-versions](https://huggingface.co/datasets/jam963/parallel-catholic-bible-versions)
  (CC0) via `../augustine-drc`. Vulgate numbering. Verses with no English in that dataset are
  absent.

Treat the fixture as non-commercial only because of the Old English side.

## Partial coverage

- `wscp.xml` has 673 distinct verse tags: 671 of Mark, 1 of Matthew (`MATT 7.27`, 3 tokens) and 1
  of John (`JOHN 1.1`, 4 tokens). The last two are stray fragments, not verses, and are dropped.
- Mark has 678 verses in the Greek numbering. The treebank covers 671 of them, so about 7 are
  absent from the Old English. Matthew, Luke and John are absent beyond the two fragments.
- Of the 671 Mark verses, 2 are dropped because the Douay text used here has no verse with that
  number: Mark 4:41 and 9:50 (Douay merges them into 4:40 and 9:49).
- Result: 669 source verses. The 8 Douay Mark verses with no Old English counterpart (1:33, 2:16,
  2:26, 4:36, 5:26, 6:9, 7:22, 8:39) stay in the target as distractors.

## How verses were rebuilt

The treebank is split into sentences, and a sentence can cross a verse boundary. Each token
carries a `citation-part` tag (`MARK 1.10`), so `scripts/build.py` groups tokens by that tag, in
file order, and joins each token's `form` with its `presentation-after` (the spaces and
punctuation that follow). Empty tokens (the treebank's inserted traces, no form) are skipped. The
text is NFC with whitespace collapsed. Spelling is the treebank's: the Bath manuscript's, with `y`
for `i` (`ys`, `godspellys`) and þ, ð, æ in use. 653 of 669 verses contain þ, ð or æ; 619
contain þ or ð.

## Rebuild

```
scripts/fetch.sh                  # clones iswoc/iswoc-treebank into raw/ (git-ignored)
python3 -I scripts/build.py       # writes source, target and gold
```

`build.py` takes another path to the treebank as its first argument, and reads the Douay text from
`../augustine-drc/target.jsonl`.

## Results

Of 669 links (ang → en). Run 2026-11-15 on a Mac mini (Apple M2 Pro, 10 CPU cores), bge-m3 q8, no reranker, `--neighbours 1`.

| Stage | R@1 | R@3 | R@5 | R@10 |
|---|---|---|---|---|
| Retrieval (embedding only; no overlap across languages) | 132 | 197 | 228 | 280 |

20% of verses find their own Douay verse first and 42% in the top 10, among 7,949. For scale,
Sanskrit to English on Itihāsa finds 34% first among 5,000 (`../itihasa-sa-en`).

## Known problems

- **Mark only.** One Gospel, and the shortest, so the fixture says little about the other three.
  Matthew, Luke and John verses sit in the target as distractors and share many parallel passages
  with Mark; a miss may be a correct synoptic parallel.
- **Verse numbering.** Old English and Douay verses can differ at the edges. 8 Douay Mark verses
  have no Old English verse, which suggests the Old English text puts some boundaries elsewhere.
  Only the 2 numbers above were found missing from Douay; shifts elsewhere are not checked. Run
  with `--neighbours 1`.
- **Short verses.** The shortest Old English verses have 5 tokens, which leaves little to match on.
- **Dialect and spelling.** Late West Saxon with scribal spelling; the `ang` profile has not been
  tuned on it, and bge-m3 saw little Old English in training.
- **YCOE terms unchecked.** The ISWOC README states CC BY-NC-SA 3.0 for the treebank. The YCOE
  corpus it was imported from has its own terms, which I did not verify.
