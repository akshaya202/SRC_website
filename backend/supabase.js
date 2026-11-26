import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !anonKey) {
  throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be configured.");
}
if (!serviceRoleKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY must be configured for protected Admin API operations.");
}

const authOptions = { autoRefreshToken: false, persistSession: false };

export const supabase = createClient(supabaseUrl, anonKey, { auth: authOptions });
export const adminSupabase = createClient(supabaseUrl, serviceRoleKey, { auth: authOptions });
