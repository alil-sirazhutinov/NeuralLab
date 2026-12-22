"use client"
import {Logout} from "../features/Auth"
import {useEffect,useState} from 'react'
import {Star, Orbit, GraduationCap, Cloud, Monitor, BookOpen, FlaskConical, Pencil, ShieldCheck, Trash2, Download, LogOut, Save, Database, UserRound, LogIn, Check} from 'lucide-react'
import {labs} from './Home'
import {lessons} from './learn/content'
import type {State,Settings} from '../db/client'
export const signIn='#/auth'
type Props={state:State,en:boolean,go:(s:string)=>void,del:(id:string)=>void,rename:(id:string,title:string)=>void,transfer:()=>void}
export function Profile({state:s,en,go,del,rename,transfer}:Props){
 const [edit,set]=useState(''),[title,change]=useState(''),[erase,confirm]=useState('')
 const lang=en?'en':'ru',has=(id:string)=>s.completed.includes(id)
 const total=lessons.filter(l=>has('learn/'+l.id)).length,pract=labs.filter(l=>has(l.id)).length
 const badges=[
  [BookOpen,en?'First lesson':'Первый урок',total>=1,en?'Pass a quiz':'Пройдите тест'],
  [Orbit,en?'Explorer':'Исследователь',has('scene'),en?'Complete 3D task':'Завершите 3D-задание'],
  [FlaskConical,en?'Experimenter':'Экспериментатор',pract===4,en?'Solve four challenges':'Решите четыре задачи'],
  [GraduationCap,en?'Graduate':'Выпускник',total===lessons.length,en?'Pass all quizzes':'Пройдите все тесты']
 ] as const
 const next=lessons.find(l=>!has('learn/'+l.id))
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({completed:s.completed,favorites:s.favorites,experiments:s.experiments},null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='NeuralLab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 return <main className="wrap full profile">
  <div className="eyebrow"><UserRound size={19}/>{en?'Personal space':'Личный кабинет'}</div>
  <div className="section-title"><h1>{s.name||(en?'Guest profile':'Гостевой профиль')}</h1>
   <div className="actions">
    {s.admin&&<button className="secondary" onClick={()=>go('admin')}><ShieldCheck size={18}/>{en?'Admin':'Управление'}</button>}
    {s.name?<Logout en={en} styled/>:<a className="primary" href={signIn}><LogIn size={18}/>{en?'Sign in':'Войти'}</a>}
   </div>
  </div>
  <p className="sync-status">{s.name?<Cloud size={18}/>:<Monitor size={18}/>}{s.name?(en?'Synced with your account':'Синхронизация с аккаунтом'):(en?'Progress is saved in this browser. Sign in to sync across devices.':'Прогресс сохраняется в этом браузере. Войдите для синхронизации между устройствами.')}</p>
  {s.canImport&&<button className="secondary" onClick={transfer}>{en?'Add progress from this guest browser':'Добавить гостевой прогресс из этого браузера'}</button>}
  <section className="progress">
   <div><h2>{en?'Learning progress':'Прогресс обучения'}</h2><p>{total} / {lessons.length} {en?'lessons':'уроков'} · {pract} / 4 {en?'labs':'практикумов'}</p><progress value={total+pract} max={lessons.length+4}/></div>
   <button className="primary" onClick={()=>go(next?'learn/'+next.id:'lab')}><BookOpen size={18}/>{next?(en?'Continue learning':'Продолжить обучение'):(en?'Open lab':'К практике')}</button>
  </section>
  <div className="badges">{badges.map(([Icon,name,ok,how])=><div key={name} className={ok?'achieved':''}><Icon/><b>{name}</b><small>{ok?(en?'Earned':'Получено'):how}</small></div>)}</div>
  <h2>{en?'Saved experiments':'Сохранённые эксперименты'}</h2>
  {!s.experiments.length?<button className="textlink" onClick={()=>go('lab')}><FlaskConical size={18}/>{en?'Create your first experiment':'Провести первый эксперимент'}</button>:s.experiments.map(x=>
   <div className="notebook-item" key={x.id}>
    {x.id===edit?<form onSubmit={e=>{e.preventDefault();if(title.trim()){rename(x.id,title.trim());set('')}}}><input aria-label={en?'Title':'Название'} autoFocus value={title} onChange={e=>change(e.target.value)} maxLength={100}/><button className="textlink"><Check size={17}/>{en?'Save':'Сохранить'}</button></form>:
    <button className="run" onClick={()=>go('lab/'+x.data.lab+'/'+x.id)}>{x.title}<small>{new Date(x.time).toLocaleString(en?'en-US':'ru-RU')}</small></button>}
    {erase===x.id?<><button className="delete" onClick={()=>{del(x.id);confirm('')}}>{en?'Delete permanently':'Удалить навсегда'}</button><button onClick={()=>confirm('')}>{en?'Cancel':'Отмена'}</button></>:<>
    <button title={en?'Rename':'Переименовать'} onClick={()=>{change(x.title);set(edit===x.id?'':x.id)}}><Pencil size={18}/></button>
    <button title={en?'Delete':'Удалить'} onClick={()=>confirm(x.id)}><Trash2 size={18}/></button></>}
   </div>)}
  <h2>{en?'Favorite models':'Избранные модели'}</h2>
  <div className="actions">{s.favorites.length?s.favorites.map(id=><button key={id} className="secondary" onClick={()=>go('models/'+id)}><Star size={16}/>{s.models.find(m=>m.id===id)?.name}</button>):<button className="textlink" onClick={()=>go('models')}><Star size={18}/>{en?'Choose models from the catalog':'Выбрать модели из каталога'}</button>}</div>
  <div className="actions db-info"><button className="secondary" onClick={download}><Download size={18}/>{en?'Export data':'Скачать данные'} · JSON</button><small><Database size={15}/> PostgreSQL {s.version.split(' ')[0]} · PGlite</small></div>
 </main>
}
export function Admin({state,en,publish}:{state:State,en:boolean,publish:(v:Settings)=>Promise<void>}){
 const [stats,set]=useState<Record<string,number>>(),[settings,edit]=useState(state.settings),[saving,busy]=useState(false)
 useEffect(()=>{fetch('/api/state?stats').then(r=>r.ok?r.json():null).then(data=>set(data as Record<string,number>))},[])
 return <main className="wrap full profile">
  <div className="eyebrow"><ShieldCheck size={18}/> NeuralLab</div><h1>{en?'Administration':'Управление'}</h1>
  {stats?.major&&<p className="sync-status"><Database size={18}/> PostgreSQL {stats.major} · {en?'Accounts':'Аккаунты'} {stats.accounts} · {en?'Active sessions':'Активные сессии'} {stats.sessions}</p>}
  <p>{en?'Cloud notebooks only. Guests are excluded.':'Сводка по облачным записям. Гости не учитываются.'}</p>
  <div className="badges">{['profiles','completed','experiments','favorites'].map((k,i)=><div key={k}><strong>{stats?.[k]??'…'}</strong>{en?k:['Профили','Завершения','Опыты','В избранном'][i]}</div>)}</div>
  <form className="admin" onSubmit={async e=>{e.preventDefault();busy(true);try{await publish(settings)}finally{busy(false)}}}>
   <h2>{en?'Home page':'Главная страница'}</h2>
   <label>{en?'First experiment':'Первый эксперимент'}<select value={settings.featured} onChange={e=>edit({...settings,featured:e.target.value})}>{labs.map(l=><option key={l.id} value={l.id}>{l[en?'en':'ru']}</option>)}</select></label>
   {(['ru','en'] as const).map(k=><label key={k}>{en?'Announcement (leave empty to hide)':'Объявление (оставьте пустым, чтобы скрыть)'} · {k.toUpperCase()}<textarea maxLength={250} value={settings[k]} onChange={e=>edit({...settings,[k]:e.target.value})}/></label>)}
   <button disabled={saving} className="primary"><Save size={18}/>{en?'Publish changes':'Опубликовать изменения'}</button>
  </form>
 </main>
}
