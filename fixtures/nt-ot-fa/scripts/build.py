"""Build the New-Testament-quotes-the-Old fixture in Persian.

    scripts/fetch.sh                  # fetches the Bibles into raw/ (git-ignored)
    python3 -I scripts/build.py       # writes source.jsonl, target.jsonl, gold.jsonl, fixture.json here
    python3 -I scripts/build.py RAW   # reads the Bibles from RAW instead of ./raw

source.jsonl is the New Testament and target.jsonl the Old Testament of the eBible.org Old Persian
Version (pesOPV), one unit per verse, ref BOOK.chapter.verse (USFM codes). The Persian Bible numbers
every chapter as the KJV does and keeps psalm titles out of the verses (as <d> headings), so the gold
is ../nt-ot-fr-en/gold.jsonl (Swete's table, already in KJV numbering), with the three verse numbers
below changed where this Bible joins two KJV verses, and filtered to refs present here.
The sibling's build.py supplies the readers; none of its files is changed.
"""
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
FIXTURES = HERE.parent
RAW = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'raw'

spec = importlib.util.spec_from_file_location('sibling_build', FIXTURES / 'nt-ot-fr' / 'scripts' / 'build.py')
sib = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sib)


# KJV ref -> this Bible's ref, for gold verses after a point where it joins two KJV verses into one.
# Found by aligning each chapter's verses against the KJV's by length, then confirmed by reading:
# Matt. 2:17 here holds the KJV's 17 and 18 (the Jeremiah quotation), and Ps. 94:4 holds the KJV's
# 4 and 5, so 94:11 is here 94:10 and 94:14 is 94:13. No other gold verse moves.
RENUMBERED = {'MAT.2.18': 'MAT.2.17', 'PSA.94.11': 'PSA.94.10', 'PSA.94.14': 'PSA.94.13'}


def jsonl(path):
    return [json.loads(line) for line in path.read_text(encoding='utf-8').splitlines() if line.strip()]


def main():
    fa = {r: t for r, t in sib.usfx(RAW / 'opv' / 'pesOPV_usfx.xml').items() if t}
    kjv = {r: t for r, t in sib.osis(RAW / 'eng-kjv.osis.xml').items() if t}
    ot = set(sib.ORDER[:39])
    sib.write(HERE / 'source.jsonl', sib.ordered(fa, sib.NT_BOOKS))
    sib.write(HERE / 'target.jsonl', sib.ordered(fa, ot))
    gold = []
    for g in jsonl(FIXTURES / 'nt-ot-fr-en' / 'gold.jsonl'):
        moved = [f'{r} is {RENUMBERED[r]}' for r in (g['source'], g['target']) if r in RENUMBERED]
        gold.append({'source': RENUMBERED.get(g['source'], g['source']), 'target': RENUMBERED.get(g['target'], g['target']),
                     'note': g['note'] + ('; KJV ' + ', '.join(moved) if moved else '')})
    kept = [g for g in gold if g['source'] in fa and g['target'] in fa]
    dropped = [g for g in gold if g not in kept]
    assert sum(1 for g in gold if 'KJV ' in g['note'].split('; ')[-1]) == 3
    sib.write(HERE / 'gold.jsonl', kept)
    (HERE / 'fixture.json').write_text(json.dumps({'sourceLang': 'fa', 'targetLang': 'fa'}) + '\n')
    nt = sum(1 for r in fa if r.split('.')[0] in sib.NT_BOOKS)
    print(f'{nt} NT verses, {len(fa) - nt} OT verses, {len(kept)} gold links from {len({g["source"] for g in kept})} NT verses')
    ck, cf = sib.counts(kjv), sib.counts(fa)
    print('chapters whose verse count differs from the KJV:', sorted((k, ck[k], cf[k]) for k in set(ck) | set(cf) if ck[k] != cf[k]))
    print('KJV verses missing here:', sorted(set(kjv) - set(fa)))
    print('verses here not in the KJV:', sorted(set(fa) - set(kjv)))
    print('dropped gold:', [(g['source'], g['target']) for g in dropped])
    # Gold links that sit in a chapter whose verse count differs from the KJV's.
    off = {k for k in set(ck) | set(cf) if ck[k] != cf[k]}
    for g in kept:
        for ref in (g['source'], g['target']):
            b, c, _ = ref.split('.')
            if (b, int(c)) in off:
                print('check numbering:', g['source'], '->', g['target'], '(', ref, ')')  # read each against the KJV


if __name__ == '__main__':
    main()
