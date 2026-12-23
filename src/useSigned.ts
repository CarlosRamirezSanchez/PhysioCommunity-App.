import {useEffect,useState} from 'react';
import {supabase} from './supabase';
// Convierte 'media:ruta' en un enlace temporal privado.
export function useSigned(url:string){const [src,setSrc]=useState('');useEffect(()=>{let on=true;if(!url?.startsWith('media:')){setSrc(url||'');return}supabase.storage.from('media').createSignedUrl(url.slice(6),3600).then(r=>{if(on)setSrc(r.data?.signedUrl||'')});return()=>{on=false}},[url]);return src}
