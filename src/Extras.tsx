import {useEffect,useState} from 'react';
import {supabase} from './supabase';
export const fdate=(d:string)=>d?new Date(d+'T12:00').toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'}):'';
const scale=Array.from({length:11},(_,i)=>i);
export function Feeling(){return <div>{[['pain','Dolor (0 = nada, 10 = máximo)'],['effort','Esfuerzo (0 = nada, 10 = máximo)']].map(([n,l])=><label key={n}>{l}<select name={n} defaultValue=""><option value="">Sin responder</option>{scale.map(i=><option key={i}>{i}</option>)}</select></label>)}</div>}

export function summarize(entries:any[],day:any,sets:any[],sessions:any[],clientId:string){
  const ids=new Set(sessions.filter(s=>s.client_id===clientId).map(s=>s.id)),records:string[]=[];
  day.exercises.forEach((ex:any,i:number)=>{const now=Math.max(0,...entries.filter(e=>e.exercise_index===i).map(e=>e.kg)),before=sets.filter(t=>ids.has(t.session_id)&&t.exercise===ex.name).map(t=>Number(t.kg));if(before.length&&now>Math.max(...before))records.push(`${ex.name}: ${now} kg`)});
  return {series:entries.length,volume:entries.reduce((n,e)=>n+e.kg*e.reps,0),records};
}
export function Summary({data,close}:{data:any,close:()=>void}){return <div className="overlay"><section className="panel"><h2>¡Sesión guardada!</h2><p>{data.series} series · {data.volume} kg de volumen</p>{data.records.length>0&&<><h3>Récords nuevos</h3>{data.records.map((r:string,i:number)=><p key={i}>{r}</p>)}</>}<button type="button" className="gold" onClick={close}>Continuar</button></section></div>}

export function SessionExtra({s,coach,reload}:{s:any,coach:boolean,reload:()=>void}){
  const [text,setText]=useState(s.comment||''),[msg,setMsg]=useState('');
  async function save(){const r=await supabase.rpc('set_comment',{p_session:s.id,p_text:text});setMsg(r.error?r.error.message:'Comentario guardado.');if(!r.error)reload()}
  return <div className="session-note">{(s.pain!=null||s.effort!=null)&&<p>Dolor: {s.pain??'—'}/10{s.pain_zone?` (${s.pain_zone})`:''} · Esfuerzo: {s.effort??'—'}/10</p>}
    {coach?<><label className="no-print">Tu comentario<textarea maxLength={1000} value={text} onChange={e=>setText(e.target.value)}/></label><button type="button" className="secondary no-print" onClick={save}>Guardar comentario</button>{msg&&<small role="status"> {msg}</small>}</>:s.comment&&<p><strong>Tu entrenador:</strong> {s.comment}</p>}</div>;
}

export function Templates({program,busy,apply}:{program:any,busy:boolean,apply:(t:any)=>void}){
  const [list,setList]=useState<any[]>([]),[id,setId]=useState(''),[msg,setMsg]=useState('');
  const load=async()=>{const r=await supabase.from('templates').select('*').order('name');if(r.error)setMsg(r.error.message);else setList(r.data)};
  useEffect(()=>{load()},[]);
  const chosen=list.find(t=>t.id===id);
  async function save(){const name=prompt('Nombre de la plantilla (ej. Rodilla)',program.title)?.trim();if(!name)return;const r=await supabase.from('templates').insert({name,weeks:program.weeks,days:program.days});setMsg(r.error?r.error.message:'Plantilla guardada.');load()}
  async function remove(){if(!confirm(`¿Borrar la plantilla ${chosen.name}?`))return;await supabase.from('templates').delete().eq('id',id);setId('');load()}
  return <details className="panel"><summary>Plantillas de rutinas</summary>{program&&<button type="button" className="secondary full" onClick={save}>Guardar este plan como plantilla</button>}
    <label>Mis plantillas<select value={id} onChange={e=>setId(e.target.value)}><option value="">Elige una</option>{list.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
    {chosen&&<><button type="button" className="gold" disabled={busy} onClick={()=>{if(confirm('Será el plan actual de este atleta y empieza hoy. ¿Aplicar?'))apply(chosen)}}>Aplicar a este atleta</button><button type="button" className="text-button full" onClick={remove}>Borrar plantilla</button></>}{msg&&<p role="status">{msg}</p>}</details>;
}
