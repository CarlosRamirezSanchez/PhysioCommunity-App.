import {useEffect,useState} from 'react';
import {supabase} from './supabase';
import {fdate} from './Extras';
const iso=(d:Date)=>d.toLocaleDateString('en-CA');
export function friendly(m:string){
  if(!navigator.onLine||/fetch|network/i.test(m))return 'No hay conexión. Revisa tu internet e inténtalo de nuevo; lo escrito sigue en pantalla.';
  if(/JWT|token/i.test(m))return 'Tu sesión expiró. Sal y vuelve a entrar.';
  if(/row-level|permission/i.test(m))return 'No tienes permiso para hacer esto.';
  if(/violates|constraint|invalid input/i.test(m))return 'Hay un dato no válido. Revisa los números y vuelve a intentar.';
  return /[áéíóúñ¿¡]|^(Usa|El |La |Las |Este|Código|Registra|Inicia)/.test(m)?m:'No se pudo completar. Inténtalo de nuevo.';
}
const zones:[string,number,number][]=[['Cabeza o cuello',60,22],['Hombro derecho',34,48],['Hombro izquierdo',86,48],['Pecho o espalda alta',60,58],['Codo derecho',25,82],['Codo izquierdo',95,82],['Zona lumbar o abdomen',60,88],['Muñeca o mano derecha',17,112],['Muñeca o mano izquierda',103,112],['Cadera',60,112],['Rodilla derecha',48,160],['Rodilla izquierda',72,160],['Tobillo o pie derecho',47,205],['Tobillo o pie izquierdo',73,205]];
export function BodyMap(){
  const [z,setZ]=useState('');
  return <div><p>¿Dónde dolió? (vista de frente)</p><input type="hidden" name="zone" value={z}/>
    <svg viewBox="0 0 120 220" style={{width:'100%',maxWidth:260,display:'block',margin:'auto'}}>
      <path d="M60 36V112M34 48H86M34 48L17 112M86 48L103 112M60 112L48 160L47 205M60 112L72 160L73 205" stroke="#bbb" strokeWidth="9" fill="none" strokeLinecap="round"/><circle cx="60" cy="20" r="14" fill="#bbb"/>
      {zones.map(([n,x,y])=><circle key={n} role="button" aria-label={n} tabIndex={0} cx={x} cy={y} r="10" fill={z===n?'#e0ac2b':'#fff'} stroke="#111" onClick={()=>setZ(z===n?'':n)} onKeyDown={e=>{if(e.key==='Enter')setZ(n)}}/>)}
    </svg><p role="status">{z||'Sin zona marcada'}</p></div>;
}
export function Card({clientId,coach}:{clientId:string,coach:boolean}){
  const empty={injuries:'',avoid:'',goals:''};
  const [c,setC]=useState<any>(empty),[msg,setMsg]=useState('');
  useEffect(()=>{let on=true;setC(empty);setMsg('');supabase.from('athlete_cards').select('*').eq('client_id',clientId).maybeSingle().then(r=>{if(on&&r.data)setC(r.data)});return()=>{on=false}},[clientId]);
  async function save(){const r=await supabase.from('athlete_cards').upsert({client_id:clientId,injuries:c.injuries,avoid:c.avoid,goals:c.goals});setMsg(r.error?friendly(r.error.message):'Ficha guardada.')}
  return <details className="panel no-print"><summary>Ficha del atleta{c.avoid?' · ⚠ hay ejercicios a evitar':''}</summary>{[['injuries','Lesiones'],['avoid','Ejercicios que debe evitar'],['goals','Objetivos']].map(([k,l])=>coach?<label key={k}>{l}<textarea value={c[k]} onChange={e=>setC({...c,[k]:e.target.value})}/></label>:<p key={k}><strong>{l}:</strong> {c[k]||'Sin datos'}</p>)}{coach&&<button type="button" className="gold" onClick={save}>Guardar ficha</button>}{msg&&<p role="status">{msg}</p>}</details>;
}
export function Tests({clientId,coach}:{clientId:string,coach:boolean}){
  const [list,setList]=useState<any[]>([]),[f,setF]=useState({name:'',value:'',unit:'°'}),[msg,setMsg]=useState('');
  const load=()=>supabase.from('tests').select('*').eq('client_id',clientId).order('date').then(r=>{if(r.error)setMsg(friendly(r.error.message));else setList(r.data)});
  useEffect(()=>{setList([]);load()},[clientId]);
  async function add(){if(!f.name.trim()||f.value==='')return setMsg('Escribe la prueba y el resultado.');const r=await supabase.from('tests').insert({client_id:clientId,date:iso(new Date()),name:f.name.trim(),value:Number(f.value),unit:f.unit});if(r.error)return setMsg(friendly(r.error.message));setMsg('');setF({...f,value:''});load()}
  return <details className="panel"><summary>Pruebas periódicas</summary>{coach&&<div className="no-print">{[['name','Prueba (ej. Flexión de rodilla derecha)','text'],['value','Resultado','number'],['unit','Unidad (°, kg, s)','text']].map(([k,l,t])=><label key={k}>{l}<input type={t} value={(f as any)[k]} onChange={e=>setF({...f,[k]:e.target.value})}/></label>)}<button type="button" className="gold" onClick={add}>Añadir resultado</button></div>}{msg&&<p role="status">{msg}</p>}
    <div className="table-scroll"><table><thead><tr><th>Fecha</th><th>Prueba</th><th>Resultado</th><th>Cambio</th></tr></thead><tbody>{list.map((t,i)=>{const prev=list.slice(0,i).reverse().find(p=>p.name===t.name&&p.unit===t.unit),d=prev?+(t.value-prev.value).toFixed(2):null;return <tr key={t.id}><td>{fdate(t.date)}</td><td>{t.name}</td><td>{t.value} {t.unit}</td><td>{d===null?'—':(d>0?'+':'')+d}{coach&&<button type="button" className="text-button" onClick={async()=>{if(confirm('¿Borrar este resultado?')){await supabase.from('tests').delete().eq('id',t.id);load()}}}>Borrar</button>}</td></tr>})}</tbody></table></div></details>;
}
export function PainLoad({sessions,sets,exercise}:{sessions:any[],sets:any[],exercise:string}){
  const rows=[...sessions].reverse().map(s=>({date:s.date,pain:s.pain,kg:Math.max(-1,...sets.filter(t=>t.session_id===s.id&&t.exercise===exercise).map(t=>Number(t.kg)))})).filter(r=>r.kg>=0&&r.pain!=null).slice(-12);
  if(!rows.length)return null;
  const max=Math.max(1,...rows.map(r=>r.kg)),x=(i:number)=>20+(rows.length>1?i*260/(rows.length-1):130);
  const line=(v:(r:any)=>number,color:string)=><><polyline points={rows.map((r,i)=>`${x(i)},${110-v(r)*100}`).join(' ')} fill="none" stroke={color} strokeWidth="3"/>{rows.map((r,i)=><circle key={i} cx={x(i)} cy={110-v(r)*100} r="4" fill={color}/>)}</>;
  return <section className="panel"><h2>Dolor y carga: {exercise}</h2><svg viewBox="0 0 300 120" style={{width:'100%'}}>{line(r=>r.kg/max,'#111')}{line(r=>r.pain/10,'#e0ac2b')}</svg><p>Negro: carga (máx. {max} kg). Dorado: dolor (0 a 10). {fdate(rows[0].date)} a {fdate(rows[rows.length-1].date)}.</p></section>;
}
export function Calendar({program,sessions}:{program:any,sessions:any[]}){
  const [off,setOff]=useState(0),now=new Date(),first=new Date(now.getFullYear(),now.getMonth()+off,1),today=iso(now);
  const done=new Set(sessions.map(s=>s.date)),end=program?new Date(program.start+'T12:00'):null;end?.setDate(end.getDate()+program.weeks*7-1);
  const days=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),blank=(first.getDay()+6)%7;
  return <section className="panel no-print"><div className="athletes-head"><button type="button" className="secondary" aria-label="Mes anterior" onClick={()=>setOff(off-1)}>‹</button><h2>{first.toLocaleDateString('es-MX',{month:'long',year:'numeric'})}</h2><button type="button" className="secondary" aria-label="Mes siguiente" onClick={()=>setOff(off+1)}>›</button></div>
    <div className="cal">{['L','M','M','J','V','S','D'].map((d,i)=><b key={i}>{d}</b>)}{Array.from({length:blank},(_,i)=><span key={'b'+i}/>)}{Array.from({length:days},(_,i)=>{const d=new Date(first.getFullYear(),first.getMonth(),i+1),k=iso(d),w=(d.getDay()+6)%7,plan=program&&k>=program.start&&k<=iso(end!)&&program.days.some((x:any,n:number)=>!x.rest&&(x.weekday??n)===w);return <span key={k} className={done.has(k)?'done':plan?(k<today?'missed':'plan'):''}>{i+1}</span>})}</div>
    <p>Negro: sesión hecha. Borde dorado: programada. Gris: programada sin registro.</p></section>;
}
export function Records({sessions,sets}:{sessions:any[],sets:any[]}){
  const ids=new Set(sessions.map(s=>s.id)),best:Record<string,number>={};
  sets.forEach(t=>{if(ids.has(t.session_id))best[t.exercise]=Math.max(best[t.exercise]||0,Number(t.kg))});
  const monday=(d:Date)=>{d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
  const weeks=new Set(sessions.map(s=>monday(new Date(s.date+'T12:00')))),c=new Date();let streak=0;
  if(!weeks.has(monday(c)))c.setDate(c.getDate()-7);
  while(weeks.has(monday(c))){streak++;c.setDate(c.getDate()-7)}
  return <section className="panel"><h2>Récords y racha</h2><p><strong>{streak}</strong> {streak===1?'semana seguida':'semanas seguidas'} entrenando.</p>{Object.entries(best).map(([n,kg])=><p key={n}>{n}: <strong>{kg} kg</strong></p>)}</section>;
}
