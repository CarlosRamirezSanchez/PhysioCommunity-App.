import {supabase as db,getMode} from './supabase';
import {validVideo} from '../lib/media';
const ok=(r:any)=>{if(r.error)throw Error(r.error.message);return r.data};
async function all(table:string,order:string,asc=true){const out:any[]=[];for(let i=0;;i+=1000){const rows=ok(await db.from(table).select('*').order(order,{ascending:asc}).order('id').range(i,i+999));out.push(...rows);if(rows.length<1000)return out}}
const uidNow=async()=>(await db.auth.getUser()).data.user!.id;
export async function loadData(){const uid=await uidNow(),mode=getMode();const profile=ok(await db.from('profiles').select('*').eq('id',uid).maybeSingle());if(!profile)return {profile:null};
let clients=await all('clients','created',false);
clients=clients.filter((c:any)=>(mode==='coach'?c.coach_id:c.athlete_id)===uid);
if(mode==='athlete'&&!clients.length)return {profile:null};
const [p,s,t,ex]=await Promise.all([all('programs','created',false),all('sessions','date',false),all('sets','set_number'),mode==='coach'?all('exercises','name'):[]]);
const ids=new Set(clients.map((c:any)=>c.id)),programs=p.filter((x:any)=>ids.has(x.client_id)),sessions=s.filter((x:any)=>ids.has(x.client_id)),sids=new Set(sessions.map((x:any)=>x.id)),sets=t.filter((x:any)=>sids.has(x.session_id));
sets.sort((a:any,b:any)=>a.exercise_index-b.exercise_index||a.set_number-b.set_number);
return {profile:{...profile,role:mode},clients,programs,sessions,sets,exercises:ex.map((e:any)=>({...e,group:e.category,coach_id:e.coach_id===uid?uid:null}))}}
function clean(e:any){if(!validVideo(e.video||''))throw Error('Usa un video de YouTube, Vimeo o súbelo.');return {name:e.name.trim(),group:e.group||'General',body:e.body||'General',tip:e.tip,video:e.video||'',images:e.images||[]}}
const num=(v:any)=>v===''||v==null?null:Number(String(v).replace(',','.'));
const body=(b:any)=>({age:num(b.age),height_cm:num(b.height_cm),weight_kg:num(b.weight_kg)});
export async function act(b:any){
switch(b.action){
case 'onboard':ok(await db.rpc('onboard',{p_name:b.name,p_role:b.role,p_code:b.role==='athlete'?String(b.code).trim():null}));break;
case 'client':ok(await db.from('clients').insert({name:b.name,goal:b.goal,...body(b)}));break;
case 'edit_client':ok(await db.from('clients').update({name:b.name,goal:b.goal,...body(b)}).eq('id',b.client_id));break;
case 'delete_client':ok(await db.from('clients').delete().eq('id',b.client_id));break;
case 'exercise':{const {group,...e}=clean(b),row={...e,category:group};
if(b.id){const r=ok(await db.from('exercises').update({...row,revision:b.revision+1}).eq('id',b.id).eq('revision',b.revision).select('id'));if(!r.length)throw Error('El ejercicio cambió en otra ventana. Recarga la página.')}
else ok(await db.from('exercises').insert(row));break}
case 'program':{const days=b.days.map((d:any)=>({name:d.name,weekday:d.weekday,rest:!!d.rest,exercises:d.rest?[]:d.exercises.map((e:any)=>{if(!Number.isInteger(e.sets)||e.sets<1||e.sets>20)throw Error('Las series deben ser de 1 a 20.');return {...clean(e),sets:e.sets,reps:e.reps,rest:e.rest,target:e.target,loads:e.loads}})}));
let root_id=null;if(b.base_id){const last=ok(await db.from('programs').select('id,root_id').eq('client_id',b.client_id).order('created',{ascending:false}).limit(1))[0];if(last?.id!==b.base_id)throw Error('El plan cambió en otra ventana. Recarga la página.');root_id=last.root_id||last.id}
ok(await db.from('programs').insert({client_id:b.client_id,root_id,title:b.title,weeks:b.weeks,start:b.start,days}));break}
case 'session':{const p=ok(await db.from('programs').select('days').eq('id',b.program_id).single()),day=p.days[b.day_index];
if(day.rest)throw Error('Este día es de descanso.');
ok(await db.rpc('save_session',{p_id:b.id,p_client:b.client_id,p_program:b.program_id,p_date:b.date,p_day:day.name,p_week:b.week,p_snapshot:day,p_notes:b.notes||'',p_sets:b.sets.map((s:any)=>({...s,exercise:day.exercises[s.exercise_index].name}))}));const n=(v:any)=>v===''||v==null?null:Number(v);ok(await db.from('sessions').update({pain:n(b.pain),effort:n(b.effort),pain_zone:b.zone||''}).eq('id',b.id));break}
case 'edit_set':ok(await db.from('sets').update({kg:b.kg,reps:b.reps,rir:b.rir}).eq('id',b.id));break;
case 'delete_session':ok(await db.from('sessions').delete().eq('id',b.id));break;
}}
export async function upload(file:File){if(!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(file.type))throw Error('Usa JPG, PNG, WebP, MP4 o WebM.');
const path=(await uidNow())+'/'+crypto.randomUUID()+'.'+file.type.split('/')[1];ok(await db.storage.from('media').upload(path,file,{contentType:file.type}));return 'media:'+path}
