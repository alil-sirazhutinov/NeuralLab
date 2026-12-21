export const side=128
export const kernels=[
  [0,-1,0,-1,4,-1,0,-1,0],[-1,0,1,-2,0,2,-1,0,1],[-1,-2,-1,0,0,0,1,2,1],
  [1,2,1,2,4,2,1,2,1],[0,-1,0,-1,5,-1,0,-1,0]
]
export function pixel(a:number[],x:number,y:number) {
  return a[Math.min(side-1,Math.max(0,y))*side+Math.min(side-1,Math.max(0,x))]
}
export function conv(a:number[],filter:number,intensity:number){
  const k=kernels[filter]
  return a.map((_,i)=>{
    const x=i%side,y=Math.floor(i/side)
    let sum=0
    for(let j=0;j<9;j++) sum+=k[j]*pixel(a,x+j%3-1,y+Math.floor(j/3)-1)
    if(filter===3)sum/=16
    if(filter<3)sum=Math.abs(sum)
    return Math.max(0,Math.min(255,Math.round(sum*intensity)))
  })
}
export function planet() {
  return Array.from({length:side*side},(_,i)=>{
    const x=(i%side-side/2)/side, y=(Math.floor(i/side)-side/2)/side
    const u=.946*x-.324*y,v=.324*x+.946*y
    const z=Math.sqrt(.285**2-u*u-v*v)
    const r=Math.hypot(u,4.8*v)
    if((!z||v>0)&&r>.36 && r<.49 && Math.abs(r-.444)>.008) return Math.round(146+42*Math.sin(430*r))
    if(z) {
      const light=Math.max(0,(-.7*u-.55*v+.44*z)/.285)
      const h=v+.13*z
      return Math.round(20+(194+18*Math.cos(115*h)+14*Math.cos(h*48))*Math.sqrt(light))
    }
    const hash=Math.sin(i*1.325+149)*4935
    return hash-Math.floor(hash)>.996 ? 170 : 6
  })
}

export type XY=[number,number]
export type Shape=0|1|2
const dist=([x,y]:XY,[u,v]:XY)=>Math.hypot(x-u,y-v)

export function stroke(a:number[],from:XY,to:XY) {
  const count=Math.ceil(dist(from,to))||1
  for(let n=0;n<=count;n++){
    const u=Math.round(from[0]+(to[0]-from[0])*n/count)
    const v=Math.round(from[1]+(to[1]-from[1])*n/count)
    for(let x=u-2;x<=u+2;x++)for(let y=v-2;y<=v+2;y++)
      if(x>=0&&x<side&&y>=0&&y<side&&(x-u)**2+(y-v)**2<=5)a[y*side+x]=255
  }
}

// Normalise translation and scale. Histogram votes are bilinearly interpolated.
function vector(a:number[]) {
  let left=side, top=side, right=0,bottom=0
  for(let i=0;i<a.length;i++) if(a[i]>90){
    const x=i%side, y=Math.floor(i/side)
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(Math.min(right-left,bottom-top)<15)return null
  const bins=Array<number>(100).fill(0)
  for(let i=0;i<a.length;i++)if(a[i]>90){
    const u=.5+8*(i%side-left)/(right-left),v=.5+8*(Math.floor(i/side)-top)/(bottom-top)
    for(let j=Math.floor(v);j<=Math.ceil(v);j++)for(let k=Math.floor(u);k<=Math.ceil(u);k++)
      bins[j*10+k]+=(1-Math.abs(v-j))*(1-Math.abs(u-k))
  }
  const norm=Math.hypot(...bins)
  return bins.map(x=>x/norm)
}

export function pattern(label:number,rot=0,ratio=1){
  const a=Array<number>(side*side).fill(0)
  const verts:XY[]=label===0?Array.from({length:64},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]):
    label===1 ? [[-1,-1],[1,-1],[1,1],[-1,1]] : [[0,-1],[1,1],[-1,1]]
  const coords=verts.map(([x,y]):XY=>[
    64+39*(ratio*x*Math.cos(rot)-y*Math.sin(rot)),
    64+39*(ratio*x*Math.sin(rot)+y*Math.cos(rot))
  ])
  coords.forEach((v,i)=>stroke(a,v,coords[(i+1)%coords.length]))
  return a
}
let bank:{v:number[],label:number}[]|undefined
export function classify(a:number[]) {
  const target=vector(a)
  if(!target)return null
  if(!bank) {
    bank=[]
    for(let label=0;label<3;label++)for(let i=-3;i<=3;i++) for(const ratio of [.8,1,1.14])
      bank.push({label,v:vector(pattern(label,i*.055,ratio))!})
  }
  const nearest=bank.map(({v,label})=>({label,score:v.reduce((s,x,i)=>s+x*target[i],0)}))
    .sort((a,b)=>b.score-a.score).slice(0,7)
  const votes=[0,0,0]
  nearest.forEach(({label})=>votes[label]++)
  return {votes,best:votes.indexOf(Math.max(...votes)),similarity:nearest[0].score}
}
