import {PGliteWorker} from '@electric-sql/pglite/worker'
import {rankingSQL,type Place} from './ranking'
import type {Transaction} from '@electric-sql/pglite'
import catalog from '../research/models.json'
export type Model=(typeof catalog.models)[number]&{rank:number}
export type Experiment={title:string,time:string,id:string,data:any}
export type Book={completed:string[],favorites:string[],experiments:Experiment[]}
export type Settings={ru:string,en:string,featured:string}
type Account={id?:string,created?:string,expires?:number,name:string|null,admin:boolean,settings?:Settings,revision:string,etag:string,data?:Book}
const blank:Book={completed:[],favorites:[],experiments:[]}
const defaults:Settings={ru:'',en:'',featured:'train'}
export const empty={...blank,name:null as string|null,admin:false,settings:defaults,models:[] as Model[],version:'',canImport:false}
export type State=typeof empty
async function readAccount():Promise<Account>{
 const response=await fetch('/api/state',{cache:'no-store'})
 if(!response.ok)throw Error('account')
 return response.json()
}
export async function upload(value:object){
 const r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json','x-neurallab':'1'},body:JSON.stringify(value)})
 if(!r.ok)throw Error(String(r.status))
 return (await r.json() as {etag:string}).etag as string
}
async function loadBook(db:PGliteWorker|Transaction){
 return (await db.query<{snapshot:Book}>('SELECT snapshot FROM notebook')).rows[0].snapshot
}
async function restore(tx:Transaction,b:Book){
 await tx.query('INSERT INTO completions(id) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING',[b.completed])
 await tx.query('INSERT INTO bookmarks(id) SELECT id FROM lab_models WHERE id=ANY($1::text[]) ON CONFLICT DO NOTHING',[b.favorites])
 if(b.experiments.length)await tx.query(`INSERT INTO runs(id,title,lab,payload,saved_at) SELECT id,title,data->>'lab',data,time FROM jsonb_to_recordset($1::jsonb) AS x(id uuid,title text,data jsonb,time timestamptz) ON CONFLICT DO NOTHING`,[JSON.stringify(b.experiments)])
}
function createDB(guest:boolean) {
 const engine=new Worker('/postgres.js',{type:'module'})
 return new Promise<PGliteWorker>((resolve,reject)=>{
  const timeout=window.setTimeout(()=>{engine.terminate();reject(Error('PostgreSQL timeout'))},45000)
  engine.onerror=()=>{clearTimeout(timeout);reject(Error('PostgreSQL worker'))}
  PGliteWorker.create(engine,{dataDir:guest?'idb://neural-lab-v1':'memory://',id:guest?'neurallab-guest':crypto.randomUUID()})
   .then(resolve,reject).finally(()=>clearTimeout(timeout))
 })
}
export class Database{
 private db!:PGliteWorker
 private account!:Account
 private schema=''
 private pending=Promise.resolve()
 private _ready?:Promise<State>
 start(){return this._ready??=this.open()}
 private async open():Promise<State>{
  const [account,schema]=await Promise.all([readAccount(),fetch('/schema.sql').then(r=>r.text())])
  this.account=account
  this.schema=schema
  const db=this.db=await createDB(!account.name)
  await db.transaction(async tx=>{
   await tx.exec(schema)
   if(account.id)await tx.query('INSERT INTO account(id,login,created_at) VALUES($1,$2,$3)',[account.id,account.name,account.created])
   await tx.query('DELETE FROM lab_models WHERE NOT(id=ANY($1::text[]))',[catalog.models.map(m=>m.id)])
   await tx.query(`INSERT INTO lab_models(id,company,metadata)
    SELECT v->>'id',v->>'company',v FROM jsonb_array_elements($1::jsonb) v
    ON CONFLICT(id) DO UPDATE SET company=EXCLUDED.company,metadata=EXCLUDED.metadata`,[JSON.stringify(catalog.models)])
   await tx.query(`INSERT INTO suites SELECT id,weight FROM jsonb_to_recordset($1::jsonb) AS t(id text,weight numeric)
    ON CONFLICT(id) DO UPDATE SET weight=EXCLUDED.weight`,[JSON.stringify(catalog.metrics)])
   await tx.exec(`DELETE FROM results;
    INSERT INTO results SELECT m.id,s.key,s.value::numeric FROM lab_models m, jsonb_each_text(m.metadata->'scores') s`)
   if(account.id)await tx.query('INSERT INTO login_session VALUES($1,to_timestamp($2::float8/1000))',[account.id,account.expires])
   if(account.data)await restore(tx,account.data)
  })
  const models=(await db.query<{model:Model}>('SELECT model FROM leaderboard')).rows.map(r=>r.model)
  const version=(await db.query<{v:string}>("SELECT current_setting('server_version') AS v")).rows[0].v
  const canImport=!!account.name&&localStorage.getItem('nl-guest')==='1'
  const name=(await db.query<{login:string}>('SELECT login FROM account JOIN login_session ON account_id=id')).rows[0]?.login??null
  return {...await loadBook(db),models,version,name,settings:account.settings||defaults,admin:account.admin,canImport}
 }
 async change(action:(tx:Transaction)=>Promise<unknown>){
  await this.start()
  const run=this.pending.then(()=>this.db.transaction(async tx=>{
   await action(tx)
   const data=await loadBook(tx)
   if(data.experiments.length>40)throw Error('limit')
   if(this.account.name)this.account.etag=await upload({id:this.account.id,data,etag:this.account.etag})
   else localStorage.setItem('nl-guest','1')
   return data
  }))
  this.pending=run.then(()=>{},()=>{})
  return run
 }
 async importGuest(){
  const guest=await createDB(true)
  try{
   await guest.exec(this.schema)
   const backup=await loadBook(guest)
   const saved=await this.change(tx=>restore(tx,backup))
   localStorage.removeItem('nl-guest')
   return saved
  }finally{await guest.close()}
 }
 async rank(weights:Record<string,number>){
  await this.start()
  return (await this.db.query<Place>(rankingSQL,[JSON.stringify(weights)])).rows
 }
 async publish(settings:Settings){
  this.account.revision=await upload({id:this.account.id,settings,etag:this.account.revision})
 }
}
export const database=new Database()
