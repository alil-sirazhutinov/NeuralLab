import {useState} from 'react'
import {Frame, Panel, Seg, Range, Toggle, Bars, t, type LabProps} from './common'
import {tokens,bytes,attention,initialText} from './text'
import {RotateCcw} from 'lucide-react'

function Embedding({title,v}:{title:string,v:number[]}) {
  return <div className="nl-embedding"><small>{title}</small>
    <div>{v.map((x,i)=><span key={i} style={{backgroundColor:x<0?'rgba(181,141,255,'+(.06+Math.abs(x)/4)+')':'rgba(88,234,212,'+(.06+x/4)+')'}}>{x.toFixed(1)}</span>)}</div>
  </div>
}

export default function Language(p:LabProps){
  const {en,initial:init}=p,tr=t(en)
  const [sentence,edit]=useState<string>(typeof init?.sentence==='string'?init.sentence.slice(0,120):initialText[+en])
  const [mode,choose]=useState(init?.mode===1?1:0)
  const [masked,mask]=useState(init?.masked===true)
  const [focus,select]=useState<number>(Number.isInteger(init?.focus)&&init.focus>=0?init.focus:1)
  const [temp,setTemp]=useState<number>(Number.isFinite(init?.temp)&&init.temp>=.2&&init.temp<=2?init.temp:1)
  const all=tokens(sentence)
  const words=all.slice(0,12)
  const pieces=mode?bytes(sentence):all
  const idx=Math.min(focus,words.length-1)
  const {inputs,weights,outputs}=attention(words,masked,temp)
  const top=(weights[idx]??[]).map((w,j)=>({w,j})).sort((a,b)=>b.w-a.w).slice(0,5)
  const [pass,complete]=useState(false)
  const activate=(i:number)=>{
    select(i)
    if(i===0&&masked&&words.length>1) complete(true)
  }
  const toggle=()=>{
    if(!masked&&idx===0&&words.length>1)complete(true)
    mask(!masked)
  }
  return <Frame p={p} title={tr('Механизм внимания','Attention mechanism')}
    description={tr('Учебная модель одной головы внимания. Исследуйте, какие токены могут повлиять на выбранное слово.','A teaching model of one attention head. Explore which tokens can affect a selected word.')}
    task={tr('Выберите первое слово фразы из двух и более слов и включите маску будущих токенов.','Select the first word of a multiword phrase and enable the mask for future tokens.')}
    success={pass} data={{sentence,mode,focus,masked,temp}}
    explain={<>
      <p>{tr('Токенизация определяет единицы текста. Здесь можно выделить слова и знаки препинания или показать байты UTF-8 в шестнадцатеричном виде. У реальных языковых моделей словарь часто содержит части слов. Наш счётчик не оценивает стоимость запросов.','Tokenization defines units of text. Here you can split by words and punctuation or inspect hexadecimal UTF-8 bytes. Real language models often include word fragments in their vocabularies. This counter does not estimate API costs.')}</p>
      <p>{tr('Эмбеддинг — вектор чисел. В примере шесть координат и небольшой ручной словарь, где похожие слова получают похожие векторы. Для незнакомых слов вектор задаётся по символам без учёта смысла. Сеть не обучалась.','An embedding is a vector of numbers. This illustration uses six coordinates and a tiny hand-written dictionary where related words get similar vectors. Unknown words receive deterministic vectors based on spelling without any semantic information. No training was performed.')}</p>
      <code className="nl-formula">A = softmax((QKᵀ / √6 + M) / T) · V</code>
      <p>{tr('Здесь запросы Q, ключи K и значения V равны эмбеддингам. Маска M равна −∞ для будущих токенов и 0 для остальных. В каждой строке softmax превращает оценки сходства в веса с суммой 1. Температура T добавлена для опыта. Умножая веса на V, получаем новый вектор для токена.','Queries Q, keys K and values V equal our embeddings. The mask M is negative infinity for future tokens and zero otherwise. Row-wise softmax converts similarity scores to weights summing to one. Temperature T is added for experimentation. Multiplying weights by V gives the output vector.')}</p>
      <p>{tr('В Transformer векторы Q, K, V обычно вычисляются обученными проекциями. Есть позиционная информация, несколько голов внимания, нормализация, остаточные связи и полносвязные слои. Веса внимания сами по себе не доказывают, почему модель приняла решение.','Transformers typically learn projections for Q, K and V. They add position information, several attention heads, normalization, residual paths and feed-forward layers. Attention weights alone cannot establish why a model made a decision.')}</p>
    </>}>
    <div className="nl-three nl-language">
      <Panel title={tr('Токенизация','Tokenization')} extra={<button aria-label={tr('Сбросить текст','Reset text')} onClick={()=>{edit(initialText[+en]);select(1);choose(0)}} className="nl-btn"><RotateCcw size={16}/></button>}>
        <textarea maxLength={120} rows={3} value={sentence} aria-label={tr('Ваша фраза','Your phrase')} onChange={e=>{edit(e.target.value);select(0)}}/>
        <Seg title={tr('Разбиение','Split by')} items={en?['Words','Bytes']:['Слова','Байты']} value={mode} change={choose}/>
        <small>{mode?'UTF-8 · HEX':tr('Слова и знаки','Words and punctuation')} · {pieces.length}</small>
        <div className="nl-tokens">{pieces.map((word,i)=>mode||i>=12?
          <span key={i}>{word}</span>:<button aria-pressed={i===idx} key={i} onClick={()=>activate(i)}>{word}</button>)}</div>
        <small>{tr('Для внимания берём первые 12 слов и знаков независимо от режима просмотра.','Attention always uses up to the first 12 words and punctuation marks.')}</small>
      </Panel>
      <Panel title={tr('Карта внимания','Attention map')} extra={<code>{words.length} × {words.length}</code>}>
        {words.length>0?<div className="nl-heat" style={{gridTemplateColumns:'minmax(44px, .34fr) 1fr'}}>
          <span/><div>{words.map((_,j)=><small key={j}>{j+1}</small>)}</div>
          {words.map((w,i)=><button key={i} aria-pressed={i===idx} onClick={()=>activate(i)} title={w}>
            <span>{w}</span>
            <div>{weights[i].map((x,j)=><i key={j}
              title={w+' · '+words[j]+' · '+(x*100).toFixed(2)+'%'}
              style={{background:masked&&j>i?'#232c39':'rgba(88,234,212,'+(.05+.95*Math.sqrt(x))+')'}}/>)}</div>
          </button>)}
        </div>:<p>{tr('Введите текст для расчёта.','Enter a phrase to calculate.')}</p>}
        <small>{tr('Строка — запрос, столбец — ключ. Чем ярче ячейка, тем больше вес.','Rows are queries and columns are keys. Brighter cells have higher weights.')}</small>
        <Toggle title={tr('Маска будущих токенов','Mask future tokens')} on={masked} change={toggle}/>
        <Range title={tr('Температура','Temperature')} value={temp} display={temp.toFixed(1)} min={.2} max={2} step={.1} change={setTemp}/>
      </Panel>
      <Panel title={tr('Выбранный токен','Selected token')}>
        {idx>=0?<>
          <strong className="nl-word">{idx+1} · {words[idx]}</strong>
          <Embedding title={tr('Входной эмбеддинг','Input embedding')} v={inputs[idx]}/>
          <small>{tr('Наибольшие веса','Largest weights')}</small>
          <Bars rows={top.map(({j,w})=>[(j+1)+' · '+words[j],w])}/>
          <Embedding title={tr('Выход внимания','Attention output')} v={outputs[idx]}/>
          <small>{tr('Векторы заданы вручную. Веса рассчитаны по формуле внимания.','Hand-crafted vectors. Weights computed by attention.')}</small>
        </>:<p>—</p>}
      </Panel>
    </div>
  </Frame>
}
