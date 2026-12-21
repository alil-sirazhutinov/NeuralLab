/** A small feed-forward network with hand-set parameters. No training or inference API. */
export type XYZ=[number,number,number]
export type Node = {
  layer:number; index:number; id:string; position:XYZ
  weights:number[]; bias:number; input:number
}
export type Signal=Node & {sum:number; value:number; parts:number[]}
export type State=Signal[][]
export const target='Y'
export const minActivation=.8

const weights=[
  [[],[],[]],
  [
    [1.2,-.8,.4], [.4,.9,-1.2], [-.3,.8,.2],
    [-.9,.4,.7], [.8,-1.1,.4], [.2,.7,-.9]
  ],
  [
    [.7,-.6,.8,-1,.6,-.4],[-1.2,.7,.5,.5,-.4,.1],
    [.3,.9,-.4,.5,-.7,.3],[-.4,-1.3,1.1,.6,-.2,.5],
    [.7,.5,-.9,-1.2,.5,.7]
  ],
  [[1.1,-.8,.6,-.6,-.5]]
]
const offsets=[[0,0,0],[.1,-.6,.1,.2,-.4,.2],[-.1,-.2,.2,-.3,.5],[-.3]]

export function seed():Node[][]{
  return weights.map((rows,l)=>rows.map((w,i)=>{
    const angle=Math.PI*2*i/rows.length+[1.26,.08,-.13,0][l]
    const radius=[173,189,165,0][l]
    return {
      layer:l,index:i,id:l===3?target:['X','A','B'][l]+(i+1),
      position:[[-364,-120,118,346][l],Math.sin(angle)*radius,Math.cos(angle)*radius*(l===0?.67:.84)],
      weights:w.slice(),bias:offsets[l][i],input:l===0?[.8,.35,.65][i]:0
    }
  }))
}

export function propagate(net:Node[][]):State {
  const state:State=[]
  for(const rows of net) {
    state.push(rows.map(node=>{
      const parts=node.weights.map((w,i)=>w*state[node.layer-1][i].value)
      const sum=parts.reduce((s,x)=>s+x,node.bias)
      return {...node,parts,sum,value:node.layer===0?node.input:1/(1+Math.exp(-sum))}
    }))
  }
  return state
}

export type Camera={yaw:number,pitch:number,zoom:number}
export const home:Camera={yaw:-.47,pitch:-.19,zoom:1}
export function camera(w:number,h:number,{yaw,pitch,zoom}:Camera) {
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const scale=Math.min(w/900,h/512)*zoom
  return ([x,y,z]:XYZ)=>{
    const u=x*cy+z*sy, k=z*cy-x*sy
    const v=y*cp-k*sp, d=k*cp+y*sp
    const s=scale*1120/(1120-d)
    return {x:w*.5+u*s,y:h*.5+v*s,z:d,s}
  }
}
