import {env} from 'cloudflare:workers'
export async function digest(value:string){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function currentKey(req:Request){
 const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-nlab=([a-f0-9-]{72})(?:;|$)/)?.[1]
 return token?'sessions/'+await digest(token):null
}
export async function session(req:Request){
 const key=await currentKey(req)
 if(!key)return null
 const user=await (await env.BUCKET!.get(key))?.json<{id:string,name:string,created:string,admin:boolean,expires:number}>()
 if(!user||user.expires<Date.now()){if(user)await env.BUCKET!.delete(key);return null}
 return user
}
