import express from "express";
import cors from "cors";
import "dotenv/config";
import endpointRouter from "./src/routes/endpointRoute.js";
import authRouter from "./src/routes/authRoute.js";
import "./src/scheduler.js";
import "./src/workers/monitoringWorker.js";
import "./src/workers/notificationWorker.js";
const app = express();
const PORT = process.env.PORT || 3000;

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
  : null;

app.use(cors(corsOrigins?.length ? { origin: corsOrigins } : undefined));
app.use(express.json());

// health check
app.get("/", (req, res) => {
  res.json({ message: "API Radar backend is running" });
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, message: "API Radar backend is running" });
});

app.use('/api/auth', authRouter);
app.use('/api/endpoints', endpointRouter);

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
