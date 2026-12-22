import {Client} from 'pg'
import {randomUUID} from 'node:crypto'
import {hashSync} from 'bcryptjs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {authenticate,lookup,currentKey,digest} from '../db/auth.ts'
import {transfer} from '../db/transfer.ts'

const db=new Client({host:'/tmp',database:'neurallab_auth_lab'})
await db.connect()
const schema='test_'+randomUUID().replaceAll('-','')
const sandbox=sql=>sql.replaceAll('neurallab',schema)
const query=async (sql,args=[])=> (await db.query(sandbox(sql),args)).rows
try{
 await db.query('BEGIN')
 await db.query(sandbox((await readFile(new URL('../db/server.sql',import.meta.url),'utf8')).replace('BEGIN;','').replace('COMMIT;','')))
 assert.equal((await query('SELECT * FROM neurallab.migrations')).length,0)
 const password=randomUUID(),id=randomUUID(),created=new Date().toISOString()
 const verifier=hashSync(await digest('NeuralLab password v1:'+password),11)
 const users=[{id,name:'admin',created,verifier:'managed'},{id:randomUUID(),name:'Учёный',created,verifier}]
 const key=await digest(randomUUID())
 const tokens=[{key,id,expires:Date.now()+60000},{key:await digest(randomUUID()),id,expires:1}]
 for(let i=0;i<2;i++)assert.equal(await transfer(query,users,tokens,verifier),2)
 assert.equal((await lookup(query,key)).admin,true)
 assert.equal((await query('SELECT count(*)::int AS n FROM neurallab.sessions'))[0].n,1)
 let cookie=''
 const req=()=>new Request('https://example.test/api/auth',{headers:{cookie}})
 async function run(action,login,pass,status){
  const res=await authenticate(new Request('https://example.test/api/auth',{method:'POST',headers:{cookie,'x-neurallab':'1'},body:JSON.stringify({action,login,password:pass})}),query)
  assert.equal(res.status,status)
  if(status===200)cookie=res.headers.get('set-cookie').split(';')[0]
 }
 await run('login','УЧЁНЫЙ',password,200)
 assert.equal((await lookup(query,await currentKey(req()))).id,users[1].id)
 const old=await currentKey(req())
 await run('logout','','',200)
 assert.equal(await lookup(query,old),null)
 await run('register','student',password,200)
 await run('register','Student',password,409)
 await run('login','student',randomUUID(),401)
 await run('login','admin',password,200)
 assert.equal((await lookup(query,await currentKey(req()))).admin,true)
 console.log(await query('SELECT version()'),await query('SELECT login,active_sessions FROM neurallab.account_activity ORDER BY login'))
 console.log('PASS: migration, duplicate import, expiration, session, logout, signup, uniqueness, wrong password, admin')
}finally{await db.query('ROLLBACK');await db.end()}
