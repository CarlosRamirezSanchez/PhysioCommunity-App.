import type {ReactNode} from 'react';
import {ChevronDown,Dumbbell} from 'lucide-react';
export function DayCard({list,label,name,info,children}:{list:boolean,label:string,name:string,info:string,children:ReactNode}){
  const title=<div><span className="eyebrow">{label}</span><h2>{name}</h2>{list&&<small className="muted">{info}</small>}</div>;
  if(list)return <details className="panel day-item"><summary>{title}<ChevronDown size={22} className="chevron"/></summary>{children}</details>;
  return <section className="panel"><div className="section-head">{title}<Dumbbell size={20}/></div>{children}</section>;
}
