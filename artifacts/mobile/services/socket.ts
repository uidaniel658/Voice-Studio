import { io, Socket } from "socket.io-client";

const SOCKET_URL = process.env["EXPO_PUBLIC_SOCKET_URL"] ?? "";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket || !socket.connected) {
    socket = io(SOCKET_URL, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    socket.on("connect", () => {
      console.log("[Socket] Connected:", socket?.id);
    });
    socket.on("disconnect", (reason) => {
      console.log("[Socket] Disconnected:", reason);
    });
    socket.on("connect_error", (err) => {
      console.log("[Socket] Error:", err.message);
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// ─── Studio Room Events ───────────────────────────────────────────────────────

export function joinStudioRoom(studioId: string, userId: string, role: string) {
  getSocket().emit("studio:join", { studioId, userId, role });
}

export function leaveStudioRoom(studioId: string, userId: string) {
  getSocket().emit("studio:leave", { studioId, userId });
}

export function emitPlaybackSync(
  studioId: string,
  state: { isPlaying: boolean; currentTime: number }
) {
  getSocket().emit("playback:sync", { studioId, ...state });
}

export function emitMicToggle(
  studioId: string,
  actorId: string,
  enabled: boolean
) {
  getSocket().emit("mic:toggle", { studioId, actorId, enabled });
}

export function emitRecordingStart(studioId: string) {
  getSocket().emit("recording:start", { studioId });
}

export function emitRecordingStop(studioId: string) {
  getSocket().emit("recording:stop", { studioId });
}

export function emitChatMessage(
  studioId: string,
  message: {
    id: string;
    senderId: string;
    senderName: string;
    senderRole: string;
    text: string;
    timestamp: number;
  }
) {
  getSocket().emit("chat:message", { studioId, message });
}

// ─── Listeners ────────────────────────────────────────────────────────────────

export function onPlaybackSync(
  cb: (state: { isPlaying: boolean; currentTime: number }) => void
) {
  getSocket().on("playback:sync", cb);
  return () => getSocket().off("playback:sync", cb);
}

export function onMicToggle(
  cb: (data: { actorId: string; enabled: boolean }) => void
) {
  getSocket().on("mic:toggle", cb);
  return () => getSocket().off("mic:toggle", cb);
}

export function onRecordingStart(cb: () => void) {
  getSocket().on("recording:start", cb);
  return () => getSocket().off("recording:start", cb);
}

export function onRecordingStop(cb: () => void) {
  getSocket().on("recording:stop", cb);
  return () => getSocket().off("recording:stop", cb);
}

export function onChatMessage(
  cb: (message: {
    id: string;
    senderId: string;
    senderName: string;
    senderRole: string;
    text: string;
    timestamp: number;
  }) => void
) {
  getSocket().on("chat:message", cb);
  return () => getSocket().off("chat:message", cb);
}

export function onActorJoined(
  cb: (actor: { id: string; name: string; role: string }) => void
) {
  getSocket().on("actor:joined", cb);
  return () => getSocket().off("actor:joined", cb);
}

export function onActorLeft(cb: (data: { userId: string }) => void) {
  getSocket().on("actor:left", cb);
  return () => getSocket().off("actor:left", cb);
}
