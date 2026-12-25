import {useEffect,useState} from 'react';
export function RestButton({seconds}:{seconds:number}){
  const [end,setEnd]=useState(0),[,tick]=useState(0);
  useEffect(()=>{if(!end)return;const id=setInterval(()=>{if(Date.now()>=end){setEnd(0);navigator.vibrate?.(400)}else tick(n=>n+1)},250);return()=>clearInterval(id)},[end]);
  const left=end?Math.max(0,Math.ceil((end-Date.now())/1000)):seconds;
  return <button type="button" className="gold" onClick={()=>setEnd(end?0:Date.now()+seconds*1000)}>{end?'Detener ':'Descanso '}{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</button>;
}
