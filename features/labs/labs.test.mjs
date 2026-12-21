/*
 * From the project root, run node --experimental-strip-types --test features/labs/labs.test.mjs
 * (or node --test on Node.js 24+). No package installation or database required.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {make,defaults,epoch,sample,evaluate,restore} from './network.ts'
import {side,planet,conv,pattern,classify,stroke} from './pixels.ts'
import {tokens,bytes,attention,predict,trainCorpus,draw,asText} from './text.ts'

test('all four MLP tasks converge, and validation examples are distinct',()=>{
  for(let shape=0;shape<4;shape++){
    const c={...defaults,shape},m=make(c),a=sample(c,200),b=sample(c,100,true)
    assert.notDeepEqual(a.slice(0,100),b)
    const start=evaluate(m,a)
    for(let i=0;i<120;i++)epoch(m,a,b)
    assert.ok(evaluate(m,a).loss<start.loss)
    assert.ok(evaluate(m,b).accuracy>=.90)
  }
})

test('serialized optimizer state resumes exactly after JSON round trip',()=>{
  const c={...defaults,width:12,depth:3,relu:true},m=make(c),a=sample(c,200),b=sample(c,100,true)
  for(let i=0;i<250;i++)epoch(m,a,b)
  const data=JSON.stringify(m)
  assert.ok(data.length<160_000)
  const copy=restore(JSON.parse(data))
  epoch(copy,a,b)
  epoch(m,a,b)
  assert.deepEqual(copy,m)
  assert.deepEqual(restore({cfg:{shape:'?'}}),make(defaults))
})

test('constant input and 3x3 impulse have known convolution responses',()=>{
  const constant=Array(side*side).fill(100)
  for(const k of [0,1,2])assert.ok(conv(constant,k,1).every(v=>v===0))
  for(const k of [3,4])assert.deepEqual(conv(constant,k,1),constant)
  const center=side*64+64,impulse=Array(side*side).fill(0)
  impulse[center]=144
  const blur=conv(impulse,3,1)
  assert.equal(blur[center],36)
  assert.equal(blur[center+1],18)
  assert.equal(blur[center+side+1],9)
  for(const k of [0,1,2,3,4])assert.ok(conv(planet(),k,5).every(v=>v>=0&&v<=255))
})

test('k-NN recognizes outlines with perturbations outside the template set',()=>{
  for(const label of [0,1,2]) {
    const {best,similarity}=classify(pattern(label,.072,.91))
    assert.equal(best,label)
    assert.ok(similarity>.73)
  }
  const image=Array(side*side).fill(0)
  assert.equal(classify(image),null)
  // Off-centre freehand circle with jitter.
  let previous
  for(let i=0;i<=100;i++){
    const a=2*Math.PI*i/100
    const next=[53+35*Math.cos(a)+2*Math.cos(a*4),70+37*Math.sin(a)-2*Math.sin(a*3)]
    if(previous)stroke(image,previous,next)
    previous=next
  }
  const result=classify(image)
  assert.equal(result.best,0)
  assert.ok(result.similarity>=.73)
})

test('Unicode words, punctuation, UTF-8 bytes and causality',()=>{
  const phrase='Кот, cat! 🌙'
  const t=tokens(phrase)
  assert.deepEqual(t,['Кот',',','cat','!','🌙'])
  assert.deepEqual(bytes('К'),['d0','9a'])
  const {inputs,weights,outputs}=attention(t,true,.7)
  assert.deepEqual(weights[0],[1,0,0,0,0])
  assert.deepEqual(outputs[0],inputs[0])
  weights.forEach((row,i)=>{
    assert.ok(Math.abs(row.reduce((x,y)=>x+y,0)-1)<1e-10)
    assert.ok(row.slice(i+1).every(x=>x===0))
  })
  assert.ok(attention(t,false,1).weights[0][1]>0)
})

test('Markov counts, backoff, temperature and categorical sampling',()=>{
  const b=trainCorpus('a x a x a y')
  const row=predict(b,['a'],1,1)
  assert.equal(row.choices[0].p,2/3)
  assert.equal(draw(row.choices,.4),'x')
  assert.equal(draw(row.choices,.8),'y')
  assert.equal(predict(b,['oov','a'],2,1).context,'a')
  assert.equal(predict(b,['oov'],1,1).context,'')
  assert.ok(predict(b,['a'],1,.5).choices[0].p>2/3)
  assert.ok(predict(b,['a'],1,2).choices[0].p<2/3)
  assert.equal(asText(['Кот','и','птица','.']),'Кот и птица.')
})
