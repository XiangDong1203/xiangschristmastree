import { randomUUID, randomBytes, createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import nodeHandler from '../api/letters.js'
import worker from '../server/worker.js'

for (const k of Object.keys(process.env))
  if (/^(UPSTASH_|KV_REST_|VERCEL|CHRISTMAS_)/.test(k)) delete process.env[k]
const key = () => randomBytes(32).toString('hex')
const secret = key()
const digest = createHash('sha256').update(secret).digest('hex')
const token = 'Bearer ' + secret
const tmp = await mkdtemp(join(tmpdir(), 'xiang-admin-test-'))
process.env.CHRISTMAS_DATA_DIR = tmp
const db = new DatabaseSync(':memory:')
db.exec(await readFile(new URL('../server/0000_letters.sql', import.meta.url), 'utf8'))
const d1 = {
  prepare(sql) {
    const s = db.prepare(sql)
    let args = []
    return {
      bind(...values) {
        args = values
        return this
      },
      all() {
        return { results: s.all(...args) }
      },
      run() {
        return { meta: { changes: s.run(...args).changes } }
      },
      first() {
        return s.get(...args)
      },
      sql,
    }
  },
  batch(stmts) {
    return stmts.map((s) => (s.sql.startsWith('SELECT') ? s.all() : s.run()))
  },
}
const posts = new Map(),
  owners = new Map()
let exercisedRedisAdmin = false
globalThis.fetch = async (url, opts) => {
  assert.equal(url, 'https://mock.invalid')
  assert.equal(opts.headers.Authorization, 'Bearer mocked')
  assert(!opts.body.includes(secret))
  assert(!opts.body.includes(digest))
  const [verb, lua, count, lettersKey, ownersKey, rate, id, owner, raw, limit, perMinute, at] =
    JSON.parse(opts.body)
  const result = (value) => Response.json({ result: value })
  if (verb === 'HVALS') return result([...posts.values()])
  assert.equal(verb, 'EVAL')
  assert.equal(count, '3')
  assert.match(lettersKey, /letters$/)
  assert.match(ownersKey, /owners$/)
  assert.match(lua, /cjson\.decode\(old\)\.createdAt~=ARGV\[6\]/)
  assert.match(lua, /HDEL.*KEYS\[2\].*ARGV\[1\]/)
  if (raw) {
    assert(owner && !at)
    posts.set(id, raw)
    owners.set(id, owner)
    return result('created')
  }
  if (!posts.has(id)) return result('not_found')
  if (at) {
    assert.equal(owner, '')
    exercisedRedisAdmin = true
    if (JSON.parse(posts.get(id)).createdAt !== at) return result('not_found')
  } else if (owners.get(id) !== owner) return result('forbidden')
  posts.delete(id)
  owners.delete(id)
  return result('deleted')
}
const d1Env = { DB: d1 }
const pages = 'https://xiangdong1203.github.io'
for (const platform of ['node', 'worker', 'redis']) {
  const site = platform === 'node' ? 'http://127.0.0.1:5100' : 'https://test.invalid'
  if (platform === 'redis')
    Object.assign(process.env, {
      VERCEL: '1',
      UPSTASH_REDIS_REST_URL: 'https://mock.invalid',
      UPSTASH_REDIS_REST_TOKEN: 'mocked',
    })
  const env = platform === 'worker' ? d1Env : process.env
  delete env.CHRISTMAS_ADMIN_SHA256
  const req = async (method, body, expected, auth, origin = site, host = site, overrides = {}) => {
    const headers = { host: new URL(host).host, 'content-type': 'application/json', ...overrides }
    if (platform === 'redis') headers['x-forwarded-proto'] = new URL(host).protocol.slice(0, -1)
    if (origin !== null) headers.origin = origin
    if (auth !== undefined) headers.authorization = auth
    let response
    if (platform === 'worker') {
      const request = new Request(host + '/api/letters', {
        method,
        headers,
        body: JSON.stringify(body),
      })
      response = await worker.fetch(request, env)
      if (origin === pages && auth === undefined)
        assert.equal(response.headers.get('access-control-allow-origin'), pages)
      else assert.equal(response.headers.get('access-control-allow-origin'), null)
    } else {
      const res = {
        headers: {},
        setHeader(k, v) {
          this.headers[k] = v
        },
        end(value) {
          this.body = value
        },
      }
      await nodeHandler({ method, headers, body, socket: { remoteAddress: '127.0.0.1' } }, res)
      response = new Response(res.body, { status: res.statusCode, headers: res.headers })
    }
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const text = await response.text()
    assert.equal(
      response.status,
      expected,
      platform + ' ' + method + ' ' + response.status + ' expected ' + expected + ' ' + text,
    )
    assert(!text.includes('owner') && !text.includes(secret) && !text.includes(digest))
    return JSON.parse(text)
  }
  assert.deepEqual(await req('GET', undefined, 503, token), { error: 'admin_disabled' })
  env.CHRISTMAS_ADMIN_SHA256 = digest
  const sample = () => ({ id: randomUUID(), author: '访客', message: '圣诞快乐', key: key() })
  const a = sample(),
    b = sample()
  const savedA = (await req('POST', a, 201)).letter
  const savedB = (await req('POST', b, 201, undefined, platform === 'worker' ? pages : site)).letter
  const target = { id: a.id, createdAt: savedA.createdAt }
  const all = await req('GET', undefined, 200)
  assert.equal(all.admin, undefined)
  assert.deepEqual(all.letters.map((l) => l.id).sort(), [a.id, b.id].sort())
  assert.deepEqual(await req('GET', undefined, 200, token, null), { ...all, admin: true })
  for (const bad of ['Bearer ' + key(), 'Bearer ' + digest, 'Bearer invalid', 'Basic hey', '']) {
    assert.deepEqual(await req('GET', undefined, 401, bad), { error: 'unauthorized' })
    await req('DELETE', target, 401, bad)
  }
  await req('GET', undefined, 403, token, pages)
  await req('GET', undefined, 403, token, null, site, { 'sec-fetch-site': 'cross-site' })
  await req('GET', undefined, 403, token, 'http://test.invalid', 'http://test.invalid')
  await req('POST', sample(), 405, token)
  await req('DELETE', target, 403, token, pages)
  await req('DELETE', target, 403, token, null)
  await req('DELETE', target, 400)
  await req('DELETE', { ...target, key: key(), admin: true }, 401)
  await req('DELETE', { id: a.id, key: key() }, 403)
  await req('DELETE', { id: a.id }, 400, token)
  await req('DELETE', { ...target, createdAt: '2020-01-01T00:00:00.000Z' }, 404, token)
  assert.deepEqual(await req('GET', undefined, 200), all)
  assert.deepEqual(await req('DELETE', target, 200, token), { ok: true })
  await req('DELETE', target, 404, token)
  assert.deepEqual(await req('GET', undefined, 200), { letters: [savedB] })
  assert.deepEqual(await req('DELETE', b, 200, undefined, platform === 'worker' ? pages : site), {
    ok: true,
  })
  assert.deepEqual(await req('GET', undefined, 200), { letters: [] })
  console.log(platform, 'Auth, stale selection guard, deletion, guest withdrawal and redaction OK')
}
assert(exercisedRedisAdmin && !owners.size && !posts.size)
globalThis.staticFiles = { '/admin.html': ['text/html', false, 'test'] }
const direct = await worker.fetch(new Request('https://test.invalid/admin.html'), d1Env)
assert.equal(direct.headers.get('cache-control'), 'no-store')
assert.equal(direct.headers.get('x-frame-options'), 'DENY')
assert.match(direct.headers.get('content-security-policy'), /frame-ancestors 'none'/)
for (const path of ['/admin', '/admin/']) {
  const r = await worker.fetch(new Request('https://test.invalid' + path), d1Env)
  assert.equal(r.headers.get('location'), 'https://test.invalid/admin.html')
}
console.log('Admin redirects and protection headers OK')
