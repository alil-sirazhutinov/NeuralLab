import {PGlite} from './pg/index.js'
import {worker} from './pg/worker/index.js'

// The large PostgreSQL artifacts are served in gzip containers, also on hosts
// which don't enable HTTP compression for the .data MIME type.
async function unpack(name) {
  const response=await fetch('/pg/'+name+'.bin')
  if(!response.ok) throw Error('Could not load '+name)
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream)
}
async function moduleFor(name){
  return WebAssembly.compile(await (await unpack(name)).arrayBuffer())
}
await worker({init:async ({dataDir})=>{
  const [pgliteWasmModule,initdbWasmModule,fsBundle]=await Promise.all([
    moduleFor('pglite.wasm'),moduleFor('initdb.wasm'),unpack('pglite.data').then(r=>r.blob())
  ])
  return new PGlite({dataDir,pgliteWasmModule,initdbWasmModule,fsBundle})
}})
