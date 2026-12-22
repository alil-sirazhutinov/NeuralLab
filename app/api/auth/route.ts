import {authenticate} from '../../../db/auth'
import {query} from '../../session'
export const dynamic='force-dynamic'
export async function POST(req:Request){
 try{return await authenticate(req,query)}
 catch{return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}})}
}
