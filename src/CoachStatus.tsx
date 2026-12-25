import {useView,ViewToggle} from './ViewToggle';
const day=(d:Date)=>d.toLocaleDateString('en-CA');
// Compara los días de entreno de los 7 días anteriores (sin contar hoy) con las sesiones registradas.
function status(c:any,programs:any[],sessions:any[]){
  const p=programs.find(x=>x.client_id===c.id);
  if(!p)return ['Sin plan','none'];
  const today=day(new Date());
  if(p.start>today)return ['Por empezar','none'];
  const start=new Date(p.start+'T12:00');
  if(Date.now()-start.getTime()>p.weeks*7*864e5)return ['Plan terminado','none'];
  let expected=0;const from=new Date();from.setHours(12,0,0,0);from.setDate(from.getDate()-7);
  for(let i=0;i<7;i++){const d=new Date(from);d.setDate(d.getDate()+i);if(day(d)<p.start)continue;const w=(d.getDay()+6)%7;if(p.days.some((x:any,n:number)=>!x.rest&&(x.weekday??n)===w))expected++}
  const done=sessions.filter(s=>s.client_id===c.id&&s.date>=day(from)).length;
  return done>=expected?['Al día','ok']:['Atrasado','late'];
}
export function CoachStatus({clients,programs,sessions,open}:{clients:any[],programs:any[],sessions:any[],open:(id:string,tab:string)=>void}){
  const [view,toggle]=useView('status');
  return <section className="panel"><div className="athletes-head"><h2>Tus atletas</h2><ViewToggle view={view} toggle={toggle}/></div><p className="muted">Según los últimos 7 días.</p>{clients.map(c=>{const last=sessions.find(s=>s.client_id===c.id),[label]=status(c,programs,sessions),pain=last?.pain>=7;return pain||label==='Atrasado'?<p className="notice" key={c.id}>⚠ {c.name}: {pain?`reportó dolor ${last.pain}/10`:''}{pain&&label==='Atrasado'?' y ':''}{label==='Atrasado'?'va atrasado':''}</p>:null})}{clients.length===0&&<p>Aún no tienes atletas.</p>}<div className={'athletes '+view}>{clients.map(c=>{const [label,kind]=status(c,programs,sessions);return <div className="athlete-row" key={c.id}><strong>{c.name}</strong><span className={'state '+kind}>{label}</span><button type="button" className="secondary" onClick={()=>open(c.id,'Progreso')}>Progreso</button><button type="button" className="primary" onClick={()=>open(c.id,'Rutinas')}>Rutina</button></div>})}</div></section>;
}
