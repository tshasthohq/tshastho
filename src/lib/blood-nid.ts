import { createClient } from "@supabase/supabase-js";

export const NID_BUCKET = "tshastho_private_docs";

export function nidStorage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key).storage.from(NID_BUCKET) : null;
}
