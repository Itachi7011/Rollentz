import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { generalLimiter } from "./middleware/rateLimiter";
import projectRoutes from "./routes/project.routes";
import sdkRoutes from "./routes/sdk.routes";

const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    // The dashboard calls with credentials; SDK calls (server-to-server,
    // API-key authenticated) don't send cookies so origin is irrelevant to
    // them and this only needs to cover the dashboard's origin.
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
// app.use(pinoHttp({ level: env.NODE_ENV === "production" ? "info" : "debug" }));

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "core-service", status: "ok" });
});

// generalLimiter applies only to dashboard routes — SDK routes have their
// own, much higher, per-API-key limit (evaluationLimiter) since they carry
// live production traffic from customers' apps.
app.use("/", generalLimiter, projectRoutes);
app.use("/sdk", sdkRoutes);

app.use(notFoundHandler);
// app.use(errorHandler);

export default app;
