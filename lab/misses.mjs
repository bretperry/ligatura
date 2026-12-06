// Explain each gold link a fixture's eval missed: where each list ranked it, what the source and
// target share, what overlap preferred instead, and 1-3 ranked hypotheses for the miss.
//   node dist/cli.js eval fixtures/lxx-nt --neighbours 1 --json > lab/misses/lxx-nt.json
//   node lab/misses.mjs fixtures/lxx-nt lab/misses/lxx-nt.json [--k 10] > lab/misses/lxx-nt.md
// Reads no vectors: the eval JSON carries the embedding ranks. Hypotheses are rules over the
// measured ranks and texts, not a reading; each names the evidence that fired it.
import { readFileSync, existsSync } from 'node:fs'
import { join, basename } from 'node:path'
import { getLang, lexicalScorer, sharedWords } from '../dist/index.js'

const [dir, evalPath] = process.argv.slice(2)
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const K = Number(arg('--k', 10))
const jl = (f) => readFileSync(join(dir, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
const fx = existsSync(join(dir, 'fixture.json')) ? JSON.parse(readFileSync(join(dir, 'fixture.json'), 'utf8')) : {}
const sl = getLang(fx.sourceLang), tl = getLang(fx.targetLang)
const cross = sl.code !== tl.code
const source = jl('source.jsonl'), target = jl('target.jsonl')
const sText = new Map(source.map((u) => [u.ref, u.text]))
const tIdx = new Map(target.map((u, i) => [u.ref, i]))
const goldRows = jl('gold.jsonl')
const e = JSON.parse(readFileSync(evalPath, 'utf8'))
// JSON writes Infinity (not found by a list) as null.
const inf = (n) => (n == null ? Infinity : n)
for (const r of e.rows) for (const k of ['dense', 'lexical', 'chars', 'fused', 'final']) r[k] = inf(r[k])
const misses = e.rows.filter((r) => r.final > K)
// --pair <eval json>: the same links run within one language (augustine-vulgate for
// augustine-drc), to tell a link lost in translation from one no method finds.
const pairPath = arg('--pair')
const pair = pairPath ? JSON.parse(readFileSync(pairPath, 'utf8')).rows.map((r) => ({ ...r, final: inf(r.final), fused: inf(r.fused) })) : null
const pairOf = (r) => {
  if (!pair) return null
  const exact = pair.find((p) => p.source === r.source && p.target === r.target)
  if (exact) return exact
  const same = pair.filter((p) => p.source === r.source)
  return same.length === 1 ? same[0] : null
}

// What overlap ranks first for the source, to compare with the gold verse. Same language only.
const lex = cross ? null : lexicalScorer(target.map((u) => u.text), tl)
const topLex = (text) => {
  if (!lex) return null
  const s = lex.scores(text); let b = 0
  for (let j = 1; j < s.length; j++) if (s[j] > s[b]) b = j
  return s[b] > 0 ? b : null
}
const nWords = (t, lang) => lang.words(t).length
let tsCache = null
const targetSpaceless = () => (tsCache ??= target.map((u) => (tl.charText ? tl.charText(u.text) : tl.words(u.text).join(''))))
const book = (ref) => ref.split('.')[0]
const placeholder = /dummy|placeholder/i
const fmt = (n) => (Number.isFinite(n) ? n : '–')
const cut = (s, n = 160) => (s.length > n ? s.slice(0, n) + '…' : s)

function explain(r) {
  const st = sText.get(r.source) ?? '', ti = tIdx.get(r.target), tt = target[ti]?.text ?? ''
  const spaceless = (t) => (tl.charText ? tl.charText(t) : tl.words(t).join(''))
  const shared = cross ? [] : tl.charText ? [...new Set(tl.words(st))].filter((w) => w.length >= 4 && spaceless(tt).includes(spaceless(w))) : sharedWords(st, tt, tl)
  const sw = nWords(st, sl), tw = nWords(tt, tl)
  const lj = topLex(st), lref = lj == null ? null : target[lj].ref
  const lsame = lj != null && lj !== ti ? sharedWords(tt, target[lj].text, tl).length / Math.max(1, nWords(tt, tl)) : 0
  const g = goldRows.filter((x) => x.source === r.source && x.target === r.target)
  const flags = [...new Set(g.flatMap((x) => Object.entries(x).filter(([k]) => !['source', 'target', 'note'].includes(k)).map(([k, v]) => `${k}=${v}`)))]
  const siblings = goldRows.filter((x) => x.source === r.source).length
  const H = []
  const add = (score, text) => H.push({ score, text })
  // Data and answer key first: a miss here isn't the method's.
  if (placeholder.test(tt) || !tt.trim()) add(0.95, `**Bad target text:** the gold verse is empty or a placeholder ("${cut(tt, 50)}").`)
  if (flags.some((f) => f.startsWith('fixed'))) add(0.5, `**Corrected key row (${flags.join(', ')}):** the correction itself may be wrong; check the sidenote.`)
  // The quotation appears word for word in another verse but not in the gold one: the key is wrong.
  // Search the quoted span ('…' or “…” when the source marks one) across every target verse.
  const marked = [...st.matchAll(/['‘“"]([^'’”"]{6,})['’”"]/g)].map((m) => m[1]).sort((a, b) => b.length - a.length)[0]
  const quote = spaceless(marked ?? st)
  const at = !cross && quote.length >= 8 && !spaceless(tt).includes(quote) ? targetSpaceless().findIndex((t) => t.includes(quote)) : -1
  const sibling = at >= 0 && goldRows.some((x) => x.source === r.source && x.target === target[at].ref)
  const sameBook = at >= 0 && book(target[at].ref) === book(r.target)
  if (at >= 0 && !sibling && (sameBook || quote.length >= 25)) add(sameBook ? 0.92 : 0.7, `**Key cites the wrong verse:** the ${marked ? 'quoted words appear' : 'whole source appears'} in ${target[at].ref}, not in the gold verse${book(target[at].ref) === book(r.target) ? ' (same book: a numbering or edition mismatch)' : ''}.`)
  if (lref && lj !== ti && Math.abs(lj - ti) <= 5 && book(lref) === book(r.target)) add(0.85, `**Neighbouring verse:** overlap's first pick is ${lref}, ${lj - ti > 0 ? '+' : ''}${lj - ti} from the gold verse. The note may cite a range or the wrong verse.`)
  if (lsame > 0.6) add(0.75, `**Parallel passage:** overlap prefers ${lref}, which shares ${Math.round(lsame * 100)}% of the gold verse's words. Count parallels as one slot.`)
  if (siblings >= 3) add(0.35, `**Crowded source:** ${siblings} gold links share this source unit, so they compete for the top ${K}.`)
  // Where in the pipeline it was lost.
  const best = Math.min(r.dense, r.lexical, r.chars)
  if (best <= K && r.fused > K) {
    const which = r.dense === best ? 'embedding' : r.lexical === best ? 'word overlap' : 'character overlap'
    add(0.8, `**Fusion buried it:** ${which} alone ranked it ${best}, fused ${r.fused}. Keep each list's own top hits as candidates.`)
  }
  if (r.fused <= K && r.final > K) add(0.8, e.method.rerank === 'none' ? `**Ranked but not output:** fused ${r.fused} yet missing from the output (rerank off). Possible ligatura bug; check the pool in src/link.ts.` : `**Reranker demoted it:** fused ${r.fused}, final ${fmt(r.final)}.`)
  if (r.fused > K && r.fused <= 30) add(0.55, `**Near miss (fused ${r.fused}):** inside a top-30 pool, so a reranker or judge could lift it.`)
  const p = cross ? pairOf(r) : null
  if (p && p.final <= K) add(0.9, `**Lost in translation:** within ${sl.name} the same link ranks ${p.final}; across languages bge-m3 ranks it ${r.dense}. Overlap carried it; a gloss would bring it back.`)
  else if (p && p.final <= 30) add(0.75, `**Weak in both:** within ${sl.name} it ranks ${p.final}, across languages ${r.dense}.`)
  else if (p) add(0.85, `**Hard in any language:** within ${sl.name} it ranks ${fmt(p.final === Infinity ? p.fused : p.final)} too, so the link itself is loose, allusive or wrong; translation isn't the main cause.`)
  if (cross) {
    add(p ? 0.4 : r.dense <= 100 ? 0.6 : 0.7, `**Cross-language, embedding only:** bge-m3 ranked it ${r.dense}; no overlap list can help. Matching through a translation (\`--gloss\`) or a tuned embedder would.`)
  } else if (shared.length === 0) {
    add(0.7, `**No shared words:** paraphrase or allusion; only the embedding (rank ${r.dense}) can see it.`)
  } else if (shared.length <= 2) {
    add(0.6, `**Thin overlap:** shares only ${shared.join(', ')}. ${r.chars < r.lexical ? 'Character n-grams did better, so inflection or spelling is in the way.' : 'Likely a loose or memory quotation.'}`)
  }
  if (!cross && shared.length > 2 && r.lexical > 100 && Number.isFinite(r.lexical)) add(0.5, `**Shared words are common:** ${shared.length} shared (${shared.slice(0, 6).join(', ')}) but overlap ranks it ${fmt(r.lexical)}; they're too frequent to count.`)
  if (r.lexical === Infinity && !cross && shared.length > 0) add(0.45, `**Stems disagree:** the words match folded but not stemmed, or fall under the minimum key length.`)
  if (tw > 60 && tw > 4 * sw) add(0.55, `**Long target (${tw} words against ${sw}):** the quotation is a small part of the unit, which dilutes both scores.`)
  if (sw <= 4) add(0.5, `**Short source (${sw} content words):** too little signal for any list.`)
  if (r.fused > 1000) add(0.4, `**Off the map (fused ${r.fused}):** likely a story-level or thematic allusion, or a wrong key row.`)
  if (!H.length) add(0.3, `**No rule fired:** read the pair.`)
  H.sort((a, b) => b.score - a.score)
  return { st, tt, shared, sw, tw, lref, flags, hyp: H.slice(0, 3) }
}

const name = basename(dir.replace(/\/$/, ''))
const out = [
  `## ${name}`,
  '',
  `${sl.name} → ${tl.name}. ${misses.length} of ${e.scored} scored links outside the top ${K} (${e.method.embed}, rerank ${e.method.rerank}, neighbours ${e.method.neighbours}). Ranked nearest-first: the top of the list is the easiest to recover.`,
  '',
]
const all = misses.sort((a, b) => a.fused - b.fused).map((r) => [r, explain(r)])
// Tally each miss's leading hypothesis, so the section opens with its causes ranked.
const label = (h) => h.text.match(/^\*\*([^:(*]+)/)[1].trim()
const tally = new Map()
for (const [, x] of all) tally.set(label(x.hyp[0]), (tally.get(label(x.hyp[0])) ?? 0) + 1)
out.push('| Leading hypothesis | Misses |', '|---|---|', ...[...tally].sort((a, b) => b[1] - a[1]).map(([k, n]) => `| ${k} | ${n} |`), '')
for (const [r, x] of all) {
  out.push(
    `### ${r.source} → ${r.target}`,
    '',
    `- **Ranks:** fused ${fmt(r.fused)}, final ${fmt(r.final)}; embedding ${fmt(r.dense)}, words ${fmt(r.lexical)}, characters ${fmt(r.chars)}.`,
    `- **Source:** ${cut(x.st)}`,
    `- **Gold:** ${cut(x.tt)}`,
    ...(x.lref && x.lref !== r.target ? [`- **Overlap's first pick:** ${x.lref}: ${cut(target[tIdx.get(x.lref)].text)}`] : []),
    ...(cross ? [] : [`- **Shared words (${x.shared.length}):** ${x.shared.slice(0, 12).join(', ') || 'none'}`]),
    ...x.hyp.map((h, i) => `${i + 1}. ${h.text}`),
    '',
  )
}
console.log(out.join('\n'))
