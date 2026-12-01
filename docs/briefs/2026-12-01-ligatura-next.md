# Ligatura: next (blueprint brief)

TL;DR: v0.2.1 is on npm. `dev` is 20 commits ahead of `main` with cross-language matching, fused embedders and fixtures; PR #9 brings it to main. Release, critique fixes and new-language work are open. Owner interview below; not yet run.

## What exists (2026-12-01)

- `ligatura link a.jsonl b.jsonl`: embed (nomic + bge-m3 for English, bge-m3 otherwise), word/char overlap, rank fusion, optional `--rerank` (fused with retrieval order).
- `--gloss` (translation as second text), `--embed a+b` fusion, per-language profiles in `src/lang/`.
- `eval` command and fixtures (Waste Land, Kempis, NT/OT in several languages, Latin, Greek, Coptic, Sanskrit, Hebrew, Akkadian).
- `lab/` experiments, `reports/` and `research_notes/` on embedders for allusion.
- CI on Node 22 and current; npm trusted publishing (`RELEASING.md`).

## What is unfinished

- **PR #9** (dev → main, ready, CI green, mergeable): ships cross-language matching. `package.json` still 0.2.1; release needs a bump.
- **PR #14** (draft, → dev): critique fixes (leakage, licensing, timeouts, CLI). Conflicts with dev; no CI run yet.
- **PR #15** (draft, → dev): `README.html`, owned by another session; behind dev.
- Branch `petunia/lang-akkadian-cd1320` in flight.
- Checkout `~/Dev/ligatura` has uncommitted work: `evals.toml`, `evals/`, `src/lang/ang.ts` (Old English), `fa.ts` (Persian), `pi.ts` (Pali), new fixtures, `lab/misses*`. Not on any PR.
- Reranker and `bge-m3-classics` not re-run on merged code (per #9 test plan).
- No `docs/plans/`, no roadmap, no CHANGELOG on dev.

## Interview questions for the owner

1. **Goal:** is ligatura a research artifact (numbers, report) or a tool people install? That sets whether 0.3.0 waits on more languages.
2. **Release order:** merge #14 into dev first, then #9 to main, then tag 0.3.0? Or ship #9 now and fix after?
3. **Languages:** which of Old English, Persian, Pali, Akkadian ship in 0.3.0, and what recall floor must a language meet to ship?
4. **Models:** keep the ~700 MB first download (two English embedders), or add a smaller default?
5. **Evals:** should `evals.toml` and `evals/` become the CI gate, and where do heavy runs live (mini only)?

## Done looks like

- Owner answers 1–5; a plan under `docs/plans/` follows.
