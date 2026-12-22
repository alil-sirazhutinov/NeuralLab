import {env} from 'cloudflare:workers'
import {session,query} from '../../session'
import {z} from 'zod'
export const dynamic='force-dynamic'
const labs=z.enum(['train','vision','language','generate'])
const settings=z.object({ru:z.string().max(250),en:z.string().max(250),featured:labs})
const snapshot=z.object({
 completed:z.array(z.string().regex(/^[a-z0-9/-]{1,60}$/)).max(150),
 favorites:z.array(z.string().regex(/^[a-zA-Z0-9_.:/-]{1,128}$/)).max(200),
 experiments:z.array(z.object({id:z.string().uuid(),title:z.string().min(1).max(160),time:z.string().datetime({offset:true}),data:z.object({lab:labs,version:z.literal(1)}).passthrough()})).max(40)
})
function json(body:unknown,status=200){return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})}
async function context(req:Request){
 const user=await session(req)
 const admin=user?.admin===true
 const key=user?'notebooks/local-'+user.id+'.json':''
 return {user,key,admin,store:env.BUCKET!}
}
export async function GET(req:Request){
 const {user,key,admin,store}=await context(req)
 if(new URL(req.url).searchParams.has('stats')){
   if(!admin)return json({},403)
   let cursor:string|undefined, profiles=0,experiments=0,completed=0, favorites=0
   do{
     const page:R2Objects=await store.list({prefix:'notebooks/',cursor,include:['customMetadata']} as R2ListOptions)
     for(const obj of page.objects){
       profiles++
       experiments+=Number(obj.customMetadata?.experiments||0)
       completed+=Number(obj.customMetadata?.completed||0)
       favorites+=Number(obj.customMetadata?.favorites||0)
     }
     cursor=page.truncated?page.cursor:undefined
   }while(cursor)
   const [auth]=await query(`SELECT current_setting('server_version_num')::integer / 10000 AS major,
    count(*)::int AS accounts, coalesce(sum(active_sessions),0)::int AS sessions FROM neurallab.account_activity`)
   return json({profiles,experiments,completed,favorites,...auth})
 }
 const [backup,notice]=await Promise.all([key?store.get(key):null,store.get('settings.json')])
 return json({name:user?.name??null,id:user?.id,created:user?.created,expires:user?.expires,admin, data:await backup?.json(),etag:backup?.etag??'',settings:await notice?.json(),revision:notice?.etag??''})
}
export async function POST(req:Request){
 const {user,key,admin,store}=await context(req)
 if(!user)return json({},401)
 if(req.headers.get('x-neurallab')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return json({},403)
 if(Number(req.headers.get('content-length'))>6000000)return json({},413)
 const body=await req.json().catch(()=>null) as {id?:string;etag?:string;settings?:unknown;data?:unknown}|null
 if(!body||typeof body.etag!=='string')return json({},400)
 if(body.id!==user.id)return json({},409)
 const edit=body.settings!==undefined
 if(edit&&!admin)return json({},403)
 const result=edit?settings.safeParse(body.settings):snapshot.safeParse(body.data)
 if(!result.success)return json({},422)
 const value=result.data
 const meta='completed' in value?{completed:String(value.completed.length),experiments:String(value.experiments.length),favorites:String(value.favorites.length)}:undefined
 const data=JSON.stringify(value)
 if(data.length>5500000)return json({},413)
 const file=await store.put(edit?'settings.json':key,data,{customMetadata:meta,onlyIf:body.etag?{etagMatches:body.etag}:{etagDoesNotMatch:'*'}})
 return file?json({etag:file.etag}):json({},409)
}
