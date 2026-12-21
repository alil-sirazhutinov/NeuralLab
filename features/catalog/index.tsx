"use client"
import {Mixer} from './Mixer'

import { useState, type ReactNode } from "react"
import {
  ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, AudioLines, Check, ChevronDown, ChevronRight,
  Download, GitCompareArrows, Image as ImageIcon, Info, Plus, Search, Star, Type, Video, X,
} from "lucide-react"
import data from "../../research/models.json"
import "./catalog.css"

type Model = (typeof data.models)[number] & { rank?: number }
type Metric = keyof Model["scores"]
type Props = {
  en: boolean
  path: string
  go: (path: string) => void
  favorites: string[]
  favorite: (id: string) => void
  models: Model[]
  compare: string[]
  setCompare: (ids: string[]) => void
}
const metrics = data.metrics as Array<(typeof data.metrics)[number] & { id: Metric }>
const palette = ["#58ead4", "#b599ff", "#ffba76", "#6db8ff"]
const inputTypes = [
  { id: "text", ru: "Текст", en: "Text", Icon: Type },
  { id: "image", ru: "Изображения", en: "Images", Icon: ImageIcon },
  { id: "audio", ru: "Аудио", en: "Audio", Icon: AudioLines },
  { id: "video", ru: "Видео", en: "Video", Icon: Video },
]
const score = (n: number, en: boolean) => en ? n.toFixed(1) : n.toFixed(1).replace(".", ",")
const context = (m: Model, en: boolean, short = false) => {
  const num = short ? m.context >= 1e6 ? (m.context / 1e6).toFixed(2) + "M" : m.context / 1e3 + "K"
    : m.context.toLocaleString(en ? "en-US" : "ru-RU")
  return (m.contextApprox ? "≈ " : "") + (!en && short ? num.replace(".", ",") : num)
}
const dateLabel = (iso: string, en: boolean) => new Date(iso + "T00:00:00Z").toLocaleDateString(
  en ? "en-GB" : "ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
)
const byScore = (a: Model, b: Model) => b.score - a.score || a.name.localeCompare(b.name, "en")
const getRank = (models: Model[], model: Model) => model.rank ?? 1 + models.filter(m => m.score > model.score).length
const inputs = (m: Model, en: boolean) => inputTypes.filter(t => m.inputs.includes(t.id)).map(t => t[en ? "en" : "ru"]).join(", ")

function External({ url, children }: { url: string, children: ReactNode }) {
  return <a className="cat-link" href={url} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={14} /></a>
}

// Parameterised orbital glyphs identify model families without third-party logo assets.
const companiesByName = [...new Set(data.models.map(m => m.company))].sort()
function Glyph({ company }: { company: string }) {
  const i = companiesByName.indexOf(company) + 1
  const petals = 3 + i % 6
  return <svg className="cat-glyph" viewBox="-20 -20 40 40" aria-hidden="true"
    style={{ color: "hsl(" + ((162 + 29 * i) % 360) + " 86% 74%)" }}>
    <g fill="none" stroke="currentColor" strokeWidth="1.6" transform={"rotate(" + i * 19 + ")"}>
      {Array.from({ length: petals }, (_, k) =>
        <ellipse rx={3 + i % 4} ry={10 + i % 3} cy={-6} key={k} transform={"rotate(" + (360 * k / petals) + ")"} />)}
    </g>
    <circle r="2.1" fill="currentColor" />
  </svg>
}

function Notes({ en }: { en: boolean }) {
  const lang = en ? "en" : "ru"
  return <details className="cat-notes">
    <summary><Info size={16}/>{en ? "How to read the scores" : "Как читать результаты"}<ChevronDown size={16}/></summary>
    <div>
      <p>{data.note[lang]} {en
        ? "A task that fails twice for technical reasons scores zero. The test used the highest supported effort except for Claude Fable 5.2, tested at xhigh."
        : "Если технический сбой повторился, задание получает ноль. У всех моделей выбран максимальный режим рассуждения, кроме Claude Fable 5.2 с режимом xhigh."}</p>
      <dl>{metrics.map(t => <div key={t.id}>
        <dt>{t[lang]} <span>×{en ? t.weight : String(t.weight).replace(".", ",")}</span></dt>
        <dd>{t.description[lang]}</dd>
      </div>)}</dl>
      <p>{en
        ? "The # column always shows overall rank, including when you sort by one test. Context is the shared token budget for the conversation and response. ≈ marks a rounded specification. Open weights can be downloaded under each developer’s license."
        : "Столбец # показывает место в общем рейтинге даже при сортировке по отдельному тесту. Окно контекста — общий запас токенов на диалог и ответ. Знак ≈ отмечает округлённый размер. Открытые веса можно скачать на условиях лицензии разработчика."}</p>
      <div className="cat-links">
        <External url={data.notes}>{en ? "Release notes" : "Условия теста"}</External>
        <External url={data.weights}>{en ? "Scoring weights" : "Веса тестов"}</External>
        <External url={data.methodology}>{en ? "Methodology" : "Методика"}</External>
        <span>{en ? "Sources checked " : "Источники проверены "}{dateLabel(data.checked,en)}</span>
      </div>
    </div>
  </details>
}

function Attribution({ en }: { en: boolean }) {
  return <div className="cat-links">
    <External url={data.leaderboard}>{data.benchmark}</External>
    <span>{dateLabel(data.date, en)}</span>
    <External url={data.source}>{en ? "Raw scores" : "Исходные баллы"}</External>
    <External url={data.license}>CC BY 4.0</External>
  </div>
}

function Source({ m, en }: { m: Model, en: boolean }) {
  return <div className="cat-links">
    <External url={m.spec}>{en ? "Model card" : "Спецификация"}</External>
    {m.detailsUrl && <External url={m.detailsUrl}>{en ? "Details" : "Параметры"}</External>}
    {m.weightsUrl && <External url={m.weightsUrl}>{en ? "Weights" : "Веса"}</External>}
  </div>
}

function exportRows(models: Model[]) {
  const rows = [
    ["id","model","developer","effort","open_weights","context_tokens","approximate","inputs","score",
      ...metrics.map(t => t.id), "spec","details","weights","attribution","source","license"],
    ...models.map(m => [m.id, m.name, m.company, m.effort, m.open, m.context, m.contextApprox, m.inputs.join("/"),
      m.score, ...metrics.map(t => m.scores[t.id]), m.spec,m.detailsUrl ?? "",m.weightsUrl ?? "",
      data.benchmark + " " + data.date + " (NeuralLab weighted score)", data.source, data.license]),
  ]
  const csv = rows.map(row => row.map(v => '"' + String(v).replace(/"/g,'""') + '"').join(",")).join("\r\n")
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob(["\uFEFF", csv], {type:"text/csv;charset=utf-8"}))
  a.download = "NeuralLab-LiveBench-" + data.date + ".csv"
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}

function Spectrum({ models, en, go }: Pick<Props, "models" | "en" | "go">) {
  const [active, setActive] = useState("")
  const sorted = [...models].sort(byScore)
  const current = sorted.find(m => m.id === active) ?? sorted[0]
  if (!current) return null
  return <figure className="cat-spectrum" aria-label={en ? "Overall score by model" : "Общий балл по моделям"}>
    <figcaption><span>{current.name}</span><b>{score(current.score, en)} <small>/ 100</small></b></figcaption>
    <div onMouseLeave={() => setActive("")}>
      {sorted.map((m,i) => <button key={m.id} type="button" tabIndex={current === m ? 0 : -1} aria-label={m.name + " " + score(m.score,en)}
        onKeyDown={e=>{
          if(e.key!=="ArrowLeft" && e.key!=="ArrowRight")return
          e.preventDefault()
          const next = e.key==="ArrowLeft" ? e.currentTarget.previousElementSibling : e.currentTarget.nextElementSibling
          if(next instanceof HTMLButtonElement) next.focus()
        }}
        onMouseEnter={() => setActive(m.id)} onFocus={() => setActive(m.id)} onBlur={() => setActive("")}
        onClick={() => go("models/" + m.id)} className={current === m ? "cat-now" : ""}>
        <i style={{height:m.score+"%", backgroundColor:"hsl(" + (169+92*i/sorted.length) + " 75% 69%)"}}/>
      </button>)}
    </div>
  </figure>
}

function Select({ label, value, set, children }: {
  label:string, value:string, set:(v:string) => void, children:ReactNode
}) {
  return <label className="cat-select">
    <select aria-label={label} value={value} onChange={e => set(e.target.value)}>{children}</select>
    <ChevronDown size={15}/>
  </label>
}

function StarButton({ model, p }: { model:Model, p:Props }) {
  const on = p.favorites.includes(model.id)
  const label = (on ? p.en ? "Remove from favorites" : "Убрать из избранного" : p.en ? "Save to favorites" : "В избранное") + " · " + model.name
  return <button className="cat-icon cat-star" aria-label={label} title={label} aria-pressed={on}
    onClick={() => p.favorite(model.id)}><Star size={18} fill={on ? "currentColor" : "none"}/></button>
}

function pickLabel(en:boolean, on:boolean, full:boolean) {
  if(on) return en ? "Remove from comparison" : "Убрать из сравнения"
  if(full) return en ? "Compare up to four models" : "Не больше четырёх моделей"
  return en ? "Add to comparison" : "Добавить к сравнению"
}

function CatalogueView({ p, selected, pick }: { p:Props, selected:Model[], pick:(m:Model)=>void }) {
  const {models, en, go} = p
  const lang = en ? "en" : "ru"
  const [query, setQuery] = useState("")
  const [company, setCompany] = useState("")
  const [input, setInput] = useState("")
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [measure, setMeasure] = useState("score")
  const [descending, setDescending] = useState(true)
  // Keep the filters mounted while navigating to details and comparison.
  if(p.path !== "models") return <Profile p={p} selected={selected} pick={pick}/>
  const companies = [...new Set(models.map(m => m.company))].sort()
  const value = (m:Model) => measure === "score" ? m.score : measure === "context" ? m.context : m.scores[measure as Metric]
  const normalize = (s:string) => s.toLowerCase().replace(/[-.\s]+/g,"")
  const list = models.filter(m => (!company || company === m.company) && (!input || m.inputs.includes(input))
    && (!open || m.open) && (!saved || p.favorites.includes(m.id))
    && normalize(m.name+" "+m.company+" "+m.id).includes(normalize(query)))
    .sort((a,b) => (descending ? -1 : 1) * (value(a)-value(b)) || byScore(a,b))
  const reset = () => {setQuery(""); setCompany(""); setInput(""); setOpen(false); setSaved(false)}
  const subtotal = metrics.find(t => t.id === measure)
  const sortLabel = descending ? en ? "Sort ascending" : "По возрастанию" : en ? "Sort descending" : "По убыванию"
  const compareLabel = en ? "Compare" : "Сравнить"
  const full = selected.length >= 4
  const launch = () => go("models/compare")
  return <>
    <header className="cat-head">
      <div>
        <div className="cat-kicker">{en ? "Models" : "Моделей"} · {models.length} <i/> {en ? "Developers" : "Разработчиков"} · {companies.length}</div>
        <h1>{en ? "Model catalog" : "Каталог моделей"}</h1>
        <Attribution en={en}/>
      </div>
      <Spectrum en={en} models={models} go={go}/>
    </header>
    <Notes en={en}/>
    <Mixer en={en} go={go}/>
    <div className="cat-controls">
      <label className="cat-search">
        <Search size={18}/>
        <input type="search" value={query} onChange={e=>setQuery(e.target.value)}
          aria-label={en ? "Search models" : "Поиск моделей"} placeholder={en ? "Model or developer" : "Модель или разработчик"}/>
      </label>
      <Select label={en ? "Developer" : "Разработчик"} value={company} set={setCompany}>
        <option value="">{en ? "All developers" : "Все разработчики"}</option>
        {companies.map(c => <option key={c}>{c}</option>)}
      </Select>
      <Select label={en ? "Input type" : "Тип входа"} value={input} set={setInput}>
        <option value="">{en ? "All inputs" : "Все типы входа"}</option>
        {inputTypes.map(t => <option value={t.id} key={t.id}>{t[lang]}</option>)}
      </Select>
      <button className="cat-btn" aria-pressed={open} onClick={()=>setOpen(!open)}>{open && <Check size={16}/>}{en ? "Open weights" : "Открытые веса"}</button>
      <button className="cat-btn" aria-pressed={saved} onClick={()=>setSaved(!saved)}><Star size={16} fill={saved ? "currentColor" : "none"}/>{en ? "Favorites" : "Избранное"}</button>
      <button className="cat-btn cat-primary" onClick={launch}><GitCompareArrows size={17}/>{compareLabel}{selected.length ? " · "+selected.length : ""}</button>
    </div>
    <div className="cat-sort">
      <span aria-live="polite">{en ? "Showing" : "Найдено"} {list.length} / {models.length}</span>
      {list.length !== models.length && <button className="cat-reset" onClick={reset}>{en ? "Reset" : "Сбросить"}</button>}
      <div>
        <Select value={measure} label={en ? "Order by" : "Сортировать по"} set={setMeasure}>
          <option value="score">{en ? "Overall score" : "Общий балл"}</option>
          {metrics.map(t=><option key={t.id} value={t.id}>{t[lang]}</option>)}
          <option value="context">{en ? "Context window" : "Окно контекста"}</option>
        </Select>
        <button className="cat-icon" title={sortLabel} aria-label={sortLabel} onClick={()=>setDescending(!descending)}>
          {descending ? <ArrowDown size={16}/> : <ArrowUp size={16}/>}
        </button>
        <button className="cat-icon" aria-label={en ? "Download CSV" : "Скачать CSV"} title={en ? "Download CSV" : "Скачать CSV"}
          disabled={!list.length} onClick={()=>exportRows(list)}><Download size={16}/></button>
      </div>
    </div>
    {!list.length ? <div className="cat-empty">
      <p>{saved ? en ? "No saved models match these filters. Use the stars in the list to save models." : "По этим фильтрам в избранном ничего нет. Отметьте модели звёздочкой в каталоге."
        : en ? "No models match these filters." : "Моделей с такими параметрами нет."}</p>
      <button className="cat-btn" onClick={reset}>{en ? "Show all models" : "Показать все модели"}</button>
    </div> : <table className="cat-table">
      <thead><tr>
        <th className="cat-rank" aria-label={en ? "Overall rank" : "Общее место"} title={en ? "Overall rank" : "Общее место"}>#</th><th>{en ? "Model" : "Модель"}</th>
        <th className="cat-wide">{en ? "Inputs" : "Вход"}</th>
        <th className="cat-mid">{en ? "Weights" : "Веса"}</th>
        <th className="cat-mid">{measure === "context" ? en ? "Score" : "Балл" : en ? "Context" : "Контекст"}</th>
        <th className="cat-wide">{en ? "7 suites" : "7 тестов"}</th>
        <th className="cat-val">{subtotal?.[lang] ?? (measure === "context" ? en ? "Tokens" : "Токены" : en ? "Score" : "Балл")}</th>
        <th className="cat-actions">{en ? "Select" : "Выбрать"}</th>
      </tr></thead>
      <tbody>{list.map(m => {
        const on = selected.includes(m)
        const label = pickLabel(en,on,full) + " · " + m.name
        return <tr key={m.id} className={on ? "cat-selected" : ""}>
          <td className="cat-rank">{String(getRank(models,m)).padStart(2,"0")}</td>
          <th scope="row"><button className="cat-name" onClick={()=>go("models/"+m.id)}>
            <Glyph company={m.company}/><span><b>{m.name}</b><small>{m.company}</small></span><ChevronRight size={16}/>
          </button></th>
          <td className="cat-wide"><div className="cat-inputs">
            {inputTypes.map(t=>m.inputs.includes(t.id) && <span key={t.id} title={t[lang]}><t.Icon size={16} aria-label={t[lang]}/></span>)}
          </div></td>
          <td className="cat-mid">{m.open ? <span className="cat-teal">{en ? "Open" : "Открыты"}</span> : en ? "Closed" : "Закрыты"}</td>
          <td className="cat-mid cat-num">{measure === "context" ? score(m.score,en)+" / 100" : context(m,en,true)}</td>
          <td className="cat-wide"><div className="cat-spark">
            {metrics.map(t=><i key={t.id} title={t[lang]+" · "+score(m.scores[t.id],en)} style={{height:Math.max(1,m.scores[t.id])+"%",opacity:0.2+0.8*m.scores[t.id]/100}}/>)}
          </div></td>
          <td className="cat-val">
            <strong>{measure === "context" ? context(m,en,true) : score(value(m),en)}</strong>
            <div><i style={{width:Math.min(100,measure==="context" ? m.context / 10500 : value(m))+"%"}}/></div>
          </td>
          <td className="cat-actions"><div>
            <StarButton model={m} p={p}/>
            <button className="cat-icon cat-pick" title={label} aria-label={label} aria-pressed={on}
              disabled={!on && full} onClick={()=>pick(m)}>{on ? <Check size={17}/> : <Plus size={17}/>}</button>
          </div></td>
        </tr>
      })}</tbody>
    </table>}
    {selected.length>0 && <aside className="cat-tray">
      <div><GitCompareArrows size={18}/>{selected.length} / 4</div>
      <div className="cat-chips">{selected.map(m=><button key={m.id} onClick={()=>pick(m)} title={pickLabel(en,true,false)+" · "+m.name}>{m.name}<X size={14}/></button>)}</div>
      <button className="cat-btn cat-primary" onClick={launch}>{compareLabel}<ChevronRight size={16}/></button>
    </aside>}
  </>
}

function coord(i: number, radius: number) {
  const phi = 2 * Math.PI * i / metrics.length
  return {x: +(Math.sin(phi) * radius).toFixed(2), y: +(-Math.cos(phi) * radius).toFixed(2)}
}

function ring(radius: (t:typeof metrics[number]) => number) {
  return metrics.map((t,i) => {
    const {x,y}=coord(i,radius(t))
    return x+","+y
  }).join(" ")
}

function Radar({ items, en, focus, active }: { items: Model[], en: boolean, focus:string, active:number }) {
  const lang = en ? "en" : "ru"
  return <svg className="cat-radar" viewBox="-267 -177 534 354" aria-hidden="true">
    {[25,50,75,100].map(level=><polygon key={level} points={ring(()=>level*1.38)}
      fill="none" stroke="#678ba1" strokeOpacity={level===100 ? .5 : .25} strokeDasharray={level===100 ? undefined : "3 5"}/>)}
    {metrics.map((t,i)=>{
      const edge=coord(i,138)
      const label=coord(i,154)
      const hover=active===i
      return <g key={t.id}>
        <line x1={0} y1={0} x2={edge.x} y2={edge.y} stroke={hover ? palette[0] : "#33404e"}/>
        <text x={label.x} y={label.y+(i===0 ? -3 : 5)} textAnchor={label.x>40 ? "start" : label.x < -40 ? "end" : "middle"}
          fill={hover ? "#fff" : "#b5c5d5"}>{t[lang]}</text>
      </g>
    })}
    {items.map((m,i)=>{
      const highlighted = !focus || focus===m.id
      return <g key={m.id} opacity={highlighted ? 1 : .18}>
        <polygon points={ring(t=>m.scores[t.id]*1.38)} fill={palette[i]} fillOpacity={items.length===1 ? .19 : .08}
          stroke={palette[i]} strokeWidth={focus===m.id ? 3 : 2} strokeLinejoin="round"/>
        {metrics.map((t,k)=>{
          const dot = coord(k,m.scores[t.id]*1.38)
          return <circle key={t.id} cx={dot.x} cy={dot.y} r={active===k ? 5 : 3.2} fill={palette[i]} stroke="#08121b" strokeWidth="1.2"/>
        })}
      </g>
    })}
  </svg>
}

function Analysis({ items, models, en, go, focus, setFocus }: {
  items:Model[], models:Model[], en:boolean, go:Props["go"], focus:string, setFocus:(id:string)=>void
}) {
  const lang=en ? "en" : "ru"
  const [chosen,setActive]=useState<number>()
  const gaps=metrics.map(t => {
    const values=items.map(m => Math.round(m.scores[t.id]*10))
    return (Math.max(...values)-Math.min(...values))/10
  })
  const largest=gaps.indexOf(Math.max(...gaps))
  const active=chosen ?? largest
  const metric=metrics[active]
  const higher=models.filter(m=>m.scores[metric.id]>items[0].scores[metric.id]).length
  const note=items.length===1
    ? en ? "Rank in this suite" : "Место в этом тесте"
    : active===largest
      ? en ? "Largest score gap" : "Максимальный разрыв"
      : en ? "Score gap" : "Разрыв в баллах"
  return <section className="cat-analysis">
    <div className="cat-analysis-top">
      <div>
        <h2>{en ? "Benchmark results" : "Результаты тестов"}</h2>
        <p>{en ? "Select a row to explore the test." : "Нажмите на строку, чтобы узнать, что проверяет тест."}</p>
      </div>
      <button className="cat-btn" onClick={()=>exportRows(items)}><Download size={15}/>CSV</button>
    </div>
    <div className="cat-analysis-wrap">
      <div className="cat-chart">
        <Radar items={items} en={en} focus={focus} active={active}/>
        <div className="cat-key" onMouseLeave={()=>setFocus("")}>
          {items.map((m,i)=><button key={m.id} onClick={()=>go("models/"+m.id)} onMouseEnter={()=>setFocus(m.id)}
            onFocus={()=>setFocus(m.id)} onBlur={()=>setFocus("")}><b style={{color:palette[i]}}>0{i+1}</b>{m.name}</button>)}
        </div>
      </div>
      <div className="cat-breakdown">
        <div className="cat-breakdown-row cat-breakdown-axis" style={{"--count":items.length} as React.CSSProperties}>
          <div>{en ? "Score out of 100" : "Баллы из 100"}</div>
          {items.map((m,i)=><span key={m.id} title={m.name} style={{color:palette[i]}}>0{i+1}</span>)}
        </div>
        {metrics.map((t,k)=>{
          const best=Math.max(...items.map(m=>m.scores[t.id]))
          return <button className="cat-breakdown-row" key={t.id} type="button" onClick={()=>setActive(k)}
            aria-pressed={active===k} style={{"--count":items.length} as React.CSSProperties}>
            <span>{t[lang]}</span>
            {items.map((m,i)=><span key={m.id} className="cat-cell" aria-label={m.name+" "+score(m.scores[t.id],en)}
              title={m.name} style={{color:best===m.scores[t.id] ? palette[i] : undefined}}>
              {score(m.scores[t.id],en)}
              <span><i style={{width:m.scores[t.id]+"%",background:palette[i]}}/></span>
            </span>)}
          </button>
        })}
        <div className="cat-explain" aria-live="polite">
          <b>{metric[lang]} · ×{en ? metric.weight : String(metric.weight).replace(".", ",")}</b>
          <p>{metric.description[lang]}</p>
          <div className="cat-computed">
            {note}
            <strong>{items.length===1 ? (higher+1)+" / "+models.length : score(gaps[active],en)}</strong>
          </div>
        </div>
      </div>
    </div>
  </section>
}

function Specs({ m, en }: { m: Model, en: boolean }) {
  return <dl className="cat-specs">
    <div><dt>{en ? "Context · tokens" : "Контекст · токены"}</dt><dd>{context(m,en)}</dd></div>
    <div><dt>{en ? "Reasoning effort" : "Режим рассуждения"}</dt><dd>{m.effort}</dd></div>
    <div><dt>{en ? "Weights" : "Веса"}</dt><dd>{m.open ? en ? "Open" : "Открыты" : en ? "Closed" : "Закрыты"}</dd></div>
    <div><dt>{en ? "Input types" : "Принимает"}</dt><dd>{inputs(m,en)}</dd></div>
  </dl>
}

function Profile({ p, selected, pick }: { p:Props, selected:Model[], pick:(m:Model)=>void }) {
  const { en, path, go, models, setCompare }=p
  const comparing = path==="models/compare"
  const detail=models.find(m=>m.id===path.slice(7))
  const items = comparing ? selected : detail ? [detail] : []
  const [focus,setFocus]=useState("")
  const full=selected.length>=4
  const on=!!detail && selected.includes(detail)
  const candidates=models.filter(m=>!selected.includes(m)).sort(byScore)
  const back=()=>go("models")
  const compare=()=>go("models/compare")
  const show=detail && !comparing
  const loadFirst=()=>setCompare([...models].sort(byScore).slice(0,2).map(m=>m.id))
  const add= (id:string) => {
    const model=candidates.find(m=>m.id===id)
    if(model) pick(model)
  }
  return <>
    <div className="cat-back">
      <button onClick={back}><ArrowLeft size={17}/>{en ? "Model catalog" : "Каталог моделей"}</button>
      {show && selected.length>0 && <button className="cat-teal" onClick={compare}><GitCompareArrows size={17}/>{en ? "Compare" : "Сравнить"} · {selected.length}</button>}
    </div>
    {comparing ? <>
      <div className="cat-head cat-compare-head">
        <div>
          <h1>{en ? "Compare models" : "Сравнение моделей"}</h1>
          <Attribution en={en}/>
        </div>
        <div className="cat-add">
          {selected.length>0 && <button className="cat-reset" onClick={()=>setCompare([])}>{en ? "Clear" : "Очистить"}</button>}
          {!full && candidates.length>0 && <Select label={en ? "Add a model" : "Добавить модель"} value="" set={add}>
            <option value="" disabled>{en ? "Add a model" : "Добавить модель"} · {selected.length}/4</option>
            {candidates.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>}
        </div>
      </div>
      {!selected.length && <div className="cat-empty">
        <p>{en ? "Choose up to four models or explore the two highest scores." : "Выберите до четырёх моделей или сравните два лучших результата."}</p>
        {models.length>1 && <button className="cat-btn cat-primary" onClick={loadFirst}><GitCompareArrows size={16}/>{en ? "Compare leaders" : "Сравнить лидеров"}</button>}
      </div>}
      {selected.length>0 && <div className="cat-pair" data-count={selected.length} onMouseLeave={()=>setFocus("")}>
        {selected.map((m,i)=><article key={m.id} onMouseEnter={()=>setFocus(m.id)} style={{borderTopColor:palette[i]}}>
          <div className="cat-model-top">
            <span style={{color:palette[i]}}>0{i+1} · {m.company}</span>
            <StarButton model={m} p={p}/>
            <button className="cat-icon" title={pickLabel(en,true,false)} aria-label={pickLabel(en,true,false)+" · "+m.name}
              onClick={()=>{setFocus("");pick(m)}}><X size={16}/></button>
          </div>
          <h2><button onClick={()=>go("models/"+m.id)}>{m.name} <ArrowUpRight size={17}/></button></h2>
          <div className="cat-big-number" style={{color:palette[i]}}>{score(m.score,en)} <small>/ 100</small></div>
          <Specs m={m} en={en}/>
          <Source m={m} en={en}/>
        </article>)}
      </div>}
    </> : show ? <>
      <div className="cat-detail">
        <div>
          <div className="cat-kicker"><Glyph company={detail.company}/>{detail.company} <i/> {en ? "Rank" : "Место"} #{getRank(models,detail)}</div>
          <h1>{detail.name}</h1>
          <p>{detail.description[en ? "en" : "ru"]}</p>
          <div className="cat-model-actions">
            <StarButton model={detail} p={p}/>
            <button className="cat-btn" title={pickLabel(en,on,full)} aria-pressed={on} disabled={!on && full} onClick={()=>pick(detail)}>
              {on ? <Check size={17}/> : <Plus size={17}/>}{pickLabel(en,on,full)}
            </button>
          </div>
        </div>
        <div className="cat-detail-score">
          <small>{en ? "Weighted score" : "Взвешенный балл"}</small>
          <div className="cat-big-number">{score(detail.score,en)} <small>/ 100</small></div>
          <Attribution en={en}/>
        </div>
      </div>
      <Specs m={detail} en={en}/>
      <Source m={detail} en={en}/>
    </> : <div className="cat-empty">
      <h2>{en ? "Model unavailable" : "Модель недоступна"}</h2>
      <button onClick={back} className="cat-btn">{en ? "Back to catalog" : "В каталог"}</button>
    </div>}
    {items.length>0 && <>
      <Analysis models={models} items={items} en={en} go={go} focus={items.some(m=>m.id===focus) ? focus : ""} setFocus={setFocus}/>
      <Notes en={en}/>
    </>}
  </>
}

export default function Catalog(p:Props) {
  const selected = [...new Set(p.compare)].flatMap(id=>p.models.filter(m=>m.id===id)).slice(0,4)
  const pick = (m:Model) => {
    if(selected.includes(m)) p.setCompare(selected.filter(x=>x!==m).map(x=>x.id))
    else if(selected.length<4) p.setCompare([...selected.map(x=>x.id),m.id])
  }
  return <main className="cat-root">
    <CatalogueView p={p} selected={selected} pick={pick}/>
  </main>
}
