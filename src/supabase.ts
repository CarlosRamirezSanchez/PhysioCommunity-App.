import {createClient} from '@supabase/supabase-js';
// Datos públicos: la seguridad la dan las reglas RLS. Nunca pongas aquí una clave secreta.
export const supabase=createClient('https://mgpiwjrbgxhwqktulvlt.supabase.co','sb_publishable_mZPDj4hxjjloJaIsh1iHng_Z-naz_Z4');
