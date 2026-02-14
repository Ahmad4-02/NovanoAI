"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
require("dotenv/config");
function req(name) {
    const v = process.env[name];
    if (!v)
        throw new Error(`Missing env: ${name}`);
    return v;
}
exports.env = {
    PORT: Number(process.env.PORT || 3001),
    SUPABASE_URL: req("SUPABASE_URL"),
    SUPABASE_SERVICE_ROLE_KEY: req("SUPABASE_SERVICE_ROLE_KEY"),
    META_APP_ID: req("META_APP_ID"),
    META_APP_SECRET: req("META_APP_SECRET"),
    META_REDIRECT_URI: req("META_REDIRECT_URI"),
    META_WEBHOOK_VERIFY_TOKEN: req("META_WEBHOOK_VERIFY_TOKEN"),
};
//# sourceMappingURL=env.js.map