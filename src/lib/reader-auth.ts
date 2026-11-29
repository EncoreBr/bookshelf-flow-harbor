import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/lib/supabase";

// Shared generated session; attach credentials only to same-origin server-function calls.
export const attachReaderAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await supabase.auth.getSession();
  return next({ headers: data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {} });
});