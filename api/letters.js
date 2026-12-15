import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, rmdir, stat, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const limit = 500
const perMinute = 10
const maxBytes = 4096
const statuses = {
  invalid: 400,
  unauthorized: 401,
  admin_disabled: 503,
  forbidden: 403,
  not_found: 404,
  method: 405,
  duplicate: 409,
  full: 409,
  too_large: 413,
  content_type: 415,
  rate_limit: 429,
  unavailable: 503,
}
class RequestError extends Error {}
const reject = (code) => {
  throw new RequestError(code)
}
const hash = (s) => createHash('sha256').update(s).digest('hex')
const publicLetter = ({ id, author, message, createdAt }) => ({ id, author, message, createdAt })
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// 管理权限仅来自请求头。环境变量中只存放高熵管理密钥的 SHA-256 摘要。
function requireAdmin(req, env) {
  const { host, origin, authorization } = req.headers
  const secure =
    req.socket?.encrypted || (env.VERCEL && req.headers['x-forwarded-proto'] === 'https')
  const local =
    !env.VERCEL &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) &&
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress)
  const site = req.headers['sec-fetch-site']
  if (
    !host ||
    (!secure && !local) ||
    (site && site !== 'same-origin' && site !== 'none') ||
    (origin !== undefined && origin !== (secure ? 'https://' : 'http://') + host) ||
    (!origin && req.method !== 'GET')
  )
    reject('forbidden')
  const expected = env.CHRISTMAS_ADMIN_SHA256
  if (!/^[0-9a-f]{64}$/.test(expected)) reject('admin_disabled')
  const key = /^Bearer ([a-f0-9]{64})$/.exec(authorization)?.[1]
  if (!key || !timingSafeEqual(Buffer.from(hash(key)), Buffer.from(expected)))
    reject('unauthorized')
  if (req.method !== 'GET' && req.method !== 'DELETE') reject('method')
}

// 同时兼容 Vercel 已解析的 JSON 和 Node/Vite 原生请求流。
async function parseBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
    reject('content_type')
  if (Number(req.headers['content-length']) > maxBytes) reject('too_large')
  try {
    let body = req.body
    if (body === undefined) {
      let size = 0
      const chunks = []
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        size += chunk.length
        if (size > maxBytes) {
          req.resume()
          reject('too_large')
        }
        chunks.push(chunk)
      }
      body = Buffer.concat(chunks)
    }
    if (Buffer.isBuffer(body)) body = body.toString('utf8')
    if (Buffer.byteLength(typeof body === 'string' ? body : JSON.stringify(body)) > maxBytes)
      reject('too_large')
    return typeof body === 'string' ? JSON.parse(body) : body
  } catch (err) {
    if (err instanceof RequestError) throw err
    reject('invalid')
  }
}

async function parseChange(req, admin) {
  const origin = req.headers.origin
  if (origin && !['http://' + req.headers.host, 'https://' + req.headers.host].includes(origin))
    reject('forbidden')
  const body = (await parseBody(req)) ?? {}
  const { id, key, author = '', message, createdAt } = body
  if (typeof id !== 'string' || !idPattern.test(id)) reject('invalid')
  if (admin) {
    if (
      typeof createdAt !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(createdAt)
    )
      reject('invalid')
    return { id: id.toLowerCase(), adminDeleteAt: createdAt }
  }
  if (Object.hasOwn(body, 'admin')) reject('unauthorized')
  if (typeof key !== 'string' || !/^[0-9a-f]{64}$/i.test(key)) reject('invalid')
  const owner = hash(key.toLowerCase())
  const change = { id: id.toLowerCase(), owner }
  if (req.method === 'DELETE') return change
  if (typeof author !== 'string' || typeof message !== 'string') reject('invalid')
  const name = author.trim().replace(/\s+/g, ' ')
  const text = message.trim().replace(/\r\n?/g, '\n')
  if (
    !text ||
    text.length > 300 ||
    name.length > 24 ||
    /[\x00-\x08\x0b-\x1f\x7f]/.test(name + text)
  )
    reject('invalid')
  // 仅按服务端可见的来源临时限流。信件中不记录 IP 或撤回密钥。
  const client =
    (process.env.VERCEL && req.headers['x-real-ip']) || req.socket?.remoteAddress || 'unknown'
  change.throttle = hash(client)
  change.letter = {
    id: change.id,
    author: name,
    message: text,
    createdAt: new Date().toISOString(),
  }
  return change
}

function retry(old, letter) {
  if (old.author !== letter.author || old.message !== letter.message) reject('duplicate')
  return { letter: publicLetter(old), status: 200 }
}

// 本机版只有一个文件。用同目录临时文件和 rename 提交，读者不会看到半封信。
const usage = new Map()
async function readLocal(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (err) {
    if (err.code === 'ENOENT') return []
    throw err
  }
}

// 多个本地进程（如 dev 和 preview）也须先排他取得写锁。
async function lockDirectory(lock) {
  for (let i = 0; i < 80; i++) {
    try {
      await mkdir(lock)
      return
    } catch (err) {
      if (err.code !== 'EEXIST') throw err
      const metadata = await stat(lock).catch(() => null)
      if (metadata && Date.now() - metadata.mtimeMs > 60000) await rmdir(lock).catch(() => {})
      await wait(15 + Math.random() * 25)
    }
  }
  reject('unavailable')
}

async function local(change) {
  const dir = resolve(process.env.CHRISTMAS_DATA_DIR || '.data')
  const file = join(dir, 'letters.json')
  if (!change) return { letters: (await readLocal(file)).map(publicLetter) }
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const lock = join(dir, 'letters.lock')
  const tmp = join(dir, 'letters.json.' + randomUUID() + '.tmp')
  const { letter, owner, id, throttle } = change
  await lockDirectory(lock)
  try {
    const records = await readLocal(file)
    const i = records.findIndex((row) => row.id === id)
    if (letter) {
      if (i >= 0) {
        if (records[i].owner !== owner) reject('duplicate')
        return retry(records[i], letter)
      }
      if (records.length >= limit) reject('full')
      const now = Date.now()
      for (const [client, entry] of usage) if (entry.until <= now) usage.delete(client)
      const entry = usage.get(throttle) || { count: 0, until: now + 60000 }
      if (++entry.count > perMinute) reject('rate_limit')
      usage.set(throttle, entry)
      // 时间以实际取得写锁为准，并发提交的顺序与文件中的新旧顺序一致。
      letter.createdAt = new Date(now).toISOString()
      records.unshift({ ...letter, owner })
    } else {
      if (i < 0) reject('not_found')
      if (change.adminDeleteAt) {
        if (records[i].createdAt !== change.adminDeleteAt) reject('not_found')
      } else if (records[i].owner !== owner) reject('forbidden')
      records.splice(i, 1)
    }
    await writeFile(tmp, JSON.stringify(records), { flag: 'wx', mode: 0o600, flush: true })
    await rename(tmp, file)
    return letter ? { status: 201, letter } : { ok: true }
  } finally {
    await unlink(tmp).catch(() => {})
    await rmdir(lock)
  }
}

// 云端的公开数据和撤回凭据分开保存。用 Lua 将重试、限流、容量和写入合为原子操作。
const mutate = `
local old = redis.call("HGET",KEYS[1],ARGV[1])
if old then
  if ARGV[6]~="" then
    if cjson.decode(old).createdAt~=ARGV[6] then return "not_found" end
  elseif redis.call("HGET",KEYS[2],ARGV[1]) ~= ARGV[2] then
    if ARGV[3]=="" then return "forbidden" else return "duplicate" end
  end
  if ARGV[3]~="" then return old end
  redis.call("HDEL",KEYS[1],ARGV[1])
  redis.call("HDEL",KEYS[2],ARGV[1])
  return "deleted"
end
if ARGV[3]=="" then return "not_found" end
if redis.call("HLEN",KEYS[1]) >= tonumber(ARGV[4]) then return "full" end
local count = redis.call("INCR",KEYS[3])
if count == 1 then redis.call("EXPIRE",KEYS[3],60) end
if count > tonumber(ARGV[5]) then return "rate_limit" end
redis.call("HSET",KEYS[2],ARGV[1],ARGV[2])
redis.call("HSET",KEYS[1],ARGV[1],ARGV[3])
return "created"`

async function remote(url, token, change) {
  if (!token || !url || new URL(url).protocol !== 'https:') reject('unavailable')
  const prefix = '{xiang-tree:' + (process.env.VERCEL_ENV || 'local') + '}:'
  const letters = prefix + 'letters'
  let command = ['HVALS', letters]
  if (change) {
    command = [
      'EVAL',
      mutate,
      '3',
      letters,
      prefix + 'owners',
      prefix + 'rate:' + (change.throttle || 'delete'),
      change.id,
      change.owner || '',
      change.letter ? JSON.stringify(change.letter) : '',
      String(limit),
      String(perMinute),
      change.adminDeleteAt || '',
    ]
  }
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  })
  if (!response.ok) reject('unavailable')
  const { result, error } = await response.json()
  if (error || result == null) reject('unavailable')
  if (!change)
    return {
      letters: result
        .map((value) => publicLetter(JSON.parse(value)))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id)),
    }
  if (result === 'created') return { letter: change.letter, status: 201 }
  if (result === 'deleted') return { ok: true }
  if (Object.hasOwn(statuses, result)) reject(result)
  return retry(JSON.parse(result), change.letter)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  try {
    if (!['GET', 'POST', 'DELETE'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST, DELETE')
      reject('method')
    }
    const env = process.env
    const admin = req.headers.authorization !== undefined
    if (admin) requireAdmin(req, env)
    const change = req.method === 'GET' ? null : await parseChange(req, admin)
    const upstash = env.UPSTASH_REDIS_REST_URL || env.UPSTASH_REDIS_REST_TOKEN
    const url = upstash ? env.UPSTASH_REDIS_REST_URL : env.KV_REST_API_URL
    const token = upstash ? env.UPSTASH_REDIS_REST_TOKEN : env.KV_REST_API_TOKEN
    const { status = 200, ...payload } =
      env.VERCEL || url || token ? await remote(url, token, change) : await local(change)
    if (admin && !change) payload.admin = true
    res.statusCode = status
    res.end(JSON.stringify(payload))
  } catch (err) {
    const code = err instanceof RequestError ? err.message : 'unavailable'
    if (code === 'rate_limit') res.setHeader('Retry-After', '60')
    res.statusCode = statuses[code]
    res.end(JSON.stringify({ error: code }))
  }
}
