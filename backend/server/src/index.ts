import express from "express";
import cors from "cors";
import { env } from "./env.js";

import webhookRouter from "./routes/webhooks.js";
import conversationsRouter from "./routes/conversations.js";
import messagesRouter from "./routes/messages.js";
import { healthRouter } from "./routes/health.js";
import { connectRouter } from "./routes/connect.js";
import { sendRouter } from "./routes/send.js";
import leadsRouter from "./routes/leads.js";


const app = express();

app.use(cors());
app.use(express.json());

// Health
app.use("/health", healthRouter);

// Webhooks
app.use("/webhook", webhookRouter);

// APIs
app.use("/conversations", conversationsRouter);
app.use("/messages", messagesRouter);
app.use("/connect", connectRouter);
app.use("/send", sendRouter);
app.use("/leads", leadsRouter);
app.listen(env.PORT, () => {
  console.log(`🚀 Backend running on port ${env.PORT}`);
});
