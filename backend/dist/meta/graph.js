"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.exchangeCodeForToken = exchangeCodeForToken;
exports.debugToken = debugToken;
exports.listUserPages = listUserPages;
exports.subscribeAppToPage = subscribeAppToPage;
const axios_1 = __importDefault(require("axios"));
const env_js_1 = require("../env.js");
const GRAPH = "https://graph.facebook.com/v20.0";
async function exchangeCodeForToken(code) {
    const { data } = await axios_1.default.get(`${GRAPH}/oauth/access_token`, {
        params: {
            client_id: env_js_1.env.META_APP_ID,
            client_secret: env_js_1.env.META_APP_SECRET,
            redirect_uri: env_js_1.env.META_REDIRECT_URI,
            code,
        },
    });
    return data;
}
async function debugToken(inputToken) {
    const { data } = await axios_1.default.get(`${GRAPH}/debug_token`, {
        params: {
            input_token: inputToken,
            access_token: `${env_js_1.env.META_APP_ID}|${env_js_1.env.META_APP_SECRET}`,
        },
    });
    return data;
}
/**
 * listUserPages
 * mode:
 * - "facebook": نجيب صفحات + access_token
 * - "instagram": نجيب صفحات + access_token + instagram_business_account{id,username}
 *
 * (ملاحظة: IG business مربوط بصفحة FB، لذلك نرجع صفحات وفيها IG إن وجد)
 */
async function listUserPages(userAccessToken, mode = "facebook") {
    const fields = mode === "instagram"
        ? "id,name,access_token,instagram_business_account{id,username}"
        : "id,name,access_token";
    const { data } = await axios_1.default.get(`${GRAPH}/me/accounts`, {
        params: {
            access_token: userAccessToken,
            fields,
        },
    });
    const pages = (data?.data || []);
    return pages.map((p) => ({
        id: String(p.id),
        name: String(p.name),
        access_token: p.access_token,
        instagram_business_account: p.instagram_business_account
            ? {
                id: String(p.instagram_business_account.id),
                ...(p.instagram_business_account.username
                    ? { username: String(p.instagram_business_account.username) }
                    : {}),
            }
            : null,
    }));
}
async function subscribeAppToPage(pageId, pageAccessToken) {
    const { data } = await axios_1.default.post(`${GRAPH}/${pageId}/subscribed_apps`, null, {
        params: { access_token: pageAccessToken },
    });
    return data;
}
//# sourceMappingURL=graph.js.map