"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const webhooks_js_1 = require("./routes/webhooks.js");
const send_js_1 = require("./routes/send.js");
const conversations_js_1 = __importDefault(require("./routes/conversations.js"));
const messages_js_1 = __importDefault(require("./routes/messages.js"));
const connect_js_1 = require("./routes/connect.js");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use("/connect", connect_js_1.connectRouter);
app.use("/webhook", webhooks_js_1.webhookRouter);
app.use("/send", send_js_1.sendRouter);
app.use(conversations_js_1.default);
app.use(messages_js_1.default);
app.get("/health", (_req, res) => res.json({ ok: true }));
app.listen(3001, () => {
    console.log("Backend running on http://localhost:3001");
});
//# sourceMappingURL=index.js.map