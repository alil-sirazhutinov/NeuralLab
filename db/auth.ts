import {compareSync,hashSync} from 'bcryptjs'

export type Query=(sql:string,args?:unknown[])=>Promise<Record<string,any>[]>
export type Identity={id:string,name:string,created:string,admin:boolean,expires:number}
export async function digest(text:string){
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
 return Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function currentKey(req:Request){
 const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-nlab=([a-f0-9-]{72})(?:;|$)/)?.[1]
 return token?digest(token):null
}
export async function lookup(query:Query,key:string){
 const [row]=await query(`SELECT a.id,a.login AS name,a.created_at AS created,a.is_admin AS admin,
 (extract(epoch from s.expires_at)*1000)::float8 AS expires
 FROM neurallab.sessions s JOIN neurallab.accounts a ON a.id=s.account_id
 WHERE s.token_hash=$1 AND s.expires_at>now()`,[key])
 return (row as Identity)||null
}
async function allow(query:Query,bucket:string,max:number){
 const [row]=await query(`INSERT INTO neurallab.limits AS l VALUES($1,1,now()+interval '10 minutes')
 ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN l.resets_at<=now() THEN 1 ELSE l.attempts+1 END,
 resets_at=CASE WHEN l.resets_at<=now() THEN EXCLUDED.resets_at ELSE l.resets_at END
 RETURNING attempts`,[bucket])
 return row.attempts<=max
}
const ttl=14*86400
function reply(status:number,cookie?:string){
 const headers=new Headers({'Cache-Control':'private, no-store'})
 if(cookie!==undefined)headers.set('Set-Cookie','__Host-nlab='+cookie+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(cookie?ttl:0))
 return Response.json({ok:status===200},{status,headers})
}
export async function authenticate(req:Request,query:Query){
 if(req.headers.get('x-neurallab')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return reply(403)
 if(Number(req.headers.get('content-length'))>4096)return reply(413)
 const body=await req.json().catch(()=>null) as Record<string,unknown>|null
 if(!body)return reply(400)
 const {action,login,password}=body
 const old=await currentKey(req)
 if(action==='logout'){
   if(old)await query('DELETE FROM neurallab.sessions WHERE token_hash=$1',[old])
   return reply(200,'')
 }
 if((action!=='register'&&action!=='login')||typeof login!=='string'||typeof password!=='string'||password.length<12||password.length>128)return reply(400)
 const name=login.trim().normalize('NFC')
 if(!/^[a-zа-яё0-9][a-zа-яё0-9_.-]{2,31}$/iu.test(name))return reply(400)
 const normalized=name.toLowerCase(),ip=req.headers.get('cf-connecting-ip')
 if(!(await query("SELECT 1 FROM neurallab.migrations WHERE version='r2-v1'")).length)return reply(503)
 if(ip&&!await allow(query,'ip/'+await digest(ip),60))return reply(429)
 if(!await allow(query,'name/'+await digest(normalized),12))return reply(429)
 const input=await digest('NeuralLab password v1:'+password)
 const token=crypto.randomUUID()+crypto.randomUUID(),key=await digest(token)
 if(action==='register'){
   if(normalized==='admin')return reply(409)
   const result=await query(`WITH added AS (
    INSERT INTO neurallab.accounts(login,login_key,password_hash) VALUES($1,$2,$3)
    ON CONFLICT(login_key) DO NOTHING RETURNING id
   ), issued AS (
    INSERT INTO neurallab.sessions SELECT $4,id,now()+interval '14 days' FROM added RETURNING account_id
   ), removed AS (
    DELETE FROM neurallab.sessions WHERE token_hash=$5 AND EXISTS(SELECT 1 FROM issued)
   ) SELECT account_id FROM issued`,[name,normalized,hashSync(input,11),key,old])
   if(!result.length)return reply(409)
 }else{
   const [user]=await query('SELECT id,password_hash FROM neurallab.accounts WHERE login_key=$1',[normalized])
   if(!compareSync(input,user?.password_hash||'$2b$11$1WuxhI4aBm1MP7H5d0NNYeLkdkG7NYiuQ.IaB0Wf02I172.lY45tu')||!user)return reply(401)
   await query(`WITH removed AS (DELETE FROM neurallab.sessions WHERE token_hash=$1 OR expires_at<=now()),
    cleared AS (DELETE FROM neurallab.limits WHERE resets_at<=now())
    INSERT INTO neurallab.sessions VALUES($2,$3,now()+interval '14 days')`,[old,key,user.id])
 }
 return reply(200,token)
}
