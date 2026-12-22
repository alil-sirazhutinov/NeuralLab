import {env} from 'cloudflare:workers'
import {hashSync,compareSync} from 'bcryptjs'
import {digest, currentKey} from '../../session'
export const dynamic='force-dynamic'
const ttl=14*86400
type User={id:string,name:string,created:string,verifier:string}
function reply(status:number,cookie?:string){
 const headers=new Headers({'Cache-Control':'private, no-store'})
 if(cookie!==undefined)headers.set('Set-Cookie','__Host-nlab='+cookie+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(cookie?ttl:0))
 return Response.json({ok:status===200},{status,headers})
}
async function allow(bucket:R2Bucket,key:string,max:number){
 const item=await bucket.get(key)
 const now=Date.now(),prev=await item?.json<{time:number,n:number}>()
 const value=prev&&now-prev.time<600000?prev:{time:now,n:0}
 if(++value.n>max)return false
 return !!await bucket.put(key,JSON.stringify(value),{onlyIf:item?{etagMatches:item.etag}:{etagDoesNotMatch:'*'}})
}
export async function POST(req:Request){
 const store=env.BUCKET!
 if(req.headers.get('x-neurallab')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return reply(403)
 if(Number(req.headers.get('content-length'))>4096)return reply(413)
 const body=await req.json().catch(()=>null) as Record<string,unknown>|null
 if(!body)return reply(400)
 const {action,login,password}=body
 if(action==='logout'){
   const key=await currentKey(req)
   if(key)await store.delete(key)
   return reply(200,'')
 }
 if(!['register','login'].includes(String(action))||typeof login!=='string'||typeof password!=='string'||password.length<12||password.length>128)return reply(400)
 const name=login.trim().normalize('NFC')
 if(!/^[a-zа-яё0-9][a-zа-яё0-9_.-]{2,31}$/iu.test(name))return reply(400)
 const normalized=name.toLowerCase(),admin=normalized==='admin'
 const account='accounts/'+await digest(normalized)
 const ip=req.headers.get('cf-connecting-ip')
 if(ip&&!await allow(store,'rate/ip/'+await digest(ip),60))return reply(429)
 if(!await allow(store,'rate/'+account,12))return reply(429)
 let record=await (await store.get(account))?.json<User>()
 const input=await digest('NeuralLab password v1:'+password)
 if(action==='register'){
  if(record||admin)return reply(409)
  record={id:crypto.randomUUID(),name,created:new Date().toISOString(),verifier:hashSync(input,11)}
  if(!await store.put(account,JSON.stringify(record),{onlyIf:{etagDoesNotMatch:'*'}}))return reply(409)
 }else{
  const fallback=(admin&&env.ADMIN_VERIFIER)||'$2b$11$1WuxhI4aBm1MP7H5d0NNYeLkdkG7NYiuQ.IaB0Wf02I172.lY45tu'
  if(!compareSync(input,admin?fallback:record?.verifier||fallback)||admin&&!env.ADMIN_VERIFIER)return reply(401)
  if(admin&&!record&&env.ADMIN_VERIFIER){
   record={id:crypto.randomUUID(),name:'admin',created:new Date().toISOString(),verifier:'managed'}
   if(!await store.put(account,JSON.stringify(record),{onlyIf:{etagDoesNotMatch:'*'}}))return reply(409)
  }
  if(!record)return reply(401)
 }
 const token=crypto.randomUUID()+crypto.randomUUID()
 const previous=await currentKey(req)
 if(previous)await store.delete(previous)
 await store.put('sessions/'+await digest(token),JSON.stringify({id:record.id,name:record.name,created:record.created,admin,expires:Date.now()+ttl*1000}))
 return reply(200,token)
}
