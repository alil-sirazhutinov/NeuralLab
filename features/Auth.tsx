"use client"
import {useState} from 'react'
import {Eye,EyeOff,KeyRound,UserPlus} from 'lucide-react'

async function request(action:string,login='',password=''){
 const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json','x-neurallab':'1'},body:JSON.stringify({action,login,password})})
 if(!r.ok)throw Error(String(r.status))
 location.replace('/#/profile')
 location.reload()
}
export function Logout({en,styled=false}:{en:boolean,styled?:boolean}){
 return <button className={styled?'secondary':''} onClick={()=>request('logout').catch(()=>alert(en?'Sign out failed':'Не удалось выйти'))}>{en?'Sign out':'Выйти'}</button>
}
export function Auth({en}:{en:boolean}){
 const [register,mode]=useState(false),[visible,show]=useState(false),[busy,set]=useState(false),[error,report]=useState('')
 const t=(ru:string,eng:string)=>en?eng:ru
 return <main className="signin"><form key={String(register)} onSubmit={async e=>{
  e.preventDefault()
  const data=new FormData(e.currentTarget),password=String(data.get('password'))
  if(register&&password!==data.get('confirm'))return report(t('Пароли не совпадают','Passwords do not match'))
  report('');set(true)
  try{await request(register?'register':'login',String(data.get('login')).trim(),password)}
  catch(e){
   const code=e instanceof Error?e.message:''
   report(code==='409'?t('Логин занят','Username already taken'):code==='401'?t('Неверный логин или пароль','Invalid username or password'):code==='429'?t('Слишком много попыток. Повторите через 10 минут.','Too many attempts. Try again in 10 minutes.'):code==='400'?t('Проверьте длину пароля и формат логина','Check username and password length'):t('Ошибка соединения. Повторите попытку.','Connection failed. Please retry.'))
   set(false)
  }
 }}>
 <div className="eyebrow">{register?<UserPlus/>:<KeyRound/>}NeuralLab</div>
 <h1>{register?t('Регистрация','Create account'):t('Вход в профиль','Sign in')}</h1>
 <label>{t('Логин','Username')}<input name="login" autoComplete="username" required minLength={3} maxLength={32} autoCapitalize="none" spellCheck={false}/></label>
 {register&&<small>{t('3–32 символа. Латиница, кириллица, цифры, точка, дефис или подчёркивание.','3–32 Latin or Cyrillic letters, digits, dots, hyphens or underscores.')}</small>}
 <label>{t('Пароль','Password')}<span><input name="password" type={visible?'text':'password'} autoComplete={register?'new-password':'current-password'} required minLength={12} maxLength={128}/><button type="button" aria-label={t('Показать пароль','Show password')} aria-pressed={visible} onClick={()=>show(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></span></label>
 {register&&<><small>{t('От 12 до 128 символов. Сохраните пароль в менеджере паролей.','12–128 characters. Save it in your password manager.')}</small><label>{t('Повторите пароль','Confirm password')}<input required name="confirm" type={visible?'text':'password'} autoComplete="new-password"/></label></>}
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy} className="primary">{busy?'…':register?t('Создать аккаунт','Create account'):t('Войти','Sign in')}</button>
 <button disabled={busy} type="button" className="textlink" onClick={()=>{mode(!register);report('');show(false)}}>{register?t('Уже есть аккаунт? Войти','Already registered? Sign in'):t('Создать аккаунт','Create account')}</button>
 </form></main>
}
