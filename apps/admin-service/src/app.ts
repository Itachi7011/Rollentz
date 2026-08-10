import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import adminRoutes from "./routes/admin.routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { generalLimiter } from "./middleware/rateLimiter";

const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
// app.use(pinoHttp({ level: env.NODE_ENV === "production" ? "info" : "debug" }));

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "admin-service", status: "ok" });
});

app.use("/", generalLimiter, adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
