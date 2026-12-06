// Persian (Farsi, and classical Persian in Perso-Arabic script).
//
// Folding: Arabic yeh and kaf (ي ى ك) are written as Persian ی and ک, since Arabic keyboards and
// older editions use them for Persian; ة and ھ as ه; alef forms (أ إ آ ٱ) as ا; vowel marks, tatweel
// and Quranic marks dropped; Persian and Arabic-Indic digits dropped. The zero-width non-joiner
// (کتاب‌ها, می‌کنم) is read as a space, so "کتاب‌ها" and "کتابها" both give کتاب + ها, and the plural
// and the verb prefix stop at the stop list. Arabic quotation inside Persian text folds the same.
//
// The stems are suffix stripping: plural (ها ان ات), comparative (تر ترین), the indefinite and
// possessive endings, and the verb prefixes می and نمی written joined. Not tuned on a fixture:
// no Persian fixture has been run through `eval` yet, so fusion votes are the default.
import { foldArabic } from './ar.js'
import { byLength, stripEnding, type Lang } from './types.js'

export function foldPersian(s: string): string {
  return foldArabic(s)
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ھ/g, 'ه')
    .replace(/ہ/g, 'ه')
    .replace(/[‌‍]/g, ' ') // ZWNJ, ZWJ
    .replace(/\p{Nd}+/gu, ' ')
}

// Prepositions, pronouns, conjunctions, and the commonest forms of budan, shudan, kardan and goftan.
const STOP = new Set(
  `و در به از که این ان را با برای است بود شد می نمی هم یا اما تا بر نیز هر چه چون اگر خود او ما شما
  انها ایشان من تو ها های بی هیچ همه بسیار بس پس بعد قبل بین زیر روی پیش نزد مگر ولی لیکن زیرا چنین چنان
  باشد باشند بودند بودم هست هستند هستم نیست شود شده شدند کرد کند کرده گفت گوید گفتند میگوید
  ام ای ایم اید اند چو تن یک`.split(/\s+/).map(foldPersian),
)

// Verb prefixes written joined (میکند, نمیکند).
const PREFIX = /^(?:نمی|می)(?=.{3})/

// Plural and comparative endings, then possessive and verb endings. Longest first.
const ENDINGS = byLength([
  'ترین', 'های', 'ها', 'تر', 'ان', 'ات', 'ین', 'ون',
  'ام', 'ات', 'اش', 'مان', 'تان', 'شان', 'ند', 'ید', 'یم', 'ده', 'یی', 'ی', 'م', 'ش',
])

export const fa: Lang = {
  code: 'fa',
  name: 'Persian',
  // A sentence ends at . ! ? ؟ or ؛ (also after a closing « » quote), then a space.
  sentences: (p) => p.split(/(?<=[.!?؟؛][»”"')\]]?)\s+/),
  words: (s) =>
    (foldPersian(s).match(/\p{Script=Arabic}+/gu) ?? [])
      .filter((w) => !STOP.has(w))
      .map((w) => w.replace(PREFIX, ''))
      .filter((w) => w.length > 1 && !STOP.has(w)),
  stem: (w) => stripEnding(w, ENDINGS, 3),
  minKey: 2,
  embedder: 'bge-m3',
}
