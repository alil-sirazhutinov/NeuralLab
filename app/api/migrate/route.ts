import {env} from 'cloudflare:workers'
import {query} from '../../session'
import {transfer} from '../../../db/transfer'
import {Buffer} from 'node:buffer'
import {timingSafeEqual} from 'node:crypto'
export const dynamic='force-dynamic'
async function list(prefix:string){
 const entries:string[]=[]
 let cursor:string|undefined
 do{
  const page:R2Objects=await env.BUCKET!.list({prefix,cursor})
  entries.push(...page.objects.map(item=>item.key))
  cursor=page.truncated?page.cursor:undefined
 }while(cursor)
 return entries
}
export async function POST(req:Request){
 const header=Buffer.from(req.headers.get('x-migration-key')||'')
 const expected=Buffer.from(env.MIGRATION_KEY||'')
 if(expected.length<32||header.length!==expected.length||!timingSafeEqual(header,expected))return new Response(null,{status:404})
 const store=env.BUCKET!
 try{
  const accounts=await list('accounts/'),sessions=await list('sessions/')
  const mode=await req.text()
  if(mode==='purge'){
   if(!(await query("SELECT 1 FROM neurallab.migrations WHERE version='r2-v1'")).length)return new Response(null,{status:409})
   // Delete only after explicit verification of the deployed SQL login.
   const keys=[...accounts,...sessions,...await list('rate/')]
   for(let i=0;i<keys.length;i+=500)await store.delete(keys.slice(i,i+500))
   return Response.json({removed:keys.length})
  }
  if(mode!=='transfer'||!env.ADMIN_VERIFIER)return new Response(null,{status:400})
  const users=[],tokens=[]
  for(const key of accounts)users.push(await (await store.get(key))!.json<{id:string,name:string,created:string,verifier:string}>())
  for(const key of sessions){
   const {id,expires}=await (await store.get(key))!.json<{id:string,expires:number}>()
   tokens.push({id,expires,key:key.slice('sessions/'.length)})
  }
  if(!users.some(a=>a.name==='admin'))users.push({id:crypto.randomUUID(),name:'admin',created:new Date().toISOString(),verifier:'managed'})
  const verified=await transfer(query,users,tokens,env.ADMIN_VERIFIER)
  const [unmatched]=await query(`SELECT count(*)::int AS missing FROM jsonb_to_recordset($1::jsonb) AS x(key text,id uuid,expires bigint)
   WHERE to_timestamp(expires/1000.0)>now() AND NOT EXISTS(SELECT 1 FROM neurallab.sessions WHERE token_hash=x.key AND account_id=x.id)`,[JSON.stringify(tokens)])
  const [counts]=await query('SELECT count(*)::int AS accounts,coalesce(sum(active_sessions),0)::int AS active FROM neurallab.account_activity')
  return Response.json({verified,legacy:accounts.length,missing:unmatched.missing,...counts})
 }catch(e){return Response.json({ok:false,kind:e instanceof Error?e.name:'unknown',code:(e as {code?:string})?.code},{status:500})}
}
