// src/routes/connect.ts
import { Router } from "express";
import crypto from "crypto";
import { env } from "../env.js";
import { supabaseAdmin } from "../supabase.js";
import {
  exchangeCodeForToken,
  exchangeForLongLivedUserToken,
  debugToken,
  listUserPages,
  subscribeAppToPage,
  getInstagramBusinessAccount,
} from "../meta/graph.js";

export const connectRouter = Router();

type Mode = "facebook" | "instagram" | "whatsapp";

type DebugTokenResponse = {
  data?: {
    app_id?: string;
    type?: string;
    application?: string;
    data_access_expires_at?: number;
    expires_at?: number;
    is_valid?: boolean;
    scopes?: string[];
    user_id?: string;
  };
};

/* ===================================================== */
/* Idempotency: prevent using same OAuth code twice       */
/* ===================================================== */

const usedOauthCodes = new Map<string, number>(); // code -> timestamp (ms)
const OAUTH_CODE_TTL_MS = 2 * 60_000; // 2 minutes

function markAndCheckUsedCode(code: string) {
  const now = Date.now();

  // cleanup old entries
  for (const [c, t] of usedOauthCodes.entries()) {
    if (now - t > OAUTH_CODE_TTL_MS) usedOauthCodes.delete(c);
  }

  // true => already used
  if (usedOauthCodes.has(code)) return true;

  usedOauthCodes.set(code, now);
  return false;
}

/* ===================================================== */
/* Helpers                                               */
/* ===================================================== */

function closeTabHtml(
  status: "success" | "cancel" | "error",
  extra?: Record<string, unknown>
) {
  const payload = { type: "META_CONNECT_RESULT", status, ...(extra || {}) };
  const payloadJson = JSON.stringify(payload).replace(/</g, "\\u003c");

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Connecting...</title>
    <style>body{font-family:system-ui;padding:18px}</style>
  </head>
  <body>
    <div>Finishing…</div>
    <script>
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(${payloadJson}, "*");
        }
      } catch (e) {}

      try { window.close(); } catch (e) {}
    </script>
  </body>
</html>`;
}

function comingSoonHtml() {
  return `
  <html>
    <body style="font-family:system-ui;padding:40px">
      <h1>Coming soon</h1>
      <p>WhatsApp integration will be available soon in NovanoAI.</p>
      <button onclick="window.close()">Close</button>
    </body>
  </html>
  `;
}

function assertScopes(mode: Mode, scopes: string[]) {
  if (mode !== "instagram") return;

  // سكوبات نحتاجها غالباً للـ IG + Pages
  const needed = [
    "instagram_basic",
    "instagram_manage_messages",
    "pages_show_list",
    "pages_read_engagement",
  ];

  const missing = needed.filter((s) => !scopes.includes(s));
  if (missing.length) {
    throw new Error(`missing_scopes:${missing.join(",")}`);
  }
}

/* ===================================================== */
/* START OAUTH                                           */
/* ===================================================== */

connectRouter.get("/meta/start", (req, res) => {
  const tenant_id = String(req.query.tenant_id || "");
  if (!tenant_id) return res.status(400).json({ error: "tenant_id required" });

  const mode = String(req.query.mode || "facebook") as Mode;

  if (mode === "whatsapp") {
    return res.status(200).type("html").send(comingSoonHtml());
  }

  const csrf = crypto.randomBytes(16).toString("hex");
  const state = `${tenant_id}:${csrf}:${mode}`;

  // ✅ وسّعنا سكوبات الإنستا لتفادي مشاكل القراءة/الربط
  const scopeByMode: Record<Mode, string[]> = {
    facebook: ["pages_show_list", "pages_manage_metadata", "pages_messaging"],
    instagram: [
      "pages_show_list",
      "pages_read_engagement",
      "pages_manage_metadata",
      "instagram_basic",
      "instagram_manage_messages",
    ],
    whatsapp: [],
  };

  const scope = scopeByMode[mode].join(",");

  const url = new URL("https://www.facebook.com/v20.0/dialog/oauth");
  url.searchParams.set("client_id", env.META_APP_ID);
  url.searchParams.set("redirect_uri", env.META_REDIRECT_URI);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scope);

  return res.redirect(url.toString());
});

/* ===================================================== */
/* CALLBACK                                              */
/* ===================================================== */

connectRouter.get("/meta/callback", async (req, res) => {
  console.log("META CALLBACK QUERY:", req.query);

  const metaError = String(req.query.error || "");
  if (metaError) {
    return res.status(200).type("html").send(closeTabHtml("cancel"));
  }

  const code = String(req.query.code || "");
  const state = String(req.query.state || "");
  if (!code || !state) {
    return res
      .status(200)
      .type("html")
      .send(closeTabHtml("error", { reason: "missing_code_or_state" }));
  }

  // ✅ prevent double-processing same code
  if (markAndCheckUsedCode(code)) {
    console.log("DUPLICATE META CALLBACK (code already processed)");
    return res
      .status(200)
      .type("html")
      .send(closeTabHtml("success", { note: "duplicate_callback" }));
  }

  try {
    const [tenant_id, , modeRaw] = state.split(":");
    const mode = (modeRaw || "facebook") as Mode;

    if (!tenant_id) {
      return res
        .status(200)
        .type("html")
        .send(closeTabHtml("error", { reason: "bad_state" }));
    }

    // 1) Exchange code -> short-lived user token
    const tok = await exchangeCodeForToken(code);
    const shortUserToken = tok.access_token;

    // 2) Exchange -> long-lived user token (أفضل للاستقرار)
    const longTok = await exchangeForLongLivedUserToken(shortUserToken);
    const userAccessToken = longTok.access_token;

    // 3) Debug token -> validate + get meta user id + scopes
    const dbg = (await debugToken(userAccessToken)) as DebugTokenResponse;

    if (!dbg?.data?.is_valid) {
      throw new Error("meta_token_invalid");
    }

    const scopes = dbg?.data?.scopes ?? [];
    assertScopes(mode, scopes);

    const meta_user_id = String(dbg?.data?.user_id || "");
    if (!meta_user_id) throw new Error("missing_meta_user_id");

    // 4) integration: update if exists else insert
    const { data: existing, error: exErr } = await supabaseAdmin
      .from("integrations")
      .select("id")
      .eq("tenant_id", tenant_id)
      .eq("platform", "meta")
      .maybeSingle();

    if (exErr) throw exErr;

    let integration_id: string;

    if (existing?.id) {
      const { data: upd, error: updErr } = await supabaseAdmin
        .from("integrations")
        .update({
          status: "connected",
          meta_user_id,
          meta_access_token: userAccessToken, // نخزّن long-lived
        })
        .eq("id", existing.id)
        .select("id")
        .single();

      if (updErr) throw updErr;
      integration_id = upd.id;
    } else {
      const { data: ins, error: insErr } = await supabaseAdmin
        .from("integrations")
        .insert({
          tenant_id,
          platform: "meta",
          status: "connected",
          meta_user_id,
          meta_access_token: userAccessToken, // نخزّن long-lived
        })
        .select("id")
        .single();

      if (insErr) throw insErr;
      integration_id = ins.id;
    }

    // 5) Get pages
    const pages = await listUserPages(
      userAccessToken,
      mode === "instagram" ? "instagram" : "facebook"
    );

    console.log(
      "PAGES:",
      pages.map((p) => ({
        id: p.id,
        name: p.name,
        has_token: !!p.access_token,
        ig_from_me_accounts: p.instagram_business_account?.id,
      }))
    );

    for (const p of pages) {
      if (!p.access_token) continue;

      // Subscribe webhooks (لا تسكت الأخطاء عشان التشخيص)
      try {
        const sub = await subscribeAppToPage(p.id, p.access_token);
        console.log("Subscribed to page:", p.id, sub);
      } catch (e: any) {
        console.log("Subscribe error:", e?.response?.data || e);
      }

      // خزّن صفحة الفيسبوك كـ channel دائماً
      {
        const { error: upErr } = await supabaseAdmin.from("channels").upsert(
          {
            tenant_id,
            integration_id,
            platform: "facebook",
            external_id: p.id,
            name: p.name,
            page_id: p.id,
            access_token: p.access_token,
          },
          { onConflict: "tenant_id,platform,external_id" }
        );
        if (upErr) throw upErr;
      }

      // Instagram: هات الحساب المرتبط بالصفحة
      if (mode === "instagram") {
        try {
          const ig =
            p.instagram_business_account?.id
              ? {
                  id: p.instagram_business_account.id,
                  username: p.instagram_business_account.username,
                }
              : await getInstagramBusinessAccount(p.id, p.access_token);

          console.log("IG result:", { pageId: p.id, pageName: p.name, ig });

          if (ig?.id) {
            const { error: igErr } = await supabaseAdmin.from("channels").upsert(
              {
                tenant_id,
                integration_id,
                platform: "instagram",
                external_id: ig.id,
                name: ig.username ?? `${p.name} (IG)`,
                page_id: p.id,
                access_token: p.access_token,
              },
              { onConflict: "tenant_id,platform,external_id" }
            );
            if (igErr) throw igErr;
          }
        } catch (e: any) {
          console.log("IG fetch/upsert error:", e?.response?.data || e);
        }
      }
    }

    return res.status(200).type("html").send(closeTabHtml("success", { mode }));
  } catch (e: any) {
    const metaErr = e?.response?.data?.error;
    const subcode = metaErr?.error_subcode;

    // ✅ Meta OAuth code is one-time-use; duplicate callback triggers 36009
    if (subcode === 36009) {
      console.log(
        "Meta OAuth code already used (duplicate callback). Returning success."
      );
      return res
        .status(200)
        .type("html")
        .send(closeTabHtml("success", { note: "code_already_used" }));
    }

    console.error("META CALLBACK ERROR:", e?.response?.data || e);
    const reason = e?.message ? String(e.message) : "server_error";
    return res
      .status(200)
      .type("html")
      .send(closeTabHtml("error", { reason, meta: metaErr }));
  }
});

/* ===================================================== */
/* Channels API                                          */
/* ===================================================== */

/**
 * GET /connect/channels
 * - إذا أرسلت tenant_id: يفلتر عليه
 * - إذا ما أرسلت: يرجّع كل الداتا
 */
connectRouter.get("/channels", async (req, res) => {
  try {
    const tenant_id = String(req.query.tenant_id || "");

    let q = supabaseAdmin
      .from("channels")
      .select("id, platform, name, tenant_id, created_at")
      .order("created_at", { ascending: false });

    if (tenant_id) q = q.eq("tenant_id", tenant_id);

    const { data, error } = await q;
    if (error) throw error;

    return res.json({ channels: data || [] });
  } catch (e: any) {
    console.error(e?.response?.data || e);
    return res.status(500).json({ error: "failed_to_list_channels" });
  }
});

connectRouter.delete("/channels/:id", async (req, res) => {
  try {
    const id = String(req.params.id || "");
    const tenant_id = String(req.body?.tenant_id || "");

    if (!id) return res.status(400).json({ error: "id required" });
    if (!tenant_id)
      return res.status(400).json({ error: "tenant_id required" });

    const { error } = await supabaseAdmin
      .from("channels")
      .delete()
      .eq("id", id)
      .eq("tenant_id", tenant_id);

    if (error) throw error;

    return res.json({ ok: true });
  } catch (e: any) {
    console.error(e?.response?.data || e);
    return res.status(500).json({ error: "failed_to_disconnect" });
  }
});