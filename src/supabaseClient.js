import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Without these two variables (for example on a Vercel project where they were never
// added) createClient() throws while the page loads and the WHOLE site goes blank.
// Use harmless placeholders instead: only the map / chatbot calls then fail (and are
// already handled), and the rest of the site keeps working.
export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);

if (!supabaseConfigured) {
  console.warn(
    'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set - the tourist map and chatbot are disabled.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-anon-key'
);