import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// Cliente com permissões de serviço (para uso no backend apenas)
export const supabase = createClient(env.supabaseUrl, env.supabaseServiceKey, {
  auth: { persistSession: false },
});
