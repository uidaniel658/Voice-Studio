/**
 * BD Dubbing Studio — Configuration & API Keys
 *
 * এই ফাইলে সব API keys, endpoints, এবং sensitive configs রাখো।
 * এই ফাইলটি কোনো UI-তে show করবে না এবং public repository-তে push করবে না।
 *
 * HOW TO USE:
 * import { CONFIG } from '@/config/keys'; (যদি mobile app থেকে access করতে হয়)
 *
 * WHAT TO PUT HERE:
 *  - Third-party API keys (YouTube Data API, AWS S3, Firebase, etc.)
 *  - WebSocket server URLs
 *  - WebRTC STUN/TURN server URLs
 *  - FFmpeg server endpoints
 *  - Storage bucket URLs
 *  - Any secret tokens or credentials
 */

export const CONFIG = {
  // ─── API Server ──────────────────────────────────────────────────────────
  API_BASE_URL: process.env["EXPO_PUBLIC_DOMAIN"]
    ? `https://${process.env["EXPO_PUBLIC_DOMAIN"]}/api`
    : "http://localhost:5000/api",

  // ─── WebSocket / Real-time ───────────────────────────────────────────────
  // Socket.io server URL — replace with your deployed Socket.io server
  SOCKET_URL: process.env["EXPO_PUBLIC_SOCKET_URL"] ?? "",

  // ─── WebRTC Configuration ────────────────────────────────────────────────
  WEBRTC_STUN_SERVERS: [
    "stun:stun.l.google.com:19302",
    "stun:stun1.l.google.com:19302",
  ],
  // TURN server credentials — replace with your TURN server
  WEBRTC_TURN_SERVER: {
    url: process.env["EXPO_PUBLIC_TURN_SERVER_URL"] ?? "",
    username: process.env["EXPO_PUBLIC_TURN_USERNAME"] ?? "",
    credential: process.env["EXPO_PUBLIC_TURN_CREDENTIAL"] ?? "",
  },

  // ─── Cloud Storage (AWS S3 / Firebase) ───────────────────────────────────
  // AWS S3
  AWS_REGION: process.env["EXPO_PUBLIC_AWS_REGION"] ?? "ap-southeast-1",
  AWS_S3_BUCKET: process.env["EXPO_PUBLIC_AWS_S3_BUCKET"] ?? "",
  AWS_ACCESS_KEY_ID: process.env["EXPO_PUBLIC_AWS_ACCESS_KEY_ID"] ?? "",
  // Note: Never put AWS_SECRET_ACCESS_KEY here — use your backend server

  // Firebase (alternative to S3)
  FIREBASE_API_KEY: process.env["EXPO_PUBLIC_FIREBASE_API_KEY"] ?? "",
  FIREBASE_PROJECT_ID: process.env["EXPO_PUBLIC_FIREBASE_PROJECT_ID"] ?? "",
  FIREBASE_STORAGE_BUCKET: process.env["EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET"] ?? "",

  // ─── YouTube / Media Import ───────────────────────────────────────────────
  // YouTube Data API v3 key — get from Google Cloud Console
  YOUTUBE_API_KEY: process.env["EXPO_PUBLIC_YOUTUBE_API_KEY"] ?? "",

  // ─── FFmpeg Export Server ────────────────────────────────────────────────
  FFMPEG_SERVER_URL: process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"] ?? "",

  // ─── App Settings ─────────────────────────────────────────────────────────
  APP_NAME: "BD Dubbing Studio",
  APP_VERSION: "1.0.0",

  // ─── Feature Flags ────────────────────────────────────────────────────────
  FEATURES: {
    REAL_TIME_SYNC: false,     // Enable when Socket.io server is configured
    WEBRTC_VOICE: false,       // Enable when WebRTC/TURN is configured
    CLOUD_EXPORT: false,       // Enable when FFmpeg server is configured
    YOUTUBE_IMPORT: false,     // Enable when YouTube API key is configured
  },
} as const;

/**
 * ENVIRONMENT VARIABLES TO SET (in .env or Replit Secrets):
 *
 * EXPO_PUBLIC_SOCKET_URL=wss://your-socket-server.com
 * EXPO_PUBLIC_TURN_SERVER_URL=turn:your-turn-server.com:3478
 * EXPO_PUBLIC_TURN_USERNAME=your_username
 * EXPO_PUBLIC_TURN_CREDENTIAL=your_credential
 * EXPO_PUBLIC_AWS_REGION=ap-southeast-1
 * EXPO_PUBLIC_AWS_S3_BUCKET=your-bucket-name
 * EXPO_PUBLIC_AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
 * EXPO_PUBLIC_FIREBASE_API_KEY=AIzaXXXXXXXXXXXXXXXX
 * EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
 * EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
 * EXPO_PUBLIC_YOUTUBE_API_KEY=AIzaXXXXXXXXXXXXXXXX
 * EXPO_PUBLIC_FFMPEG_SERVER_URL=https://your-ffmpeg-server.com
 */
