import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const base=process.argv[2]||'http://127.0.0.1:5173'
const login='Test_'+randomUUID().slice(0,12), password=randomUUID()
let cookie=''
async function auth(action,expected,pass=password){
 const r=await fetch(base+'/api/auth',{method:'POST',headers:{cookie,'x-neurallab':'1','content-type':'application/json'},body:JSON.stringify({login,password:pass,action})})
 console.log(action,r.status)
 assert.equal(r.status,expected)
 if(expected===200){const c=r.headers.get('set-cookie');assert.match(c,/HttpOnly/i);cookie=c.split(';')[0]}
}
async function state(){return (await fetch(base+'/api/state',{headers:{cookie}})).json()}
await auth('register',200)
const a=await state()
assert.equal(a.name,login);assert.equal(a.admin,false)
await auth('register',409)
const old=cookie
await auth('logout',200)
cookie=old;assert.equal((await state()).name,null)
await auth('login',401,randomUUID())
await auth('login',200)
assert.equal((await state()).id,a.id)
await auth('logout',200)
