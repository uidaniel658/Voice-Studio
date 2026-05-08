/**
 * BD Dubbing Studio — Mobile App Configuration
 *
 * This file maps environment variables for the mobile app.
 * Set these in your Replit Secrets or .env file:
 *
 *   EXPO_PUBLIC_SOCKET_URL       — Socket.io server URL
 *   EXPO_PUBLIC_TURN_SERVER_URL  — WebRTC TURN server URL
 *   EXPO_PUBLIC_AWS_S3_BUCKET    — AWS S3 bucket name
 *   EXPO_PUBLIC_FIREBASE_API_KEY — Firebase API key
 *   EXPO_PUBLIC_YOUTUBE_API_KEY  — YouTube Data API v3 key
 *   EXPO_PUBLIC_FFMPEG_SERVER_URL — FFmpeg export server URL
 *
 * Never expose secret keys (AWS_SECRET_ACCESS_KEY, etc.) here.
 * Use your backend server for operations that require secrets.
 */
export const CONFIG = {
  APP_NAME: "BD Dubbing Studio",
  APP_VERSION: "1.0.0",

  API_BASE_URL: process.env["EXPO_PUBLIC_DOMAIN"]
    ? `https://${process.env["EXPO_PUBLIC_DOMAIN"]}/api`
    : "",

  SOCKET_URL: process.env["EXPO_PUBLIC_SOCKET_URL"] ?? "",
  FFMPEG_SERVER_URL: process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"] ?? "",
  YOUTUBE_API_KEY: process.env["EXPO_PUBLIC_YOUTUBE_API_KEY"] ?? "",

  FEATURES: {
    REAL_TIME_SYNC: !!(process.env["EXPO_PUBLIC_SOCKET_URL"]),
    WEBRTC_VOICE: !!(process.env["EXPO_PUBLIC_TURN_SERVER_URL"]),
    CLOUD_EXPORT: !!(process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"]),
    YOUTUBE_IMPORT: !!(process.env["EXPO_PUBLIC_YOUTUBE_API_KEY"]),
  },
} as const;
