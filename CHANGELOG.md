# Changelog

## 0.3.0 (release date to be set)

### Changed defaults

- **English texts now embed with two models**, `nomic-embed-text-v1.5+bge-m3`, and their rankings
  are fused. 0.2.1 used nomic alone. The first English run downloads about 700 MB (nomic 140 MB,
  bge-m3 570 MB), and embedding takes about twice as long. `dense` and `score` are now the mean of
  the two cosines, so set `--min-score` again. `--embed nomic-embed-text-v1.5` brings back the old
  default.
- **`--rerank` fuses its order with the retrieval order**, one vote each, instead of replacing it.
  A lower-ranked link can now carry a higher `score`. `--rerank-fuse <w>` sets the reranker's vote;
  `--rerank-fuse replace` brings back the old order. The reranker is still off by default.
- Remote embed, rerank and chat calls time out after 300 s. `LIGATURA_TIMEOUT_MS` changes it.
- A `chat:` judge whose reply can't be read is now an error. It used to score every candidate 0.

### New

- `--gloss <file>` takes English translations of the target's units, matched by ref. Each unit
  scores the better of its own text and its translation. Works in `link` and `eval`; links from
  such a run carry `"gloss":true` in `method`.
- `--embed a+b` fuses the rankings of several embedders.
- More built-in embedders: `snowflake-arctic-embed-l-v2.0`, `multilingual-e5-large`,
  `multilingual-e5-small` and `qwen3-embedding-0.6b`.
- Experimental, off by default: `--pairs` also ranks by shared rare word pairs (same language
  only). `--runs` lifts targets that neighbouring source units also link near, with
  `--runs-weight` and `--runs-gate` to tune it. On the fixtures tried, each helped some texts and
  hurt others (`lab/exp123.md`).
- From JavaScript: `link` takes `gloss`, `rerankFuse`, `pairs`, `runs`, `runsWeight`, `runsGate`
  and `only`; `loadGloss`, `splitEmbedSpec` and `pairScorer` are exported.

### Fixed

- The vector cache no longer reads `.json` files written by older versions. Their texts embed
  again once; the old files can be deleted from `<cache>/vectors`.
- Input files: a UTF-8 byte-order mark is stripped; invalid UTF-8 warns.
- `link` warns on empty input and `--top 0`, even with `--quiet`.
- A wrong number of arguments gets a specific error instead of the whole help text, and `--help`
  and `--version` work whatever values the other options have.
- An error from a remote server is cut to one short line.
- `toLinks` reports the languages and models the run used, whatever options it is given.
