"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectRouter = void 0;
const express_1 = require("express");
const crypto_1 = __importDefault(require("crypto"));
const env_js_1 = require("../env.js");
const supabase_js_1 = require("../supabase.js");
const graph_js_1 = require("../meta/graph.js");
exports.connectRouter = (0, express_1.Router)();
/* ===================================================== */
/* Helpers                                               */
/* ===================================================== */
function closeTabHtml(status, extra) {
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
/* ===================================================== */
/* START OAUTH                                           */
/* ===================================================== */
exports.connectRouter.get("/meta/start", (req, res) => {
    const tenant_id = String(req.query.tenant_id || "");
    if (!tenant_id)
        return res.status(400).json({ error: "tenant_id required" });
    const mode = String(req.query.mode || "facebook");
    if (mode === "whatsapp") {
        return res.status(200).type("html").send(comingSoonHtml());
    }
    const csrf = crypto_1.default.randomBytes(16).toString("hex");
    const state = `${tenant_id}:${csrf}:${mode}`;
    const scopeByMode = {
        facebook: ["pages_show_list", "pages_manage_metadata", "pages_messaging"],
        instagram: ["pages_show_list", "instagram_basic", "instagram_manage_messages"],
        whatsapp: [],
    };
    const scope = scopeByMode[mode].join(",");
    const url = new URL("https://www.facebook.com/v20.0/dialog/oauth");
    url.searchParams.set("client_id", env_js_1.env.META_APP_ID);
    url.searchParams.set("redirect_uri", env_js_1.env.META_REDIRECT_URI);
    url.searchParams.set("state", state);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", scope);
    return res.redirect(url.toString());
});
/* ===================================================== */
/* CALLBACK                                              */
/* ===================================================== */
exports.connectRouter.get("/meta/callback", async (req, res) => {
    console.log("META CALLBACK QUERY:", req.query);
    const metaError = String(req.query.error || "");
    if (metaError) {
        return res.status(200).type("html").send(closeTabHtml("cancel"));
    }
    const code = String(req.query.code || "");
    const state = String(req.query.state || "");
    if (!code || !state) {
        return res.status(200).type("html").send(closeTabHtml("error", { reason: "missing_code_or_state" }));
    }
    try {
        const [tenant_id, , modeRaw] = state.split(":");
        const mode = (modeRaw || "facebook");
        if (!tenant_id) {
            return res.status(200).type("html").send(closeTabHtml("error", { reason: "bad_state" }));
        }
        // 1) Exchange code -> user token
        const tok = await (0, graph_js_1.exchangeCodeForToken)(code);
        const userAccessToken = tok.access_token;
        // 2) Debug token -> meta user id
        const dbg = await (0, graph_js_1.debugToken)(userAccessToken);
        const meta_user_id = String(dbg?.data?.user_id || "");
        // 3) ✅ integration: update if exists else insert (بدون ما نكسر على unique)
        const { data: existing, error: exErr } = await supabase_js_1.supabaseAdmin
            .from("integrations")
            .select("id")
            .eq("tenant_id", tenant_id)
            .eq("platform", "meta")
            .maybeSingle();
        if (exErr)
            throw exErr;
        let integration_id;
        if (existing?.id) {
            const { data: upd, error: updErr } = await supabase_js_1.supabaseAdmin
                .from("integrations")
                .update({
                status: "connected",
                meta_user_id,
                meta_access_token: userAccessToken,
            })
                .eq("id", existing.id)
                .select("id")
                .single();
            if (updErr)
                throw updErr;
            integration_id = upd.id;
        }
        else {
            const { data: ins, error: insErr } = await supabase_js_1.supabaseAdmin
                .from("integrations")
                .insert({
                tenant_id,
                platform: "meta",
                status: "connected",
                meta_user_id,
                meta_access_token: userAccessToken,
            })
                .select("id")
                .single();
            if (insErr)
                throw insErr;
            integration_id = ins.id;
        }
        // 4) Get pages
        const pages = await (0, graph_js_1.listUserPages)(userAccessToken, mode === "instagram" ? "instagram" : "facebook");
        for (const p of pages) {
            if (!p.access_token)
                continue;
            // subscribe للويبهوك (اختياري—لو بدك خليها للفيس فقط)
            await (0, graph_js_1.subscribeAppToPage)(p.id, p.access_token).catch(() => { });
            if (mode === "facebook") {
                const { error: upErr } = await supabase_js_1.supabaseAdmin.from("channels").upsert({
                    tenant_id,
                    integration_id,
                    platform: "facebook",
                    external_id: p.id,
                    name: p.name,
                    page_id: p.id,
                    access_token: p.access_token,
                }, { onConflict: "tenant_id,platform,external_id" });
                if (upErr)
                    throw upErr;
            }
            if (mode === "instagram" && p.instagram_business_account?.id) {
                const { error: igErr } = await supabase_js_1.supabaseAdmin.from("channels").upsert({
                    tenant_id,
                    integration_id,
                    platform: "instagram",
                    external_id: p.instagram_business_account.id,
                    name: p.instagram_business_account.username ?? `${p.name} (IG)`,
                    page_id: p.id,
                    access_token: p.access_token,
                }, { onConflict: "tenant_id,platform,external_id" });
                if (igErr)
                    throw igErr;
            }
        }
        return res.status(200).type("html").send(closeTabHtml("success", { mode }));
    }
    catch (e) {
        console.error("META CALLBACK ERROR:", e?.response?.data || e);
        const reason = e?.message ? String(e.message) : "server_error";
        return res.status(200).type("html").send(closeTabHtml("error", { reason }));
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
exports.connectRouter.get("/channels", async (req, res) => {
    try {
        const tenant_id = String(req.query.tenant_id || "");
        let q = supabase_js_1.supabaseAdmin
            .from("channels")
            .select("id, platform, name, tenant_id, created_at")
            .order("created_at", { ascending: false });
        if (tenant_id)
            q = q.eq("tenant_id", tenant_id);
        const { data, error } = await q;
        if (error)
            throw error;
        return res.json({ channels: data || [] });
    }
    catch (e) {
        console.error(e?.response?.data || e);
        return res.status(500).json({ error: "failed_to_list_channels" });
    }
});
/**
 * DELETE /connect/channels/:id
 * body: { tenant_id }
 */
exports.connectRouter.delete("/channels/:id", async (req, res) => {
    try {
        const id = String(req.params.id || "");
        const tenant_id = String(req.body?.tenant_id || "");
        if (!id)
            return res.status(400).json({ error: "id required" });
        if (!tenant_id)
            return res.status(400).json({ error: "tenant_id required" });
        const { error } = await supabase_js_1.supabaseAdmin
            .from("channels")
            .delete()
            .eq("id", id)
            .eq("tenant_id", tenant_id);
        if (error)
            throw error;
        return res.json({ ok: true });
    }
    catch (e) {
        console.error(e?.response?.data || e);
        return res.status(500).json({ error: "failed_to_disconnect" });
    }
});
//# sourceMappingURL=connect.js.map