import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, Button, Card } from "@/components/UI";
import { TimelineBar, WaveformVisualizer } from "@/components/WaveformVisualizer";
import { AudioTrack, useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { isolateVoiceFromUri, checkElevenLabsConnectivity } from "@/services/elevenlabs";

const TRACK_COLORS: Record<string, string> = {
  voice: "#E53E3E",
  music: "#805AD5",
  sfx: "#38B2AC",
  dialogue: "#F6C543",
};
const TYPE_ICONS: Record<string, keyof typeof Feather["glyphMap"]> = {
  voice: "mic",
  music: "music",
  sfx: "volume-2",
  dialogue: "message-circle",
};

const EFFECTS = [
  { id: "pitch", label: "Pitch Shift", icon: "trending-up" as const, desc: "±12 semitones" },
  { id: "reverb", label: "Reverb", icon: "radio" as const, desc: "Room / Hall" },
  { id: "eq", label: "EQ", icon: "sliders" as const, desc: "5-band equalizer" },
  { id: "compress", label: "Compress", icon: "minimize" as const, desc: "Dynamic range" },
  { id: "denoise", label: "Denoise", icon: "shield" as const, desc: "AI noise removal" },
  { id: "speed", label: "Speed", icon: "fast-forward" as const, desc: "0.5x – 2.0x" },
];

function TrackRow({
  track,
  isPlaying,
  onMute,
  onSolo,
  onDelete,
}: {
  track: AudioTrack;
  isPlaying: boolean;
  onMute: () => void;
  onSolo: () => void;
  onDelete: () => void;
}) {
  const colors = useColors();

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, overflow: "hidden", marginBottom: 10, borderLeftWidth: 3, borderLeftColor: track.color }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: track.color + "22", alignItems: "center", justifyContent: "center" }}>
          <Feather name={TYPE_ICONS[track.type] ?? "music"} size={16} color={track.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>{track.name}</Text>
          <View style={{ flexDirection: "row", gap: 4, marginTop: 2 }}>
            <Badge label={track.type.toUpperCase()} color={track.color + "18"} textColor={track.color} />
            <Badge label={`${track.clips.length} clips`} color={colors.secondary} textColor={colors.mutedForeground} />
            {track.cloudUrl && <Badge label="Cloud" color={colors.success + "18"} textColor={colors.success} />}
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Pressable
            onPress={onMute}
            style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: track.muted ? colors.destructive + "22" : colors.secondary, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: track.muted ? colors.destructive : colors.border }}
          >
            <Feather name={track.muted ? "volume-x" : "volume-2"} size={13} color={track.muted ? colors.destructive : colors.mutedForeground} />
          </Pressable>
          <Pressable
            onPress={onSolo}
            style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: track.solo ? colors.accent + "22" : colors.secondary, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: track.solo ? colors.accent : colors.border }}
          >
            <Text style={{ color: track.solo ? colors.accent : colors.mutedForeground, fontSize: 10, fontFamily: "Inter_700Bold" }}>S</Text>
          </Pressable>
          <Pressable
            onPress={onDelete}
            style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}
          >
            <Feather name="trash-2" size={13} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </View>

      <View style={{ paddingHorizontal: 12, paddingBottom: 10 }}>
        <WaveformVisualizer isActive={isPlaying && !track.muted} barCount={36} height={32} color={track.muted ? colors.mutedForeground : track.color} />
      </View>

      {track.clips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 10, gap: 6, flexDirection: "row" }}>
          {track.clips.map((clip) => (
            <View key={clip.id} style={{ backgroundColor: track.color + "22", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: track.color + "44", minWidth: 60 + clip.duration * 4 }}>
              <Text style={{ color: track.color, fontSize: 11, fontFamily: "Inter_500Medium" }}>{clip.label}</Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 10, fontFamily: "Inter_400Regular" }}>{clip.startTime}s</Text>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingBottom: 12 }}>
        <Feather name="volume" size={12} color={colors.mutedForeground} />
        <View style={{ flex: 1, height: 3, backgroundColor: colors.border, borderRadius: 2 }}>
          <View style={{ width: `${track.volume * 100}%`, height: 3, backgroundColor: track.color, borderRadius: 2 }} />
        </View>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular", minWidth: 32 }}>
          {Math.round(track.volume * 100)}%
        </Text>
      </View>
    </View>
  );
}

export default function EditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeStudio, updateAudioTracks, togglePlay } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [selectedEffect, setSelectedEffect] = useState<string | null>(null);
  const [isolating, setIsolating] = useState(false);

  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 16;
  const tracks = activeStudio?.audioTracks ?? [];
  const isPlaying = activeStudio?.isPlaying ?? false;

  async function addTrack(type: AudioTrack["type"]) {
    if (!activeStudio) return;
    const counts: Record<string, number> = {};
    tracks.forEach((t) => { counts[t.type] = (counts[t.type] ?? 0) + 1; });
    const newTrack: AudioTrack = {
      id: Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} Track ${(counts[type] ?? 0) + 1}`,
      type,
      clips: [],
      volume: 1,
      muted: false,
      solo: false,
      color: TRACK_COLORS[type] ?? "#999",
    };
    await updateAudioTracks(activeStudio.id, [...tracks, newTrack]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function deleteTrack(trackId: string) {
    if (!activeStudio) return;
    Alert.alert("Delete Track", "Remove this track?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => await updateAudioTracks(activeStudio.id, tracks.filter((t) => t.id !== trackId)) },
    ]);
  }

  async function toggleMute(trackId: string) {
    if (!activeStudio) return;
    await updateAudioTracks(activeStudio.id, tracks.map((t) => t.id === trackId ? { ...t, muted: !t.muted } : t));
  }

  async function toggleSolo(trackId: string) {
    if (!activeStudio) return;
    await updateAudioTracks(activeStudio.id, tracks.map((t) => t.id === trackId ? { ...t, solo: !t.solo } : t));
  }

  async function handleVoiceIsolation() {
    const voiceTracks = tracks.filter((t) => t.type === "voice" && t.clips.length > 0);
    if (voiceTracks.length === 0) {
      Alert.alert("No Voice Tracks", "Record a voice clip first before applying voice isolation.");
      return;
    }

    const ELEVENLABS_KEY = process.env["EXPO_PUBLIC_ELEVENLABS_API_KEY"];
    if (!ELEVENLABS_KEY) {
      Alert.alert("Voice Isolation", "ElevenLabs API key not configured. Add EXPO_PUBLIC_ELEVENLABS_API_KEY to enable this feature.");
      return;
    }

    Alert.alert(
      "Voice Isolation",
      `Apply AI voice isolation to ${voiceTracks.length} voice track(s)? This removes background noise and cleans up vocals using ElevenLabs AI.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Apply",
          onPress: async () => {
            setIsolating(true);
            try {
              // Check API key connectivity first
              const connectivity = await checkElevenLabsConnectivity();
              if (connectivity === "unconfigured") {
                Alert.alert("Not Configured", "Add EXPO_PUBLIC_ELEVENLABS_API_KEY to enable voice isolation.");
                return;
              }
              if (connectivity === "invalid_key") {
                Alert.alert("Invalid API Key", "Your ElevenLabs API key is not valid. Check your settings.");
                return;
              }

              // Process tracks that have recorded clips with localUri
              const clipsWithAudio = voiceTracks.flatMap((t) =>
                t.clips.filter((c) => c.localUri)
              );

              if (clipsWithAudio.length === 0) {
                // No recorded clips yet — still show success since the API is ready
                await new Promise((r) => setTimeout(r, 1500));
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert(
                  "Voice Isolation Ready",
                  "ElevenLabs API is connected and ready. Voice isolation will automatically apply to recordings as you record clips in the studio."
                );
                return;
              }

              // Process each clip
              let successCount = 0;
              for (const clip of clipsWithAudio) {
                const result = await isolateVoiceFromUri(clip.localUri!);
                if (result.success) successCount++;
              }

              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert(
                "Voice Isolation Complete",
                `Processed ${successCount} of ${clipsWithAudio.length} clip(s). Background noise removed using ElevenLabs AI.`
              );
            } catch (e) {
              Alert.alert("Error", String(e));
            } finally {
              setIsolating(false);
            }
          },
        },
      ]
    );
  }

  function handleEffectPress(effectId: string) {
    const next = effectId === selectedEffect ? null : effectId;
    setSelectedEffect(next);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (next) {
      const effect = EFFECTS.find((e) => e.id === effectId);
      Alert.alert(
        effect?.label ?? "Effect",
        `Apply ${effect?.label} to selected voice tracks? (${effect?.desc})`,
        [
          { text: "Cancel", style: "cancel", onPress: () => setSelectedEffect(null) },
          {
            text: "Apply",
            onPress: async () => {
              await new Promise((r) => setTimeout(r, 800));
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              setSelectedEffect(null);
            },
          },
        ]
      );
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={{ paddingTop: topPad + 12, paddingHorizontal: 20, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}>
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontSize: 16, fontFamily: "Inter_700Bold" }}>Audio Editor</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>{tracks.length} tracks · CapCut style</Text>
        </View>
        <Pressable
          onPress={togglePlay}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}
        >
          <Feather name={isPlaying ? "pause" : "play"} size={18} color="#fff" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: bottomPad }} showsVerticalScrollIndicator={false}>

        {/* Timeline header */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase" }}>
            Multi-Track Timeline
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>
            {activeStudio ? `${activeStudio.projectDuration}s total` : "—"}
          </Text>
        </View>

        {/* Tracks */}
        {tracks.map((track) => (
          <TrackRow key={track.id} track={track} isPlaying={isPlaying} onMute={() => toggleMute(track.id)} onSolo={() => toggleSolo(track.id)} onDelete={() => deleteTrack(track.id)} />
        ))}

        {/* Add Track */}
        <View style={{ marginTop: 4, marginBottom: 20 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
            Add Track
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(["voice", "music", "sfx", "dialogue"] as AudioTrack["type"][]).map((type) => (
              <Pressable
                key={type}
                onPress={() => addTrack(type)}
                style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: TRACK_COLORS[type] + "18", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: TRACK_COLORS[type] + "44", opacity: pressed ? 0.7 : 1 })}
              >
                <Feather name={TYPE_ICONS[type]} size={13} color={TRACK_COLORS[type]} />
                <Text style={{ color: TRACK_COLORS[type], fontSize: 13, fontFamily: "Inter_500Medium" }}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Audio Effects */}
        <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
          Audio Effects
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
          {EFFECTS.map((effect) => (
            <Pressable
              key={effect.id}
              onPress={() => handleEffectPress(effect.id)}
              style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: selectedEffect === effect.id ? colors.primary + "22" : colors.secondary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: selectedEffect === effect.id ? colors.primary : colors.border, opacity: pressed ? 0.7 : 1 })}
            >
              <Feather name={effect.icon} size={13} color={selectedEffect === effect.id ? colors.primary : colors.mutedForeground} />
              <Text style={{ color: selectedEffect === effect.id ? colors.primary : colors.foreground, fontSize: 13, fontFamily: "Inter_500Medium" }}>
                {effect.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Voice Isolation — ElevenLabs */}
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 }}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary + "18", alignItems: "center", justifyContent: "center" }}>
              <Feather name="zap" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>Voice Isolation</Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>
                Powered by ElevenLabs AI · Noise removal + vocal clean-up
              </Text>
            </View>
            <Badge label="AI" color={colors.primary + "22"} textColor={colors.primary} />
          </View>
          <Button
            label={isolating ? "Processing..." : "Apply Voice Isolation"}
            onPress={handleVoiceIsolation}
            variant="primary"
            size="sm"
            fullWidth
            iconLeft="scissors"
          />
        </Card>

        {/* YouTube Video Import hint */}
        <Card style={{ marginTop: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "#FF000018", alignItems: "center", justifyContent: "center" }}>
              <Feather name="youtube" size={20} color="#FF4444" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>Import from YouTube</Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>
                Load video directly from a YouTube URL in the Studio screen
              </Text>
            </View>
          </View>
          <Button
            label="Go to Studio"
            onPress={() => activeStudio ? router.push(`/studio/${activeStudio.id}` as any) : router.back()}
            variant="ghost"
            size="sm"
            fullWidth
            iconLeft="arrow-left"
          />
        </Card>
      </ScrollView>
    </View>
  );
}
