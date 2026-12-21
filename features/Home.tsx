"use client"
import {useEffect,useRef,useState} from 'react'
import {Box, FlaskConical, Play, Pause, Volume2,VolumeX, X, Clock3,Layers3, Check, Orbit, BookOpen, Activity, SlidersHorizontal, GraduationCap} from 'lucide-react'
import type {State} from '../db/client'
export const labs=[
 {id:'train',ru:'Обучение нейросети',en:'Train a neural network',time:7,info:['Постройте сеть и научите её различать точки двух цветов.','Build a network and teach it to separate two classes of points.']},
 {id:'vision',ru:'Компьютерное зрение',en:'Computer vision',time:5,info:['Узнайте, как фильтры находят границы объектов на фото.','Find the edges of objects in a photo using convolution filters.']},
 {id:'language',ru:'Механизм внимания',en:'Attention mechanism',time:4,info:['Посмотрите, как меняются связи слов в предложении.','Explore how the connections between words change in context.']},
 {id:'generate',ru:'Генерация текста',en:'Text generation',time:4,info:['Обучите генератор на своём тексте и меняйте температуру.','Train a generator on your own text and change the temperature.']}
]
type P={en:boolean,go:(s:string)=>void,state:State}
const bio=[
 ['Дендрит','Dendrite','Ветвящиеся отростки получают сигналы от других клеток. В искусственной сети им условно соответствуют входы нейрона.','Branching extensions receive signals from other cells. They are loosely analogous to the inputs of an artificial neuron.'],
 ['Ядро','Nucleus','В ядре хранится ДНК клетки. Искусственный нейрон гораздо проще. Вместо клетки с ядром в нём всего несколько математических операций.','The nucleus stores the cell’s DNA. An artificial neuron is far simpler. A handful of mathematical operations stand in for the cell.'],
 ['Аксон','Axon','По аксону импульс идёт от тела нейрона к другим клеткам. В искусственной сети выходное число передаётся следующему слою.','An axon carries impulses away from the cell body to other cells. A neural network sends a numeric output to the next layer.']
]
function Light({paused}:{paused:boolean}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  if(paused)return
  const c=ref.current!,g=c.getContext('2d')!
  const routes=[[[.60,.475],[.49,.38],[.32,.42],[.229,.381],[.132,.26],[0,.17]],[[.60,.475],[.58,.317],[.699,.164],[.786,0]],[[.60,.475],[.759,.41],[.833,.406],[.999,.233]],[[.60,.475],[.647,.634],[.749,.677],[.836,.76],[1,.762]],[[.60,.475],[.531,.639],[.539,.8],[.44,1]],[[.60,.475],[.405,.632],[.25,.737],[.13,.859],[.05,1]],[[.60,.475],[.54,.257],[.464,0]]]
  let raf=0,start=0
  const render=(now:number)=>{
   raf=requestAnimationFrame(render)
   if(now-start<32||c.getBoundingClientRect().bottom<0)return
   start=now;g.clearRect(0,0,c.width,c.height)
   const flare=(x:number,y:number,r:number,a:number)=>{
    const glow=g.createRadialGradient(x,y,0,x,y,r)
    glow.addColorStop(0,'rgba(255,255,255,'+a+')')
    glow.addColorStop(.17,'rgba(133,255,249,'+a*.75+')')
    glow.addColorStop(1,'rgba(69,140,255,0)')
    g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r)
   }
   routes.forEach((path,j)=>{
    const t=((now/3400+j*.412)%1)*(path.length-1)
    const i=Math.floor(t),u=t-i
    const [x,y]=path[i],end=path[i+1]
    flare((x+u*(end[0]-x))*c.width,(y+u*(end[1]-y))*c.height,22,Math.sin(t/(path.length-1)*Math.PI))
   })
   for(let j=1;j<=75;j++)flare((j*321.212+Math.sin(j+now/5000)*12)%c.width,(j*129.228+now*.009)%c.height,1+(j%5),.44+.32*Math.cos(j+now/1200))
   flare(.603*c.width,.474*c.height,121,.38+.32*Math.cos(now/520))
  }
  raf=requestAnimationFrame(render)
  return ()=>cancelAnimationFrame(raf)
 },[paused])
 return <canvas aria-hidden ref={ref} width={1420} height={800}/>
}
function Controls({en,go,paused,toggle}:{en:boolean,go:P['go'],paused:boolean,toggle:()=>void}){
 const sound=useRef<AudioContext|null>(null)
 const [on,set]=useState(false)
 useEffect(()=>()=>{sound.current?.close()},[])
 function switchSound(){
  if(sound.current){sound.current.close();sound.current=null;set(false);return}
  const a=new AudioContext();sound.current=a;set(true)
  ;[110,164.81,220.3,329.6,440.1].forEach((hz,i)=>{
   const source=a.createOscillator(),gain=a.createGain(),lfo=a.createOscillator(),depth=a.createGain()
   source.frequency.value=hz;lfo.frequency.value=.07+i*.022;depth.gain.value=.006
   gain.gain.value=0;gain.gain.linearRampToValueAtTime(.017-i*.002,a.currentTime+1)
   lfo.connect(depth).connect(gain.gain);source.connect(gain).connect(a.destination)
   source.start();lfo.start()
  })
 }
 return <div className="hero-ctrl">
  <button className="view3d" onClick={()=>go('scene')}><Box size={18}/>{en?'3D network':'Нейросеть в 3D'}</button>
  <button aria-pressed={on} title={en?'Ambient sound':'Фоновый звук'} onClick={switchSound}>{on?<Volume2/>:<VolumeX/>}</button>
  <button title={paused?(en?'Play animation':'Включить анимацию'):(en?'Pause animation':'Остановить анимацию')} onClick={toggle}>{paused?<Play/>:<Pause/>}</button>
 </div>
}
export function Home({en,go,state}:P){
 const [active,set]=useState(-1),[paused,pause]=useState(false)
 useEffect(()=>{
  const exit=(e:KeyboardEvent)=>{if(e.key==='Escape')set(-1)}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)pause(true)
  window.addEventListener('keydown',exit)
  return ()=>window.removeEventListener('keydown',exit)
 },[])
 const notice=state.settings[en?'en':'ru']
 return <main>
  {notice&&<div className="notice">{notice}</div>}
  <section className={'hero'+(paused?' paused':'')} onClick={()=>set(-1)}>
   <div className="hero-art"><div className="hero-image"><Light paused={paused}/>
    {bio.map((pin,i)=><button className={'pin pin'+i+(active===i?' open':'')} aria-expanded={active===i} key={i} onClick={e=>{e.stopPropagation();set(active===i?-1:i)}}>
      <i/><span>{pin[+en]}</span>
    </button>)}
   </div></div>
   <div className="wrap intro">
    <div className="intro-copy">
     <div className="eyebrow"><Activity size={21}/>{en?'Interactive AI platform':'Интерактивная платформа об ИИ'}</div>
     <h1>{en?'How do neural':'Как работает'}<br/><em>{en?'networks work?':'нейросеть?'}</em></h1>
     <p>{en?'See how signals travel, train your first model and experiment with AI in your browser.':'Проследите путь сигнала от нейрона к нейрону, обучите свою первую модель и проведите эксперименты прямо в браузере.'}</p>
     <div className="actions"><button className="primary" onClick={()=>go('learn')}><Play size={18} fill="currentColor"/>{en?'Start learning':'Начать обучение'}</button><button className="secondary" onClick={()=>go('lab')}><FlaskConical size={20}/>{en?'Open lab':'Лаборатория'}</button></div>
    </div>
    <Controls en={en} go={go} paused={paused} toggle={()=>pause(!paused)}/>
    {active!==-1&&<aside className="pin-pop" onClick={e=>e.stopPropagation()} role="dialog" aria-label={bio[active][+en]}>
      <button onClick={()=>set(-1)} aria-label={en?'Close':'Закрыть'}><X size={20}/></button>
      <small>{en?'Biological neuron · Illustration':'Биологический нейрон · Иллюстрация'}</small>
      <h3>{bio[active][+en]}</h3><p>{bio[active][2+(+en)]}</p>
      <button className="textlink" onClick={()=>go('learn/neuron')}><BookOpen size={16}/>{en?'How artificial neurons work':'Как устроен искусственный нейрон'}</button>
    </aside>}
   </div>
  </section>
  <LabIndex en={en} go={go} state={state} home/>
  <section className="wrap next-steps">
   <button onClick={()=>go('models')}><Layers3/><span>{en?'Compare AI models':'Сравнить модели ИИ'}<small>LiveBench 2.0 · 16.12.2026</small></span></button>
   <button onClick={()=>go('learn')}><GraduationCap/><span>{en?'Learning paths':'Маршруты обучения'}<small>{en?'3 paths · 9 lessons':'3 маршрута · 9 уроков'}</small></span></button>
   <button onClick={()=>go('history')}><Orbit/><span>{en?'History of AI':'История ИИ'}<small>{en?'A timeline of discoveries':'Хронология открытий'}</small></span></button>
  </section>
 </main>
}
export function LabIndex({en,go,state,home=false}:P&{home?:boolean}){
 const items=[...labs].sort((a,b)=>Number(b.id===state.settings.featured)-Number(a.id===state.settings.featured))
 return <section className={'wrap lab-index '+(home?'overview':'full')}>
  {home?<div className="section-title"><h2>{en?'Experiments':'Эксперименты'}</h2><button className="textlink" onClick={()=>go('lab')}><SlidersHorizontal size={17}/>{en?'All labs':'Все лаборатории'}</button></div>:<>
    <div className="eyebrow"><FlaskConical size={20}/>{en?'Practice':'Практикум'}</div><h1>{en?'Laboratory':'Лаборатория'}</h1>
    <p>{en?'Change one parameter at a time, compare predictions and save your results to your profile.':'Меняйте параметры по одному, сравнивайте прогнозы и сохраняйте результаты в профиле.'}</p></>}
  <div className="lab-covers">{items.map(l=>{
   const ix=labs.indexOf(l)
   return <button key={l.id} onClick={()=>go('lab/'+l.id)} className={'cover cover'+ix}>
    <div className="art"><div className="art-img"/><span><Clock3 size={14}/>{l.time} {en?'min':'мин'}</span>{state.completed.includes(l.id)&&<b><Check/></b>}</div>
    <h3>{l[en?'en':'ru']}</h3><p>{l.info[+en]}</p>
   </button>
  })}</div>
  {!home&&<button className="scene-entry" onClick={()=>go('scene')}><Box size={42}/><span><strong>{en?'Neural network in 3D':'Нейросеть в 3D'}</strong>{en?'Rotate the network and follow a signal through its layers.':'Поверните сеть и проследите путь сигнала через её слои.'}</span></button>}
 </section>
}
