import {Dumbbell,ClipboardList,TrendingUp} from 'lucide-react';
export function BottomNav({tab,go}:{tab:string,go:(t:string)=>void}){
  return <nav className="bottom-nav">{([['Registrar sesión','Hoy',Dumbbell],['Rutinas','Rutina',ClipboardList],['Progreso','Progreso',TrendingUp]] as any[]).map(([t,label,Icon])=><button type="button" key={t} className={tab===t?'on':''} onClick={()=>go(t)}><Icon size={22}/>{label}</button>)}</nav>;
}
