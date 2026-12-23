import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {supabase} from './supabase';
import Home from './Home';
import './styles.css';
function App(){const [session,setSession]=useState<any>(undefined),[mode,setMode]=useState(location.search.includes('invite')?'up':'in'),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
useEffect(()=>{supabase.auth.getSession().then(r=>setSession(r.data.session));const {data}=supabase.auth.onAuthStateChange((event,s)=>{setSession(s);if(event==='PASSWORD_RECOVERY')setMode('new')});return()=>data.subscription.unsubscribe()},[]);
if(session===undefined)return null;
if(session&&mode!=='new')return <Home key={session.user.id}/>;
async function submit(e:any){e.preventDefault();setBusy(true);setMsg('');const f=new FormData(e.currentTarget),email=String(f.get('email')),password=String(f.get('password'));
const back=location.origin+'/'+location.search;
const r:any=mode==='in'?await supabase.auth.signInWithPassword({email,password}):mode==='up'?await supabase.auth.signUp({email,password,options:{emailRedirectTo:back}}):mode==='reset'?await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin}):await supabase.auth.updateUser({password});
setBusy(false);if(r.error)setMsg(r.error.message);else if(mode==='new'){setMode('in')}else if(mode==='reset')setMsg('Si el correo está registrado, recibirás un enlace.');else if(mode==='up'&&!r.data.session)setMsg('Revisa tu correo para confirmar tu cuenta.')}
return <div className="onboarding"><h1>PhysioCommunity</h1><section className="panel"><h2>{{in:'Entrar',up:'Crear cuenta',reset:'Recuperar contraseña',new:'Nueva contraseña'}[mode]}</h2><form onSubmit={submit}>{mode!=='new'&&<label>Correo<input name="email" type="email" required autoComplete="email"/></label>}{mode!=='reset'&&<label>Contraseña<input name="password" type="password" required minLength={8}/></label>}<button className="primary full" disabled={busy}>{busy?'Espera…':'Continuar'}</button></form>{msg&&<p role="status">{msg}</p>}{mode!=='in'&&<button className="text-button full" onClick={()=>{setMode('in');setMsg('')}}>Ya tengo cuenta</button>}{mode==='in'&&<><button className="text-button full" onClick={()=>{setMode('up');setMsg('')}}>Crear cuenta</button><button className="text-button full" onClick={()=>{setMode('reset');setMsg('')}}>Olvidé mi contraseña</button></>}<a href="/privacidad.html">Aviso de privacidad</a></section></div>}
createRoot(document.getElementById('root')!).render(<App/>);
