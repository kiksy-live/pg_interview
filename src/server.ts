// ============================================================
// Backend API server (Express)
// Implements the endpoints the front end calls under /api/*.
// Deployed on Render; the Vercel front end proxies /api/* here.
// ============================================================

import express from "express";
import { describeRouter } from "./routes/describe";
import { embedRouter } from "./routes/embed";
import { healthRouter } from "./routes/health";
import { mcqRouter } from "./routes/mcq";
import { pyqRouter } from "./routes/pyq";
import { topicsRouter } from "./routes/topics";
import { videosRouter } from "./routes/videos";
import { vivaRouter } from "./routes/viva";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

app.use("/api", healthRouter);
app.use("/api", topicsRouter);
app.use("/api", videosRouter);
app.use("/api", pyqRouter);
app.use("/api", describeRouter);
app.use("/api", mcqRouter);
app.use("/api", vivaRouter);
app.use("/api", embedRouter);

// Unknown API path
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Malformed JSON and other unexpected errors
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("[api] unhandled error:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
);

const port = Number(process.env.PORT ?? 4000);
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`[api] pg-interview backend listening on 0.0.0.0:${port}`);
});

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close(() => process.exit(0));
  });
}
