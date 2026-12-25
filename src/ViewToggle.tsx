import {useState} from 'react';
import {LayoutGrid,List} from 'lucide-react';
export function useView(key:string){
  const [view,setView]=useState(()=>{try{return localStorage.getItem('pc-view-'+key)==='list'?'list':'grid'}catch{return 'grid'}});
  const toggle=()=>{const next=view==='grid'?'list':'grid';setView(next);try{localStorage.setItem('pc-view-'+key,next)}catch{}};
  return [view,toggle] as const;
}
export function ViewToggle({view,toggle}:{view:string,toggle:()=>void}){
  const label=view==='grid'?'Ver como lista':'Ver como galería';
  return <button type="button" className="view-toggle" aria-label={label} onClick={toggle}>{view==='grid'?<List size={20}/>:<LayoutGrid size={20}/>}{view==='grid'?'Lista':'Galería'}</button>;
}
