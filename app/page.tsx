"use client"
import {Auth, Logout} from "../features/Auth"
import {useEffect,useRef,useState} from 'react'
import {ChevronDown, Globe, UserRound, Menu, X, LogIn, Check, LoaderCircle, Bookmark, ShieldCheck, LogOut} from 'lucide-react'
import {Home, LabIndex, labs} from '../features/Home'
import {Profile,Admin,signIn} from '../features/Profile'
import Learn from '../features/learn'
import Catalog from '../features/catalog'
import Labs from '../features/labs'
import Scene from '../features/scene'
import {database,empty, type State} from '../db/client'

function go(s:string){location.hash='/'+s}
export default function NeuralLab(){
 const [path,route]=useState('home'),[en,language]=useState(false),[menu,open]=useState(''),[state,update]=useState<State>(empty)
 const [compare,choose]=useState<string[]>([]),[error,fail]=useState(false),[toast,msg]=useState('')
 const timer=useRef(0)
 const nav=[['home','Обзор','Overview'],['learn','Обучение','Learn'],['lab','Лаборатория','Laboratory'],['models','Модели','Models'],['history','История','History']]
 const [section,id,run]=path.split('/'),active=section==='scene'?'lab':section
 const toggle=(s:string)=>open(menu===s?'':s)
 const ready=!!state.version
 function show(s:string){msg(s);clearTimeout(timer.current);timer.current=window.setTimeout(()=>msg(''),3500)}
 useEffect(()=>{
  const sync=()=>{route(location.hash.slice(1).replace(/^\//,'')||'home');open('');window.scrollTo(0,0)}
  const close=(e:Event)=>{if(e.type==='keydown'?(e as KeyboardEvent).key==='Escape':!(e.target as Element).closest('header.top'))open('')}
  sync()
  language(localStorage.getItem('nl-locale')==='en')
  choose(JSON.parse(localStorage.getItem('nl-compare')||'[]'))
  window.addEventListener('hashchange',sync);document.addEventListener('click',close);document.addEventListener('keydown',close)
  database.start().then(update).catch(e=>{console.error('PostgreSQL',e);fail(true)})
  return ()=>{window.removeEventListener('hashchange',sync);document.removeEventListener('click',close);document.removeEventListener('keydown',close)}
 },[])
 useEffect(()=>{
  document.documentElement.lang=en?'en':'ru'
  document.title=(nav.find(row=>row[0]===active)?.[en?2:1]||(en?'Profile':'Профиль'))+' · NeuralLab'
 },[en,active])
 function setCompare(v:string[]){choose(v);localStorage.setItem('nl-compare',JSON.stringify(v))}
 function failed(err:unknown){
  const reason=err instanceof Error?err.message:''
  show(reason==='409'?(en?'Changed in another window. Reload to continue.':'Данные изменились в другой вкладке. Обновите страницу.'):reason==='limit'?(en?'40 experiments saved. Delete an old one first.':'Сохранено 40 опытов. Сначала удалите старый.'):(en?'Save failed. Check your connection.':'Не удалось сохранить. Проверьте подключение.'))
 }
 function store(action:Parameters<typeof database.change>[0],message?:string){
  database.change(action).then(data=>{update(v=>({...v,...data}));if(message)show(message)}).catch(failed)
 }
 function done(id:string){
  if(!state.completed.includes(id))store(tx=>tx.query('INSERT INTO completions(id) VALUES($1) ON CONFLICT DO NOTHING',[id]),en?'Progress saved':'Прогресс сохранён')
 }
 function favorite(id:string){
  const remove=state.favorites.includes(id)
  store(tx=>tx.query(remove?'DELETE FROM bookmarks WHERE id=$1':'INSERT INTO bookmarks(id) VALUES($1) ON CONFLICT DO NOTHING',[id]),remove?(en?'Removed from favorites':'Удалено из избранного'):(en?'Added to favorites':'Добавлено в избранное'))
 }
 function save(title:string,data:any){
  store(tx=>tx.query('INSERT INTO runs(id,title,lab,payload) VALUES ($1,$2,$3,$4::jsonb)',[crypto.randomUUID(),title,data.lab,JSON.stringify(data)]),en?'Experiment saved to profile':'Эксперимент сохранён в профиле')
 }
 const common={en,go,state}
 function body(){
  if(section==='auth'&&!state.name)return <Auth en={en}/>
  if(!ready && (['models','profile','admin'].includes(section)||run))return <div className="loading">{error?<button className="secondary" onClick={()=>location.reload()}>{en?'Retry':'Повторить'}</button>:<><LoaderCircle/>{en?'Opening PostgreSQL…':'Открываем PostgreSQL…'}</>}</div>
  if(section==='lab')return !labs.some(l=>l.id===id)?<LabIndex {...common}/>:<Labs en={en} go={go} key={path} lab={id} save={save} done={done} initial={state.experiments.find(x=>x.id===run)?.data}/>
  if(section==='scene')return <Scene en={en} go={go} done={done}/>
  if(section==='models')return <Catalog {...common} favorite={favorite} models={state.models} favorites={state.favorites} path={path} compare={compare} setCompare={setCompare}/>
  if(section==='learn'||section==='history')return <Learn en={en} go={go} completed={state.completed} done={done} path={path}/>
  if(section==='admin'&&state.admin)return <Admin state={state} en={en} publish={async settings=>{
   try{await database.publish(settings);update(v=>({...v,settings}));show(en?'Published':'Опубликовано')}catch(e){failed(e)}
  }}/>
  if(section==='profile'||section==='auth'||section==='admin')return <Profile {...common}
   del={id=>store(tx=>tx.query('DELETE FROM runs WHERE id=$1',[id]))}
   rename={(id,title)=>store(tx=>tx.query('UPDATE runs SET title=$2 WHERE id=$1',[id,title]))}
   transfer={()=>database.importGuest().then(book=>{update(v=>({...v,...book,canImport:false}));show(en?'Progress added':'Прогресс добавлен')}).catch(failed)}/>
  return <Home {...common}/>
 }
 return <>
  <header className="top"><div className="wrap">
   <a className="wordmark" href="#/home" onClick={()=>open('')}><img alt="" src="/favicon.svg"/>NeuralLab</a>
   <nav className={menu==='nav'?'shown':''}>
    {nav.map(([dest,ru,eg])=><a key={dest} className={active===dest?'current':''} aria-current={active===dest?'page':undefined} href={'#/'+dest} onClick={()=>open('')}>{en?eg:ru}</a>)}
   </nav>
   <div className="account">
    <div className="dropdown">
     <button className="lang" onClick={()=>toggle('lang')} aria-expanded={menu==='lang'}><Globe size={18}/>{en?'EN':'RU'}<ChevronDown size={14}/></button>
     {menu==='lang'&&<div className="drop">{['Русский','English'].map((l,i)=><button key={i} onClick={()=>{language(!!i);localStorage.setItem('nl-locale',i?'en':'ru');open('')}}>{l}{+en===i&&<Check size={16}/>}</button>)}</div>}
    </div>
    <div className="dropdown">
     <button className="access" title={en?'Account':'Аккаунт'} onClick={()=>state.name?toggle('user'):go('auth')} aria-expanded={menu==='user'}><UserRound size={18}/><span>{state.name?(en?'Profile':'Профиль'):(en?'Sign in':'Войти')}</span></button>
     {menu==='user'&&<div className="drop userdrop" onClick={()=>open('')}>
      {!state.name&&<a href={signIn}><LogIn size={17}/>{en?'Sign in':'Войти'}</a>}
      <a href="#/profile"><Bookmark size={17}/>{en?'My progress':'Мой прогресс'}</a>
      {state.admin&&<a href="#/admin"><ShieldCheck size={17}/>{en?'Admin':'Управление'}</a>}
      {state.name&&<Logout en={en} />}
     </div>}
    </div>
    <button className="menu-toggle" title={en?'Menu':'Меню'} aria-expanded={menu==='nav'} onClick={()=>toggle('nav')}>{menu==='nav'?<X/>:<Menu/>}</button>
   </div>
  </div></header>
  {error&&<div role="alert" className="notice">{en?'PostgreSQL unavailable. Reload to restore access to your data.':'PostgreSQL недоступен. Перезагрузите страницу для доступа к данным.'}</div>}
  <div className="route">{body()}</div>
  <footer className="wrap"><a className="wordmark" href="#/home"><img src="/favicon.svg" alt=""/>NeuralLab</a><a href="#/profile"><UserRound size={16}/>{en?'My progress':'Мой прогресс'}</a><a href="#/models">LiveBench 2.0</a></footer>
  {toast&&<button className="toast" role="status" onClick={()=>msg('')}>{toast}<X size={15}/></button>}
 </>
}
