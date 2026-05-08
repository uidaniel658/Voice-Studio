import express, { type Express } from "express";
import cors from "cors";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { connectDB } from "./lib/db";

const app: Express = express();
const httpServer = createServer(app);

// ─── Socket.io ────────────────────────────────────────────────────────────────
export const io = new SocketIOServer(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  transports: ["websocket", "polling"],
});

io.on("connection", (socket) => {
  logger.info({ socketId: socket.id }, "Socket connected");

  socket.on("studio:join", ({ studioId, userId, role }) => {
    socket.join(`studio:${studioId}`);
    socket.to(`studio:${studioId}`).emit("actor:joined", { id: userId, name: socket.data.name ?? userId, role });
    logger.info({ studioId, userId, role }, "User joined studio room");
  });

  socket.on("studio:leave", ({ studioId, userId }) => {
    socket.leave(`studio:${studioId}`);
    socket.to(`studio:${studioId}`).emit("actor:left", { userId });
  });

  socket.on("playback:sync", ({ studioId, isPlaying, currentTime }) => {
    socket.to(`studio:${studioId}`).emit("playback:sync", { isPlaying, currentTime });
  });

  socket.on("mic:toggle", ({ studioId, actorId, enabled }) => {
    socket.to(`studio:${studioId}`).emit("mic:toggle", { actorId, enabled });
  });

  socket.on("recording:start", ({ studioId }) => {
    socket.to(`studio:${studioId}`).emit("recording:start");
  });

  socket.on("recording:stop", ({ studioId }) => {
    socket.to(`studio:${studioId}`).emit("recording:stop");
  });

  socket.on("chat:message", ({ studioId, message }) => {
    socket.to(`studio:${studioId}`).emit("chat:message", message);
  });

  socket.on("disconnect", () => {
    logger.info({ socketId: socket.id }, "Socket disconnected");
  });
});

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) { return { id: req.id, method: req.method, url: req.url?.split("?")[0] }; },
      res(res) { return { statusCode: res.statusCode }; },
    },
  })
);
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/api", router);

// ─── Connect DB ───────────────────────────────────────────────────────────────
connectDB();

export { httpServer };
export default app;
