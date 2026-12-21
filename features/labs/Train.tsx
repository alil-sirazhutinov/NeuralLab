import {useEffect, useMemo, useRef, useState} from 'react'
import {Pause, Play, RotateCcw, StepForward} from 'lucide-react'
import {Frame, Panel, Range, Seg, Select, t, type LabProps} from './common'
import {epoch,evaluate,forward,make,restore,sample,workspace,type Config,type Model,type Point} from './network'

const mint='#58ead4', lilac='#b09aff'
const rates=[.003,.01,.03,.1]

function Boundary({net,points,inspect,en}:{net:Model,points:Point[],inspect:(p:[number,number])=>void,en:boolean}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current, ctx=canvas?.getContext('2d')
    if(!canvas||!ctx)return
    const a=workspace(net.cfg)
    const n=96
    const pixels=document.createElement('canvas')
    pixels.width=pixels.height=n
    const g=pixels.getContext('2d')!, data=g.createImageData(n,n)
    for(let i=0;i<n;i++) for(let j=0;j<n;j++){
      const p=forward(net,2*(j+.5)/n-1,1-2*(i+.5)/n,a)
      const u=Math.max(0,1-p*2), v=Math.max(0,2*p-1)
      const k=(i*n+j)*4
      data.data[k]=10+48*v
      data.data[k+1]=18+72*u+17*v
      data.data[k+2]=30+56*u+82*v
      data.data[k+3]=255
    }
    g.putImageData(data,0,0)
    const s=canvas.width
    ctx.drawImage(pixels,0,0,s,s)
    for(let j=1;j<10;j++){
      const z=j*s/10
      ctx.strokeStyle=j===5?'#b8e4ff55':'#a0e8ff19'
      ctx.lineWidth=j===5?1.7:1
      ctx.beginPath();ctx.moveTo(z,0);ctx.lineTo(z,s);ctx.moveTo(0,z);ctx.lineTo(s,z);ctx.stroke()
    }
    for(const [x,y,label] of points){
      const u=s*(1+x)/2, v=s*(1-y)/2
      ctx.fillStyle=label?lilac:mint
      ctx.strokeStyle='#031620';ctx.lineWidth=2.7
      ctx.beginPath()
      if(label) {ctx.moveTo(u,v-9);ctx.lineTo(u+9,v);ctx.lineTo(u,v+9);ctx.lineTo(u-9,v);ctx.closePath()}
      else ctx.arc(u,v,7,0,2*Math.PI)
      ctx.fill();ctx.stroke()
    }
  },[net,points])
  return <canvas aria-label={en?'Decision map':'Карта предсказаний'} ref={ref} width={760} height={760}
    onPointerMove={e=>{
      const r=e.currentTarget.getBoundingClientRect()
      inspect([2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height])
    }} onPointerDown={e=>{
      const r=e.currentTarget.getBoundingClientRect()
      inspect([2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height])
    }}/>
}

function Architecture({net,probe}:{net:Model,probe:[number,number]}) {
  const a=workspace(net.cfg)
  forward(net,...probe,a)
  const x=(l:number)=>14+l*292/(a.length-1)
  const y=(l:number,i:number)=>92+(i-(a[l].length-1)/2)*Math.min(40,162/(a[l].length-1))
  const r=net.cfg.width>8?5:7
  return <svg viewBox="0 0 320 184" className="nl-net" aria-hidden="true">
    {net.w.map((layer,l)=>layer.map((w,k)=>{
      const i=k%(a[l].length+1), j=Math.floor(k/(a[l].length+1))
      if(i===a[l].length)return null
      return <line key={k} x1={x(l)} y1={y(l,i)} x2={x(l+1)} y2={y(l+1,j)} stroke={w>0?mint:lilac}
        strokeWidth={.4+Math.min(2,Math.abs(w)*1.25)} opacity={.1+Math.min(.78,Math.abs(w*a[l][i])*.4)}/>
    }))}
    {a.map((layer,l)=>Array.from(layer,(h,i)=><g key={i}>
      <circle cx={x(l)} cy={y(l,i)} r={r} fill="#07101b" stroke={h>0?mint:lilac}/>
      <circle cx={x(l)} cy={y(l,i)} r={r-1} fill={h>0?mint:lilac} opacity={Math.min(1,Math.abs(h))}/>
      <title>{h.toFixed(3)}</title></g>))}
  </svg>
}

function Loss({net}:{net: Model}) {
  const max=Math.max(.15,...net.history.flat())
  return <svg viewBox="0 0 320 96" className="nl-graph" aria-hidden="true">
    {[0,1,2,3].map(y=><path key={y} d={'M0 '+(3+y*30)+'h320'} stroke="#ffffff1f" strokeDasharray="3 4"/>)}
    {[0,1].map(t=>{
      const pts=net.history.map((h,i)=>[2+316*i/Math.max(30,net.history.length-1),93-90*h[t]/max])
      const [x,y]=pts[pts.length-1]
      return <g key={t} stroke={t?lilac:mint}><polyline strokeWidth="2" fill="none" points={pts.join(' ')}/><circle cx={x} cy={y} r={2.2} fill={t?lilac:mint}/></g>
    })}
  </svg>
}

export default function Train(p:LabProps) {
  const {en}=p, tr=t(en)
  const [net,setNet]=useState<Model>(()=>restore(p.initial?.net))
  const [until,run]=useState(0)
  const [show,setShow]=useState(0)
  const [probe,inspect]=useState<[number,number]>([.2,.3])
  const c=net.cfg
  const train=useMemo(()=>sample(c,200),[c])
  const test=useMemo(()=>sample(c,100,true),[c])
  const acc=useMemo(()=>Math.round(evaluate(net,test).accuracy*100),[net,test])
  const [achieved,achieve]=useState(acc>=90 && net.step>0)
  const loss=net.history[net.history.length-1]
  function setup(patch:Partial<Config>){
    run(0);setNet(make({...c,...patch}))
  }
  const active=until>net.step
  function advance(count:number) {
    const next=structuredClone(net)
    next.cfg=net.cfg
    for(let i=0;i<count;i++)epoch(next,train,test)
    setNet(next)
    if(!achieved && evaluate(next,test).accuracy>=.9)achieve(true)
  }
  useEffect(()=>{
    if(!active)return
    const timer=setTimeout(()=>advance(1),56)
    return ()=>clearTimeout(timer)
  },[net,active,until])
  const predicted=forward(net,...probe,workspace(c))
  return <Frame p={p} title={tr('Обучение нейросети','Train a neural network')}
    description={tr('Настройте сеть и запустите обучение. Цвет фона покажет, где сеть ожидает встретить каждый класс.','Configure the network and start training. The background shows which class the network expects at each location.')}
    task={tr('Добейтесь точности не ниже 90% на тестовых точках.','Reach 90% accuracy or higher on the test points.')}
    success={achieved} data={{net}}
    explain={<>
      <p>{tr('Входные нейроны получают координаты точки. Каждый следующий слой умножает сигналы на веса, добавляет смещения и применяет нелинейную функцию tanh или ReLU. Сигмоида на выходе даёт оценку вероятности класса B. Граница проходит там, где эта оценка равна 0,5.','The inputs are point coordinates. Each hidden layer multiplies signals by weights, adds biases and applies tanh or ReLU. The final sigmoid estimates the probability of class B. Its decision boundary is where this estimate equals 0.5.')}</p>
      <p>{tr('За одну эпоху сеть обрабатывает 200 точек. Обратное распространение вычисляет градиенты бинарной кросс-энтропии, затем оптимизатор Adam обновляет веса. Тестовые 100 точек сгенерированы отдельно и в обновлении не участвуют. Если ошибка на обучении падает, а на тесте растёт, возможно переобучение.','Each epoch uses 200 points. Backpropagation computes binary cross-entropy gradients and Adam updates the weights. The 100 test points are generated separately and never used for updates. Falling training loss alongside rising test loss can signal overfitting.')}</p>
      <p>{tr('На схеме толщина ребра отражает модуль веса. Мятные связи положительные, сиреневые отрицательные. Наведите курсор на карту, чтобы увидеть активации для конкретной точки. Сохранённый опыт включает веса и состояние оптимизатора.','Edge width represents absolute weight. Mint links are positive and lilac ones negative. Move across the map to inspect activations at each point. Experiments preserve weights and optimizer state.')}</p>
    </>}>
    <div className="nl-train">
      <Panel title={tr('Параметры','Parameters')} className="nl-knobs">
        <Select title={tr('Данные','Dataset')} items={en?['Rings','XOR','Moons','Spirals']:['Кольца','XOR','Полумесяцы','Спирали']} value={c.shape} change={shape=>setup({shape})}/>
        <Range title={tr('Шум','Noise')} display={Math.round(100*c.noise)+'%'} min={0} max={.3} step={.01} value={c.noise} change={noise=>setup({noise})}/>
        <Range title={tr('Скрытые слои','Hidden layers')} min={1} max={3} value={c.depth} change={depth=>setup({depth})}/>
        <Range title={tr('Нейроны в слое','Neurons per layer')} min={4} max={12} step={2} value={c.width} change={width=>setup({width})}/>
        <small>{tr('Активация','Activation')}</small>
        <Seg title={tr('Активация','Activation')} items={['tanh','ReLU']} value={+c.relu} change={i=>setup({relu:!!i})}/>
        <Select title={tr('Скорость обучения','Learning rate')} items={rates.map(String)} value={rates.indexOf(c.rate)} change={i=>setup({rate:rates[i]})}/>
        <small>{tr('Изменение настроек сбросит веса. При запуске сеть пройдёт до 240 эпох.','Changing parameters resets weights. Each run lasts up to 240 epochs.')}</small>
      </Panel>
      <Panel title={tr('Карта решений','Decision map')} extra={<Seg title={tr('Точки','Points')} items={en?['Train','Test']:['Обучение','Тест']} value={show} change={setShow}/>}>
        <div className="nl-actions">
          <button className="nl-btn nl-primary" onClick={()=>run(active?0:net.step+240)}>
            {active?<Pause size={17}/>:<Play size={17}/>}{active?tr('Пауза','Pause'):net.step?tr('Продолжить','Resume'):tr('Запустить','Start training')}
          </button>
          <button className="nl-btn" disabled={active} onClick={()=>advance(1)} aria-label={tr('Одна эпоха','One epoch')} title={tr('Одна эпоха','One epoch')}><StepForward size={18}/></button>
          <button className="nl-btn" onClick={()=>setup({})} aria-label={tr('Сброс','Reset')} title={tr('Сброс','Reset')}><RotateCcw size={17}/></button>
        </div>
        <div className="nl-map"><Boundary net={net} en={en} points={show?test:train} inspect={inspect}/></div>
        <div className="nl-line">
          <span className="nl-a">● A</span><span className="nl-b">◆ B</span><b>P(B) = {(100*predicted).toFixed(1)}%</b>
        </div>
      </Panel>
      <div className="nl-stack nl-output">
        <Panel title={tr('Сеть','Network')} extra={<code>{[2,...Array(c.depth).fill(c.width),1].join(' × ')}</code>}>
          <Architecture net={net} probe={probe}/>
          <small>{tr('Коснитесь карты для проверки сигнала','Point at the map to inspect a signal')}</small>
        </Panel>
        <Panel title={tr('Результаты','Results')}>
          <div className="nl-stats">
            <div><small>{tr('Эпоха','Epoch')}</small><strong>{net.step}</strong></div>
            <div><small>{tr('Точность на тесте','Test accuracy')}</small><strong className="nl-a">{acc}%</strong></div>
          </div>
          <small>{tr('Ошибка • последние эпохи','Loss • recent epochs')}</small>
          <Loss net={net}/>
          <div className="nl-line">
            <span className="nl-a">{tr('Обучение','Train')} {loss[0].toFixed(3)}</span>
            <span className="nl-b">{tr('Тест','Test')} {loss[1].toFixed(3)}</span>
          </div>
        </Panel>
      </div>
    </div>
  </Frame>
}
