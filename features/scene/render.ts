import {camera, type Camera, type State, type XYZ} from './model'

type Ctx=CanvasRenderingContext2D
export type Hit={x:number;y:number;z:number;r:number;id:string}
export type SceneState={
  network:State; selected:string; connection:number; hover:string
  camera:Camera; time:number; stage:number; progress:number; motion:boolean
}
const aqua='#58ead4', blue='#5dbaf9', violet='#b39bff'
const colors=[aqua,blue,violet,aqua]
let z=308266
function random(){
  z=(Math.imul(z,1664525)+1013904223)>>>0
  return z/4294967296
}
const specks=Array.from({length:640},()=>({
  point:[(random()-.5)*1220,(random()-.5)*780,(random()-.5)*1000] as XYZ,
  size:random()**3*1.6+.32,phase:random()*Math.PI*2,color:random()>.55?'#7ecfff':'#94fff3'
}))
const flecks=Array.from({length:48},()=>{
  const a=random()*Math.PI*2, r=Math.sqrt(random())
  return [r*Math.cos(a),r*Math.sin(a),random()+.5]
})
const TAU=Math.PI*2
function circle(g:Ctx,x:number,y:number,r:number,fill:string|CanvasGradient){
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=fill;g.fill()
}
function shine(g:Ctx,x:number,y:number,r:number,color:string,power:number){
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,color)
  grad.addColorStop(.24,color+'86')
  grad.addColorStop(.62,color+'22')
  grad.addColorStop(1,color+'00')
  g.globalAlpha=power
  circle(g,x,y,r,grad)
}
function lens(g:Ctx,x:number,y:number,r:number,color:string,light:number,chosen:boolean,clock:number) {
  g.save()
  g.translate(x,y)
  g.scale(r/24,r/24)
  g.globalCompositeOperation='lighter'
  shine(g,0,0,98,color,.16+.34*light)
  shine(g,0,0,42,color,.24+.35*light)
  g.globalCompositeOperation='source-over'
  g.globalAlpha=1
  const body=g.createRadialGradient(-4,-6,1,0,0,24)
  body.addColorStop(0,color)
  body.addColorStop(.23,'#13607c')
  body.addColorStop(.58,'#091625')
  body.addColorStop(.82,'#112538')
  body.addColorStop(.95,color+'c0')
  body.addColorStop(1,'#e1fff5')
  circle(g,0,0,24,body)
  g.globalCompositeOperation='lighter'
  const dt=clock*.15
  g.save()
  g.rotate(dt)
  for(const [a,b,size] of flecks){
    g.globalAlpha=.16+Math.abs(b)*.6
    circle(g,22*a,22*b,.47*size,color)
  }
  g.restore()
  for(let i=0;i<4;i++){
    const a=dt*(i%2?1:-1)+i*1.9
    g.strokeStyle=i===3?'#dcecff':color
    g.globalAlpha=.7
    g.lineWidth=i===3?.5:.8
    g.beginPath();g.ellipse(0,0,21,5+Math.sin(a)*3,a,0,TAU);g.stroke()
    circle(g,Math.cos(a)*21,Math.sin(a)*21,1.3,'#cef4ff')
  }
  shine(g,0,0,21,color,.68+.31*light)
  g.globalAlpha=.73+.22*light
  circle(g,0,0,3.8+light*2,'#efffff')
  g.strokeStyle='white';g.lineWidth=1.6
  g.beginPath();g.arc(0,0,23,3.7,4.87);g.stroke()
  if(chosen){
    g.strokeStyle=color
    g.lineWidth=.9
    g.globalAlpha=.57
    g.beginPath();g.arc(0,0,31,0,TAU);g.stroke()
    g.lineWidth=2;g.globalAlpha=.98
    for(let i=0;i<4;i++){
      const angle=TAU*i/4+clock*.18
      g.beginPath();g.arc(0,0,35,angle-.2,angle+.2);g.stroke()
    }
  }
  g.restore()
}
const frac=(v:number)=>v-Math.floor(v)
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t

/** Geometry and camera live in 3D. The canvas only receives projected coordinates. */
export function render(g:Ctx,w:number,h:number,state:SceneState):Hit[] {
  const {network,selected,connection,hover,time,stage,progress,motion}=state
  g.clearRect(0,0,w,h)
  const project=camera(w,h,state.camera)
  const nodes=network.map(row=>row.map(n=>{
    const loc=project(n.position)
    return {...loc,n,id:n.id,r:Math.max(w<520?8:11,loc.s*(n.layer===3?32:n.layer===0?23:20))}
  }))
  const sorted=nodes.flat().sort((a,b)=>a.z-b.z)
  const active=sorted.find(p=>p.id===selected)!
  const blink=(n:number)=>n===stage?Math.sin(progress*Math.PI):0
  g.save()
  for(const star of specks){
    const p=project(star.point)
    if(p.x<0||p.y<0||p.x>w||p.y>h) continue
    const size=star.size*p.s
    g.fillStyle=star.color
    g.globalAlpha=.27+.17*Math.sin(time*.6+star.phase)
    g.fillRect(p.x,p.y,size,size)
  }

  // The traces pass through the neuron centres and give a depth cue during orbit.
  for(let l=0;l<=2;l++){
    const radius=[173,189,165][l],pos=network[l][0].position
    for(let i=0;i<2;i++){
      g.strokeStyle=colors[l]
      g.globalAlpha=i===0?.21:.12
      g.lineWidth=i===0?.84:1
      if(i) g.setLineDash([2,8])
      g.beginPath()
      for(let j=0;j<=96;j++){
        const a=TAU*j/96
        const point=project([pos[0],Math.sin(a)*(radius+i*26),Math.cos(a)*(radius+i*26)*(l===0?.67:.84)])
        if(j)g.lineTo(point.x,point.y)
        else g.moveTo(point.x,point.y)
      }
      g.stroke();g.setLineDash([])
    }
  }

  g.globalCompositeOperation='lighter'
  for(let l=1;l<nodes.length;l++)for(const dest of nodes[l])for(const src of nodes[l-1]) {
    const i=src.n.index, j=dest.n.index
    const weight=dest.n.weights[i],part=dest.n.parts[i]
    const direct=dest.id===selected
    const specific=direct&&connection===i
    const lit=direct||src.id===selected||dest.id===hover||src.id===hover
    const color=weight>=0?aqua:violet
    const bright=stage===l-1
    const p1=src.n.position, p2=dest.n.position
    const mix=(k:number,t:number)=>lerp(p1[k],p2[k],t)
    const ctrl=project([mix(0,.5),mix(1,.5)+Math.cos(i+j*4)*45,mix(2,.5)+Math.sin(i*2-j)*60])
    const at=(t:number)=>{
      const s=1-t
      return {x:s*s*src.x+2*t*s*ctrl.x+t*t*dest.x,y:s*s*src.y+2*t*s*ctrl.y+t*t*dest.y}
    }
    const intensity=Math.min(1,Math.abs(part))
    g.globalAlpha=weight===0?.04:specific?.89:lit?.46:bright?.32:.11+intensity*.14
    g.lineWidth=(specific?1.4:lit?.97:.5)+intensity*.46
    g.strokeStyle=color
    g.beginPath();g.moveTo(src.x,src.y);g.quadraticCurveTo(ctrl.x,ctrl.y,dest.x,dest.y)
    g.stroke()
    if(specific||lit||bright) {
      g.lineWidth=specific?7:4;g.globalAlpha*=.12;g.stroke()
    }
    if(!motion||part===0||(!bright&&stage!==-1))continue
    const position=bright?Math.max(0,Math.min(1,(progress-.035*j)*1.23)):frac(time*(.14+.09*intensity)+.37*j+.27*i+.19*l)
    if(position===0||position===1)continue
    const a=at(position)
    const alpha=bright||lit?.86:.33+intensity*.32
    const tail=at(Math.max(0,position-.14))
    const grad=g.createLinearGradient(tail.x,tail.y,a.x,a.y)
    grad.addColorStop(0,color+'00');grad.addColorStop(1,color)
    g.strokeStyle=grad;g.globalAlpha=alpha
    g.lineWidth=lit||bright?2.3:1.2
    g.beginPath()
    for(let q=0;q<5;q++){
      const p=at(Math.max(0,position-.14+q*.035))
      if(q)g.lineTo(p.x,p.y)
      else g.moveTo(p.x,p.y)
    }
    g.stroke()
    if(bright||lit)shine(g,a.x,a.y,12,color,.78)
    g.globalAlpha=alpha
    circle(g,a.x,a.y,lit||bright?2.2:1.25,'#effbff')
  }
  g.restore()

  for(const p of sorted) {
    const focus=p.id===selected||p.id===hover
    const boost=blink(p.n.layer)
    const power=Math.min(1,.2+p.n.value*.63+boost*.45)
    const radius=p.r*(1+boost*.17)
    lens(g,p.x,p.y,radius,colors[p.n.layer],power,focus,time)
  }
  // Draw labels last so the selected element always stays legible.
  g.save()
  for(const p of sorted) {
    if(p===active||p.id===hover||w<630||p.z< -245)continue
    g.globalAlpha=.73
    g.font='12px ui-monospace, monospace';g.textAlign='center'
    g.fillStyle='#cee8fa'
    g.fillText(p.id,p.x,p.y+p.r+18)
  }
  const pick=sorted.find(p=>p.id===hover)??active
  if(pick.x>0&&pick.x<w&&pick.y>0&&pick.y<h) {
    const label=pick.id+'  '+pick.n.value.toFixed(3)
    const color=colors[pick.n.layer]
    g.font='600 13px ui-monospace, monospace';g.textAlign='center';g.textBaseline='middle'
    const width=Math.ceil(g.measureText(label).width+24)
    const cx=Math.max(width*.5+4,Math.min(w-width*.5-4,pick.x))
    const cy=pick.y<100?pick.y+pick.r*1.52+28:pick.y-pick.r*1.52-28
    g.globalAlpha=1
    g.strokeStyle=color+'7a';g.fillStyle='#07131df2'
    g.beginPath();g.roundRect(cx-width*.5,cy-14,width,28,8);g.fill();g.stroke()
    g.fillStyle=color;g.fillText(label,cx,cy+1)
  }
  g.restore()
  return sorted
}
