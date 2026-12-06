"""Build the West Saxon Gospels (Old English) to Douay-Rheims fixture.

    scripts/fetch.sh                  # clones iswoc/iswoc-treebank into raw/
    python3 -I scripts/build.py       # writes source.jsonl, target.jsonl, gold.jsonl

The ISWOC treebank (Bech and Eide 2014; CC BY-NC-SA 3.0) holds the West-Saxon Gospels as wscp.xml
in PROIEL XML: 13,061 annotated tokens, each tagged with a citation-part such as "MARK 1.10".
Verses are rebuilt by grouping tokens on that tag, in file order, and joining each token's form
and its presentation-after (the spacing and punctuation that follow it). Empty tokens (the
treebank's inserted traces, no form) are skipped.

The treebank holds Mark almost whole, plus two stray fragments (MATT 7.27, 3 tokens; JOHN 1.1,
4 tokens), which are dropped: a fragment is not a verse. Of the Mark verses, those the Douay
text has no matching verse for are dropped as well (Douay merges 4:41 into 4:40 and 9:50 into
9:49 in the dataset used here).

source.jsonl: the Old English verses, ref "MRK.<chapter>.<verse>".
target.jsonl: every New Testament verse of the Douay-Rheims, copied from ../augustine-drc
(Mark's verses are the gold, the rest of the New Testament are distractors).
gold.jsonl: each Old English verse links to the Douay verse with the same book, chapter, verse.
"""
import json
import re
import sys
import unicodedata
from collections import OrderedDict
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
RAW = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'raw' / 'iswoc-treebank'
DRC = HERE.parent / 'augustine-drc' / 'target.jsonl'
NT = ('MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE '
      '1JN 2JN 3JN JUD REV').split()
BOOKS = {'MARK': 'MRK'}  # the only book kept; MATT and JOHN are fragments
MIN_TOKENS = 5


def nfc(s):
    return unicodedata.normalize('NFC', ' '.join(s.split()))


def main():
    xml = (RAW / 'wscp.xml').read_text(encoding='utf-8')
    verses = OrderedDict()
    for tag in re.findall(r'<token ([^>]*?)/?>', xml):
        a = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
        if 'form' in a and 'citation-part' in a:
            verses.setdefault(a['citation-part'], []).append(a)
    kept, dropped = [], []
    target = {}
    for line in DRC.read_text(encoding='utf-8').splitlines():
        r = json.loads(line)
        if r['ref'].split('.')[0] in NT:
            target[r['ref']] = r['text']
    for cite, toks in verses.items():
        book, cv = cite.split()
        ref = f'{BOOKS.get(book, book)}.{cv}'
        if book not in BOOKS or len(toks) < MIN_TOKENS:
            dropped.append((cite, 'fragment'))
        elif ref not in target:
            dropped.append((cite, 'no Douay verse'))
        else:
            text = nfc(''.join(t['form'] + t.get('presentation-after', '') for t in toks))
            kept.append({'ref': ref, 'text': text})
    refs = [r['ref'] for r in kept]
    assert len(refs) == len(set(refs))
    write = lambda name, recs: (HERE / name).write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in recs))
    write('source.jsonl', kept)
    write('target.jsonl', [{'ref': r, 'text': t} for r, t in target.items()])
    write('gold.jsonl', [{'source': r, 'target': r, 'note': 'same book, chapter and verse'} for r in refs])
    print(f'{len(kept)} source, {len(target)} target, {len(kept)} gold; dropped {dropped}')


main()
