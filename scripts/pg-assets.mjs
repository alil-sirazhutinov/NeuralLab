import {cp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
const base = 'node_modules/@electric-sql/pglite/dist'
await mkdir('public/pg/worker',{recursive:true})
for (const name of [...await readdir(base),'worker/index.js']) {
  if(name.endsWith('.js')) await cp(base+'/'+name, 'public/pg/'+name)
  if(/\.(wasm|data)$/.test(name)){
    await writeFile('public/pg/'+name+'.bin',gzipSync(await readFile(base+'/'+name),{level:9}))
    await rm('public/pg/'+name,{force:true})
  }
}
await cp(base+'/../LICENSE','public/pg/LICENSE.txt')
await cp('db/schema.sql','public/schema.sql')
