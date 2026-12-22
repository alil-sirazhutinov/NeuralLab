import {env} from 'cloudflare:workers'
import {neon} from '@neondatabase/serverless'
import {currentKey,lookup,type Query} from '../db/auth'
export const query:Query=async(sql,args=[])=>{
 if(import.meta.env.DEV&&!env.DATABASE_URL){
  const {Client}=await import('pg')
  const client=new Client({host:'127.0.0.1',user:'neurallab_lab_client',database:'neurallab_auth_lab',port:5432,connectionTimeoutMillis:3000})
  await client.connect()
  try{return (await client.query(sql,args)).rows}finally{await client.end()}
 }
 if(!env.DATABASE_URL)throw Error('Missing PostgreSQL configuration')
 return neon(env.DATABASE_URL).query(sql,args)
}
export async function session(req:Request){
 const key=await currentKey(req)
 if(!key)return null
 return lookup(query,key)
}
