'use client'

import {useEffect,useMemo,useRef,useState, type PointerEvent as Pointer} from 'react'
import {BadgeCheck,BookOpen,ChevronDown,Focus,Maximize2,Minimize2,Minus,MousePointer2,Pause,Play,Plus,RotateCcw,StepForward,Target,Waves} from 'lucide-react'
import {seed,propagate,home,target,minActivation,type Node,type Camera} from './model'
import {render,type Hit} from './render'
import './scene.css'

type Props={en:boolean, done:(id:string)=>void,go:(path:string)=>void}
type Clock={phase:number,step:number,running:boolean}
const resetClock=():Clock=>({phase:0,step:-1,running:false})
const limit=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
const valueText=(v:number)=>v.toFixed(3).replace('-','−')
const percentage=(v:number)=>Math.floor(v*1000)/10+'%'

function Slider({title,value,min,max,edit}:{title:string,value:number,min:number,max:number,edit:(v:number)=>void}){
  return <label className="ns-adjust">
    <span>{title}<b>{value.toFixed(2)}</b></span>
    <input type="range" min={min} max={max} step={.05} value={value}
      onChange={e=>edit(e.currentTarget.valueAsNumber)}/>
  </label>
}

export default function Scene({en,done,go}:Props) {
  const tr=(ru:string,eng:string)=>en?eng:ru
  const [net,setNet]=useState(seed)
  const [which,choose]=useState(target)
  const [source,pick]=useState(0)
  const [step,mark]=useState(-1)
  const [running,play]=useState(false)
  const [motion,setMotion]=useState(true)
  const [achieved,achieve]=useState(false)
  const [full,expand]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const wrapper=useRef<HTMLDivElement>(null)
  const camera=useRef<Camera>({...home})
  const clock=useRef<Clock>(resetClock())
  const hits=useRef<Hit[]>([])
  const hover=useRef('')
  const dirty=useRef(true)
  const gesture=useRef({moved:false,start:[0,0],x:0,y:0,d:0})
  const fingers=useRef(new Map<number,[number,number]>())
  const network=useMemo(()=>propagate(net),[net])
  const output=network[3][0].value
  const selected=network.flat().find(n=>n.id===which)!
  const {weights,bias,layer,input,parts,value,sum}=selected
  const parent=layer>0?network[layer-1][source]:undefined
  const inputNames=en?['Input','First hidden layer','Second hidden layer','Output']:['Вход','Первый скрытый слой','Второй скрытый слой','Выход']
  const explanations=en?[
    'Three numbers enter the network. Each connection multiplies its signal by a weight.',
    'Each A neuron adds the weighted inputs and its bias, then applies the sigmoid.',
    'The B neurons combine the six A signals. Negative weights dampen the next activation.',
    'The five B signals converge on Y. A sigmoid maps the weighted sum and bias into (0, 1).'
  ]:[
    'На вход поступают три числа. Каждая связь умножает сигнал на свой вес.',
    'Нейроны A складывают взвешенные входы, добавляют смещение и применяют сигмоиду.',
    'Нейроны B объединяют шесть сигналов от A. Отрицательные веса уменьшают активацию.',
    'Пять сигналов B сходятся в Y. Сигмоида переводит сумму со смещением в интервал (0, 1).'
  ]

  function stage(next:number,run:boolean,phase=0){
    clock.current={step:next,running:run,phase}
    dirty.current=true
    mark(next)
    play(run)
    if(next===3&&output>=minActivation&&!achieved) {
      achieve(true)
      done('scene')
    }
  }
  function toggle(){
    const c=clock.current
    if(c.step<0||c.step===3)stage(0,true)
    else stage(c.step,!c.running,c.phase)
  }
  function advance(){
    stage((clock.current.step+1)%4,false,.5)
  }
  function change(id:string){
    choose(id)
    pick(0)
  }
  function edit(patch:Partial<Node>){
    stage(-1,false)
    setNet(rows=>rows.map(row=>row.map(n=>n.id===which?{...n,...patch}:n)))
  }
  function original(){
    camera.current={...home}
    dirty.current=true
  }
  function reset(){
    stage(-1,false)
    setNet(seed())
    change(target)
    original()
  }
  function zoom(factor:number){
    const c=camera.current
    c.zoom=limit(c.zoom*factor,.55,2.4)
    dirty.current=true
  }
  function rotate(dx:number,dy:number){
    const c=camera.current
    c.yaw+=dx
    c.pitch=limit(c.pitch+dy,-.83,.83)
    dirty.current=true
  }
  function find(e:Pointer<HTMLCanvasElement>){
    const box=e.currentTarget.getBoundingClientRect()
    const matches=hits.current.filter(p=>Math.hypot(p.x+box.left-e.clientX,p.y+box.top-e.clientY)<Math.max(18,p.r+5))
    return matches[matches.length-1]?.id??''
  }
  function separation(){
    const [a,b]=Array.from(fingers.current.values())
    return Math.hypot(a[0]-b[0],a[1]-b[1])
  }
  function down(e:Pointer<HTMLCanvasElement>){
    e.currentTarget.setPointerCapture(e.pointerId)
    fingers.current.set(e.pointerId,[e.clientX,e.clientY])
    gesture.current={moved:fingers.current.size>1,start:[e.clientX,e.clientY],x:e.clientX,y:e.clientY,d:fingers.current.size>1?separation():0}
    hover.current=''
    e.currentTarget.style.cursor='grabbing'
    dirty.current=true
  }
  function move(e:Pointer<HTMLCanvasElement>){
    if(!fingers.current.has(e.pointerId)){
      const name=find(e)
      if(name!==hover.current)dirty.current=true
      hover.current=name
      e.currentTarget.style.cursor=name?'pointer':'grab'
      return
    }
    const a=gesture.current
    if(Math.hypot(e.clientX-a.start[0],e.clientY-a.start[1])>4)a.moved=true
    fingers.current.set(e.pointerId,[e.clientX,e.clientY])
    if(fingers.current.size>1){
      const d=separation()
      if(a.d>0&&d>0)zoom(d/a.d)
      a.d=d
    } else if(a.moved){
      rotate((e.clientX-a.x)*.007,(e.clientY-a.y)*.007)
    }
    a.x=e.clientX
    a.y=e.clientY
  }
  function up(e:Pointer<HTMLCanvasElement>){
    if(!fingers.current.has(e.pointerId))return
    const a=gesture.current
    if(!a.moved&&e.type==='pointerup'){
      const id=find(e)
      if(id)change(id)
    }
    fingers.current.delete(e.pointerId)
    if(fingers.current.size){
      const [x,y]=Array.from(fingers.current.values())[0]
      a.x=x;a.y=y;a.moved=true
    } else e.currentTarget.style.cursor='grab'
    dirty.current=true
  }

  // Keep the expensive drawing loop outside the component render cycle.
  const snapshot=useRef({network,which,source,motion,stage})
  useEffect(()=>{
    snapshot.current={network,which,source,motion,stage}
    dirty.current=true
  })
  useEffect(()=>{
    const node=canvas.current
    if(!node)return
    const g=node.getContext('2d',{alpha:true})
    if(!g)return
    const query=window.matchMedia('(prefers-reduced-motion: reduce)')
    if(query.matches)setMotion(false)
    let w=0,h=0,last=0,time=0,focused=document.hasFocus(),visible=false,raf=0
    const resize=()=>{
      w=node.clientWidth;h=node.clientHeight
      const ratio=Math.min(2,window.devicePixelRatio||1)
      node.width=Math.round(w*ratio);node.height=Math.round(h*ratio)
      g.setTransform(ratio,0,0,ratio,0,0)
      dirty.current=true
    }
    const frame=(now:number)=>{
      if(!visible||document.hidden){last=0;raf=0;return}
      const {network,which,source,motion,stage}=snapshot.current
      const c=clock.current
      const animating=focused&&(motion||c.running)
      const delay=animating?1000/32:220
      if(dirty.current || now-last>=delay) {
        const elapsed=last?Math.min(.08,(now-last)/1000):0
        last=now
        if(motion&&focused)time+=elapsed
        if(c.running&&focused) {
          c.phase+=elapsed/1.65
          if(c.phase>=1)stage(c.step+1,c.step<2)
        }
        if((dirty.current||animating)&&w&&h){
          const {step,phase}=clock.current
          const view={...camera.current}
          if(motion&&!fingers.current.size) {
            view.yaw+=.037*Math.sin(time*.32)
            view.pitch+=.025*Math.sin(time*.27)
          }
          hits.current=render(g,w,h,{network,selected:which,connection:source,hover:hover.current,camera:view,
            time,stage:step,progress:phase,motion})
          dirty.current=false
        }
      }
      raf=requestAnimationFrame(frame)
    }
    const wake=()=>{
      focused=document.hasFocus()
      dirty.current=true
      if(!raf)raf=requestAnimationFrame(frame)
    }
    const size=new ResizeObserver(resize)
    const io=new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting
      wake()
    })
    resize()
    io.observe(node)
    size.observe(node)
    document.addEventListener('visibilitychange',wake)
    window.addEventListener('focus',wake)
    window.addEventListener('blur',wake)
    return ()=>{
      io.disconnect();size.disconnect()
      document.removeEventListener('visibilitychange',wake)
      window.removeEventListener('focus',wake)
      window.removeEventListener('blur',wake)
      cancelAnimationFrame(raf)
    }
  },[])
  useEffect(()=>{
    if(!full)return
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')expand(false)}
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    window.addEventListener('keydown',onKey)
    wrapper.current?.focus()
    return ()=>{
      document.body.style.overflow=overflow
      window.removeEventListener('keydown',onKey)
    }
  },[full])

  const zoomIn=tr('Приблизить','Zoom in'),zoomOut=tr('Отдалить','Zoom out')
  const viewLabel=tr('Вернуть ракурс','Reset camera')
  const fullLabel=full?tr('Свернуть','Exit expanded view'):tr('На весь экран','Expand view')
  const motionLabel=motion?tr('Остановить фоновое движение','Disable ambient motion'):tr('Включить фоновое движение','Enable ambient motion')
  return <div ref={wrapper} className={'ns-root'+(full?' ns-full':'')} tabIndex={-1}>
    <div className="ns-shell">
      <div className="ns-header">
        <h1>{tr('Передача сигнала','Signal propagation')}</h1>
        <div className="ns-headerlinks">
          <button onClick={()=>go('learn/neuron')}><BookOpen size={17}/>{tr('Урок о нейроне','Neuron lesson')}</button>
          <button onClick={reset} title={tr('Сбросить параметры','Reset settings')}><RotateCcw size={16}/>{tr('Сбросить','Reset')}</button>
        </div>
      </div>
      <div className="ns-layout">
        <section className="ns-stage">
          <div className="ns-tools">
            <span><MousePointer2 size={16}/>{tr('Вращайте сеть и выбирайте узлы','Drag to orbit and select nodes')}</span>
            <div className="ns-tools-group">
              <button onClick={()=>zoom(.84)} aria-label={zoomOut} title={zoomOut}><Minus size={17}/></button>
              <button onClick={()=>zoom(1.19)} aria-label={zoomIn} title={zoomIn}><Plus size={17}/></button>
              <button onClick={original} aria-label={viewLabel} title={viewLabel}><Focus size={17}/></button>
              <button onClick={()=>setMotion(!motion)} aria-pressed={motion} aria-label={motionLabel} title={motionLabel}><Waves size={17}/></button>
              <button onClick={()=>expand(!full)} aria-label={fullLabel} title={fullLabel}>
                {full?<Minimize2 size={17}/>:<Maximize2 size={17}/>}
              </button>
            </div>
          </div>
          <canvas ref={canvas} className="ns-canvas" tabIndex={0}
            aria-label={tr('Сеть из 15 узлов. Стрелки вращают, плюс и минус меняют масштаб. Узел также можно выбрать в списке.','15 nodes. Use arrow keys to rotate and plus or minus to zoom. You can also select a node from the list.')}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            onLostPointerCapture={up} onPointerLeave={()=>{hover.current='';dirty.current=true}}
            onDoubleClick={original}
            onKeyDown={e=>{
              switch(e.key){
                case 'ArrowLeft':rotate(-.13,0);break
                case 'ArrowRight':rotate(.13,0);break
                case 'ArrowUp':rotate(0,-.1);break
                case 'ArrowDown':rotate(0,.1);break
                case '=':case '+':zoom(1.16);break
                case '-':zoom(.86);break
                case 'Home':original();break
                default:return
              }
              e.preventDefault()
            }}/>
          <div className="ns-key">
            <span>{tr('Положительный вес','Positive weight')}</span><span>{tr('Отрицательный вес','Negative weight')}</span>
          </div>
          <div className="ns-transport">
            <div className="ns-controls">
              <button className="ns-play" onClick={toggle}>
                {running?<Pause size={17}/>:<Play size={17}/>}
                {running?tr('Пауза','Pause'):step>=0&&step<3?tr('Продолжить','Resume'):tr('Запустить сигнал','Send signal')}
              </button>
              <button className="ns-next" onClick={advance} disabled={running}>
                <StepForward size={17}/>{tr('Шаг','Step')}
              </button>
              <div className="ns-track">
                {['X','A','B','Y'].map((name,i)=><span key={i} className={i<=step?'ns-lit':''} aria-current={i===step?'step':undefined}>{name}</span>)}
              </div>
            </div>
            <div className="ns-description" role="status">
              {step<0?<span>{tr('Учебная сеть с заданными весами. Меняйте параметры и наблюдайте за расчётом сигнала от X до Y.','A teaching network with hand-set weights. Adjust parameters and follow the calculation from X to Y.')}</span>:
                <span><strong>{inputNames[step]}. </strong>{explanations[step]}</span>}
            </div>
          </div>
        </section>

        <aside className="ns-inspect">
          <label className="ns-select">
            <select aria-label={tr('Выбрать нейрон','Choose a neuron')} value={which} onChange={e=>change(e.currentTarget.value)}>
              {network.flat().map(n=><option key={n.id} value={n.id}>{n.id} · {inputNames[n.layer]}</option>)}
            </select>
            <ChevronDown size={18}/>
          </label>
          <div className="ns-readout">
            <span>{layer?tr('Активация','Activation'):tr('Значение входа','Input value')}</span>
            <strong>{valueText(value)}</strong>
          </div>
          {layer&&parent?<>
            <div className="ns-math">
              <span>σ(Σ wᵢxᵢ + b) = σ({valueText(sum)})</span>
              <div>
                {parts.map((n,i)=><button key={i} aria-pressed={source===i} onClick={()=>pick(i)}
                  title={network[layer-1][i].id+' × '+weights[i].toFixed(2)+' = '+n.toFixed(3)}>
                  <i style={{height:Math.min(96,8+Math.abs(n)*37)+'%',background:n<0?'#b39bff':'#58ead4'}}/>
                  <span>{network[layer-1][i].id}</span>
                </button>)}
              </div>
              <span>{valueText(parent.value)} × {weights[source].toFixed(2)} = {valueText(parts[source])}</span>
            </div>
            <Slider title={tr('Вес связи с ','Weight from ')+parent.id} value={weights[source]} min={-2} max={2}
              edit={v=>edit({weights:weights.map((w,i)=>i===source?v:w)})}/>
            <Slider title={tr('Смещение b','Bias b')} value={bias} min={-3} max={3} edit={v=>edit({bias:v})}/>
            <small>{tr('Выберите столбец, чтобы настроить связь. Сигмоида σ переводит сумму со смещением в число между 0 и 1.','Select a bar to adjust its connection. The sigmoid σ converts the sum plus bias into a number between 0 and 1.')}</small>
          </>:<>
            <Slider title={tr('Сигнал ','Signal ')+which} value={input} min={0} max={1} edit={v=>edit({input:v})}/>
            <small>{tr('Этот вход передаёт одно число всем шести нейронам первого скрытого слоя. Каждый из них умножает сигнал на свой вес.','This input sends one number to all six neurons in the first hidden layer. Each multiplies it by its own weight.')}</small>
          </>}
          <div className={'ns-task'+(achieved?' ns-success':'')}>
            <div>{achieved?<BadgeCheck size={18}/>:<Target size={18}/>}
              {achieved?tr('Выполнено','Completed'):tr('Задание','Challenge')}
              <b>Y · {percentage(output)}</b>
            </div>
            <p>{tr('Поднимите активацию Y до 80% или выше и запустите сигнал. Попробуйте увеличить смещение Y.','Raise Y to at least 80% and send a signal. Try increasing the bias of Y.')}</p>
            {which!==target&&<button onClick={()=>change(target)}>{tr('Выбрать Y','Select Y')}</button>}
          </div>
        </aside>
      </div>
    </div>
  </div>
}
