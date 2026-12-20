import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
test(
  'PostgreSQL integration: credentials, role restrictions, concurrent sales, rollback and restart',
  { timeout: 150000 },
  async (t) => {
    const dir = await mkdtemp(process.cwd() + '/.testdata-')
    let proc
    const password = randomUUID()
    let restoreDir, restoreFile
    const start = async () => {
      proc = spawn(process.execPath, ['server/main.mjs'], {
        env: {
          ...process.env,
          LOCAL_DATA: restoreDir || dir,
          RESTORE_FILE: restoreFile || '',
          RESTORE_KEY: dir + '/business/backup.key',
          PORT: 3699,
          PG_LOCAL_PORT: 55699,
          DEVELOPER_PASSWORD: password,
          DATABASE_URL: '',
        },
        stdio: ['ignore', 'pipe', 'inherit'],
      })
      await new Promise((accept, reject) => {
        proc.stdout.on('data', (data) => {
          if (data.toString().includes('Ledgerly ready')) accept()
        })
        proc.once('exit', () => reject(Error('Database did not start')))
      })
    }
    const stop = async () => {
      if (proc && proc.exitCode === null) {
        proc.kill('SIGTERM')
        await once(proc, 'exit')
      }
    }
    t.after(async () => {
      await stop()
      await rm(dir, { recursive: true, force: true })
    })
    await start()
    let token = ''
    const request = async (path, data) => {
      const res = await fetch('http://127.0.0.1:3699/api/' + path, {
        method: data ? 'POST' : 'GET',
        headers: { Authorization: token, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      if (!res.ok) throw Error(result.error)
      return result
    }
    const put = async (scope, data) => (await request('save', { scope, data })).ref
    await assert.rejects(request('state'))
    await assert.rejects(request('login', { demo: true }))
    const dev = (token = (await request('login', { login: 'developer', password })).session)
    await put('user', { name: 'Staff member', login: 'tester', role: 'Staff', password })
    const vendor = await put('contact', { name: 'Vendor', kind: 'Supplier' })
    const party = await put('contact', { name: 'Buyer', kind: 'Customer' })
    const category = await put('category', { name: 'Group' })
    const item = await put('item', {
      category,
      name: 'Headset',
      sku: 'H1',
      threshold: 3,
      price: 100,
      cost: 50,
      photo: '',
    })
    const date = (await request('state')).today
    const lines = [{ item, qty: 1, price: 50 }]
    await put('document', { type: 'Purchase', party: vendor, date, lines })
    token = (await request('login', { login: 'tester', password })).session
    await assert.rejects(put('user', { id: 1 }))
    await assert.rejects(put('document', { type: 'Purchase', party: vendor, date, lines }))
    await assert.rejects(
      put('document', {
        type: 'Sale',
        party,
        date,
        lines: [...lines, { item: 'not-an-item', qty: 1, price: 2 }],
      }),
    )
    const results = await Promise.allSettled(
      [1, 2].map(() => put('document', { type: 'Sale', party, date, lines })),
    )
    assert.equal(results.filter((a) => a.status === 'fulfilled').length, 1)
    assert.match(results.find((a) => a.status === 'rejected').reason.message, /Insufficient stock/)
    await stop()
    await start()
    token = dev
    const b = await request('state')
    assert.equal(b.docs.length, 2)
    assert.equal(b.item[0].stock, 0)
    assert.equal(b.users.filter((u) => u.role === 'Developer').length, 1)
    assert.equal(b.audit.length, 7)
    const retry = {
      scope: 'document',
      requestId: randomUUID(),
      data: { type: 'Purchase', party: vendor, date, lines },
    }
    const one = await request('save', retry)
    assert.deepEqual(await request('save', retry), one)
    assert.equal((await request('state')).docs.length, 3)
    await put('control', { features: { Sales: false }, hidden: ['Prices'] })
    await assert.rejects(put('document', { type: 'Sale', party, date, lines }), /Disabled/)
    const name = await put('backup', {})
    assert.ok((await request('state')).backups.includes(name))
    await stop()
    restoreDir = dir + '/restored'
    restoreFile = dir + '/business/backups/' + name
    await start()
    token = (await request('login', { login: 'developer', password })).session
    const copy = await request('state')
    assert.equal(copy.docs.length, 3)
    assert.equal(copy.item[0].stock, 1)
    assert.equal(copy.features.Sales, false)
    assert.equal(copy.users.length, 2)
  },
)
