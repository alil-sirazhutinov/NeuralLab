import {useEffect, useRef, type ReactNode} from "react"
import {BadgeCheck, BookOpen, Check, ChevronDown, Save, Target} from "lucide-react"

export type LabProps = {
  en: boolean
  lab: string
  go: (path:string)=>void
  save: (title:string,data:any)=>void
  initial?: any
  done: (id:string)=>void
}

export function Frame({p,title,description,task,success,data,warning,children,explain}:
  {p:LabProps,title:string,description:string,task:string,success:boolean,data:object,warning?:string,children:ReactNode,explain:ReactNode}) {
  const {en,lab,save,done,go}=p
  const awarded=useRef(false)
  useEffect(()=>{
    if (success && !awarded.current) {
      awarded.current=true
      done(lab)
    }
  },[success,done,lab])
  return <main className="nl-root">
    <button className="nl-back" onClick={()=>go('lab')}>{en?'All labs':'Все лаборатории'}</button>
    <div className="nl-header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="nl-file">
        <button className="nl-btn" onClick={()=>save(title,{lab,version:1,...data})}><Save size={17}/>{en?'Save experiment':'Сохранить опыт'}</button>
        {warning && <small>{warning}</small>}
      </div>
    </div>
    <div className={'nl-task'+(success?' nl-pass':'')} role="status">
      {success?<BadgeCheck size={19}/>:<Target size={19}/>}
      <strong>{success?(en?'Completed':'Выполнено'):(en?'Challenge':'Задание')}</strong>
      <span>{task}</span>
    </div>
    {children}
    <details className="nl-note">
      <summary><BookOpen size={19}/>{en?'How it works':'Как это работает'}<ChevronDown size={18}/></summary>
      <div>{explain}</div>
    </details>
  </main>
}

export function Panel({title,extra,children,className=''}:{title:string,extra?:ReactNode,children:ReactNode,className?:string}) {
  return <section className={'nl-panel '+className}>
    <div className="nl-heading"><h2>{title}</h2>{extra}</div>{children}
  </section>
}

export function Seg({title,items,value,change}:{title:string,items:string[],value:number,change:(n:number)=>void}) {
  return <div className="nl-seg" role="group" aria-label={title}>
    {items.map((s,i)=><button key={i} aria-pressed={i===value} onClick={()=>change(i)}>{s}</button>)}
  </div>
}

export function Range({title,display,min,max,step=1,value,change}:{title:string,display?:string,min:number,max:number,step?:number,value:number,change:(n:number)=>void}) {
  return <label className="nl-range"><span>{title}<b>{display??value}</b></span>
    <input type="range" min={min} max={max} step={step} value={value}
      onChange={e=>change(e.currentTarget.valueAsNumber)}/></label>
}

export function Select({title,items,value,change}:{title:string,items:string[],value:number,change:(n:number)=>void}) {
  return <label className="nl-select">{title}
    <span><select value={value} onChange={e=>change(+e.currentTarget.value)}>
      {items.map((s,i)=><option key={i} value={i}>{s}</option>)}
    </select><ChevronDown size={16}/></span>
  </label>
}

export function Toggle({title,on,change}:{title:string,on:boolean,change:()=>void}) {
  return <button role="switch" aria-checked={on} className="nl-toggle" onClick={change}>
    <span>{on&&<Check size={15}/>}</span>{title}
  </button>
}

export function Bars({rows,variant=''}:{rows:Array<[string,number]>,variant?:string}) {
  return <div className={'nl-bars '+variant}>{rows.map(([text,p],i)=>
    <div key={i} title={text}><span>{text}</span><div><i style={{width:100*p+'%'}}/></div><b>{(p*100).toFixed(1)}%</b></div>)}</div>
}

export function t(en:boolean) {
  return (ru:string,eng:string)=>en?eng:ru
}
