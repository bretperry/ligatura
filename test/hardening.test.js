// Input, network and CLI edge cases: no model downloads.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lexicalScorer } from '../dist/index.js'
import { loadUnits } from '../dist/units.js'
import { clip, postJson } from '../dist/util.js'

const tmp = () => mkdtempSync(join(tmpdir(), 'ligatura-test-'))
const cli = (...args) => spawnSync(process.execPath, [new URL('../dist/cli.js', import.meta.url).pathname, ...args], { encoding: 'utf8' })

async function withServer(handler, fn) {
  const server = createServer(handler)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  try { return await fn(`http://127.0.0.1:${server.address().port}`) } finally { server.closeAllConnections(); server.close() }
}

test('clip cuts a long body to one line', () => {
  assert.equal(clip('a\n\n b'), 'a b')
  assert.equal(clip('x'.repeat(500)).length, 201)
})

test('postJson truncates an error body', async () => {
  await withServer((_, res) => { res.statusCode = 500; res.end('<html>' + 'boom '.repeat(1000)) }, async (url) => {
    await assert.rejects(postJson(url, {}, {}), (e) => e.message.includes('500') && e.message.length < 400)
  })
})

test('postJson times out on a server that never answers', async () => {
  process.env.LIGATURA_TIMEOUT_MS = '100'
  try {
    await withServer(() => {}, async (url) => {
      await assert.rejects(postJson(url, {}, {}), /no reply within 0\.1 s/)
    })
  } finally { delete process.env.LIGATURA_TIMEOUT_MS }
})

test('postJson returns the parsed reply', async () => {
  await withServer((_, res) => { res.end('{"ok":1}') }, async (url) => {
    assert.deepEqual(await postJson(url, {}, {}), { ok: 1 })
  })
})

test('loadUnits strips a UTF-8 byte-order mark', () => {
  const f = join(tmp(), 'a.jsonl')
  writeFileSync(f, '﻿{"ref":"1","text":"hello"}\n')
  assert.equal(loadUnits(f)[0].ref, '1')
  const t = join(tmp(), 'a.txt')
  writeFileSync(t, '﻿Hello there.')
  assert.equal(loadUnits(t)[0].text, 'Hello there.')
})

test('loadUnits warns on U+FFFD', () => {
  const f = join(tmp(), 'bad.txt')
  writeFileSync(f, 'Caf� au lait.')
  const seen = []
  const orig = process.stderr.write
  process.stderr.write = (s) => { seen.push(String(s)); return true }
  try { loadUnits(f) } finally { process.stderr.write = orig }
  assert.match(seen.join(''), /U\+FFFD/)
})

test('lexicalScorer handles a unit with very many distinct words', () => {
  const big = Array.from({ length: 300_000 }, (_, i) => `w${i}x`).join(' ')
  const s = lexicalScorer(['alpha beta gamma', big]).scores('alpha beta')
  assert.equal(s.length, 2)
})

test('cli: wrong argument count gives a specific error, not the help text', () => {
  const r = cli('link', 'only-one')
  assert.equal(r.status, 2)
  assert.match(r.stderr, /link needs <source> <target>, got 1 argument/)
  assert.doesNotMatch(r.stderr, /Usage/)
  assert.match(cli('eval').stderr, /eval needs <fixture-dir>/)
  assert.match(cli('nope').stderr, /unknown command "nope"/)
})

test('cli: --help works whatever the other options say', () => {
  const r = cli('--help', '--pool', 'x', '--embed', 'nonsense')
  assert.equal(r.status, 0)
  assert.match(r.stdout, /Usage/)
})

test('cli: a bad whole number is named', () => {
  const r = cli('link', 'a', 'b', '--top', '1.5')
  assert.equal(r.status, 2)
  assert.match(r.stderr, /--top must be a whole number of at least 0, got 1\.5/)
})

test('cli: empty input and --top 0 warn', () => {
  const d = tmp()
  writeFileSync(join(d, 's.txt'), '')
  writeFileSync(join(d, 't.txt'), '')
  const r = cli('link', join(d, 's.txt'), join(d, 't.txt'), '--top', '0')
  assert.equal(r.status, 0)
  assert.match(r.stderr, /--top 0 keeps no links/)
  assert.match(r.stderr, /has no units/)
})
