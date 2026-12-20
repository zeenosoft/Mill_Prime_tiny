import * as FS from 'expo-file-system/legacy'
import * as Crypto from 'expo-crypto'
import { Platform } from 'react-native'
import {
  post,
  saveMaster,
  initial,
  control,
  reconcile,
  check,
  checkFeature,
  supplyUUID,
  permitted,
  today,
  enabled,
} from './books.mjs'
import { seed } from './seed.mjs'
export const uuid = () => Crypto.randomUUID()
supplyUUID(uuid)
const web = Platform.OS === 'web'
const clone = (x) => JSON.parse(JSON.stringify(x))
async function load(key) {
  if (web) return JSON.parse(localStorage.getItem(key) || 'null')
  const uri = FS.documentDirectory + key + '.json'
  if (!(await FS.getInfoAsync(uri)).exists) return null
  return JSON.parse(await FS.readAsStringAsync(uri))
}
async function write(key, data) {
  const value = JSON.stringify(data)
  if (web) {
    localStorage.setItem(key, value)
    return
  }
  const uri = FS.documentDirectory + key + '.json'
  await FS.writeAsStringAsync(uri + '.new', value)
  await FS.moveAsync({ from: uri + '.new', to: uri })
}
let sample
export async function localApi(path, body) {
  if (path === 'logout') return {}
  if (!sample) {
    sample = await load('ledger-sample')
    if (!sample) {
      const b = initial(),
        docs = []
      seed(b, docs)
      const me = { id: 1, role: 'Developer', name: 'Hamza Ali', login: 'developer', active: true }
      sample = { ...b, docs, me, users: [me], demo: true, local: true, audit: [], backups: [] }
      await write('ledger-sample', sample)
    }
  }
  sample.today = today()
  if (path === 'state') return sample
  const { scope, data } = body,
    b = clone(sample)
  checkFeature(b, scope)
  let ref
  if (scope === 'previewRole') {
    const target = b.users.find((u) => u.id === data.id && u.active)
    check(target && (b.me.role === 'Developer' || target.role === 'Developer'), 'Unavailable profile')
    b.me = { ...target }
    await write('ledger-sample', b)
    sample = b
    return {}
  }
  check(
    scope === 'profile' || permitted(b.me, scope === 'document' ? data.type : scope),
    'Access denied',
  )
  if (scope === 'document') ref = post(b, b.docs, data, b.me).id
  else if (scope === 'control') control(b, data)
  else if (scope === 'columns') b.columns[data.name] = data.config
  else if (scope === 'profile') {
    b.me.name = data.name
    b.users.find((u) => u.id === b.me.id).name = data.name
  } else if (scope === 'company') b.company = data.name
  else if (scope === 'match') reconcile(b, b.docs, data)
  else if (scope === 'user') {
    if (data.id) {
      const u = b.users.find((x) => x.id === data.id)
      check(u.id !== 1, 'Developer is permanent')
      if (data.role) u.role = data.role
      else u.active = !u.active
    } else {
      check(
        data.name && data.login && !b.users.some((u) => u.login === data.login),
        'Enter a unique username',
      )
      b.users.push({
        name: data.name,
        login: data.login,
        role: data.role,
        id: b.users.length + 1,
        active: true,
      })
    }
  } else if (scope === 'backup' || scope === 'restoreSample') {
    if (scope === 'restoreSample') {
      const restored = await load('sample-copy')
      check(restored, 'No snapshot')
      await write('ledger-sample', restored)
      sample = restored
      return {}
    }
    b.backups = ['ledger-' + Date.now() + '.enc']
    await write('sample-copy', b)
  } else ref = saveMaster(b, scope, data).id
  b.audit.unshift({
    id: uuid(),
    action: scope + ' · ' + (data.type || data.name || ref || ''),
    actor: b.me.name,
    stamp: new Date().toISOString(),
  })
  if (
    enabled(b, 'Automatic backups') &&
    (!b.backups[0] || Date.now() - Number(b.backups[0].slice(7, -4)) >= 86400000)
  ) {
    b.backups = ['ledger-' + Date.now() + '.enc']
    await write('sample-copy', b)
  }
  await write('ledger-sample', b)
  sample = b
  return { ref }
}
let cache = null,
  flushing
export const cached = async () => cache ?? (cache = await load('ledger-cache'))
export async function remember(state, base) {
  if (!enabled(state, 'Offline sync')) return forget()
  cache = { state, base, stamp: Date.now(), queue: [] }
  try {
    await write('ledger-cache', cache)
  } catch {
    cache = null
  }
}
export async function forget() {
  cache = null
  await write('ledger-cache', null)
}
export async function enqueue(request, base) {
  const local = await cached()
  check(local && local.base === base && enabled(local.state, 'Offline sync'), 'Reconnect to save')
  check(
    request.scope === 'document' &&
      ['Sale', 'Purchase', 'CPV', 'CRV', 'BPV', 'BRV', 'JV'].includes(request.data.type),
    'This action needs a connection',
  )
  const updated = clone(local),
    b = updated.state
  const d = post(b, b.docs, request.data, b.me)
  d.id = 'Pending-' + request.requestId.slice(0, 8)
  updated.queue.push(request)
  await write('ledger-cache', updated)
  cache = updated
  return { ref: d.id, queued: true }
}
export async function replay(api, base) {
  if (flushing) return flushing
  flushing = (async () => {
    const local = await cached()
    if (!local?.queue.length || base !== local.base) return
    const active = await api('state')
    check(active.me.id === local.state.me.id, 'Sign in as the original user to sync')
    while (local.queue.length) {
      await api('save', local.queue[0])
      local.queue.shift()
      await write('ledger-cache', local)
    }
  })().finally(() => {
    flushing = null
  })
  return flushing
}
