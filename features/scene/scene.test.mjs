import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,propagate,camera,home,minActivation} from './model.ts'

test('15 neurons, 53 weighted connections. Y reacts only to its own and upstream parameters.',()=>{
  const net=seed(),initial=propagate(net)
  assert.equal(net.flat().length,15)
  assert.equal(net.flat().reduce((s,n)=>s+n.weights.length,0),53)
  for(const [l,layer] of initial.entries()){
    if(!l)continue
    for(const n of layer){
      const expected=n.weights.reduce((s,w,i)=>s+w*initial[l-1][i].value,n.bias)
      assert.ok(Math.abs(n.sum-expected)<1e-12)
      assert.ok(Math.abs(n.value-1/(1+Math.exp(-expected)))<1e-12)
    }
  }
  assert.ok(initial[3][0].value<minActivation)
  net[3][0].bias=2
  const raised=propagate(net)
  assert.ok(raised[3][0].value>=minActivation)
  assert.deepEqual(initial.slice(0,3),raised.slice(0,3))
  net[0][0].input=0
  assert.notEqual(propagate(net)[3][0].value,raised[3][0].value)
})

test('camera starts with every node in bounds without overlap on desktop and phone',()=>{
  for(const [w,h] of [[1000,490],[600,425],[354,265],[280,244]]) {
    const project=camera(w,h,home),nodes=seed().flat().map(x=>project(x.position))
    for(const [i,n] of nodes.entries()){
      assert.ok(Math.min(n.x,n.y,w-n.x,h-n.y)>15)
      for(const m of nodes.slice(i+1))assert.ok(Math.hypot(n.x-m.x,n.y-m.y)>18)
    }
  }
})
