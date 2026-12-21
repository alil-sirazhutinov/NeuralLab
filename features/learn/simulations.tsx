"use client"

import {useState} from "react"
import {Check, Lightbulb, Play, RotateCcw, Shuffle, X} from "lucide-react"

type Props = {en:boolean}
const fixed = (x:number,digits=2) => Number(x.toFixed(digits))
function softmax(logits:number[]){
  const max = Math.max(...logits)
  const scores = logits.map(v=>Math.exp(v-max))
  const total = scores.reduce((s,n)=>s+n,0)
  return scores.map(n=>n/total)
}
function Slider({text,value,set,min,max,step=1}:{
  text:string;value:number;set:(v:number)=>void;min:number;max:number;step?:number
}) {
  return <label className="edu-range"><span>{text}<b>{value}</b></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e=>set(e.currentTarget.valueAsNumber)}/>
  </label>
}
function Neuron({en}:Props){
  const [w,set]=useState(0.6)
  const [cars,toggle]=useState(false)
  const z = fixed(w - Number(cars)*0.3 - 0.4)
  return <>
    <svg viewBox="0 0 360 142" aria-hidden="true" className="edu-diagram">
      <path d="M75 26 C130 26 111 71 160 71 M202 71 H293" fill="none" stroke="currentColor" strokeWidth={w*3+0.4}/>
      <path d="M75 116 C130 116 111 71 160 71" fill="none" stroke="#c2aaff" strokeWidth="2" opacity={cars?1:0.25}/>
      <g fill="#0c1a21" stroke="currentColor">
        <circle cx="56" cy="26" r="19"/><circle cx="56" cy="116" r="19" stroke="#c2aaff"/>
        <circle r="26" cx="180" cy="71"/><circle r="23" cx="316" cy="71" fill={z>=0?"currentColor":"#091216"}/>
      </g>
      <g fill="currentColor" textAnchor="middle">
        <text x="56" y="31">1</text><text x="56" y="121" fill="#c2aaff">{+cars}</text>
        <text x="119" y="21">× {w}</text><text x="119" y="130" fill="#c2aaff">× −0.3</text>
        <text x="180" y="76">{z}</text><text x="180" y="31">−0.4</text>
      </g>
      <Lightbulb x={305} y={60} size={22} stroke={z>=0?"#071416":"currentColor"}/>
    </svg>
    <output>z = {w} − {fixed(.3*+cars)} − 0.4 = {z}</output>
    <Slider text={en?"Nightfall weight":"Вес датчика темноты"} value={w} min={0} max={1} step={0.05} set={set}/>
    <div className="edu-row">
      <button className="edu-action" aria-pressed={cars} onClick={()=>toggle(!cars)}>{cars&&<Check size={16}/>}{en?(cars?"Headlights on":"Headlights off"):(cars?"Фары включены":"Фары выключены")}</button>
      <output>{en?"Lamp":"Фонарь"} · {z>=0?(en?"on":"горит"):(en?"off":"погас")}</output>
    </div>
  </>
}

function Gradient({en}:Props){
  const [path,update] = useState([-1])
  const [eta,set]=useState(0.25)
  const w = path[path.length-1]
  const loss = (w-2)**2
  const domain = Math.max(...path.map(x=>Math.abs(x-2)),3)
  const render = (x:number)=>[180+145*(x-2)/domain,140-123*((x-2)/domain)**2]
  const points = path.map(render)
  const [x,y]=render(w)
  const over = loss>1e5
  return <>
    <svg viewBox="0 0 360 164" aria-hidden="true" className="edu-diagram">
      {[17,58,99,140].map(y=><path key={y} d={`M18 ${y}H342`} stroke="currentColor" opacity=".14"/>)}
      <path d="M35 17 Q180 263 325 17" stroke="currentColor" strokeWidth="1.8" fill="none"/>
      <text x="180" y="160" fill="currentColor" textAnchor="middle">w = 2</text>
      <polyline points={points.map(p=>p.join(",")).join(" ")} fill="none" stroke="#c2aaff" strokeDasharray="3 4"/>
      <circle cx={x} cy={y} r={12} fill="currentColor" opacity=".18"/><circle cx={x} cy={y} r={5} fill="currentColor"/>
    </svg>
    <div className="edu-row"><code>w = {fixed(w,4)}</code><output>{en?"Loss":"Потери"} · {fixed(loss,5)}</output></div>
    <Slider text={en?"Learning rate η":"Скорость обучения η"} value={eta} set={set} min={0.05} max={1.2} step={0.05}/>
    <div className="edu-row">
      <button disabled={over||loss<1e-10} className="edu-action edu-hot" onClick={()=>update([...path,w-eta*2*(w-2)])}><Play size={16}/>{en?"Take a step":"Сделать шаг"}</button>
      <button className="edu-action" onClick={()=>update([-1])}><RotateCcw size={16}/>{en?"Reset":"Сначала"}</button>
    </div>
    {over&&<p>{en?"The loss is diverging. Reset and reduce η.":"Потери растут. Начните заново и уменьшите η."}</p>}
  </>
}
function Generalization({en}:Props){
  const [k,set] = useState(1)
  const train = Array.from({length:10},(_,i)=>({x:i*10,y:i===2||i>=5}))
  const predict=(x:number)=>[...train].sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).slice(0,k).filter(p=>p.y).length>k/2
  return <>
    <div className="edu-row">{[1,3,5].map(n=><button key={n} className="edu-action" onClick={()=>set(n)} aria-pressed={k===n}>k = {n}</button>)}</div>
    {[train,train.map(({x})=>({x:x+2,y:x+2>=50}))].map((data,index)=>{
      const result=data.map(p=>({...p,guess:predict(p.x)}))
      const score = result.filter(p=>p.guess===p.y).length
      return <div key={index}>
        <div className="edu-row"><span>{index?(en?"Validation":"Проверка"):(en?"Training":"Обучение")}</span><output>{score*10}%</output></div>
        <div className="edu-samples">{result.map(p=><div key={p.x} style={{color:p.guess?"#c2aaff":"#58ead4"}}>
          <span>{p.guess!==p.y&&<X size={15}/>}</span>{p.x}
        </div>)}</div>
      </div>
    })}
    <small>{en?"Fill shows the prediction. Numbers indicate part length.":"Цвет показывает прогноз, числа обозначают длину детали."}</small>
  </>
}
function Pixels({en}:Props){
  const [rgb,set] = useState([88,234,212])
  const color = "#"+rgb.map(v=>v.toString(16).padStart(2,"0")).join("")
  return <>
    <div className="edu-swatch" style={{background:color,color:rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>145?"#061016":"white"}}>{color.toUpperCase()}</div>
    {rgb.map((v,i)=><Slider key={i} text={(en?["Red R","Green G","Blue B"]:["Красный R","Зелёный G","Синий B"])[i]} min={0} max={255} value={v} set={n=>set(rgb.map((a,b)=>i===b?n:a))}/>)}
    <output>[{rgb.map(n=>fixed(n/255)).join(", ")}]</output>
  </>
}
function Edges({en}:Props){
  const [right,set]=useState(185)
  const [swapped,swap]=useState(false)
  const cols=[40,fixed((40+right)/2,0),right]
  if(swapped)cols.reverse()
  const kernel=[-1,0,1,-2,0,2,-1,0,1]
  const response=kernel.reduce((s,k,i)=>s+k*cols[i%3],0)
  return <>
    <div className="edu-row edu-matrices">
      <div className="edu-matrix">{kernel.map((_,i)=><span key={i} style={{background:`rgb(${Array(3).fill(cols[i%3]).join(",")})`, color:cols[i%3]>145?"#0c1720":"white"}}>{cols[i%3]}</span>)}</div>
      <span>×</span>
      <div className="edu-matrix">{kernel.map((v,i)=><span key={i} style={{color:v<0?"#c6b3ff":v>0?"var(--edu-color)":"#9ea9b7"}}>{v}</span>)}</div>
    </div>
    <Slider text={en?"Variable brightness":"Меняемая яркость"} min={0} max={255} value={right} set={set}/>
    <div className="edu-row">
      <button className="edu-action" onClick={()=>swap(!swapped)}><Shuffle size={16}/>{en?"Swap sides":"Поменять"}</button>
      <output>{en?"Response":"Отклик"} · {response}</output>
    </div>
  </>
}
function Pooling({en}:Props){
  const [values,set]=useState([1,0,0,0,0,0,1,1,0,1,1,0,1,1,1,1])
  const [avg,toggle]=useState(false)
  const groups = [0,2,8,10].map(i=>[i,i+1,i+4,i+5])
  return <>
    <div className="edu-row edu-matrices">
      <div className="edu-matrix edu-quad">{groups.map((g,i)=><div className="edu-matrix edu-quad" key={i}>{g.map(index=>
        <button key={index} aria-label={(en?"Cell ":"Клетка ")+(index+1)} aria-pressed={!!values[index]} onClick={()=>set(values.map((v,i)=>index===i?1-v:v))}>{values[index]}</button>
      )}</div>)}</div>
      <span>→</span>
      <div className="edu-matrix edu-quad">{groups.map((g,i)=>{
        const cells=g.map(index=>values[index])
        const v=avg?cells.reduce((s,n)=>s+n,0)/4:Math.max(...cells)
        return <span key={i} style={{background:`rgba(157,187,255,${v*0.39+0.04})`}}>{v}</span>
      })}</div>
    </div>
    <div className="edu-toggle"><button aria-pressed={!avg} onClick={()=>toggle(false)}>{en?"Maximum":"Максимум"}</button><button aria-pressed={avg} onClick={()=>toggle(true)}>{en?"Average":"Среднее"}</button></div>
  </>
}
function Tokens({en}:Props){
  const [step,set] = useState(0)
  const [selected,pick]=useState(0)
  const dictionary = ["b","a","n","an","ban"]
  const vectors=[[.2,-.4,.1],[.6,.1,.3],[-.3,.5,.5],[.7,.1,-.8],[.9,-.6,.4]]
  const rules=[["a","n"],["b","an"]]
  let pieces=Array.from("banana")
  for(const [a,b] of rules.slice(0,step)){
    const tokens:string[]=[]
    for(let i=0;i<pieces.length;i++){
      if(pieces[i]===a&&pieces[i+1]===b){tokens.push(a+b); i++}
      else tokens.push(pieces[i])
    }
    pieces=tokens
  }
  const id=dictionary.indexOf(pieces[selected])
  return <>
    <div className="edu-toggle">{[en?"Letters":"Буквы","a + n","b + an"].map((label,i)=><button key={label} aria-pressed={step===i} onClick={()=>{set(i);pick(0)}}>{label}</button>)}</div>
    <div className="edu-pieces">
      {pieces.map((p,i)=><button key={i} aria-pressed={i===selected} onClick={()=>pick(i)}><strong>{p}</strong><span>#{dictionary.indexOf(p)}</span></button>)}
    </div>
    <output>{pieces[selected]} · E[{id}] = [{vectors[id].join(", ")}]</output>
    <small>{en?"Illustrative IDs and embeddings, independent of production vocabularies.":"Номера и эмбеддинги заданы для примера. Каждая строка имеет три координаты."}</small>
  </>
}
function Bars({values,words,detail}:{values:number[];words:string[];detail:string[]}){
  return <div className="edu-bars">{values.map((p,i)=><div key={i}>
    <div className="edu-row"><span>{words[i]}</span><code>{detail[i]}</code><output>{(p*100).toFixed(1)}%</output></div>
    <div><i style={{width:p*100+"%"}}/></div>
  </div>)}</div>
}
function Attention({en}:Props){
  const [x,set]=useState(1.5)
  const keys=[[2,0],[0,2],[0,0]]
  const v=[[1,1],[0,1],[1,0]]
  const weights=softmax(keys.map(([a,b])=>(x*a+(2-x)*b)/Math.SQRT2))
  const out=[0,1].map(j=>fixed(weights.reduce((s,a,i)=>s+a*v[i][j],0)))
  return <>
    <Slider text={`q = [${x}, ${fixed(2-x)}] · x`} min={0} max={2} value={x} step={.1} set={set}/>
    <Bars values={weights} words={en?["Dogs","chase","balls"]:["Пёс","догнал","мяч"]} detail={keys.map((k,i)=>`K[${k}] V[${v[i]}]`)}/>
    <output>{en?"Output":"Выход"} · [{out.join(", ")}]</output>
    <small>{en?"Hand-picked keys K and values V, one attention head.":"Одна голова внимания. Ключи K и значения V заданы вручную."}</small>
  </>
}
function Sampling({en}:Props){
  const [temp,set] = useState(1)
  const [counts,tally]=useState([0,0,0])
  const logits=[2,1.35,.2]
  const probabilities=softmax(logits.map(v=>v/temp))
  function draw(){
    const sample=[0,0,0]
    for(let i=0;i<100;i++){
      const n=Math.random()
      sample[n<probabilities[0]?0:n<probabilities[0]+probabilities[1]?1:2]++
    }
    tally(sample)
  }
  return <>
    <Slider text={en?"Temperature":"Температура"} min={0.1} max={2} value={temp} step={.1} set={t=>{set(t);tally([0,0,0])}}/>
    <strong>{en?"Outside there is …":"За окном …"}</strong>
    <Bars values={probabilities} words={en?["rain","snow","a ship"]:["дождь","снег","корабль"]} detail={logits.map((z,i)=>`z=${z} · ${counts.some(Boolean)?counts[i]:"–"}/100`)}/>
    <div className="edu-row"><button className="edu-action edu-hot" onClick={draw}><Shuffle size={16}/>{en?"Draw 100 times":"Выбрать 100 раз"}</button></div>
    <small>{en?"Fixed example logits z. Each click replaces the sample.":"Логиты z заданы для примера. Каждый запуск заменяет выборку."}</small>
  </>
}

export const simulations:Record<string, React.ComponentType<Props>>={
  neuron:Neuron, gradient:Gradient, generalization:Generalization, pixels:Pixels,
  edges:Edges, pooling:Pooling, tokens:Tokens, attention:Attention, sampling:Sampling
}
