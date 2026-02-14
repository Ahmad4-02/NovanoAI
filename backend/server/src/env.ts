import "dotenv/config";

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

function num(name: string, fallback: number) {
  const raw = process.env[name];
  const n = raw ? Number(raw) : fallback;
  return Number.isFinite(n) ? n : fallback;
}

export const env = {
  PORT: num("PORT", 3001),

  SUPABASE_URL: req("SUPABASE_URL"),
  SUPABASE_SERVICE_ROLE_KEY: req("SUPABASE_SERVICE_ROLE_KEY"),

  META_APP_ID: req("META_APP_ID"),
  META_APP_SECRET: req("META_APP_SECRET"),
  META_REDIRECT_URI: req("META_REDIRECT_URI"),

  META_WEBHOOK_VERIFY_TOKEN: req("META_WEBHOOK_VERIFY_TOKEN"),
};
