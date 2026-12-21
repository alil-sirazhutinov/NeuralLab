import {useEffect,useMemo,useState} from 'react'
import {Pause, Play, RotateCcw, StepForward} from 'lucide-react'
import {Frame, Panel, Range, Seg, Bars, t, type LabProps} from './common'
import {tokens,trainCorpus,predict,draw,asText,samples} from './text'
import {rng} from './network'

const maxLen=80
const initialPrompt=['Город','The city']
export default function Generate(p:LabProps){
  const {en,initial:init}=p,tr=t(en)
  const [text,change]=useState<string>(typeof init?.text==='string'?init.text.slice(0,2000):samples[+en])
  const [start,edit]=useState<string>(typeof init?.start==='string'?init.start.slice(0,64):initialPrompt[+en])
  const [order,setOrder]=useState<number>([0,1,2].includes(init?.order)?init.order:1)
  const [temp,setTemp]=useState<number>(Number.isFinite(init?.temp)&&init.temp>=.2&&init.temp<=2?init.temp:1)
  const [seed,setSeed]=useState<number>(Number.isInteger(init?.seed)?init.seed:32)
  const [sequence,write]=useState<string[]>(()=>Array.isArray(init?.sequence)&&init.sequence.length<=maxLen&&
    init.sequence.every((x:unknown)=>typeof x==='string' && Array.from(x).length<=256)?init.sequence:[])
  const [run,setRun]=useState(false)
  const [won,award]=useState(false)
  const bank=useMemo(()=>trainCorpus(text),[text])
  const words=useMemo(()=>tokens(text),[text])
  const prefix=tokens(start)
  const {context,choices}=predict(bank,[...prefix,...sequence],order,temp)
  const legal=words.length>=2&&words.every(w=>Array.from(w).length<=256)
  const can=legal&&sequence.length<maxLen
  const head=choices.slice(0,6)
  const rows:[string,number][]=head.map(({token,p})=>[token,p])
  if(choices.length>6)rows.push([tr('Остальные','Others'),choices.slice(6).reduce((s,c)=>s+c.p,0)])
  function next(){
    if(!can)return
    const random=rng(seed)
    for(let i=0;i<sequence.length+1;i++)random()
    const token=draw(choices,random())
    const n=sequence.length+1
    write([...sequence,token])
    if(n>=12)award(true)
    if(n===maxLen)setRun(false)
  }
  useEffect(()=>{
    if(!run||!can)return
    const timer=setTimeout(next,320)
    return ()=>clearTimeout(timer)
  },[run,sequence,order,temp,can])
  function reset(){
    write([]);setRun(false)
  }
  function example(){
    reset();change(samples[+en]);edit(initialPrompt[+en]);setSeed(32);setOrder(1);setTemp(1)
  }
  return <Frame p={p} title={tr('Генерация текста','Text generation')}
    description={tr('Обучите цепь Маркова на коротком отрывке и проследите, как она выбирает следующий токен.','Train a Markov chain on a short passage and follow how it picks the next token.')}
    task={tr('Сгенерируйте не меньше 12 токенов за один опыт.','Generate at least 12 tokens in one experiment.')}
    success={won||sequence.length>=12} data={{text,start,sequence,order,seed,temp}}
    explain={<>
      <p>{tr('Языковая модель здесь считает частоты слов и знаков препинания в вашем тексте. Конец соединён с началом, чтобы генерация не прерывалась. При нулевом контексте модель учитывает частоту каждого токена. При длине 1 или 2 она смотрит на соответствующее число предыдущих токенов. Если такого контекста нет, используется более короткий.','This language model counts word and punctuation frequencies in your passage. The end wraps around to the start. With zero context it uses all token counts. With one or two tokens of context it uses the corresponding preceding tokens. Unknown contexts fall back to shorter ones.')}</p>
      <code className="nl-formula">P(i) = count(i)^(1/T) / Σ count(j)^(1/T)</code>
      <p>{tr('Низкая температура усиливает преимущество частых вариантов. Высокая сглаживает различия. Если в тексте есть только один возможный вариант, температура ничего не меняет. Число seed задаёт повторяемую последовательность случайных чисел.','Low temperature favours frequent options. High temperature flattens differences. Temperature has no effect when there is only one possible token. A seed determines a repeatable sequence of random numbers.')}</p>
      <p>{tr('Это статистическая модель с короткой памятью. Она воспроизводит локальные сочетания, но не распознаёт смысл. В больших языковых моделях вероятности вычисляет нейросеть с гораздо более широким контекстом.','This short-memory statistical model reproduces local patterns without understanding meaning. Large language models compute probabilities with neural networks over a much wider context.')}</p>
    </>}>
    <div className="nl-three nl-generate">
      <Panel title={tr('Обучающий текст','Training text')} extra={<button aria-label={tr('Вернуть пример','Restore example')} title={tr('Вернуть пример','Restore example')} className="nl-btn" onClick={example}><RotateCcw size={16}/></button>}>
        <textarea value={text} maxLength={2000} rows={7} aria-label={tr('Обучающий текст','Training text')} onChange={e=>{reset();change(e.target.value)}}/>
        <small>{words.length} {tr('токенов','tokens')} · {bank.get('')?.size??0} {tr('уникальных','distinct')}</small>
        <label className="nl-field">{tr('Начало фразы','Prompt')}
          <input type="text" value={start} maxLength={64} onChange={e=>{reset();edit(e.target.value)}}/></label>
        <small>{legal?tr('Модель пересчитывается при вводе. Правка текста начнёт опыт заново.','Training updates as you type. Editing either text starts the experiment over.'):
          tr('Введите минимум два токена длиной до 256 символов каждый.','Enter at least two tokens of at most 256 characters each.')}</small>
      </Panel>
      <Panel title={tr('Продолжение','Continuation')} extra={<code>{sequence.length} / {maxLen}</code>}>
        <div className="nl-story" role="log"><span>{asText(prefix)}</span>{asText([...prefix,...sequence]).slice(asText(prefix).length)}<i/></div>
        <div className="nl-actions">
          <button className="nl-btn nl-primary" disabled={!can} onClick={()=>setRun(!run)}>
            {run?<Pause size={17}/>:<Play size={17}/>}{run?tr('Пауза','Pause'):tr('Запустить','Generate')}
          </button>
          <button className="nl-btn" disabled={run||!can} onClick={next} aria-label={tr('Один токен','One token')} title={tr('Один токен','One token')}><StepForward size={18}/></button>
          <button className="nl-btn" onClick={reset} aria-label={tr('Сброс','Reset')} title={tr('Сброс','Reset')}><RotateCcw size={17}/></button>
        </div>
        <small>{tr('Размер контекста в токенах','Context size in tokens')}</small>
        <Seg title={tr('Контекст','Context')} items={['0','1','2']} value={order} change={setOrder}/>
        <Range title={tr('Температура','Temperature')} value={temp} min={.2} max={2} step={.1} display={temp.toFixed(1)} change={setTemp}/>
      </Panel>
      <Panel title={tr('Следующий токен','Next token')}>
        <small>{tr('Текущий контекст','Current context')}</small>
        <strong className="nl-word">{context||tr('Без контекста','No context')}</strong>
        <Bars rows={rows}/>
        {choices.length===1&&<small>{tr('После этого контекста в тексте встречается один вариант.','Your text only has one possible continuation here.')}</small>}
        <Range title={tr('Случайное зерно · seed','Random seed')} value={seed} min={1} max={100} change={n=>{reset();setSeed(n)}}/>
        <small>{tr('Смена seed начнёт новую последовательность.','Changing the seed starts a new sequence.')}</small>
      </Panel>
    </div>
  </Frame>
}
