import {useState} from 'react';
export function CopyRoutine({program,clients,busy,copy}:{program:any,clients:any[],busy:boolean,copy:(c:any)=>void}){
  const [to,setTo]=useState('');
  const others=clients.filter(c=>c.id!==program.client_id);
  if(!others.length)return null;
  return <section className="panel"><h2>Copiar esta rutina</h2><label>Copiar a<select value={to} onChange={e=>setTo(e.target.value)}><option value="">Elige un atleta</option>{others.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button type="button" className="gold" disabled={!to||busy} onClick={()=>{const c=others.find(x=>x.id===to);if(c&&confirm(`Esta rutina, con sus pesos, será el plan actual de ${c.name}. Empieza hoy. ¿Copiar?`)){copy(c);setTo('')}}}>Copiar rutina</button></section>;
}
