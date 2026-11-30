import { homedir } from 'node:os'
import { join } from 'node:path'

export const cacheDir = () => process.env.LIGATURA_CACHE ?? join(process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'ligatura')

let quiet = false
export const setQuiet = (q: boolean) => { quiet = q }

// Progress goes to stderr so stdout stays clean JSONL. Progress lines overwrite each other on a TTY.
// force: a warning that must show even with --quiet.
export function log(msg: string, progress = false, force = false) {
  if (quiet && !force) return
  if (progress && process.stderr.isTTY) process.stderr.write(`\r\x1b[K${msg}`)
  else if (!progress) process.stderr.write(`${process.stderr.isTTY ? '\r\x1b[K' : ''}${msg}\n`)
}

// Remote servers get this long per request (default 120 s; LIGATURA_TIMEOUT_MS overrides it).
const DEFAULT_TIMEOUT_MS = 120_000
const MAX_TIMEOUT_MS = 2_147_483_647 // setTimeout's limit
const MAX_BODY_BYTES = 65_536 // an error body is read this far, then the stream is cancelled
const ERROR_BODY_CHARS = 200
export function timeoutMs(): number {
  const raw = process.env.LIGATURA_TIMEOUT_MS
  if (raw === undefined || raw === '') return DEFAULT_TIMEOUT_MS
  const n = Number(raw)
  if (Number.isFinite(n) && n > 0 && n <= MAX_TIMEOUT_MS) return n
  if (!warnedTimeout) { warnedTimeout = true; log(`ligatura: LIGATURA_TIMEOUT_MS="${raw}" must be 1 to ${MAX_TIMEOUT_MS}; using ${DEFAULT_TIMEOUT_MS}`) }
  return DEFAULT_TIMEOUT_MS
}
let warnedTimeout = false

// An error body cut to one short line: a server may return a page of HTML or echo the request.
export const clip = (s: string, max = ERROR_BODY_CHARS) => {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max)}…` : t
}

// At most MAX_BODY_BYTES of a response as text; the rest of the stream is dropped.
async function readCapped(res: Response): Promise<string> {
  if (!res.body) return ''
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let n = 0
  try {
    while (n < MAX_BODY_BYTES) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      n += value.length
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BODY_BYTES))
}

// POST JSON and read JSON back. Times out (the body read included), and names the server and
// status on failure.
export async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const signal = AbortSignal.timeout(timeoutMs())
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal })
    if (!res.ok) {
      const text = await readCapped(res).catch(() => '')
      throw new Error(`${url}: ${res.status} ${clip(text)}`)
    }
    return await res.json()
  } catch (err) {
    if (signal.aborted) throw new Error(`${url}: no reply within ${timeoutMs() / 1000} s (set LIGATURA_TIMEOUT_MS, in milliseconds, to wait longer)`)
    const e = err as Error
    throw new Error(e.message.startsWith(url) ? e.message : `${url}: ${e.message}`)
  }
}

export const dot = (a: Float32Array, b: Float32Array) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

// Ranks from scores: 1 is best. Tied scores share the best rank they cover ("1, 2, 2, 4"), so
// file order never breaks a tie: thousands of zero-overlap targets all rank equal, not 1..n.
export function ranks(scores: Float32Array): Int32Array {
  const order = [...scores.keys()].sort((a, b) => scores[b] - scores[a])
  const r = new Int32Array(scores.length)
  order.forEach((j, i) => { r[j] = i > 0 && scores[j] === scores[order[i - 1]] ? r[order[i - 1]] : i + 1 })
  return r
}

// A whole number at least min, or an error naming the option.
export function checkInt(name: string, v: number | undefined, min: number): number | undefined {
  if (v === undefined) return undefined
  if (!Number.isInteger(v) || v < min) throw new Error(`${name} must be a whole number of at least ${min}, got ${v}`)
  return v
}

// Refs must be unique: a link names its passages by ref.
export function checkUnique(what: string, refs: string[]) {
  const seen = new Set<string>()
  for (const r of refs) {
    if (seen.has(r)) throw new Error(`${what}: ref "${r}" appears more than once; refs must be unique`)
    seen.add(r)
  }
}

export const RRF_K = 60

// Reciprocal rank fusion: each list adds weight / (60 + rank), weight 1 unless given. A list where
// every score is equal says nothing, so it is left out; so is a list with weight 0, unless no
// weighted list ranks anything, when the rest vote equally rather than leave every item tied.
export function fuse(...lists: Float32Array[]): Float32Array {
  return fuseWeighted(lists.map((l) => [l, 1]))
}

export function fuseWeighted(lists: [Float32Array, number][]): Float32Array {
  const ranking = lists.filter(([l]) => l.some((x) => x !== l[0]))
  const weighted = ranking.filter(([, w]) => w > 0)
  const informative = weighted.length ? weighted : ranking.map(([l]): [Float32Array, number] => [l, 1])
  if (!informative.length) return new Float32Array(lists[0]?.[0].length ?? 0)
  const rs = informative.map(([l, w]) => [ranks(l), w] as const)
  return Float32Array.from(rs[0][0], (_, j) => rs.reduce((s, [r, w]) => s + w / (RRF_K + r[j]), 0))
}

export const topK = (scores: Float32Array, k: number) => [...scores.keys()].sort((a, b) => scores[b] - scores[a]).slice(0, k)
