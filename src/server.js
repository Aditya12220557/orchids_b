import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { seedIfEmpty, seedTipTopIfMissing } from "./seed.js";
import publicRoutes from "./routes/publicRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const app = express();
const PORT = Number(process.env.PORT) || 5001;

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000,http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    dbState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

app.use((err, _req, res, _next) => {
  console.error("[server] Error:", err);
  const status = err.name === "ValidationError" ? 400 : 500;
  res.status(status).json({ error: err.message || "Internal server error" });
});

async function start() {
  await connectDB();
  await seedIfEmpty();
  await seedTipTopIfMissing();
  app.listen(PORT, () => {
    console.log(`[server] Orchids Residency backend listening on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("[server] Failed to start:", error);
  process.exit(1);
});

