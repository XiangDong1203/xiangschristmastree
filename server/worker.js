// A single, shared D1 tree. Public reads never select the deletion secret.
const json = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
const fail = (error, status) => json({ error }, status)
async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

async function readBody(request) {
  if (!request.body) return {}
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let text = '',
    size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 4096) {
      await reader.cancel()
      throw new RangeError('body')
    }
    text += decoder.decode(value, { stream: true })
  }
  return JSON.parse(text + decoder.decode()) || {}
}

const pagesOrigin = 'https://xiangdong1203.github.io'

function equalDigest(a, b) {
  // 输入是两个固定长度的 SHA-256 十六进制摘要。
  if (typeof crypto.subtle.timingSafeEqual === 'function') {
    const encoder = new TextEncoder()
    return crypto.subtle.timingSafeEqual(encoder.encode(a), encoder.encode(b))
  }
  // 本地标准 Web Crypto 测试环境没有 Workers 的 timingSafeEqual。
  let difference = 0
  for (let i = 0; i < 64; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return difference === 0
}

async function adminError(req, url, expected) {
  const origin = req.headers.get('origin')
  const site = req.headers.get('sec-fetch-site')
  if (
    (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) ||
    (site && site !== 'same-origin' && site !== 'none') ||
    (origin !== null && origin !== url.origin) ||
    (!origin && req.method !== 'GET')
  ) return fail('forbidden', 403)
  if (typeof expected !== 'string' || !/^[0-9a-f]{64}$/.test(expected)) return fail('admin_disabled', 503)
  const key = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization'))?.[1]
  if (!key || !equalDigest(await digest(key), expected)) return fail('unauthorized', 401)
  if (req.method !== 'GET' && req.method !== 'DELETE') return fail('method', 405)
  return null
}

async function letters(req, url, env) {
  const db = env.DB
  const admin = req.headers.has('authorization')
  if (admin) {
    const error = await adminError(req, url, env.CHRISTMAS_ADMIN_SHA256)
    if (error) return error
  }
  if (!db) return fail('unavailable', 503)
  const method = req.method
  const fields = 'id,author,message,created_at as createdAt'
  if (method === 'GET') {
    const { results } = await db
      .prepare('SELECT ' + fields + ' FROM letters ORDER BY created_at DESC,id DESC LIMIT 500')
      .all()
    return json(admin ? { letters: results, admin: true } : { letters: results })
  }
  if (method !== 'POST' && method !== 'DELETE') return fail('method', 405)
  const origin = req.headers.get('origin')
  if (origin && origin !== url.origin && origin !== pagesOrigin) return fail('forbidden', 403)
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    return fail('content_type', 415)
  if (Number(req.headers.get('content-length')) > 4096) return fail('too_large', 413)
  let body
  try {
    body = await readBody(req)
  } catch (e) {
    return e instanceof RangeError ? fail('too_large', 413) : fail('invalid', 400)
  }
  const { id, key, author = '', message } = body
  if (
    typeof id !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
  )
    return fail('invalid', 400)
  if (admin) {
    if (typeof body.createdAt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(body.createdAt))
      return fail('invalid', 400)
    const removed = await db
      .prepare('DELETE FROM letters WHERE id=? AND created_at=?')
      .bind(id, body.createdAt)
      .run()
    return removed.meta.changes ? json({ ok: true }) : fail('not_found', 404)
  }
  if (Object.hasOwn(body, 'admin')) return fail('unauthorized', 401)
  if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) return fail('invalid', 400)
  const owner = await digest(key)
  if (method === 'DELETE') {
    const removed = await db
      .prepare('DELETE FROM letters WHERE id=? AND owner_hash=?')
      .bind(id, owner)
      .run()
    return removed.meta.changes ? json({ ok: true }) : fail('forbidden', 403)
  }
  if (typeof author !== 'string' || typeof message !== 'string') return fail('invalid', 400)
  const name = author.trim().replace(/\s+/g, ' '),
    text = message.trim().replace(/\r\n?/g, '\n')
  if (!text || text.length > 300 || name.length > 24 || /[\x00-\x08\x0b-\x1f\x7f]/.test(name + text))
    return fail('invalid', 400)
  const now = Date.now(),
    minute = Math.floor(now / 60000)
  const address = req.headers.get('cf-connecting-ip') || 'shared'
  const bucket = await digest(String(minute) + '/' + address)
  const createdAt = new Date(now).toISOString()
  // Atomic cap, one-minute anonymous counter, and idempotent creation.
  const [, , added, saved, counter] = await db.batch([
    db.prepare('DELETE FROM send_limits WHERE expires <= ?').bind(now),
    db
      .prepare(
        'INSERT INTO send_limits(bucket,expires,uses) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1',
      )
      .bind(bucket, (minute + 1) * 60000),
    db
      .prepare(
        'INSERT OR IGNORE INTO letters(id,author,message,created_at,owner_hash) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM letters)<500 AND (SELECT uses FROM send_limits WHERE bucket=?)<=10',
      )
      .bind(id, name, text, createdAt, owner, bucket),
    db.prepare('SELECT ' + fields + ' FROM letters WHERE id=? AND owner_hash=?').bind(id, owner),
    db.prepare('SELECT uses FROM send_limits WHERE bucket=?').bind(bucket),
  ])
  const result = saved.results[0]
  if (result) {
    if (result.author !== name || result.message !== text) return fail('duplicate', 409)
    return json({ letter: result }, added.meta.changes ? 201 : 200)
  }
  if (counter.results[0].uses > 10) return fail('rate_limit', 429)
  if (await db.prepare('SELECT id FROM letters WHERE id=?').bind(id).first())
    return fail('duplicate', 409)
  return fail('full', 409)
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/letters') {
      const fromPages = request.headers.get('origin') === pagesOrigin && !request.headers.has('authorization')
      if (request.method === 'OPTIONS') {
        if (!fromPages) return fail('forbidden', 403)
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': pagesOrigin,
            'Access-Control-Allow-Methods': 'GET, POST, DELETE',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Max-Age': '600',
            'Vary': 'Origin',
          },
        })
      }
      let result
      try {
        result = await letters(request, url, env)
      } catch (e) {
        console.error('Letter store request failed', e.name)
        result = fail('unavailable', 503)
      }
      if (fromPages) result.headers.set('Access-Control-Allow-Origin', pagesOrigin)
      result.headers.set('Vary', 'Origin')
      return result
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 })
    if (url.pathname === '/admin' || url.pathname === '/admin/')
      return Response.redirect(new URL('/admin.html', url).href, 302)
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    const file = staticFiles[path]
    if (!file) return new Response('Not found', { status: 404 })
    const [mime, binary, value] = file
    const adminAsset = ['/admin.html', '/admin.js', '/admin.css'].includes(path)
    const cache =
      adminAsset
        ? 'no-store'
        : path === '/index.html'
        ? 'no-cache'
        : path.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=3600'
    const data =
      request.method === 'HEAD'
        ? null
        : binary
          ? Uint8Array.from(atob(value), (x) => x.charCodeAt(0))
          : value
    return new Response(data, {
      headers: {
        'Content-Type': mime,
        'Cache-Control': cache,
        ...(path === '/admin.html' ? {
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': "frame-ancestors 'none'",
        } : {}),
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': adminAsset ? 'no-referrer' : 'strict-origin-when-cross-origin',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  },
}
