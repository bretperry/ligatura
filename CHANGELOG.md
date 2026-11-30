# Changelog

## Unreleased

- The vector cache no longer reads `.json` files written by older versions. Their texts embed
  again once; the old files can be deleted from `<cache>/vectors`.
- Remote embed, rerank and chat calls time out after 120 s (`LIGATURA_TIMEOUT_MS`).
- Input files: a UTF-8 byte-order mark is stripped; invalid UTF-8 warns.
- `link` warns on empty input and `--top 0`, even with `--quiet`.
