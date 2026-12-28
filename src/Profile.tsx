import {bodyData} from './bodyData';
import {AccountData} from './Privacy';
import {useEffect,useState} from 'react';
import {supabase} from './supabase';

export function Avatar({path,name}:{path?:string,name?:string}){
  const [src,setSrc]=useState('');
  useEffect(()=>{let on=true;setSrc('');if(path)supabase.storage.from('avatars').createSignedUrl(path,3600).then(r=>{if(on)setSrc(r.data?.signedUrl||'')});return()=>{on=false}},[path]);
  return <span className="avatar">{src?<img src={src} alt="Foto de perfil" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}}/>:name?.slice(0,2).toUpperCase()||'PC'}</span>;
}

export function Profile({profile,onClose,onSaved,athlete}:{athlete?:any,profile:any,onClose:()=>void,onSaved:()=>void}){
  const [name,setName]=useState(profile.name),[age,setAge]=useState(profile.age??''),[file,setFile]=useState<File|null>(null),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  async function save(e:any){
    e.preventDefault();setBusy(true);setMsg('');
    try{
      let avatar=profile.avatar;
      if(file){
        if(file.size>5*1024*1024)throw Error('La foto debe pesar menos de 5 MB.');
        avatar=profile.id+'/'+crypto.randomUUID();
        const up=await supabase.storage.from('avatars').upload(avatar,file,{contentType:file.type});
        if(up.error)throw up.error;
      }
      const r=await supabase.from('profiles').update({name:name.trim(),age:age===''?null:Number(age),avatar}).eq('id',profile.id);
      if(r.error)throw r.error;
      if(file&&profile.avatar)await supabase.storage.from('avatars').remove([profile.avatar]);
      setFile(null);setMsg('Perfil guardado.');onSaved();
    }catch(err:any){setMsg(err.message)}
    setBusy(false);
  }
  return <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:50,overflowY:'auto',padding:16}}>
    <section className="panel" style={{maxWidth:420,margin:'40px auto'}}>
      <h2>Mi perfil</h2>
      <p><Avatar path={profile.avatar} name={profile.name}/> {profile.role==='coach'?'Entrenador':'Entrenado'}</p>
      {athlete&&<div className="last-time"><p><strong>Datos registrados por tu entrenador</strong></p><p>{bodyData(athlete)||'Sin datos todavía'}</p><p>Objetivo: {athlete.goal}</p></div>}
      <form onSubmit={save}>
        <label>Nombre<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label>Edad<input type="number" min={5} max={110} value={age} onChange={e=>setAge(e.target.value)}/></label>
        <label>Foto de perfil<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
        <button className="primary full" disabled={busy}>{busy?'Guardando…':'Guardar cambios'}</button>
      </form>
      {msg&&<p role="status">{msg}</p>}
      <AccountData/>
      <button className="text-button full" onClick={()=>supabase.auth.signOut({scope:'local'})}>Cerrar sesión</button>
      <button className="text-button full" onClick={onClose}>Volver</button>
    </section>
  </div>;
}
