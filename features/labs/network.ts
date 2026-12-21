/** Deterministic, full batch binary classifier for the two dimensional playground. */
export type Config = {
  shape: number; width: number; depth: number; rate: number; noise: number; relu: boolean; seed: number
}
export type Point = [number, number, number]
export type Model = {
  cfg: Config; w: number[][]; m: number[][]; v: number[][]; step: number; history: [number,number][]
}
export const defaults: Config = { shape: 0, width: 6, depth: 2, rate: .03, noise: .06, relu: false, seed: 53 }

export function rng(seed: number) {
  let x = seed >>> 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return x / 4294967296
  }
}

export function sample(c: Config, n: number, validation = false) {
  const rand = rng(c.seed + (validation ? 39791 : 9251))
  const rows: Point[] = []
  for (let i=0; i<n; i++) {
    const t = rand()
    let x = rand()*1.66 - .83, y = rand()*1.66 - .83, label = i%2
    if (c.shape === 0) {
      const r = (label ? .76 : .32) + .1*(rand()-.5)
      x = r*Math.cos(2*Math.PI*t)
      y = r*Math.sin(2*Math.PI*t)
    } else if (c.shape === 1) {
      label = +(x*y > 0)
    } else if (c.shape === 2) {
      const sign = label ? -1 : 1
      x = sign*(.56*Math.cos(t*Math.PI)-.27)
      y = sign*(.64*Math.sin(t*Math.PI)-.16)
    } else {
      const angle = 1.65*Math.PI*t + label*Math.PI, r = .11 + .74*t
      x = r * Math.cos(angle)
      y = r * Math.sin(angle)
    }
    const jitter = () => c.noise * (rand()+rand()-1)
    rows.push([x+jitter(),y+jitter(),label])
  }
  return rows
}

export function make(cfg: Config): Model {
  const rand = rng(cfg.seed), w = []
  for (let l=0; l<=cfg.depth; l++) {
    const ni = l ? cfg.width : 2, no = l === cfg.depth ? 1 : cfg.width
    const radius = Math.sqrt(6/(ni+no))
    w.push(Array.from({length: (ni+1)*no}, (_,i)=> (i+1)%(ni+1) ? (2*rand()-1)*radius : 0))
  }
  const state = {cfg, w, step: 0, history: [], m: blank(w), v: blank(w)}
  measure(state, sample(cfg,200), sample(cfg,100,true))
  return state
}

export function restore(raw?: Model): Model {
  if (!raw?.cfg) return make(defaults)
  const {shape,width,depth,rate,noise,relu,seed} = raw.cfg
  if (![0,1,2,3].includes(shape) || ![4,6,8,10,12].includes(width) || ![1,2,3].includes(depth)
    || ![.003,.01,.03,.1].includes(rate) || typeof relu !== 'boolean'
    || !Number.isInteger(seed) || !Number.isFinite(noise) || noise<0 || noise>.3) return make(defaults)
  const state = make({shape,width,depth,rate,noise,relu,seed})
  for (const layers of [raw.w,raw.m,raw.v]) {
    if (!Array.isArray(layers) || layers.length !== state.w.length || layers.some((layer,i)=>
      !Array.isArray(layer) || layer.length !== state.w[i].length || !layer.every(Number.isFinite))) return state
  }
  if (!Number.isInteger(raw.step) || raw.step < 0 || !Array.isArray(raw.history) || !raw.history.length ||
    raw.history.some(h=> !Array.isArray(h) || h.length!==2 || !h.every(Number.isFinite))) return state
  return {...state,w:raw.w,m:raw.m,v:raw.v,step:raw.step,history:raw.history.slice(-240)}
}

const blank = (w: number[][]) => w.map(layer => layer.map(()=>0))
export function workspace({width,depth}: Config) {
  return [new Float64Array(2), ...Array.from({length:depth},()=>new Float64Array(width)),new Float64Array(1)]
}

export function forward(net: Model, x:number, y:number, a: Float64Array[]) {
  a[0][0]=x; a[0][1]=y
  for (let l=0; l<net.w.length; l++) {
    const input=a[l], out=a[l+1], w=net.w[l]
    let k=0
    for (let j=0;j<out.length;j++) {
      let sum=0
      for (let i=0;i<input.length;i++) sum += input[i]*w[k++]
      sum += w[k++]
      out[j] = l === net.cfg.depth ? 1/(1+Math.exp(-sum)) :
        net.cfg.relu ? Math.max(sum,0) : Math.tanh(sum)
    }
  }
  return a[a.length-1][0]
}

export function evaluate(net: Model, rows:Point[]) {
  const a=workspace(net.cfg)
  let loss=0, correct=0
  for (const [x,y,t] of rows) {
    const p = forward(net,x,y,a)
    loss -= Math.log(Math.max(1e-14,t?p:1-p))
    if (+(p>=.5)===t) correct++
  }
  return {loss:loss/rows.length, accuracy:correct/rows.length}
}

function measure(net:Model, rows:Point[], test:Point[]) {
  net.history.push([evaluate(net,rows).loss,evaluate(net,test).loss])
  if (net.history.length>240) net.history.shift()
}

export function epoch(net:Model, rows:Point[], test:Point[]) {
  const {w,m,v,cfg}=net, a=workspace(cfg), d=workspace(cfg), g=blank(w)
  for(const [x,y,t] of rows) {
    // d[l] contains the partial derivatives with respect to the pre-activation.
    d[d.length-1][0] = forward(net,x,y,a)-t
    for(let l=w.length-1;l>=0;l--) {
      d[l].fill(0)
      let k=0
      for(let j=0;j<d[l+1].length;j++) {
        const error=d[l+1][j]
        for(let i=0;i<a[l].length;i++) {
          g[l][k] += error*a[l][i]
          d[l][i] += error*w[l][k++]
        }
        g[l][k++] += error // bias
      }
      if(l>0) for(let i=0;i<a[l].length;i++) {
        const h=a[l][i]
        d[l][i] *= cfg.relu ? +(h>0) : 1-h*h
      }
    }
  }
  net.step++
  const correction1 = 1-.9**net.step, correction2 = 1-.999**net.step
  for(let l=0;l<w.length;l++) for(let i=0;i<w[l].length;i++) {
    const grad=g[l][i]/rows.length
    m[l][i]=.9*m[l][i]+.1*grad
    v[l][i]=.999*v[l][i]+.001*grad*grad
    w[l][i]-=cfg.rate * (m[l][i]/correction1)/(Math.sqrt(v[l][i]/correction2)+1e-8)
  }
  measure(net,rows,test)
}
