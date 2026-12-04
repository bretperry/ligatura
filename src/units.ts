// Units are the pieces a text is linked by: a verse, a sentence, a paragraph. Each has a stable ref.
import { readFileSync } from 'node:fs'
import { getLang, type Lang } from './lang/index.js'
import { log } from './util.js'

export interface Unit {
  ref: string
  text: string
}

export type Split = 'auto' | 'sentence' | 'paragraph' | 'line'

// JSONL ({"ref", "text"} per line) loads as is. Plain text splits into units numbered from 1:
// "auto" means sentences.
export function loadUnits(path: string, split: Split = 'auto', minWords = 1, lang: Lang = getLang('en')): Unit[] {
  // A byte-order mark would stick to the first ref or word; bytes that aren't UTF-8 decode to U+FFFD.
  const bytes = readFileSync(path)
  let raw: string
  try {
    raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes)
  } catch {
    log(`${path}: is not valid UTF-8; invalid bytes become U+FFFD`, false, true)
    raw = bytes.toString('utf8')
  }
  if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1)
  if (!path.endsWith('.jsonl')) return splitText(raw, split, minWords, lang).map((text, i) => ({ ref: String(i + 1), text }))
  const units: Unit[] = []
  const lineOf = new Map<string, number>()
  raw.split('\n').forEach((l, i) => {
    if (!l.trim()) return
    let o: { ref?: unknown; id?: unknown; text?: unknown }
    try { o = JSON.parse(l) } catch { throw new Error(`${path}:${i + 1}: not valid JSON`) }
    const ref = o?.ref ?? o?.id
    if ((typeof ref !== 'string' && typeof ref !== 'number') || typeof o.text !== 'string') throw new Error(`${path}:${i + 1}: each line needs "ref" and "text"`)
    const r = String(ref)
    if (lineOf.has(r)) throw new Error(`${path}:${i + 1}: ref "${r}" already used on line ${lineOf.get(r)}; refs must be unique`)
    lineOf.set(r, i + 1)
    units.push({ ref: r, text: o.text })
  })
  return units
}

// Translations of a target's units. JSONL only: a plain-text gloss would take refs from its own
// sentence split, which needn't line up with the target's.
export function loadGloss(path: string): Unit[] {
  if (!path.endsWith('.jsonl')) throw new Error(`--gloss ${path}: a gloss is JSONL, one {"ref","text"} per target unit`)
  return loadUnits(path)
}

// minWords drops units shorter than that many words (default 1: keep every nonempty unit).
// Sentences split by the language's rules (lang defaults to English).
export function splitText(raw: string, split: Split = 'auto', minWords = 1, lang: Lang = getLang('en')): string[] {
  const long = (s: string) => s.split(' ').length >= minWords
  const flat = (s: string) => s.replace(/\s+/g, ' ').trim()
  if (split === 'line') return raw.split('\n').map(flat).filter(Boolean).filter(long)
  const paras = raw.split(/\n\s*\n/).map(flat).filter(Boolean)
  if (split === 'paragraph') return paras.filter(long)
  return paras.flatMap((p) => lang.sentences(p)).map(flat).filter(Boolean).filter(long)
}
