import 'dotenv/config'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { z } from 'zod'
import {
  post,
  saveMaster,
  initial,
  today,
  check,
  permitted,
  upgrade,
  checkFeature,
  control,
  reconcile,
} from './books.mjs'
import { backupService, restore } from './backup.mjs'
import { seed } from './seed.mjs'

const demo = process.argv.includes('--demo')
const token = () => randomBytes(32).toString('hex')
const digest = (t) => createHash('sha256').update(t).digest('hex')
async function hash(pw, salt = token()) {
  return salt + ':' + (await promisify(scrypt)(pw, salt, 64)).toString('hex')
}
let pool, cluster
const dataDir = path.resolve(process.env.LOCAL_DATA || (demo ? '.demo' : '.local'))
const storage = path.join(dataDir, demo ? 'sample' : 'business')
if (!demo && process.env.DATABASE_URL) pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
else {
  const { default: Postgres } = await import('embedded-postgres')
  const dir = dataDir
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = dir + '/key'
  if (!existsSync(file)) writeFileSync(file, token(), { mode: 0o600 })
  const config = {
    password: readFileSync(file, 'utf8'),
    user: 'ledgerly',
    port: Number(process.env.PG_LOCAL_PORT || (demo ? 55432 : 55433)),
  }
  cluster = new Postgres({
    ...config,
    databaseDir: dir + '/db',
    authMethod: 'scram-sha-256',
    autoRehydrateSymlinks: true,
    postgresFlags: ['-h', '127.0.0.1', '-k', dir],
    onLog: () => {},
  })
  if (!existsSync(dir + '/db/PG_VERSION')) await cluster.initialise()
  await cluster.start()
  pool = new pg.Pool({ ...config, database: 'postgres', host: '127.0.0.1' })
}
pool.on('error', (error) => {
  if (error.code !== '57P01') console.error('PostgreSQL connection', error.message)
})
const transaction = async (func) => {
  const c = await pool.connect()
  try {
    await c.query('begin')
    const result = await func(c)
    await c.query('commit')
    return result
  } catch (e) {
    await c.query('rollback')
    throw e
  } finally {
    c.release()
  }
}
await pool.query(`
create table if not exists workspace (id int primary key check(id=1), book jsonb not null);
create table if not exists documents (seq bigserial primary key, ref text unique, day date, body jsonb not null);
create table if not exists members (id serial primary key, name text not null, login text unique, password text, role text, active bool default true);
create unique index if not exists single_developer on members(role) where role='Developer';
create table if not exists sessions (key text primary key, member int references members, expires timestamptz);
create table if not exists requests (member int, token text, result jsonb, primary key(member,token));
create table if not exists audit (id bigserial primary key, actor text, action text, stamp timestamptz default now());
`)
if (process.env.RESTORE_FILE && !demo)
  await restore(pool, process.env.RESTORE_FILE, process.env.RESTORE_KEY)
await transaction(async (c) => {
  const old = (await c.query('select book from workspace')).rows[0]
  if (old) {
    await c.query('update workspace set book=$1', [upgrade(old.book)])
    return
  }
  const b = initial(),
    docs = []
  const pwd = demo ? token() : process.env.DEVELOPER_PASSWORD
  check(pwd?.length >= 12, 'Set DEVELOPER_PASSWORD to at least 12 characters for first launch')
  if (demo) seed(b, docs)
  await c.query('insert into members(name,login,password,role) values ($1,$2,$3,$4)', [
    demo ? 'Hamza Ali' : 'Developer',
    'developer',
    await hash(pwd),
    'Developer',
  ])
  await c.query('insert into workspace values(1,$1)', [b])
  for (const d of docs) await writeDoc(c, d)
})
function writeDoc(c, d) {
  return c.query('insert into documents(ref,day,body) values ($1,$2,$3)', [d.id, d.date, d])
}
async function docs(c) {
  return (await c.query('select body from documents order by seq')).rows.map((r) => r.body)
}
const backups = backupService(pool, storage)
const auto = () => backups.snapshot().catch((e) => console.error('Backup failed', e.message))
await auto()
setInterval(auto, 3600000).unref()
const app = express()
app.disable('x-powered-by')
app.use('/api', express.json({ limit: '2mb' }), (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
app.get('/api/config', (req, res) => res.json({ demo }))
app.post(
  '/api/login',
  rateLimit({ windowMs: 60000, limit: 30, message: { error: 'Try again in a minute' } }),
  async (req, res) => {
    const user = (
      await pool.query('select * from members where login=$1 and active', [
        demo && req.body.demo ? 'developer' : String(req.body.login),
      ])
    ).rows[0]
    if (
      !user ||
      (!(demo && req.body.demo) &&
        !timingSafeEqual(
          Buffer.from(user.password),
          Buffer.from(await hash(String(req.body.password).slice(0, 256), user.password.split(':')[0])),
        ))
    )
      return res.status(401).json({ error: 'Incorrect login or password' })
    const session = token()
    await pool.query("insert into sessions values($1,$2,now()+interval '12 hours')", [
      digest(session),
      user.id,
    ])
    res.json({ session })
  },
)
app.use('/api', async (req, res, next) => {
  req.key = digest(req.get('Authorization') || '')
  req.actor = (
    await pool.query(
      'select id,name,login,role from members join sessions on member=id where active and key=$1 and expires>now()',
      [req.key],
    )
  ).rows[0]
  if (!req.actor) return res.status(401).json({ error: 'Please sign in' })
  next()
})
app.post('/api/logout', async (req, res) => {
  await pool.query('delete from sessions where key=$1', [req.key])
  res.json({})
})
app.get('/api/state', async (req, res) => {
  res.json(
    await transaction(async (c) => {
      await c.query('set transaction isolation level repeatable read')
      const dev = req.actor.role === 'Developer'
      return {
        ...(await c.query('select book from workspace')).rows[0].book,
        docs: await docs(c),
        me: req.actor,
        today: today(),
        demo,
        users: dev
          ? (await c.query('select id,name,login,active,role from members order by id')).rows
          : [],
        backups: dev ? await backups.list() : [],
        audit: dev ? (await c.query('select * from audit order by id desc limit 200')).rows : [],
      }
    }),
  )
})
app.post('/api/save', async (req, res) => {
  const { scope, data } = req.body,
    actor = req.actor
  check(
    scope === 'profile' || permitted(actor, scope === 'document' ? data.type : scope),
    'Access denied',
  )
  const result = await transaction(async (c) => {
    const b = (await c.query('select book from workspace where id=1 for update')).rows[0].book
    checkFeature(b, scope)
    const requestId = req.body.requestId
    if (requestId) {
      z.string().uuid().parse(requestId)
      const previous = (
        await c.query('select result from requests where member=$1 and token=$2', [actor.id, requestId])
      ).rows[0]
      if (previous) return previous.result
    }
    let action = scope,
      ref
    if (scope === 'control') {
      control(b, data)
      action = 'Workspace controls changed'
    } else if (scope === 'backup') {
      ref = await backups.snapshot(true)
      action = 'Backup created'
    } else if (scope === 'match') {
      reconcile(b, await docs(c), data)
      action = 'Reconciliation · ' + data.transaction
    } else if (scope === 'profile') {
      const name = z.string().trim().min(1).max(70).parse(data.name)
      await c.query('update members set name=$1 where id=$2', [name, actor.id])
      if (data.password) {
        const pw = z.string().min(12).max(128).parse(data.password)
        const current = (await c.query('select password from members where id=$1', [actor.id])).rows[0]
          .password
        check(
          (await hash(String(data.current), current.split(':')[0])) === current,
          'Current password is incorrect',
        )
        await c.query('update members set password=$1 where id=$2', [await hash(pw), actor.id])
        await c.query('delete from sessions where member=$1 and key<>$2', [actor.id, req.key])
      }
    } else if (scope === 'document') {
      const d = post(b, await docs(c), data, actor)
      await writeDoc(c, d)
      ref = d.id
      action = d.type + ' · ' + d.id
    } else if (scope === 'user') {
      if (data.id && data.role) {
        const role = z.enum(['Staff', 'Accountant', 'Viewer']).parse(data.role)
        const r = await c.query(
          "update members set role=$1 where id=$2 and role<>'Developer' returning login",
          [role, data.id],
        )
        check(r.rowCount, 'Developer role is fixed')
        await c.query('delete from sessions where member=$1', [data.id])
        action = 'Role · ' + role + ' · ' + r.rows[0].login
      } else if (data.id) {
        const r = await c.query(
          "update members set active=not active where id=$1 and role <> 'Developer' returning login",
          [data.id],
        )
        check(r.rowCount, 'Developer cannot be disabled')
        await c.query('delete from sessions where member=$1', [data.id])
        action = 'Access changed · ' + r.rows[0].login
      } else {
        const u = z
          .object({
            name: z.string().trim().min(1).max(70),
            login: z.string().regex(/^[a-z0-9._-]{3,50}$/),
            role: z.enum(['Accountant', 'Staff', 'Viewer']),
            password: z.string().min(10).max(128),
          })
          .parse(data)
        await c.query('insert into members(name,login,password,role) values($1,$2,$3,$4)', [
          u.name,
          u.login,
          await hash(u.password),
          u.role,
        ])
        action = 'User added · ' + u.login
      }
    } else if (scope === 'company') {
      b.company = z.string().trim().min(1).max(60).parse(data.name)
    } else if (scope === 'columns') {
      const name = z
        .string()
        .regex(/^[a-zA-Z0-9 &]{1,60}$/)
        .parse(data.name)
      const key = z.string().max(100)
      b.columns[name] = z
        .object({
          hidden: z.array(key),
          order: z.array(key),
          extra: z.array(key).max(50),
          values: z.record(key, z.string().max(300)),
        })
        .parse(data.config)
    } else {
      const entry = saveMaster(b, scope, data)
      ref = entry.id
      action += ' · ' + entry.name
    }
    await c.query('update workspace set book=$1', [b])
    await c.query('insert into audit(actor,action) values($1,$2)', [actor.name, action])
    if (requestId) await c.query('insert into requests values($1,$2,$3)', [actor.id, requestId, { ref }])
    return { ref }
  })
  res.json(result)
})
app.get('/favicon.ico', (req, res) => res.sendFile(path.resolve('assets/icon.png')))
app.use(express.static(process.env.WEB_DIR || 'dist'))
app.use((e, req, res, next) => {
  if (e instanceof z.ZodError)
    return res.status(400).json({ error: e.issues[0].path.join(' ') + ' · ' + e.issues[0].message })
  if (e.code === '23505') return res.status(409).json({ error: 'This entry already exists' })
  if (!e.status) console.error(e.message)
  res.status(e.status || 500).json({ error: e.status ? e.message : 'Could not save. Please retry.' })
})
const server = app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () =>
  console.log('Ledgerly ready · PostgreSQL', demo ? 'Demo' : ''),
)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, async () => {
    server.close()
    await pool.end()
    await cluster?.stop()
    process.exit()
  })
