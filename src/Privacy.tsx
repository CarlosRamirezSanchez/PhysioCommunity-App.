import {useEffect,useState,type ReactNode} from 'react';
import {supabase} from './supabase';
const VERSION='2026-12';
export function ConsentGate({children}:{children:ReactNode}){
  const [state,setState]=useState('loading'),[ok,setOk]=useState(false),[msg,setMsg]=useState('');
  const check=()=>{setState('loading');supabase.from('consents').select('version').eq('version',VERSION).then(r=>setState(r.error?'error':r.data.length?'yes':'no'))};
  useEffect(check,[]);
  if(state==='yes')return <>{children}</>;
  if(state==='loading')return null;
  async function accept(){const r=await supabase.from('consents').insert({version:VERSION});if(r.error&&r.error.code!=='23505')setMsg('No se pudo guardar. Inténtalo de nuevo.');else setState('yes')}
  return <div className="onboarding"><section className="panel"><h2>Tus datos de salud</h2>
    {state==='error'?<><p>No se pudo comprobar tu consentimiento. Revisa tu conexión.</p><button className="gold" onClick={check}>Reintentar</button></>:<>
    <p>La app puede guardar dolor, lesiones, pruebas físicas y notas. Las verá tu entrenador para planear y seguir tu entrenamiento.</p>
    <p><a href="/privacidad.html" target="_blank">Leer el aviso de privacidad</a></p>
    <label><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/> Doy mi consentimiento expreso para el tratamiento de mis datos de salud. Soy mayor de 18 años.</label>
    <button className="gold" disabled={!ok} onClick={accept}>Aceptar y continuar</button></>}
    {msg&&<p role="status">{msg}</p>}<button className="text-button full" onClick={()=>supabase.auth.signOut({scope:'local'})}>Salir</button></section></div>;
}
async function all(table:string){const out:any[]=[];for(let i=0;;i+=1000){const r=await supabase.from(table).select('*').range(i,i+999);if(r.error)throw r.error;out.push(...r.data);if(r.data.length<1000)return out}}
export function AccountData(){
  const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  async function download(){setBusy(true);setMsg('Preparando…');try{const data:any={fecha:new Date().toISOString()};for(const t of ['profiles','clients','programs','sessions','sets','exercises','templates','athlete_cards','tests','consents'])data[t]=await all(t);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='physiocommunity-mis-datos.json';a.click();setMsg('Archivo descargado. No incluye fotos ni videos.')}catch{setMsg('No se pudo descargar. Inténtalo de nuevo.')}setBusy(false)}
  async function remove(){if(prompt('Esto borra tu cuenta y tus datos. Si eres entrenador, también borra las rutinas e historiales de tus atletas. No se puede deshacer. Escribe BORRAR para confirmar.')!=='BORRAR')return;setBusy(true);
    try{const uid=(await supabase.auth.getUser()).data.user!.id;for(const b of ['media','avatars']){for(;;){const l=await supabase.storage.from(b).list(uid);if(l.error)throw l.error;if(!l.data.length)break;const d=await supabase.storage.from(b).remove(l.data.map(f=>uid+'/'+f.name));if(d.error||!d.data.length)throw d.error||Error()}}
    const r=await supabase.rpc('delete_me');if(r.error)throw r.error;await supabase.auth.signOut({scope:'local'})}catch{setMsg('No se pudo borrar por completo. Escribe al responsable del aviso de privacidad.');setBusy(false)}}
  return <><button type="button" className="secondary full" disabled={busy} onClick={download}>Descargar mis datos</button><button type="button" className="text-button full" disabled={busy} onClick={remove}>Borrar mi cuenta</button>{msg&&<p role="status">{msg}</p>}</>;
}
