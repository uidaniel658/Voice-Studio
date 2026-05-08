# BD Dubbing Studio (BDS)

A cloud-based professional film dubbing SaaS platform for directors and voice actors — featuring live recording, multi-track audio editing, real-time script sync, and studio management.

## Run & Operate

- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile app
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- **Mobile**: Expo (React Native) + expo-router
- **Backend**: Node.js + Express 5
- **State**: React Context + AsyncStorage
- **Real-time**: Socket.io (configurable)
- **Voice**: WebRTC (configurable)
- **Storage**: AsyncStorage (local) + AWS S3 / Firebase (cloud, configurable)
- **Audio**: Web Audio API + expo-av
- **Export**: FFmpeg server (configurable)
- **Fonts**: Inter (400/500/600/700)

## Where things live

- `artifacts/mobile/` — Expo mobile app
  - `app/` — Expo Router screens (file-based routing)
  - `context/AppContext.tsx` — Auth + Studio state (single provider)
  - `components/UI.tsx` — Reusable UI components
  - `components/WaveformVisualizer.tsx` — Audio waveform + timeline
  - `constants/colors.ts` — Dark cinema theme tokens
  - `constants/config.ts` — App-level configuration (env vars)
- `config/keys.ts` — **ROOT-LEVEL API keys store** (not shown in UI, never commit secrets)
- `artifacts/api-server/` — Express API server

## App Screens

| Route | Screen | Access |
|---|---|---|
| `/` | Landing (role select) | Public |
| `/auth/actor` | Actor login | Public |
| `/auth/director` | Director login + secret code | Public |
| `/studios` | My Studios / Joined Studios | Auth |
| `/create-studio` | Create new studio | Director |
| `/join` | Join studio via invite link | Actor |
| `/studio/[id]` | Studio room (director/actor view) | Auth |
| `/editor/[id]` | Audio timeline editor (CapCut style) | Auth |
| `/script/[id]` | Script editor / viewer | Auth |
| `/chat/[id]` | Director-Actor chat | Auth |
| `/export/[id]` | Project export | Auth |
| `/settings` | Settings + config status | Auth |

## Secret Code System

- Director access requires a hidden authorization code (backend-validated only)
- Code is never displayed or hinted in the UI
- Validated in `context/AppContext.tsx` `loginAsDirector()`

## Architecture decisions

- Single `AppProvider` merges Auth + Studio contexts to minimize provider nesting
- AsyncStorage used for all local persistence (studios, users, scripts, audio track metadata)
- Config feature flags in `constants/config.ts` — REAL_TIME_SYNC, WEBRTC_VOICE, CLOUD_EXPORT, YOUTUBE_IMPORT all default OFF until keys are set
- Dark cinema theme: near-black (#0A0A0A) + cinema red (#E53E3E) + amber accent (#F6C543)
- Secret code validated client-side (move to backend when API server is wired up)

## Product

**For Directors:**
- Create private studios with auto-generated invite links
- Control video playback synchronized to actors
- Enable/disable individual actor microphones
- Multi-track audio timeline editor (Voice, Music, SFX, Dialogue tracks)
- Audio effects: Pitch shift, Reverb, EQ, Compression, Denoise, Speed
- Voice isolation / noise removal
- Scene-based script editor with character mapping
- Real-time chat with actors
- Export: Full HD / 4K video, multi-track audio, voice-only, subtitles, project file

**For Actors:**
- Join studios via invite link only
- See synced video playback (controlled by director)
- View only assigned script lines
- Record voice when director enables microphone
- Chat with director

## User preferences

- Language: Bengali/English mixed communication
- Full production-grade app, no placeholders, all pages working
- Secret Director code: stored only in AppContext, never shown in UI
- Separate `config/` folder at project root for API keys (not shown in app)

## Gotchas

- `expo-clipboard` must be pinned to `~8.0.8` for Expo Go compatibility
- WebRTC voice streaming requires TURN server + native build (not available in Expo Go)
- FFmpeg export requires external server; local export shows simulated progress
- Always run codegen after OpenAPI spec changes: `pnpm --filter @workspace/api-spec run codegen`

## Config (API Keys)

Edit `config/keys.ts` (root level) or `artifacts/mobile/constants/config.ts` for:
- `EXPO_PUBLIC_SOCKET_URL` — Socket.io real-time server
- `EXPO_PUBLIC_TURN_SERVER_URL` — WebRTC TURN server
- `EXPO_PUBLIC_FFMPEG_SERVER_URL` — Video export server
- `EXPO_PUBLIC_YOUTUBE_API_KEY` — YouTube import
- `EXPO_PUBLIC_AWS_S3_BUCKET` + credentials — Cloud storage
- `EXPO_PUBLIC_FIREBASE_*` — Firebase alternative
