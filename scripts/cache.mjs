import { writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
const dir = process.argv[2] || 'dist'
const files = (await readdir(dir, { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && !['offline-worker.js', 'metadata.json'].includes(f.name))
  .map((f) => '/' + path.relative(dir, path.join(f.parentPath, f.name)).split(path.sep).join('/'))
const name = 'ledgerly-' + createHash('sha256').update(files.sort().join('')).digest('hex').slice(0, 16)
const code = `const name=${JSON.stringify(name)},urls=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(urls))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('ledgerly-')&&k!==name)await caches.delete(k);await clients.claim()})()))
self.addEventListener('fetch',e=>{
const url=new URL(e.request.url)
if(e.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return
const key=url.pathname==='/'?'/index.html':url.pathname
if(urls.includes(key))e.respondWith(caches.open(name).then(async c=>await c.match(key)||fetch(e.request)))
})`
await writeFile(path.join(dir, 'offline-worker.js'), code)
