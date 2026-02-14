"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertFBMessage = upsertFBMessage;
const supabase_js_1 = require("../supabase.js");
async function upsertFBMessage(args) {
    const { data: ch, error: chErr } = await supabase_js_1.supabaseAdmin
        .from("channels")
        .select("*")
        .eq("platform", "facebook")
        .eq("external_id", args.page_id)
        .limit(1)
        .maybeSingle();
    if (chErr)
        throw chErr;
    if (!ch)
        return; // الصفحة مش مربوطة عندك
    const { data: conv, error: convErr } = await supabase_js_1.supabaseAdmin
        .from("conversations")
        .upsert({
        tenant_id: ch.tenant_id,
        channel_id: ch.id,
        external_thread_id: args.thread_id,
        participant_id: args.from_id || null,
        participant_name: null,
        last_message_at: args.ts_iso,
    }, { onConflict: "channel_id,external_thread_id" })
        .select("*")
        .single();
    if (convErr)
        throw convErr;
    await supabase_js_1.supabaseAdmin.from("messages").upsert({
        tenant_id: ch.tenant_id,
        conversation_id: conv.id,
        external_message_id: args.message_id,
        direction: "in",
        sender_id: args.from_id || null,
        sender_name: null,
        text: args.text,
        attachments: null,
        platform_ts: args.ts_iso,
    }, { onConflict: "conversation_id,external_message_id" });
}
//# sourceMappingURL=upsert.js.map