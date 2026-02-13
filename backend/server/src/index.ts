import express from "express";
import cors from "cors";
import { webhookRouter } from "./routes/webhooks.js";
import { sendRouter } from "./routes/send.js";
import conversationsRouter from "./routes/conversations.js";
import messagesRouter from "./routes/messages.js";
import { connectRouter } from "./routes/connect.js";



const app = express();

app.use(cors());
app.use(express.json());
app.use("/connect", connectRouter);
app.use("/webhook", webhookRouter);
app.use("/send", sendRouter);
app.use(conversationsRouter);
app.use(messagesRouter);
app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(3001, () => {
  console.log("Backend running on http://localhost:3001");
});
