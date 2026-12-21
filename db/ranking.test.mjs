import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {rankingSQL} from './ranking.ts'
test('Parameterized ranking honors new priorities, tied scores and zero denominator',async()=>{
 const db=new PGlite()
 try{
  await db.exec(await readFile(new URL('./schema.sql',import.meta.url),'utf8'))
  await db.exec(`INSERT INTO lab_models VALUES ('a','Lab','{"id":"a"}'),('b','Lab','{"id":"b"}');
  INSERT INTO suites VALUES('x',1),('y',1);
  INSERT INTO results VALUES ('a','x',20),('a','y',80),('b','x',95),('b','y',5);`)
  const calc=async (x,y)=>(await db.query(rankingSQL,[JSON.stringify({x,y})])).rows
  assert.deepEqual((await calc(1,1)).map(r=>r.position),[1,1])
  assert.equal((await calc(2,0))[0].id,'b')
  assert.equal((await calc(0,4))[0].id,'a')
  assert.deepEqual(await calc(0,0),[])
 }finally{await db.close()}
})
