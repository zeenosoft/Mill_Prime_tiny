import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto'
import { mkdir, readFile, writeFile, rename, readdir, stat, unlink } from 'node:fs/promises'
import { gzipSync, gunzipSync } from 'node:zlib'
import path from 'node:path'
import { check } from './books.mjs'
const tables = ['workspace', 'documents', 'members', 'audit', 'requests']
export function backupService(pool, dir) {
  const root = path.resolve(dir, 'backups')
  const keyfile = path.resolve(dir, 'backup.key')
  let running = false
  async function key() {
    await mkdir(root, { mode: 0o700, recursive: true })
    try {
      await writeFile(keyfile, randomBytes(32), { flag: 'wx', mode: 0o600 })
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
    }
    return readFile(keyfile)
  }
  async function list() {
    await mkdir(root, { recursive: true, mode: 0o700 })
    return (await readdir(root))
      .filter((n) => /^ledger-\d+\.enc$/.test(n))
      .sort()
      .reverse()
  }
  async function snapshot(manual = false) {
    if (running) {
      check(!manual, 'Backup in progress')
      return
    }
    running = true
    const c = await pool.connect()
    try {
      await c.query('begin isolation level repeatable read read only')
      const old = await list()
      const book = (await c.query('select book from workspace')).rows[0].book
      if (
        !manual &&
        (book.features?.['Automatic backups'] === false ||
          (old.length && Date.now() - (await stat(path.join(root, old[0]))).mtimeMs < 86400000))
      ) {
        await c.query('commit')
        return
      }
      const payload = {}
      for (const t of tables) payload[t] = (await c.query('select * from ' + t)).rows
      await c.query('commit')
      const iv = randomBytes(12),
        cipher = createCipheriv('aes-256-gcm', await key(), iv)
      const encrypted = Buffer.concat([cipher.update(gzipSync(JSON.stringify(payload))), cipher.final()])
      const name = 'ledger-' + Date.now() + '.enc',
        file = path.join(root, name)
      await writeFile(file + '.part', Buffer.concat([iv, cipher.getAuthTag(), encrypted]), {
        mode: 0o600,
      })
      await rename(file + '.part', file)
      for (const n of old.slice(29)) await unlink(path.join(root, n))
      return name
    } catch (e) {
      await c.query('rollback')
      throw e
    } finally {
      running = false
      c.release()
    }
  }
  return { snapshot, list }
}
export async function restore(pool, file, keyfile) {
  const data = await readFile(file),
    dec = createDecipheriv('aes-256-gcm', await readFile(keyfile), data.subarray(0, 12))
  dec.setAuthTag(data.subarray(12, 28))
  const backup = JSON.parse(gunzipSync(Buffer.concat([dec.update(data.subarray(28)), dec.final()])))
  const c = await pool.connect()
  try {
    await c.query('begin')
    await c.query('lock table workspace in access exclusive mode')
    check(
      !(await c.query('select id from workspace')).rowCount,
      'Restore requires a fresh empty database',
    )
    for (const t of tables) {
      await c.query('insert into ' + t + ' select * from jsonb_populate_recordset(null::' + t + ',$1)', [
        JSON.stringify(backup[t]),
      ])
    }
    for (const [t, k] of [
      ['documents', 'seq'],
      ['members', 'id'],
      ['audit', 'id'],
    ])
      await c.query(
        "select setval(pg_get_serial_sequence('" +
          t +
          "','" +
          k +
          "'),coalesce(max(" +
          k +
          '),1),max(' +
          k +
          ') is not null) from ' +
          t,
      )
    await c.query('commit')
  } catch (e) {
    await c.query('rollback')
    throw e
  } finally {
    c.release()
  }
}
