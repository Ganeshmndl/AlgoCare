import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import { createServer } from "http";
import { initSocket } from "./socket/index.js";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import queueRoutes from "./routes/queueRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import doctorsPublicRoutes from "./routes/doctorsPublicRoutes.js";
import resourcesPublicRoutes from "./routes/resourcesPublicRoutes.js";

dotenv.config();

const app = express();
const allowed = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
  : ["http://localhost:5173"];
app.use(cors({ origin: allowed, credentials: true }));
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "AlgoCare API" });
});

// Friendly root endpoint for easier verification
app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "AlgoCare API",
    message:
      "Welcome to AlgoCare. Visit /health for status and /api/* for endpoints.",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/doctors", doctorsPublicRoutes);
app.use("/api/resources", resourcesPublicRoutes);

// Global error handler for undefined routes
app.use((_req, res) => {
  res.status(404).json({
    error: "Endpoint not found",
    message: "The requested API endpoint does not exist",
    status: 404,
  });
});

// Global error handler for server errors
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
    message: "An unexpected error occurred",
    status: err.status || 500,
  });
});

const httpServer = createServer(app);
initSocket(httpServer);

export async function start() {
  await connectDB();
  // If running with in-memory DB (no MONGODB_URI), seed demo data
  if (!process.env.MONGODB_URI) {
    try {
      const seed = await import("../seed/seed.js");
      if (seed?.default) {
        await seed.default();
      }
    } catch (e) {
      console.warn("Seeding failed:", e.message || e);
    }
  }

  const PORT = process.env.PORT || 5000;
  httpServer.listen(PORT, () => {
    // no console noise
  });
}

export default app;
