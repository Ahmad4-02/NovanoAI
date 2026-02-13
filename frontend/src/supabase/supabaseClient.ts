import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://sshfddikcdloieitrwdt.supabase.co"
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNzaGZkZGlrY2Rsb2llaXRyd2R0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyMTM2ODUsImV4cCI6MjA4MDc4OTY4NX0.Kt8VeFyMXjaJyCK0ftCjngNfrbf1sNzXWYK2iTk8Mgs"

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
