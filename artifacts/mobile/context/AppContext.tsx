import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  firebaseSignIn,
  firebaseSignUp,
  firebaseSignOut,
  onFirebaseAuthChange,
  saveStudioToFirebase,
  getStudioFromFirebase,
  getUserStudiosFromFirebase,
  getJoinedStudiosFromFirebase,
  subscribeToStudio,
  subscribeToMessages,
  sendChatMessageToFirebase,
  updatePlaybackState,
  updateActorMicState,
} from "@/services/firebase";
import {
  getSocket,
  disconnectSocket,
  joinStudioRoom,
  leaveStudioRoom,
  emitPlaybackSync,
  emitMicToggle,
  emitRecordingStart,
  emitRecordingStop,
  emitChatMessage,
  onPlaybackSync,
  onMicToggle,
  onRecordingStart,
  onRecordingStop,
  onChatMessage,
  onActorJoined,
  onActorLeft,
} from "@/services/socket";

// ─── Types ────────────────────────────────────────────────────────────────────

export type UserRole = "director" | "actor";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studioName?: string;
  firebaseUid?: string;
}

export interface ScriptLine {
  id: string;
  character: string;
  text: string;
  startTime: number;
  endTime: number;
  actorId?: string;
  isHighlighted?: boolean;
}

export interface ScriptScene {
  id: string;
  title: string;
  lines: ScriptLine[];
}

export interface AudioTrack {
  id: string;
  name: string;
  type: "voice" | "music" | "sfx" | "dialogue";
  actorName?: string;
  clips: AudioClip[];
  volume: number;
  muted: boolean;
  solo: boolean;
  color: string;
  cloudUrl?: string;
}

export interface AudioClip {
  id: string;
  startTime: number;
  duration: number;
  label: string;
  localUri?: string;
  cloudUrl?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: number;
}

export interface StudioActor {
  id: string;
  name: string;
  email: string;
  isOnline: boolean;
  micEnabled: boolean;
  character?: string;
}

export interface Studio {
  id: string;
  name: string;
  image?: string;
  directorId: string;
  directorName: string;
  inviteLink: string;
  createdAt: number;
  status: "idle" | "recording" | "editing" | "exported";
  scenes: ScriptScene[];
  audioTracks: AudioTrack[];
  actors: StudioActor[];
  actorIds?: string[];
  videoUrl?: string;
  videoCloudUrl?: string;
  currentTime: number;
  isPlaying: boolean;
  projectDuration: number;
  version: "draft" | "editing" | "final";
}

// ─── Auth Context ─────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  loginAsActor: (name: string, email: string, password: string) => Promise<void>;
  loginAsDirector: (
    studioName: string,
    email: string,
    password: string,
    secretCode: string
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AppProvider");
  return ctx;
}

// ─── Studio Context ───────────────────────────────────────────────────────────

interface StudioContextValue {
  studios: Studio[];
  activeStudio: Studio | null;
  isRecording: boolean;
  playheadTime: number;
  chatMessages: ChatMessage[];
  isConnected: boolean;
  createStudio: (name: string) => Promise<Studio>;
  joinStudio: (inviteLink: string) => Promise<Studio | null>;
  loadStudio: (studioId: string) => void;
  closeStudio: () => void;
  updateScene: (studioId: string, scenes: ScriptScene[]) => Promise<void>;
  updateAudioTracks: (studioId: string, tracks: AudioTrack[]) => Promise<void>;
  toggleRecording: () => void;
  togglePlay: () => void;
  seekTo: (time: number) => void;
  enableActorMic: (actorId: string, enabled: boolean) => void;
  sendMessage: (text: string) => void;
  exportProject: (studioId: string, format: string) => Promise<void>;
  setVideoUrl: (studioId: string, url: string) => Promise<void>;
  retakeScene: (sceneId: string) => void;
  refreshStudios: () => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside AppProvider");
  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

function generateInviteLink(studioId: string): string {
  return `bds://join/${studioId}`;
}

const TRACK_COLORS = {
  voice: "#E53E3E",
  music: "#805AD5",
  sfx: "#38B2AC",
  dialogue: "#F6C543",
} as const;

const SECRET_CODE = "\u002EBDDUBBINGSOCIETY";

const SOCKET_ENABLED = !!(process.env["EXPO_PUBLIC_SOCKET_URL"]);
const FIREBASE_ENABLED = !!(process.env["EXPO_PUBLIC_FIREBASE_API_KEY"]);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [activeStudio, setActiveStudio] = useState<Studio | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [playheadTime, setPlayheadTime] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const studioUnsubRef = useRef<(() => void) | null>(null);
  const messagesUnsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    loadSession();
  }, []);

  // ─── Firebase auth listener ─────────────────────────────────────────────────
  useEffect(() => {
    if (!FIREBASE_ENABLED) return;
    const unsub = onFirebaseAuthChange((fbUser) => {
      if (!fbUser && user?.firebaseUid) {
        // Firebase signed out externally
      }
    });
    return () => unsub();
  }, [user]);

  // ─── Socket connection management ───────────────────────────────────────────
  useEffect(() => {
    if (!SOCKET_ENABLED || !user) return;
    const socket = getSocket();
    socket.on("connect", () => setIsConnected(true));
    socket.on("disconnect", () => setIsConnected(false));
    setIsConnected(socket.connected);
    return () => {
      socket.off("connect");
      socket.off("disconnect");
    };
  }, [user]);

  async function loadSession() {
    try {
      const [savedUser, savedStudios] = await Promise.all([
        AsyncStorage.getItem("bds_user"),
        AsyncStorage.getItem("bds_studios"),
      ]);
      if (savedUser) {
        const u = JSON.parse(savedUser) as User;
        setUser(u);
        // Pull fresh studios from Firebase if available
        if (FIREBASE_ENABLED) {
          try {
            const fbStudios = await getUserStudiosFromFirebase(u.id);
            const joinedStudios = u.role === "actor"
              ? await getJoinedStudiosFromFirebase(u.id)
              : [];
            const merged = [...fbStudios, ...joinedStudios] as Studio[];
            if (merged.length > 0) {
              setStudios(merged);
              await AsyncStorage.setItem("bds_studios", JSON.stringify(merged));
            } else if (savedStudios) {
              setStudios(JSON.parse(savedStudios));
            }
          } catch {
            if (savedStudios) setStudios(JSON.parse(savedStudios));
          }
        } else if (savedStudios) {
          setStudios(JSON.parse(savedStudios));
        }
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  async function saveStudios(updated: Studio[]) {
    setStudios(updated);
    await AsyncStorage.setItem("bds_studios", JSON.stringify(updated));
  }

  const refreshStudios = useCallback(async () => {
    if (!user || !FIREBASE_ENABLED) return;
    try {
      const owned = await getUserStudiosFromFirebase(user.id);
      const joined = user.role === "actor"
        ? await getJoinedStudiosFromFirebase(user.id)
        : [];
      const merged = [...owned, ...joined] as Studio[];
      await saveStudios(merged);
    } catch {
      // use local cache
    }
  }, [user]);

  // ─── Auth ───────────────────────────────────────────────────────────────────

  const loginAsActor = useCallback(
    async (name: string, email: string, password: string) => {
      let uid: string | undefined;

      if (FIREBASE_ENABLED) {
        try {
          const cred = await firebaseSignIn(email, password);
          uid = cred.user.uid;
        } catch {
          try {
            const cred = await firebaseSignUp(email, password);
            uid = cred.user.uid;
          } catch {
            // offline fallback
          }
        }
      }

      const u: User = {
        id: uid ?? generateId(),
        name,
        email,
        role: "actor",
        firebaseUid: uid,
      };
      setUser(u);
      await AsyncStorage.setItem("bds_user", JSON.stringify(u));
    },
    []
  );

  const loginAsDirector = useCallback(
    async (
      studioName: string,
      email: string,
      password: string,
      secretCode: string
    ) => {
      if (secretCode !== SECRET_CODE) {
        throw new Error("Invalid secret code");
      }

      let uid: string | undefined;

      if (FIREBASE_ENABLED) {
        try {
          const cred = await firebaseSignIn(email, password);
          uid = cred.user.uid;
        } catch {
          try {
            const cred = await firebaseSignUp(email, password);
            uid = cred.user.uid;
          } catch {
            // offline fallback
          }
        }
      }

      const u: User = {
        id: uid ?? generateId(),
        name: studioName,
        email,
        role: "director",
        studioName,
        firebaseUid: uid,
      };
      setUser(u);
      await AsyncStorage.setItem("bds_user", JSON.stringify(u));
    },
    []
  );

  const logout = useCallback(async () => {
    if (FIREBASE_ENABLED) {
      try { await firebaseSignOut(); } catch { /* ignore */ }
    }
    if (SOCKET_ENABLED) disconnectSocket();
    studioUnsubRef.current?.();
    messagesUnsubRef.current?.();
    setUser(null);
    setActiveStudio(null);
    setChatMessages([]);
    await AsyncStorage.multiRemove(["bds_user"]);
  }, []);

  // ─── Studios ─────────────────────────────────────────────────────────────────

  const createStudio = useCallback(
    async (name: string): Promise<Studio> => {
      if (!user) throw new Error("Not logged in");
      const studioId = generateId();
      const defaultTracks: AudioTrack[] = [
        { id: generateId(), name: "Voice Track 1", type: "voice", clips: [], volume: 1, muted: false, solo: false, color: TRACK_COLORS.voice },
        { id: generateId(), name: "Background Music", type: "music", clips: [], volume: 0.7, muted: false, solo: false, color: TRACK_COLORS.music },
        { id: generateId(), name: "SFX", type: "sfx", clips: [], volume: 0.8, muted: false, solo: false, color: TRACK_COLORS.sfx },
      ];
      const defaultScene: ScriptScene = {
        id: generateId(),
        title: "Scene 1",
        lines: [
          { id: generateId(), character: "Character A", text: "এখানে dialogue লিখুন...", startTime: 0, endTime: 3 },
        ],
      };
      const studio: Studio = {
        id: studioId,
        name,
        directorId: user.id,
        directorName: user.name,
        inviteLink: generateInviteLink(studioId),
        createdAt: Date.now(),
        status: "idle",
        scenes: [defaultScene],
        audioTracks: defaultTracks,
        actors: [],
        actorIds: [],
        currentTime: 0,
        isPlaying: false,
        projectDuration: 120,
        version: "draft",
      };

      // Save locally first (instant) — Firebase save runs in background, no await
      const updated = [...studios, studio];
      await saveStudios(updated);

      if (FIREBASE_ENABLED) {
        saveStudioToFirebase(studio as unknown as Record<string, unknown>).catch(() => {});
      }

      return studio;
    },
    [user, studios]
  );

  const joinStudio = useCallback(
    async (inviteLink: string): Promise<Studio | null> => {
      if (!user) return null;
      const studioId = inviteLink.replace("bds://join/", "");

      // Try Firebase first
      let found: Studio | null = null;
      if (FIREBASE_ENABLED) {
        try {
          const fbStudio = await getStudioFromFirebase(studioId);
          if (fbStudio) found = fbStudio as Studio;
        } catch { /* fallback local */ }
      }

      if (!found) found = studios.find((s) => s.id === studioId) ?? null;
      if (!found) return null;

      const actor: StudioActor = {
        id: user.id,
        name: user.name,
        email: user.email,
        isOnline: true,
        micEnabled: false,
      };

      const alreadyJoined = found.actors?.find((a) => a.id === user.id);
      if (!alreadyJoined) {
        const updatedStudio = {
          ...found,
          actors: [...(found.actors ?? []), actor],
          actorIds: [...(found.actorIds ?? []), user.id],
        };
        if (FIREBASE_ENABLED) {
          try { await saveStudioToFirebase(updatedStudio as unknown as Record<string, unknown>); } catch { /* ignore */ }
        }
        const updatedStudios = [
          ...studios.filter((s) => s.id !== studioId),
          updatedStudio,
        ];
        await saveStudios(updatedStudios);
        return updatedStudio;
      }
      return found;
    },
    [user, studios]
  );

  const loadStudio = useCallback(
    (studioId: string) => {
      const studio = studios.find((s) => s.id === studioId);
      if (studio) {
        setActiveStudio(studio);
        setPlayheadTime(studio.currentTime);
        setChatMessages([]);

        // Subscribe to Firebase real-time updates
        if (FIREBASE_ENABLED) {
          studioUnsubRef.current?.();
          studioUnsubRef.current = subscribeToStudio(studioId, (data) => {
            if (data) {
              setActiveStudio((prev) => prev ? { ...prev, ...(data as Partial<Studio>) } : null);
            }
          });

          messagesUnsubRef.current?.();
          messagesUnsubRef.current = subscribeToMessages(studioId, (msgs) => {
            setChatMessages(msgs as unknown as ChatMessage[]);
          });
        }

        // Join socket room
        if (SOCKET_ENABLED && user) {
          joinStudioRoom(studioId, user.id, user.role);

          onPlaybackSync((state) => {
            if (state.isPlaying !== undefined) {
              setActiveStudio((prev) => prev ? { ...prev, isPlaying: state.isPlaying, currentTime: state.currentTime } : null);
              setPlayheadTime(state.currentTime);
            }
          });

          onMicToggle(({ actorId, enabled }) => {
            setActiveStudio((prev) => {
              if (!prev) return null;
              return {
                ...prev,
                actors: prev.actors.map((a) =>
                  a.id === actorId ? { ...a, micEnabled: enabled } : a
                ),
              };
            });
          });

          onRecordingStart(() => setIsRecording(true));
          onRecordingStop(() => setIsRecording(false));

          onChatMessage((msg) => {
            setChatMessages((prev) => [...prev, msg as unknown as ChatMessage]);
          });

          onActorJoined((actor) => {
            setActiveStudio((prev) => {
              if (!prev) return null;
              const exists = prev.actors.find((a) => a.id === actor.id);
              if (exists) return { ...prev, actors: prev.actors.map((a) => a.id === actor.id ? { ...a, isOnline: true } : a) };
              return { ...prev, actors: [...prev.actors, { id: actor.id, name: actor.name, email: "", isOnline: true, micEnabled: false }] };
            });
          });

          onActorLeft(({ userId }) => {
            setActiveStudio((prev) => {
              if (!prev) return null;
              return { ...prev, actors: prev.actors.map((a) => a.id === userId ? { ...a, isOnline: false } : a) };
            });
          });
        }
      }
    },
    [studios, user]
  );

  const closeStudio = useCallback(() => {
    if (activeStudio && SOCKET_ENABLED && user) {
      leaveStudioRoom(activeStudio.id, user.id);
    }
    studioUnsubRef.current?.();
    messagesUnsubRef.current?.();
    setActiveStudio(null);
    setIsRecording(false);
    setPlayheadTime(0);
    setChatMessages([]);
    if (playIntervalRef.current) clearInterval(playIntervalRef.current);
  }, [activeStudio, user]);

  const updateScene = useCallback(
    async (studioId: string, scenes: ScriptScene[]) => {
      const updated = studios.map((s) => s.id === studioId ? { ...s, scenes } : s);
      await saveStudios(updated);
      if (activeStudio?.id === studioId) {
        setActiveStudio((prev) => (prev ? { ...prev, scenes } : null));
      }
      if (FIREBASE_ENABLED) {
        const studio = updated.find((s) => s.id === studioId);
        if (studio) {
          try { await saveStudioToFirebase({ id: studioId, scenes } as Record<string, unknown>); } catch { /* ignore */ }
        }
      }
    },
    [studios, activeStudio]
  );

  const updateAudioTracks = useCallback(
    async (studioId: string, tracks: AudioTrack[]) => {
      const updated = studios.map((s) => s.id === studioId ? { ...s, audioTracks: tracks } : s);
      await saveStudios(updated);
      if (activeStudio?.id === studioId) {
        setActiveStudio((prev) => (prev ? { ...prev, audioTracks: tracks } : null));
      }
      if (FIREBASE_ENABLED) {
        try { await saveStudioToFirebase({ id: studioId, audioTracks: tracks } as Record<string, unknown>); } catch { /* ignore */ }
      }
    },
    [studios, activeStudio]
  );

  const toggleRecording = useCallback(() => {
    setIsRecording((prev) => {
      const next = !prev;
      if (activeStudio) {
        if (next) {
          if (SOCKET_ENABLED) emitRecordingStart(activeStudio.id);
          const newClip: AudioClip = {
            id: generateId(),
            startTime: playheadTime,
            duration: 0,
            label: "Recording",
          };
          const voiceTrack = activeStudio.audioTracks.find((t) => t.type === "voice");
          if (voiceTrack) {
            const updatedTracks = activeStudio.audioTracks.map((t) =>
              t.id === voiceTrack.id ? { ...t, clips: [...t.clips, newClip] } : t
            );
            updateAudioTracks(activeStudio.id, updatedTracks);
          }
        } else {
          if (SOCKET_ENABLED) emitRecordingStop(activeStudio.id);
        }
      }
      return next;
    });
  }, [activeStudio, playheadTime, updateAudioTracks]);

  const togglePlay = useCallback(() => {
    if (!activeStudio) return;
    const nowPlaying = !activeStudio.isPlaying;
    setActiveStudio((prev) => prev ? { ...prev, isPlaying: nowPlaying } : null);

    if (SOCKET_ENABLED) {
      emitPlaybackSync(activeStudio.id, { isPlaying: nowPlaying, currentTime: playheadTime });
    }
    if (FIREBASE_ENABLED) {
      updatePlaybackState(activeStudio.id, {
        isPlaying: nowPlaying,
        currentTime: playheadTime,
        updatedBy: user?.id ?? "",
      }).catch(() => {});
    }

    if (nowPlaying) {
      playIntervalRef.current = setInterval(() => {
        setPlayheadTime((t) => {
          const next = t + 0.1;
          if (next >= (activeStudio.projectDuration ?? 120)) {
            clearInterval(playIntervalRef.current!);
            setActiveStudio((prev) => prev ? { ...prev, isPlaying: false } : null);
            return 0;
          }
          return next;
        });
      }, 100);
    } else {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    }
  }, [activeStudio, playheadTime, user]);

  const seekTo = useCallback(
    (time: number) => {
      setPlayheadTime(time);
      if (activeStudio && SOCKET_ENABLED) {
        emitPlaybackSync(activeStudio.id, { isPlaying: activeStudio.isPlaying, currentTime: time });
      }
    },
    [activeStudio]
  );

  const enableActorMic = useCallback(
    (actorId: string, enabled: boolean) => {
      if (!activeStudio) return;
      const updatedActors = activeStudio.actors.map((a) =>
        a.id === actorId ? { ...a, micEnabled: enabled } : a
      );
      setActiveStudio((prev) => prev ? { ...prev, actors: updatedActors } : null);
      if (SOCKET_ENABLED) emitMicToggle(activeStudio.id, actorId, enabled);
      if (FIREBASE_ENABLED) {
        updateActorMicState(activeStudio.id, actorId, enabled).catch(() => {});
      }
    },
    [activeStudio]
  );

  const sendMessage = useCallback(
    (text: string) => {
      if (!user || !text.trim() || !activeStudio) return;
      const msg: ChatMessage = {
        id: generateId(),
        senderId: user.id,
        senderName: user.name,
        senderRole: user.role,
        text: text.trim(),
        timestamp: Date.now(),
      };

      // Optimistic local update
      setChatMessages((prev) => [...prev, msg]);

      if (SOCKET_ENABLED) {
        emitChatMessage(activeStudio.id, msg);
      }
      if (FIREBASE_ENABLED) {
        sendChatMessageToFirebase(
          activeStudio.id,
          msg as unknown as Record<string, unknown>
        ).catch(() => {});
      }
    },
    [user, activeStudio]
  );

  const exportProject = useCallback(
    async (studioId: string, format: string) => {
      const FFMPEG_URL = process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"];
      if (!FFMPEG_URL) {
        // Simulate export if no server
        await new Promise((res) => setTimeout(res, 3000));
        return;
      }
      const studio = studios.find((s) => s.id === studioId);
      if (!studio) return;
      const response = await fetch(`${FFMPEG_URL}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studioId,
          format,
          videoUrl: studio.videoCloudUrl ?? studio.videoUrl,
          audioTracks: studio.audioTracks.map((t) => ({
            id: t.id,
            type: t.type,
            url: t.cloudUrl ?? "",
            volume: t.volume,
            muted: t.muted,
          })),
          duration: studio.projectDuration,
          subtitles: studio.scenes.flatMap((sc) =>
            sc.lines.map((l) => ({
              character: l.character,
              text: l.text,
              startTime: l.startTime,
              endTime: l.endTime,
            }))
          ),
        }),
      });
      if (!response.ok) throw new Error("Export failed");
    },
    [studios]
  );

  const setVideoUrl = useCallback(
    async (studioId: string, url: string) => {
      const updated = studios.map((s) => s.id === studioId ? { ...s, videoUrl: url } : s);
      await saveStudios(updated);
      if (activeStudio?.id === studioId) {
        setActiveStudio((prev) => (prev ? { ...prev, videoUrl: url } : null));
      }
      if (FIREBASE_ENABLED) {
        try { await saveStudioToFirebase({ id: studioId, videoUrl: url } as Record<string, unknown>); } catch { /* ignore */ }
      }
    },
    [studios, activeStudio]
  );

  const retakeScene = useCallback(
    (sceneId: string) => {
      if (!activeStudio) return;
      const updatedTracks = activeStudio.audioTracks.map((t) => ({
        ...t,
        clips: t.clips.filter((c) => !c.label.includes(sceneId)),
      }));
      setActiveStudio((prev) => prev ? { ...prev, audioTracks: updatedTracks } : null);
    },
    [activeStudio]
  );

  return (
    <AuthContext.Provider
      value={{ user, isLoading, loginAsActor, loginAsDirector, logout }}
    >
      <StudioContext.Provider
        value={{
          studios,
          activeStudio,
          isRecording,
          playheadTime,
          chatMessages,
          isConnected,
          createStudio,
          joinStudio,
          loadStudio,
          closeStudio,
          updateScene,
          updateAudioTracks,
          toggleRecording,
          togglePlay,
          seekTo,
          enableActorMic,
          sendMessage,
          exportProject,
          setVideoUrl,
          retakeScene,
          refreshStudios,
        }}
      >
        {children}
      </StudioContext.Provider>
    </AuthContext.Provider>
  );
}
