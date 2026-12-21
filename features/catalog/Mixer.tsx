import {useEffect,useState} from 'react'
import {Database,ChevronDown, RotateCcw} from 'lucide-react'
import data from '../../research/models.json'
import {database} from '../../db/client'
import {rankingSQL,type Place} from '../../db/ranking'
const defaults=Object.fromEntries(data.metrics.map(m=>[m.id,m.weight]))
export function Mixer({en,go}:{en:boolean,go:(s:string)=>void}){
 const [active,toggle]=useState(false),[weights,edit]=useState(defaults),[rows,set]=useState<Place[]>([]),[error,fail]=useState(false)
 const lang=en?'en':'ru'
 useEffect(()=>{
  if(!active)return
  let live=true
  const timer=setTimeout(()=>{database.rank(weights).then(r=>{if(live){set(r);fail(false)}}).catch(()=>{if(live)fail(true)})},65)
  return ()=>{live=false;clearTimeout(timer)}
 },[weights,active])
 return <details className="mix" onToggle={e=>toggle(e.currentTarget.open)}>
  <summary><Database size={16}/>{en?'Build your own ranking':'Собрать свой рейтинг'}<ChevronDown size={16}/></summary>
  <div className="mix-body">
   <div><p>{en?'Give each suite a weight from 0 to 4. A zero excludes it. The catalog keeps the original scores.':'Задайте каждому тесту вес от 0 до 4. Ноль исключает тест. В каталоге останутся исходные баллы.'}</p>
   {data.metrics.map(m=><label key={m.id}><span>{m[lang]}</span><input type="range" min="0" max="4" step="0.5" value={weights[m.id]} onChange={e=>edit({...weights,[m.id]:+e.target.value})}/><b>{weights[m.id]}</b></label>)}
   <button className="cat-btn" onClick={()=>edit(defaults)}><RotateCcw size={15}/>{en?'Restore LiveBench weights':'Вернуть веса LiveBench'}</button>
   </div>
   <div><b>{en?'Personal ranking · Top 5':'Личный рейтинг · Топ-5'}</b>
    <p>{en?'Calculated in PostgreSQL from seven LiveBench 2.0 scores. This is a custom analysis.':'PostgreSQL считает среднее с вашими весами по семи оценкам LiveBench 2.0. Это пользовательский расчёт.'}</p>
    {error?<p>{en?'Calculation failed':'Ошибка расчёта'}</p>:!Object.values(weights).some(Boolean)?<p>{en?'Set at least one weight above zero.':'Выберите хотя бы один тест.'}</p>:rows.map(r=>
     <button className="mix-result" key={r.id} onClick={()=>go('models/'+r.id)}>
      <span>{r.position}</span>{data.models.find(m=>m.id===r.id)?.name}<b>{r.score.toFixed(1)}</b><i style={{width:r.score+'%'}}/>
     </button>)}
   </div>
  </div>
  <details><summary>{en?'Show SQL query':'Показать SQL-запрос'}<ChevronDown size={16}/></summary>
   <pre>{rankingSQL}</pre><pre>$1 = {JSON.stringify(weights,null,2)}</pre>
  </details>
 </details>
}
