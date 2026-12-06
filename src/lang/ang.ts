// Old English (Anglo-Saxon), in editions' normalized spelling or the manuscripts' variable one.
//
// Folding: case; þ and ð as th; æ as ae (also ǣ); ƿ as w; ȝ, ġ as g, ċ as c; ſ as s; macrons and
// other marks dropped; y as i (West Saxon ys/is, hyne/hine); Tironian ⁊ and & as "and". Spelling
// varies by dialect and scribe (eo/io, ea/æ, a/o before nasals), which no single fold removes, so
// character 4-grams inside words carry the rest.
//
// The stems are suffix stripping over the common noun, adjective and verb endings; strong verbs
// (singan, sang, sungen) and umlaut plurals (fot, fet) are not joined. bge-m3 has no Old English
// training data to speak of and reads it through its overlap with Modern English, so expect the
// embedder to be weak here. Not tuned on a fixture: no Old English fixture has been run through
// `eval`, so fusion votes are the default.
import { stripAccents, sentenceSplitter } from './fold.js'
import { byLength, stripEnding, type Lang } from './types.js'

export const foldOldEnglish = (s: string) =>
  stripAccents(
    s
      .replace(/[þÞðÐ]/g, 'th')
      .replace(/[æǣÆǢ]/g, 'ae')
      .replace(/[ƿǷ]/g, 'w')
      .replace(/[ȝȜ]/g, 'g')
      .replace(/[⁊&]/g, ' and ')
      .replace(/ſ/g, 's'),
  ).replace(/y/g, 'i')

// Articles, pronouns, prepositions, conjunctions, and the commonest forms of beon, habban, cweþan.
const STOP = new Set(
  `se seo thaet tha thaes thaem tham thone thaere thara thi the thy thas thaes thisse thaet thes theos
  ond and ac ne na nu ge ealswa swa swa-swa oththe oth gif ac for on in to of mid be bi fram from
  with ofer under ic thu he hit heo hie hi we wit ge min thin his hire ure eower hiera hira hem him
  hine hiere me the us eow eowic is nis was waes waeron wes beon beo bith sind sint sindon si sie
  habban haefth haefde haefdon cweth cwaeth saede saegde cwaeth cwaedon swythe eac ealle eall
  thaer thar hwaer hwa hwaet hwaet hwi hu hwilc hwylc`.split(/\s+/).map(foldOldEnglish),
)

// Derivational and inflectional endings (folded; y is i), longest first.
const ENDINGS = byLength([
  'nesse', 'nes', 'ung', 'lic', 'ende', 'ode', 'ede', 'don', 'dest', 'ath', 'eth', 'ast',
  'est', 'ena', 'um', 'es', 'as', 'an', 'on', 'en', 'ra', 'ne', 'ig', 'ie', 'ad', 'ed', 'od', 'a', 'e', 'u', 'o', 'n',
])

export const ang: Lang = {
  code: 'ang',
  name: 'Old English',
  // As English: a sentence ends at . ; : ? ! then a space and a capital. Manuscript-style
  // punctuation (a point mid-clause, lower case after it) is not split.
  sentences: sentenceSplitter(''),
  words: (s) => (foldOldEnglish(s).match(/[a-z]+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w)),
  stem: (w) => stripEnding(w, ENDINGS, 3),
  minKey: 3,
  charGrams: 4,
  embedder: 'bge-m3',
}
