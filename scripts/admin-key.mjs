import { createHash, randomBytes } from 'node:crypto'
import { mkdir, writeFile, access } from 'node:fs/promises'
import { resolve } from 'node:path'

const dir = resolve('.data')
await mkdir(dir, { recursive: true, mode: 0o700 })
const keyFile = resolve(dir, 'admin-key.txt')
const hashFile = resolve(dir, 'admin.sha256')
const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  )
if ((await exists(keyFile)) || (await exists(hashFile))) {
  throw new Error('管理密钥文件已存在。请先将原密钥和摘要移出 .data 目录并妥善保管，再生成新密钥。')
}
const key = randomBytes(32).toString('hex')
const hash = createHash('sha256').update(key).digest('hex')
await writeFile(keyFile, key, { flag: 'wx', mode: 0o600 })
await writeFile(hashFile, hash, { flag: 'wx', mode: 0o600 })
console.log('密钥已保存在 .data/admin-key.txt。请妥善保管，切勿上传。')
console.log('服务端变量 CHRISTMAS_ADMIN_SHA256 只填写 .data/admin.sha256 中的摘要。')
