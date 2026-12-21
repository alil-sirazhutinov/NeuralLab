import {useEffect,useMemo,useRef,useState,type ChangeEvent,type PointerEvent} from 'react'
import {Eraser,RotateCcw,Scan,Upload} from 'lucide-react'
import {Frame, Panel, Seg, Select, Range, Bars, t, type LabProps} from './common'
import {side,planet,kernels,conv,pixel,stroke,classify,type XY} from './pixels'

const empty=()=>Array<number>(side*side).fill(0)
const valid=(v:unknown):v is number[]=>Array.isArray(v)&&v.length===side*side&&v.every(s=>Number.isInteger(s)&&s>=0&&s<=255)
function coord(e:PointerEvent<HTMLCanvasElement>):XY {
  const box=e.currentTarget.getBoundingClientRect()
  const bounded=(n:number)=>Math.max(0,Math.min(side-1,Math.floor(n*side)))
  return [bounded((e.clientX-box.left)/box.width),bounded((e.clientY-box.top)/box.height)]
}
function Bitmap({a,draw,probe,focus,label}:{a:number[],draw?:(from:XY,to:XY)=>void,probe?:XY,focus?:(pos:XY)=>void,label:string}) {
  const ref=useRef<HTMLCanvasElement>(null)
  const prev=useRef<XY|null>(null)
  useEffect(()=>{
    const canvas=ref.current, g=canvas?.getContext('2d')
    if(!canvas||!g)return
    const img=g.createImageData(side,side)
    for(let i=0;i<a.length;i++){
      const v=a[i]/255
      img.data[i*4]=8+v*173
      img.data[i*4+1]=15+v*240
      img.data[i*4+2]=25+v*223
      img.data[i*4+3]=255
    }
    g.putImageData(img,0,0)
    if(probe){
      g.strokeStyle='#ffba61';g.lineWidth=.7
      g.strokeRect(probe[0]-1,probe[1]-1,3,3)
    }
  },[a,probe])
  return <canvas aria-label={label} ref={ref} className={'nl-raster'+(draw?' nl-draw':'')} width={side} height={side}
    onPointerDown={e=>{
      const pos=coord(e)
      if(draw){
        e.currentTarget.setPointerCapture(e.pointerId)
        prev.current=pos
        draw(pos,pos)
      }
      focus?.(pos)
    }} onPointerMove={e=>{
      if(draw&&prev.current){
        const next=coord(e)
        draw(prev.current,next)
        prev.current=next
      } else focus?.(coord(e))
    }} onPointerUp={()=>prev.current=null} onPointerCancel={()=>prev.current=null} onLostPointerCapture={()=>prev.current=null}/>
}
function Grid({values}:{values:number[]}) {
  return <div className="nl-kernel">{values.map((v,i)=><span key={i} style={{opacity:v===0?.55:1}}>{v}</span>)}</div>
}

export default function Vision(p:LabProps){
  const {en,initial:init}=p,tr=t(en)
  const [mode,setMode]=useState(init?.mode===1?1:0)
  const [source,setSource]=useState<number[]|undefined>(()=>valid(init?.source)?init.source:undefined)
  const [sketch,paint]=useState<number[]>(()=>valid(init?.sketch)?init.sketch:empty())
  const [report,setReport]=useState<ReturnType<typeof classify>|undefined>(undefined)
  const [filter,choose]=useState<number>([0,1,2,3,4].includes(init?.filter)?init.filter:0)
  const [gain,adjust]=useState<number>(Number.isFinite(init?.gain)&&init.gain>=.1&&init.gain<=5?init.gain:1)
  const [pos,move]=useState<XY>([93,43])
  const [error,setError]=useState(false)
  const [achieved,complete]=useState(false)
  const raw=useMemo(()=>source??planet(),[source])
  const out=useMemo(()=>conv(raw,filter,gain),[raw,filter,gain])
  const patch=kernels[filter].map((_,i)=>pixel(raw,pos[0]+i%3-1,pos[1]+Math.floor(i/3)-1))
  const names=en?['Circle','Square','Triangle']:['Круг','Квадрат','Треугольник']
  const filters=en?['Contours · Laplacian','Vertical · Sobel X','Horizontal · Sobel Y','Gaussian blur','Sharpen']:
    ['Контуры · Лапласиан','Вертикали · Собель X','Горизонтали · Собель Y','Гауссово размытие','Резкость']
  const result=report&&report.similarity>=.73&&report.votes[report.best]>=4?report.best:-1

  async function load(e:ChangeEvent<HTMLInputElement>) {
    const file=e.currentTarget.files?.[0]
    e.currentTarget.value=''
    if(!file)return
    setError(false)
    try{
      if(file.size>8*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error()
      const bmp=await createImageBitmap(file)
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=side
      const g=canvas.getContext('2d')!
      const r=side/Math.max(bmp.width,bmp.height)
      g.fillStyle='black';g.fillRect(0,0,side,side)
      g.drawImage(bmp,(side-bmp.width*r)/2,(side-bmp.height*r)/2,bmp.width*r,bmp.height*r)
      bmp.close()
      const data=g.getImageData(0,0,side,side).data
      setSource(empty().map((_,i)=>Math.round(.299*data[4*i]+.587*data[4*i+1]+.114*data[4*i+2])))
    }catch{setError(true)}
  }

  return <Frame p={p} title={tr('Компьютерное зрение','Computer vision')}
    description={tr('Выделите контуры на фото с помощью фильтра или обучите взгляд на простых фигурах.','Use a filter to extract edges from photos, then test a classifier on simple shapes.')}
    task={tr('В режиме «Рисунок» нарисуйте контур круга и получите ответ «Круг».','In Sketch mode, draw a circle outline and get a Circle prediction.')}
    success={achieved} data={{mode,source,filter,gain,sketch}}
    warning={source?tr('Опыт включает миниатюру 128 × 128.','Includes a 128 × 128 thumbnail.'):undefined}
    explain={<>
      <p>{tr('Ядро фильтра скользит по яркостям пикселей. Мы перемножаем соответствующие числа, складываем и умножаем результат на усиление. При размытии сумма делится на 16. Для контуров берём модуль, а затем все яркости ограничиваем диапазоном 0–255. Краевые пиксели повторяются. Мятный оттенок используется для показа.','A small kernel slides across pixel brightness values. Corresponding entries are multiplied and summed, then scaled by the gain. Blur divides the sum by 16. Edge filters use the absolute response. Values are clipped to 0–255, boundaries repeat edge pixels, and the display uses a mint tint.')}</p>
      <p>{tr('В свёрточных сетях значения ядра подбираются во время обучения. Здесь фильтры заданы вручную. Как и в большинстве свёрточных слоёв, вычисляется взаимная корреляция без переворота ядра.','Convolutional networks learn kernel values during training. Here we use hand-crafted filters. As in most convolutional layers, we compute cross-correlation without flipping the kernel.')}</p>
      <p>{tr('Для рисунков работает отдельный классификатор k-NN. После обрезки пустых краёв рисунок превращается в 100 признаков плотности штриха. Из 63 сгенерированных образцов алгоритм выбирает 7 ближайших по косинусному сходству. Нужны большинство голосов и сходство с ближайшим образцом от 0,73. Процент голосов не измеряет достоверность ответа.','Sketches use a separate k-NN classifier. After cropping empty borders, each drawing becomes 100 stroke-density features. Of 63 generated examples the algorithm takes the 7 nearest by cosine similarity. It requires a majority and a closest match of at least 0.73. The vote share is not calibrated confidence.')}</p>
    </>}>
    <div className="nl-toolbar"><Seg items={en?['Image filters','Sketch']:['Фильтры','Рисунок']} title={tr('Режим','Mode')} value={mode} change={setMode}/></div>
    {!mode?<div className="nl-three">
      <Panel title={tr('Фильтр','Filter')}>
        <Select title={tr('Операция','Operation')} items={filters} value={filter} change={choose}/>
        <Range title={tr('Усиление','Gain')} min={.1} max={5} step={.1} value={gain} display={gain.toFixed(1)+'×'} change={adjust}/>
        <small>{tr('Коэффициенты ядра','Kernel coefficients')}{filter===3?' ÷ 16':''}</small>
        <Grid values={kernels[filter]}/>
        <small>{tr('Коснитесь изображения, чтобы увидеть расчёт для выбранного участка.','Touch the image to inspect a neighbourhood.')}</small>
      </Panel>
      <Panel title={tr('Оригинал','Input')} extra={<code>128 × 128</code>}>
        <Bitmap a={raw} focus={move} probe={pos} label={tr('Яркость пикселей','Pixel brightness')}/>
        <div className="nl-actions">
          <label className="nl-btn nl-upload"><Upload size={17}/>{tr('Загрузить фото','Upload photo')}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={load}/></label>
          <button className="nl-btn" disabled={!source} aria-label={tr('Сброс','Reset')} onClick={()=>{setSource(undefined);setError(false)}}><RotateCcw size={17}/></button>
        </div>
        <small className={error?'nl-error':''}>{error?tr('Ошибка загрузки. ','Upload error. '):''}JPG, PNG, WebP · {tr('до 8 МБ','up to 8 MB')}</small>
      </Panel>
      <Panel title={tr('Карта признаков','Feature map')} extra={<code>{tr('Выход','Output')} {out[pos[0]+side*pos[1]]}</code>}>
        <Bitmap a={out} focus={move} probe={pos} label={tr('После фильтра','Filtered pixels')}/>
        <div className="nl-patch"><small>{tr('Входные пиксели','Input pixels')}<br/>x = {pos[0]}, y = {pos[1]}</small><Grid values={patch}/></div>
      </Panel>
    </div>:<div className="nl-pair">
      <Panel title={tr('Холст','Canvas')} extra={<button className="nl-btn" onClick={()=>{paint(empty());setReport(undefined)}}><Eraser size={17}/>{tr('Очистить','Clear')}</button>}>
        <Bitmap a={sketch} label={tr('Нарисуйте контур','Draw an outline')} draw={(from,to)=>{
          paint(a=>{const b=a.slice();stroke(b,from,to);return b});setReport(undefined)
        }}/>
      </Panel>
      <Panel title={tr('Классификатор','Classifier')} extra={<code>k-NN · k = 7</code>}>
        <p>{tr('Нарисуйте крупный круг, квадрат или треугольник вершиной вверх. Рисуйте один контур без заливки и наклона.','Draw a large circle, square or upright triangle. Use a single outline without shading or rotation.')}</p>
        <button className="nl-btn nl-primary" onClick={()=>{
          const r=classify(sketch)
          setReport(r)
          if(r&&r.best===0&&r.similarity>=.73&&r.votes[0]>=4)complete(true)
        }}><Scan size={18}/>{tr('Распознать','Classify')}</button>
        <div className="nl-result" role="status">
          <small>{tr('Предсказание','Prediction')}</small>
          <strong>{report===undefined?'—':report===null?tr('Рисунок слишком мал','Sketch too small'):result<0?tr('Не уверен','Uncertain'):names[result]}</strong>
        </div>
        <small>{tr('Доли голосов семи соседей','Vote shares of seven neighbours')}</small>
        <Bars rows={names.map((n,i)=>[n,(report?.votes[i]??0)/7])}/>
        {report&&<small>{tr('Сходство с ближайшим образцом','Closest similarity')} · {report.similarity.toFixed(3)}</small>}
      </Panel>
    </div>}
  </Frame>
}
