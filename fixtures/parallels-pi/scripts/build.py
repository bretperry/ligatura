"""Build the Pali parallels fixture (Majjhima and Samyutta paragraphs to Digha and Anguttara paragraphs).

    scripts/fetch.sh                  # shallow clones into raw/
    python3 -I scripts/build.py       # writes source.jsonl, target.jsonl, gold.jsonl

Text: bilara-data root/pli/ms (Mahasangiti Pali, CC0).
Gold: sc-data relationship/new_parallels.json, the "full" parallels listed under a sutta's "sections".
Both are SuttaCentral's. No link is judged here.

Unit = a paragraph: the segments of one sutta that share an id up to the last dot ("mn39:8.1",
"mn39:8.2" are paragraph "mn39:8"; "dn3:2.2.1" is "dn3:2.2"; a verse "snp3.9:vns653" is its own).
Segment ids starting "0." (titles) are dropped. Units outside 10-400 words are dropped from both files.

A parallels entry names a passage by "sutta#segment" (one segment), "sutta#a-#b" (segment range) or
"sutta#40-75.1" (paragraph range). A link is kept when both passages sit inside one paragraph (a single
segment, or a range that starts and ends in the same paragraph) and both paragraphs are units. Passages
spanning several paragraphs are dropped: which paragraph pairs with which is not in the data.

source.jsonl: the paragraphs of MN and SN that appear in a kept link, ref "mn39:8".
target.jsonl: every paragraph of DN and AN, in sutta order (neighbours are the next paragraph).
gold.jsonl: kept links; each pair appears once, source in MN or SN, target in DN or AN.
"""
import collections
import glob
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
RAW = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'raw'
SOURCE, TARGET = ('mn', 'sn'), ('dn', 'an')
MIN_WORDS, MAX_WORDS = 10, 400


def nfc(s):
    return unicodedata.normalize('NFC', ' '.join(s.split()))


def nikaya(sutta):
    m = re.match(r'[a-z]+', sutta)
    return m.group() if m else ''


def para_of(seg):
    parts = seg.split('.')
    return '.'.join(parts[:-1]) if len(parts) > 1 else seg


def sutta_key(sutta):
    return [int(x) if x.isdigit() else x for x in re.findall(r'\d+|[a-z]+', sutta)]


def parse(ref):
    """'sn22.101#1.1' -> (sutta, first paragraph, last paragraph); None for a whole sutta."""
    if '#' not in ref:
        return None
    sutta, seg = ref.split('#', 1)
    if '-' in seg:
        a, b = seg.split('-', 1)
        return (sutta, para_of(a), para_of(b[1:])) if b.startswith('#') else (sutta, a, para_of(b))
    return (sutta, para_of(seg), para_of(seg))


def main():
    root = RAW / 'bilara-data' / 'root' / 'pli' / 'ms' / 'sutta'
    files = {os.path.basename(p).split('_')[0]: p for p in glob.glob(str(root / '**' / '*_root-pli-ms.json'), recursive=True)}
    cache = {}

    def paragraphs(sutta):
        if sutta not in cache:
            paras = {}
            for k, v in json.load(open(files[sutta], encoding='utf8')).items():
                seg = k.split(':', 1)[1]
                if not seg.startswith('0.'):
                    paras.setdefault(para_of(seg), []).append(v)
            texts = {f'{sutta}:{p}': nfc(' '.join(v)) for p, v in paras.items()}
            cache[sutta] = {r: t for r, t in texts.items() if MIN_WORDS <= len(t.split()) <= MAX_WORDS}
        return cache[sutta]

    parallels = json.load(open(RAW / 'sc-data' / 'relationship' / 'new_parallels.json', encoding='utf8'))
    pairs = set()
    for sutta, entry in parallels.items():
        for section, rels in entry.get('sections', {}).items():
            for other in rels.get('full', []):
                a, b = parse(section), parse(other)
                if not a or not b or a[0] not in files or b[0] not in files:
                    continue
                if a[1] != a[2] or b[1] != b[2]:
                    continue
                if nikaya(a[0]) in SOURCE and nikaya(b[0]) in TARGET:
                    pass
                elif nikaya(b[0]) in SOURCE and nikaya(a[0]) in TARGET:
                    a, b = b, a
                else:
                    continue
                ra, rb = f'{a[0]}:{a[1]}', f'{b[0]}:{b[1]}'
                if ra in paragraphs(a[0]) and rb in paragraphs(b[0]):
                    pairs.add((ra, rb))

    fan = collections.Counter(a for a, _ in pairs)
    sources = sorted({a for a, _ in pairs}, key=lambda r: (sutta_key(r.split(':')[0]), sutta_key(r.split(':')[1])))
    src_text = {r: paragraphs(r.split(':')[0])[r] for r in sources}
    target = []
    for sutta in sorted((s for s in files if nikaya(s) in TARGET), key=sutta_key):
        target += list(paragraphs(sutta).items())
    tkeys = {r for r, _ in target}
    assert len(tkeys) == len(target) and all(b in tkeys for _, b in pairs)

    def write(name, recs):
        (HERE / name).write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in recs))

    write('source.jsonl', [{'ref': r, 'text': src_text[r]} for r in sources])
    write('target.jsonl', [{'ref': r, 'text': t} for r, t in target])
    gold = sorted(pairs, key=lambda p: (sutta_key(p[0].split(':')[0]), sutta_key(p[0].split(':')[1]), sutta_key(p[1].split(':')[0]), sutta_key(p[1].split(':')[1])))
    write('gold.jsonl', [{'source': a, 'target': b, 'note': f'SuttaCentral full parallel (1 of {fan[a]} listed for this source passage)'} for a, b in gold])
    print(f'{len(sources)} source, {len(target)} target, {len(gold)} gold')
    print('links per source passage:', sorted(collections.Counter(min(d, 10) for d in fan.values()).items()), '(10 = 10 or more)')


main()
