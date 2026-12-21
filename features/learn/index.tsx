"use client"

import {useState, type CSSProperties} from "react"
import {
  AudioLines, BookOpen, Check, ChevronLeft, ChevronRight, CircleCheck,
  CircleDashed, FlaskConical, GraduationCap, ListChecks, Network, Scan, SlidersHorizontal, X
} from "lucide-react"
import {lessons, references, tracks} from "./content"
import {simulations} from "./simulations"
import History from "./history"
import {Glossary} from "./glossary"
import "./learn.css"

export {lessons}

type Props = {
  en:boolean
  path:string
  completed:string[]
  go:(path:string)=>void
  done:(id:string)=>void
}

const icons=[Network,Scan,AudioLines]
const routeColour = (index:number)=>({"--edu-color":tracks[index].color} as CSSProperties)

function Illustration({track}:{track:number}){
  const layers=[3,6,6,3]
  function point(i:number,j:number){
    return {x:38+i*110,y:119+(j-(layers[i]-1)/2)*36 + Math.sin(i*1.1+j)*6}
  }
  return <svg viewBox="0 0 400 240" className="edu-illustration" aria-hidden="true">
    {track===0&&layers.map((size,i)=>Array.from({length:size},(_,j)=>{
      const {x,y}=point(i,j)
      return <g key={i+"-"+j}>
        {i<layers.length-1&&Array.from({length:layers[i+1]},(_,k)=>{
          const b=point(i+1,k)
          return <path key={k} d={`M${x} ${y} L${b.x} ${b.y}`} fill="none" stroke="currentColor"
            strokeOpacity={k===(i+j)%3?.73:.19} strokeWidth={k===(i+j)%3?1.5:1}/>
        })}
        <circle cx={x} cy={y} r={13} fill="currentColor" opacity=".13"/>
        <circle cx={x} cy={y} r={6} fill="#0b181e" stroke="currentColor"/>
        <circle cx={x} cy={y} r={2.8} fill="currentColor"/>
      </g>
    }))}
    {track===1&&[0,1,2].map(n=><g key={n} transform={`translate(${n*100+16} ${n*7+27}) skewY(12) rotate(-17)`}>
      <rect x={-6} y={-6} width={175} height={175} fill="#0a111f" stroke="currentColor" strokeOpacity=".33"/>
      {Array.from({length:100},(_,i)=>{
        const x=i%10,y=Math.floor(i/10),r=Math.hypot(x-4.5,y-4.5)
        const bright=n===0?Math.max(0,1-r/5):n===1?Math.abs(4-r)<.8?0.68:0.03:x===y||x+y===9?0.75:0.09
        return <rect key={i} x={x*16.5} y={y*16.5} width="14" height="14" fill="currentColor" opacity={bright+.04}/>
      })}
    </g>)}
    {track===2&&<>
      {Array.from({length:25},(_,i)=><path key={i} d={`M${i%5*78+44} 34 C${i%5*78+44} 92 ${Math.floor(i/5)*78+44} 135 ${Math.floor(i/5)*78+44} 206`} fill="none" stroke="currentColor" strokeOpacity={.12+.55*Math.pow(Math.sin(i*2),8)} strokeWidth={i%3===0?1.7:1}/>)}
      {[0,1].map(row=>Array.from({length:5},(_,i)=><g key={row+"-"+i} transform={`translate(${i*78+11} ${row*174+17})`}>
        <rect width="66" height="34" rx="6" fill="#141124" stroke="currentColor" strokeOpacity=".5"/>
        {Array.from({length:8},(_,n)=><rect key={n} fill="currentColor" x={7+n*6.7} width="4.3" y="6" height="22" opacity={.55+.45*Math.sin(n*i+row+n)}/>)}
      </g>))}
    </>}
  </svg>
}

function Routes({en,completed,go,path}:Props){
  const lang = en?"en":"ru"
  const total=lessons.filter(l=>completed.includes("learn/"+l.id)).length
  const next=lessons.find(l=>!completed.includes("learn/"+l.id))
  const trackIndex = tracks.findIndex(track=>path==="learn/"+track.id)
  const index = trackIndex===-1?next?.track??0:trackIndex
  const track=tracks[index]
  const current = lessons.filter(l=>l.track===index)
  const upcoming=current.find(l=>!completed.includes("learn/"+l.id))
  return <div className="edu-page" style={routeColour(index)}>
    <div className="edu-heading">
      <div>
        <div className="edu-label"><GraduationCap size={19}/>{en?"Learning paths":"Учебные маршруты"}</div>
        <h1>{en?"Learn AI":"Обучение"}</h1>
      </div>
      <div className="edu-progress">
        <span>{en?"Lessons completed":"Пройдено уроков"} <b>{total} / {lessons.length}</b></span>
        <div>{lessons.map(l=><i key={l.id} style={{background:completed.includes("learn/"+l.id)?tracks[l.track].color:undefined}}/>)}</div>
      </div>
    </div>
    <div className="edu-tabs" role="group" aria-label={en?"Paths":"Маршруты"}>
      {tracks.map((tr,i)=>{
        const Icon=icons[i]
        return <button key={tr.id} style={routeColour(i)} onClick={()=>go("learn/"+tr.id)} aria-pressed={i===index}>
          <Icon size={20}/>{tr.title[lang]}
        </button>
      })}
    </div>
    <div className="edu-route" key={track.id}>
      <div>
        <h2>{track.title[lang]}</h2>
        <p>{track.desc[lang]}</p>
        <button className="edu-action edu-hot" onClick={()=>go("learn/"+(upcoming??current[0]).id)}>
          <BookOpen size={17}/>
          {!upcoming?(en?"Review lessons":"Повторить уроки"):upcoming===current[0]?(en?"Start path":"Начать маршрут"):(en?"Continue":"Продолжить")}
        </button>
      </div>
      <Illustration track={index}/>
    </div>
    <div className="edu-list">
      {current.map(l=>{
        const complete=completed.includes("learn/"+l.id)
        return <button key={l.id} onClick={()=>go("learn/"+l.id)}>
          {complete?<CircleCheck color={track.color} size={23}/>:<CircleDashed size={23}/>}
          <span><strong>{l.title[lang]}</strong><small>{l.hint[lang]}</small></span>
          <small>{complete?(en?"Completed":"Пройдено"):l===upcoming?(en?"Up next":"Следующий урок"):(en?"Lesson":"Урок")}</small>
          <ChevronRight size={18}/>
        </button>
      })}
      <button onClick={()=>go("lab/"+track.lab)}>
        <FlaskConical size={23} color={track.color}/><span><strong>{track.practice[lang]}</strong><small>{en?"Independent experiment":"Самостоятельный эксперимент"}</small></span>
        <small>{en?"Lab":"Лаборатория"}</small><ChevronRight size={18}/>
      </button>
    </div>
    <Glossary en={en} go={go}/>
  </div>
}

function Lesson({en,go,completed,done,index}:{index:number}&Props){
  const lang=en?"en":"ru"
  const item=lessons[index]
  const current=tracks[item.track]
  const next=lessons[index+1]
  const end = !next||next.track!==item.track
  const group=lessons.filter(l=>l.track===item.track)
  const [detail,showDetails]=useState(false)
  const [answer,choose]=useState<number>()
  const correct=answer===item.answer
  const Demo = simulations[item.id]
  const passed=completed.includes("learn/"+item.id)
  function answerQuiz(i:number){
    choose(i)
    if(i===item.answer&&!passed)done("learn/"+item.id)
  }
  return <div className="edu-page" style={routeColour(item.track)}>
    <div className="edu-nav edu-breadcrumb">
      <button onClick={()=>go("learn/"+current.id)}><ChevronLeft size={17}/>{current.title[lang]}</button>
      <span>{en?"Lesson":"Урок"} {group.indexOf(item)+1} / {group.length}</span>
    </div>
    <h1 className="edu-title">{item.title[lang]}</h1>
    <section className="edu-lesson">
      <article>
        <div className="edu-toggle">
          <button onClick={()=>showDetails(false)} aria-pressed={!detail}>{en?"The intuition":"Простыми словами"}</button>
          <button onClick={()=>showDetails(true)} aria-pressed={detail}>{en?"The maths":"С формулами"}</button>
        </div>
        {(detail?item.deep:item.simple)[lang].split("\n\n").map((s,i)=><p key={i}>{s}</p>)}
        {detail&&<code className="edu-formula">{item.formula}</code>}
        <div className="edu-refs">{item.refs.map(id=><a target="_blank" rel="noreferrer" className="edu-source" key={id} href={references[id][1]}><BookOpen size={15}/>{references[id][0]}</a>)}</div>
      </article>
      <div className="edu-widget">
        <span className="edu-label"><SlidersHorizontal size={17}/>{en?"Interactive example":"Интерактивный пример"}</span>
        <p>{item.task[lang]}</p>
        <Demo en={en}/>
      </div>
    </section>
    <section className="edu-quiz">
      <div>
        <div className="edu-label"><ListChecks size={17}/>{en?"Check your understanding":"Самопроверка"}</div>
        <h2>{item.question[lang]}</h2>
        {passed&&!correct&&<small>{en?"This lesson is already complete. You can try it again.":"Урок уже пройден. Можно проверить себя ещё раз."}</small>}
      </div>
      <div>
        <div className="edu-options">
          {item.choices.map((choice,i)=>{
            const selected=i===answer
            return <button className={selected?(correct?"edu-good":"edu-bad"):""} key={i} disabled={correct} onClick={()=>answerQuiz(i)}>
              <span>{selected?(correct?<Check size={17}/>:<X size={17}/>):String.fromCharCode(65+i)}</span>{choice[lang]}
            </button>
          })}
        </div>
        <div aria-live="polite">
          {answer!==undefined&&<p><b>{correct?(en?"Correct. ":"Верно. "):(en?"Try again. ":"Попробуйте ещё раз. ")}</b>{item.why[lang]}</p>}
        </div>
        {(passed||correct)&&<div className="edu-next">
          <button className="edu-action edu-hot" onClick={()=>go(end?"lab/"+current.lab:"learn/"+next.id)}>{end?<><FlaskConical size={16}/>{current.practice[lang]}</>:<><BookOpen size={16}/>{en?"Next lesson":"Следующий урок"}</>}</button>
          {end&&<button className="edu-action" onClick={()=>go(next?"learn/"+tracks[next.track].id:"learn")}>{next?(en?"Next path":"Следующий маршрут"):(en?"All paths":"Все маршруты")}</button>}
        </div>}
      </div>
    </section>
  </div>
}

export default function Learn(props:Props){
  if(props.path==="history")return <History en={props.en}/>
  const index=lessons.findIndex(l=>props.path==="learn/"+l.id)
  return index===-1?<Routes {...props}/>:<Lesson key={props.path} index={index} {...props}/>
}
