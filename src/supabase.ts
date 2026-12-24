import {createClient} from '@supabase/supabase-js';
// Datos públicos: la seguridad la dan las reglas RLS. Nunca pongas aquí una clave secreta.
export const supabase=createClient('https://mgpiwjrbgxhwqktulvlt.supabase.co','sb_publishable_mZPDj4hxjjloJaIsh1iHng_Z-naz_Z4');
// Modo elegido en la pantalla de entrada: entrenador o atleta.
export const getMode=()=>{try{return localStorage.getItem('pc-mode')==='athlete'?'athlete':'coach'}catch{return 'coach'}};
export const setMode=(m:'coach'|'athlete')=>{try{localStorage.setItem('pc-mode',m)}catch{}};
