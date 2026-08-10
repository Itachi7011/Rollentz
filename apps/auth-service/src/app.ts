import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import authRoutes from "./routes/auth.routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { generalLimiter } from "./middleware/rateLimiter";

const app = express();

app.set("trust proxy", 1); // needed for correct req.ip behind a reverse proxy/load balancer

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true, // required so the httpOnly cookies actually get sent/received
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
// app.use(pinoHttp({ level: env.NODE_ENV === "production" ? "info" : "debug" }));
app.use(generalLimiter);

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "auth-service", status: "ok" });
});

app.use("/", authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
