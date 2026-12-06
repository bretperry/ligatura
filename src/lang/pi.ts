// Pali, in roman (IAST-style: ā ī ū ṃ ṁ ṅ ñ ṭ ḍ ṇ ḷ) or Devanagari.
//
// Folding reuses Sanskrit's: Devanagari to IAST, then diacritics and case dropped, so "Dhammapada"
// and "धम्मपद" and "dhammapāda" meet, and ṃ/ṁ/m, ṭ/t, ḷ/l all fold. Pali is Middle Indic, so it
// has few of Sanskrit's sandhi joins, but "ti" (the quotation marker) is written fused to the
// word before it (vadāmīti), and editions space compounds differently. Per-word character
// 5-grams cover both. Sinhala, Thai, Burmese and Khmer scripts are not read: transliterate first.
//
// The stems are suffix stripping, not a lemmatizer. They are chosen from Pali grammar, not tuned
// on a fixture.
//
// Fusion: on fixtures/parallels-pi (417 links, bge-m3 q8) equal votes found 65 at R@1 and 237 at
// R@10; word overlap alone found 111 / 235 and character 5-grams alone 108 / 241 (2026-11-15).
import { foldSanskrit } from './sa.js'
import { byLength, stripEnding, type Lang } from './types.js'

// Particles, pronouns, the commonest forms of "be" and "say", folded.
const STOP = new Set(
  `ca va pi hi kho pana tu eva iti ti na no ce ca ha nu kira nanu atha atho yatha tatha evam
  so sa sa tam tad ta te tena tassa tassam tasmim tasma tesam tesu tehi tayo
  eso esa etam ete etena etassa idam ima ime imam imina imassa imasmim
  yo ya yam ye yena yassa yasmim yehi yesam yasma
  ko ka kim kena kassa ke kinci koci
  aham mam maya mama me mayi mayham mayham maman maya mamam mamaya
  tvam tuvam tam taya tava te tayi tumhe tumhakam tumhehi mayam amhakam
  asi asmi atthi santi hoti honti ahosi ahesum assa assu siya
  aha ahu ahamsu vuccati vuccanti`.split(/\s+/).map(foldSanskrit),
)

// Noun and adjective endings (a-, i-, u-stems), then verb endings and absolutives. Longest first.
const ENDINGS = byLength([
  'asmim', 'asma', 'amha', 'amhi', 'anam', 'ehi', 'ebhi', 'esu', 'ena', 'assa', 'aya', 'ayo', 'ayam', 'aham',
  'ino', 'ina', 'inam', 'ihi', 'ibhi', 'isu', 'uno', 'una', 'unam', 'uhi', 'ubhi', 'usu',
  'am', 'im', 'um', 'ena', 'aso', 'ani', 'ati', 'anti', 'asi', 'ami', 'ama', 'atha', 'ate', 'ante',
  'itva', 'tva', 'tuna', 'tum', 'anto', 'ita', 'ito', 'ata', 'ato', 'ita', 'ent', 'e', 'o', 'a', 'i', 'u',
])

export const pi: Lang = {
  code: 'pi',
  name: 'Pali',
  // A sentence (in verse, a half-verse or verse) ends at . ; ? ! or a daṇḍa, then a space.
  sentences: (p) => p.split(/(?<=[.;?!।॥])\s+/),
  words: (s) => (foldSanskrit(s).match(/[a-z]+/g) ?? []).filter((w) => w.length > 1 && !STOP.has(w)),
  stem: (w) => stripEnding(w, ENDINGS, 3),
  minKey: 3,
  charGrams: 5,
  fusion: { dense: 0 },
  embedder: 'bge-m3',
}
