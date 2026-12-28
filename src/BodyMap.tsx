import {useState} from 'react';
const half='M100 58H111L112 72C120 80 137 79 146 89C156 100 154 119 157 139C160 158 167 171 170 190C173 206 176 215 178 224C186 233 185 249 178 255C172 257 169 247 169 239L164 228C158 208 150 191 146 176C141 160 140 146 136 130C134 150 128 167 129 184C131 199 139 212 139 232C140 262 131 284 129 304C134 327 132 347 124 376L123 392C127 399 136 405 133 410H111C108 402 111 396 110 390C108 364 103 340 107 312C103 292 103 262 100 234Z';
const front='M100 82C108 76 122 77 134 80M100 122C110 130 126 128 134 114M100 135V205M101 150h14M101 167h13M101 184h13M128 196C118 210 108 220 100 224M113 303q8 8 14 0';
const back='M100 62V212M106 92C122 94 132 104 126 124C118 128 108 116 106 92M104 182q14 4 24 14M101 240C112 256 132 248 136 230M109 307h17';
// [nombre, x, y] en la mitad derecha de la figura; "D/I" se completa según el lado
const F:[string,number,number][]=[['Cabeza',100,30],['Cuello',100,66],['Hombro',140,93],['Pecho',115,108],['Brazo',150,128],['Codo',157,157],['Antebrazo',164,188],['Muñeca y mano',176,238],['Abdomen',100,165],['Cadera e ingle',121,215],['Muslo (cuádriceps)',122,262],['Rodilla',119,308],['Espinilla',120,348],['Tobillo y pie',120,398]];
const B:[string,number,number][]=[['Cabeza (atrás)',100,30],['Nuca',100,66],['Hombro (atrás)',140,93],['Escápula',119,108],['Tríceps',150,128],['Codo (atrás)',157,157],['Antebrazo (atrás)',164,188],['Mano (dorso)',176,238],['Espalda media',100,145],['Zona lumbar',100,187],['Glúteo',119,226],['Isquiotibiales',121,272],['Corva',119,310],['Pantorrilla',122,345],['Talón (Aquiles)',118,390]];
function Figure({title,list,lines,isBack,zone,pick}:{title:string,list:[string,number,number][],lines:string,isBack:boolean,zone:string,pick:(z:string)=>void}){
  const points=list.flatMap(([n,x,y])=>x===100?[[n,x,y] as const]:[1,-1].map(m=>{const onScreenLeft=m<0,right=isBack?!onScreenLeft:onScreenLeft;return [`${n} ${right?'der.':'izq.'}`,100+(x-100)*m,y] as const}));
  return <figure style={{margin:0,textAlign:'center'}}><figcaption>{title}</figcaption><svg viewBox="0 0 200 420" style={{width:'100%',maxWidth:240}}>
    <g fill="#d9d9d9" stroke="#d9d9d9" strokeWidth="1"><ellipse cx="100" cy="33" rx="20" ry="27"/><path d={half}/><path d={half} transform="matrix(-1 0 0 1 200 0)"/></g>
    <g fill="none" stroke="#999" strokeWidth="1.4" strokeLinecap="round"><path d={lines}/><path d={lines} transform="matrix(-1 0 0 1 200 0)"/></g>
    {points.map(([n,x,y])=><g key={n} role="button" tabIndex={0} aria-label={n} aria-pressed={zone===n} onClick={()=>pick(zone===n?'':n)} onKeyDown={e=>{if(e.key==='Enter')pick(n)}} style={{cursor:'pointer'}}><circle cx={x} cy={y} r="13" fill="transparent"/><circle cx={x} cy={y} r={zone===n?11:4} fill={zone===n?'#e0ac2b':'#555'} fillOpacity={zone===n?.95:.55}/></g>)}
  </svg></figure>;
}
export function BodyMap(){
  const [zone,setZone]=useState('');
  return <div><p>¿Dónde dolió? Toca un punto.</p><input type="hidden" name="zone" value={zone}/>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}><Figure title="Frente" list={F} lines={front} isBack={false} zone={zone} pick={setZone}/><Figure title="Espalda" list={B} lines={back} isBack zone={zone} pick={setZone}/></div>
    <p role="status"><strong>{zone||'Sin zona marcada'}</strong></p></div>;
}
