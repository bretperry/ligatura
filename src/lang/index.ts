import { en } from './en.js'
import { grc } from './grc.js'
import { la } from './la.js'
import { sa } from './sa.js'
import type { Lang } from './types.js'
// Modern languages: French, Spanish, Italian, German, Arabic.
import { fr, foldFrench } from './fr.js'
import { es, foldSpanish } from './es.js'
import { it, foldItalian } from './it.js'
import { de, foldGerman } from './de.js'
import { ar, foldArabic, splitClitics, unvowelArabic } from './ar.js'
import { lzh, foldClassicalChinese } from './lzh.js'

// Akkadian.
import { akk, foldAkkadian } from './akk.js'

import { syc, foldSyriac, splitProclitics } from './syc.js'
import { hbo, foldHebrew, splitHebrewProclitics } from './hbo.js'
// Coptic.
import { cop, foldCoptic } from './cop.js'
// Pali, Persian, Old English.
import { pi } from './pi.js'
import { fa, foldPersian } from './fa.js'
import { ang, foldOldEnglish } from './ang.js'

export type { Lang } from './types.js'
export { en, la, grc, sa }
export { foldLatin } from './la.js'
export { foldGreek } from './grc.js'
export { foldSanskrit, devanagariToIast } from './sa.js'

export const LANGS: Record<string, Lang> = { en, la, grc, sa }
// Modern languages, kept in their own block.
Object.assign(LANGS, { fr, es, it, de, ar, cop })
LANGS.lzh = lzh
export { lzh, foldClassicalChinese }
export { fr, es, it, de, ar, foldFrench, foldSpanish, foldItalian, foldGerman, foldArabic, splitClitics, unvowelArabic }
// Akkadian, in its own block.
LANGS.akk = akk
export { akk, foldAkkadian }
// Classical Syriac.
Object.assign(LANGS, { syc })
export { syc, foldSyriac, splitProclitics }
// Biblical Hebrew.
LANGS.hbo = hbo
export { hbo, foldHebrew, splitHebrewProclitics }
// Coptic.
export { cop, foldCoptic }
// Pali, Persian, Old English.
Object.assign(LANGS, { pi, fa, ang })
export { pi, fa, ang, foldPersian, foldOldEnglish }
export const DEFAULT_LANG = 'en'

// The built-in embedder for cross-lingual runs (any two different languages).
export const MULTILINGUAL_EMBEDDER = 'bge-m3'

export function getLang(code: string | undefined): Lang {
  const l = LANGS[code ?? DEFAULT_LANG]
  if (!l) throw new Error(`unknown language "${code}"; known: ${Object.keys(LANGS).join(', ')}`)
  return l
}

// The default embedder: the language's own when both sides share it, else the multilingual one.
export const defaultEmbedder = (source: Lang, target: Lang) => (source === target ? source.embedder : MULTILINGUAL_EMBEDDER)
