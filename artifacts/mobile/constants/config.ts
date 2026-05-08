export const CONFIG = {
  APP_NAME: "BD Dubbing Studio",
  APP_VERSION: "1.0.0",

  API_BASE_URL: process.env["EXPO_PUBLIC_DOMAIN"]
    ? `https://${process.env["EXPO_PUBLIC_DOMAIN"]}/api`
    : "",

  SOCKET_URL: process.env["EXPO_PUBLIC_SOCKET_URL"] ?? "",
  WEBRTC_SERVER: process.env["EXPO_PUBLIC_WEBRTC_SERVER"] ?? "",
  FFMPEG_SERVER_URL: process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"] ?? "",
  YOUTUBE_API_KEY: process.env["EXPO_PUBLIC_YOUTUBE_API_KEY"] ?? "",
  CLOUDINARY_API_KEY: process.env["EXPO_PUBLIC_CLOUDINARY_API_KEY"] ?? "",

  FIREBASE: {
    API_KEY: process.env["EXPO_PUBLIC_FIREBASE_API_KEY"] ?? "",
    PROJECT_ID: process.env["EXPO_PUBLIC_FIREBASE_PROJECT_ID"] ?? "",
    STORAGE_BUCKET: process.env["EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET"] ?? "",
  },

  FEATURES: {
    REAL_TIME_SYNC: !!(process.env["EXPO_PUBLIC_SOCKET_URL"]),
    WEBRTC_VOICE: !!(process.env["EXPO_PUBLIC_WEBRTC_SERVER"]),
    CLOUD_EXPORT: !!(process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"]),
    YOUTUBE_IMPORT: !!(process.env["EXPO_PUBLIC_YOUTUBE_API_KEY"]),
    CLOUD_STORAGE: !!(process.env["EXPO_PUBLIC_FIREBASE_API_KEY"]),
    VOICE_ISOLATION: !!(process.env["EXPO_PUBLIC_ELEVENLABS_API_KEY"]),
    CLOUDINARY: !!(process.env["EXPO_PUBLIC_CLOUDINARY_API_KEY"]),
  },
} as const;
