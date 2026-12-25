// The only module that imports the Supabase library. src/lib/supabase.js loads
// it on demand, so visitors who never sign in don't download it.
import { createClient } from "@supabase/supabase-js";

export function createBrowserClient(url, anonKey) {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}
