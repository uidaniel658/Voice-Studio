import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type UserRole = "director" | "actor";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studioName?: string;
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
}

export interface AudioClip {
  id: string;
  startTime: number;
  duration: number;
  label: string;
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
  videoUrl?: string;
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

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [activeStudio, setActiveStudio] = useState<Studio | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [playheadTime, setPlayheadTime] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    loadSession();
  }, []);

  async function loadSession() {
    try {
      const [savedUser, savedStudios] = await Promise.all([
        AsyncStorage.getItem("bds_user"),
        AsyncStorage.getItem("bds_studios"),
      ]);
      if (savedUser) setUser(JSON.parse(savedUser));
      if (savedStudios) setStudios(JSON.parse(savedStudios));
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

  const loginAsActor = useCallback(
    async (name: string, email: string, _password: string) => {
      const u: User = {
        id: generateId(),
        name,
        email,
        role: "actor",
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
      _password: string,
      secretCode: string
    ) => {
      if (secretCode !== SECRET_CODE) {
        throw new Error("Invalid secret code");
      }
      const u: User = {
        id: generateId(),
        name: studioName,
        email,
        role: "director",
        studioName,
      };
      setUser(u);
      await AsyncStorage.setItem("bds_user", JSON.stringify(u));
    },
    []
  );

  const logout = useCallback(async () => {
    setUser(null);
    setActiveStudio(null);
    await AsyncStorage.multiRemove(["bds_user"]);
  }, []);

  const createStudio = useCallback(
    async (name: string): Promise<Studio> => {
      if (!user) throw new Error("Not logged in");
      const studioId = generateId();
      const defaultTracks: AudioTrack[] = [
        {
          id: generateId(),
          name: "Voice Track 1",
          type: "voice",
          clips: [],
          volume: 1,
          muted: false,
          solo: false,
          color: TRACK_COLORS.voice,
        },
        {
          id: generateId(),
          name: "Background Music",
          type: "music",
          clips: [],
          volume: 0.7,
          muted: false,
          solo: false,
          color: TRACK_COLORS.music,
        },
        {
          id: generateId(),
          name: "SFX",
          type: "sfx",
          clips: [],
          volume: 0.8,
          muted: false,
          solo: false,
          color: TRACK_COLORS.sfx,
        },
      ];
      const defaultScene: ScriptScene = {
        id: generateId(),
        title: "Scene 1",
        lines: [
          {
            id: generateId(),
            character: "Character A",
            text: "এখানে dialogue লিখুন...",
            startTime: 0,
            endTime: 3,
          },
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
        currentTime: 0,
        isPlaying: false,
        projectDuration: 120,
        version: "draft",
      };
      const updated = [...studios, studio];
      await saveStudios(updated);
      return studio;
    },
    [user, studios]
  );

  const joinStudio = useCallback(
    async (inviteLink: string): Promise<Studio | null> => {
      if (!user) return null;
      const studioId = inviteLink.replace("bds://join/", "");
      const found = studios.find((s) => s.id === studioId);
      if (!found) return null;
      const actor: StudioActor = {
        id: user.id,
        name: user.name,
        email: user.email,
        isOnline: true,
        micEnabled: false,
      };
      const alreadyJoined = found.actors.find((a) => a.id === user.id);
      if (!alreadyJoined) {
        const updated = studios.map((s) =>
          s.id === studioId
            ? { ...s, actors: [...s.actors, actor] }
            : s
        );
        await saveStudios(updated);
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
      }
    },
    [studios]
  );

  const closeStudio = useCallback(() => {
    setActiveStudio(null);
    setIsRecording(false);
    setPlayheadTime(0);
    if (playIntervalRef.current) clearInterval(playIntervalRef.current);
  }, []);

  const updateScene = useCallback(
    async (studioId: string, scenes: ScriptScene[]) => {
      const updated = studios.map((s) =>
        s.id === studioId ? { ...s, scenes } : s
      );
      await saveStudios(updated);
      if (activeStudio?.id === studioId) {
        setActiveStudio((prev) => (prev ? { ...prev, scenes } : null));
      }
    },
    [studios, activeStudio]
  );

  const updateAudioTracks = useCallback(
    async (studioId: string, tracks: AudioTrack[]) => {
      const updated = studios.map((s) =>
        s.id === studioId ? { ...s, audioTracks: tracks } : s
      );
      await saveStudios(updated);
      if (activeStudio?.id === studioId) {
        setActiveStudio((prev) => (prev ? { ...prev, audioTracks: tracks } : null));
      }
    },
    [studios, activeStudio]
  );

  const toggleRecording = useCallback(() => {
    setIsRecording((prev) => {
      if (!prev && activeStudio) {
        const newClip: AudioClip = {
          id: generateId(),
          startTime: playheadTime,
          duration: 0,
          label: "New Recording",
        };
        const voiceTrack = activeStudio.audioTracks.find(
          (t) => t.type === "voice"
        );
        if (voiceTrack) {
          const updatedTracks = activeStudio.audioTracks.map((t) =>
            t.id === voiceTrack.id
              ? { ...t, clips: [...t.clips, newClip] }
              : t
          );
          updateAudioTracks(activeStudio.id, updatedTracks);
        }
      }
      return !prev;
    });
  }, [activeStudio, playheadTime, updateAudioTracks]);

  const togglePlay = useCallback(() => {
    if (!activeStudio) return;
    const nowPlaying = !activeStudio.isPlaying;
    setActiveStudio((prev) =>
      prev ? { ...prev, isPlaying: nowPlaying } : null
    );
    if (nowPlaying) {
      playIntervalRef.current = setInterval(() => {
        setPlayheadTime((t) => {
          const next = t + 0.1;
          if (next >= (activeStudio.projectDuration ?? 120)) {
            clearInterval(playIntervalRef.current!);
            setActiveStudio((prev) =>
              prev ? { ...prev, isPlaying: false } : null
            );
            return 0;
          }
          return next;
        });
      }, 100);
    } else {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    }
  }, [activeStudio]);

  const seekTo = useCallback((time: number) => {
    setPlayheadTime(time);
  }, []);

  const enableActorMic = useCallback(
    (actorId: string, enabled: boolean) => {
      if (!activeStudio) return;
      const updatedActors = activeStudio.actors.map((a) =>
        a.id === actorId ? { ...a, micEnabled: enabled } : a
      );
      setActiveStudio((prev) =>
        prev ? { ...prev, actors: updatedActors } : null
      );
    },
    [activeStudio]
  );

  const sendMessage = useCallback(
    (text: string) => {
      if (!user || !text.trim()) return;
      const msg: ChatMessage = {
        id: generateId(),
        senderId: user.id,
        senderName: user.name,
        senderRole: user.role,
        text: text.trim(),
        timestamp: Date.now(),
      };
      setChatMessages((prev) => [...prev, msg]);
    },
    [user]
  );

  const exportProject = useCallback(
    async (_studioId: string, _format: string) => {
      await new Promise((res) => setTimeout(res, 3000));
    },
    []
  );

  const setVideoUrl = useCallback(
    async (studioId: string, url: string) => {
      const updated = studios.map((s) =>
        s.id === studioId ? { ...s, videoUrl: url } : s
      );
      await saveStudios(updated);
      if (activeStudio?.id === studioId) {
        setActiveStudio((prev) => (prev ? { ...prev, videoUrl: url } : null));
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
      setActiveStudio((prev) =>
        prev ? { ...prev, audioTracks: updatedTracks } : null
      );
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
        }}
      >
        {children}
      </StudioContext.Provider>
    </AuthContext.Provider>
  );
}
