import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const userId = process.argv[2];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("SUPABASE_URL and server-only SUPABASE_SERVICE_ROLE_KEY must be configured.");
}
if (!uuidPattern.test(userId || "")) {
  throw new Error("Pass the Supabase Auth user ID to promote.");
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { data, error } = await supabase.auth.admin.getUserById(userId);
if (error) throw error;

const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
  app_metadata: { ...data.user.app_metadata, role: "admin" },
});
if (updateError) throw updateError;

console.log("Administrator role assigned to the Supabase Auth user.");
