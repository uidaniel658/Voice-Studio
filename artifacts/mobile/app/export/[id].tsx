import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, Button, Card } from "@/components/UI";
import { useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { startExportJob, pollExportUntilDone, generateSRT, checkFFmpegServerHealth } from "@/services/ffmpeg";

type ExportFormat = {
  id: string;
  label: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  badge?: string;
  needsServer: boolean;
};

const EXPORT_FORMATS: ExportFormat[] = [
  { id: "full_hd", label: "Full HD Video", description: "1920×1080 · MP4 · All audio tracks mixed", icon: "monitor", badge: "1080p", needsServer: true },
  { id: "4k", label: "4K Video", description: "3840×2160 · MP4 · Ultra HD quality", icon: "tv", badge: "4K", needsServer: true },
  { id: "audio_only", label: "Multi-Track Audio", description: "WAV · All tracks separately", icon: "headphones", needsServer: true },
  { id: "voice_only", label: "Voice Tracks Only", description: "WAV · Clean dubbed voices", icon: "mic", needsServer: true },
  { id: "subtitle", label: "Subtitle File", description: "SRT / VTT · From script", icon: "file-text", needsServer: false },
  { id: "project", label: "Project File", description: "BDS format · Full project backup", icon: "archive", needsServer: false },
];

const STAGE_LABELS = [
  { threshold: 0, label: "Initializing export..." },
  { threshold: 10, label: "Loading audio tracks..." },
  { threshold: 25, label: "Mixing audio layers..." },
  { threshold: 45, label: "Rendering video..." },
  { threshold: 65, label: "Encoding output..." },
  { threshold: 80, label: "Uploading to cloud..." },
  { threshold: 92, label: "Finalizing..." },
  { threshold: 100, label: "Export Complete!" },
];

export default function ExportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeStudio, exportProject } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [selectedFormat, setSelectedFormat] = useState("full_hd");
  const [isExporting, setIsExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [serverHealthy, setServerHealthy] = useState<boolean | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 16;

  useEffect(() => {
    const FFMPEG_URL = process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"];
    if (FFMPEG_URL) {
      checkFFmpegServerHealth().then(setServerHealthy);
    } else {
      setServerHealthy(false);
    }
  }, []);

  async function handleExport() {
    if (!activeStudio) return;
    const fmt = EXPORT_FORMATS.find((f) => f.id === selectedFormat);

    // Handle client-side only exports
    if (selectedFormat === "subtitle") {
      const allLines = activeStudio.scenes.flatMap((s) => s.lines);
      const srt = generateSRT(allLines);
      await Share.share({ message: srt, title: `${activeStudio.name}_subtitles.srt` });
      return;
    }

    if (selectedFormat === "project") {
      const projectData = JSON.stringify(activeStudio, null, 2);
      await Share.share({ message: projectData, title: `${activeStudio.name}.bds` });
      return;
    }

    setIsExporting(true);
    setProgress(0);
    setExportDone(false);
    setOutputUrl(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 4000,
      useNativeDriver: false,
    }).start();

    try {
      const FFMPEG_URL = process.env["EXPO_PUBLIC_FFMPEG_SERVER_URL"];

      if (FFMPEG_URL && serverHealthy) {
        // Real export via FFmpeg server
        const job = await startExportJob({
          studioId: activeStudio.id,
          format: selectedFormat as any,
          videoUrl: activeStudio.videoCloudUrl ?? activeStudio.videoUrl,
          audioTracks: activeStudio.audioTracks.map((t) => ({
            id: t.id,
            type: t.type,
            url: t.cloudUrl ?? "",
            volume: t.volume,
            muted: t.muted,
          })),
          duration: activeStudio.projectDuration,
          subtitles: activeStudio.scenes.flatMap((s) =>
            s.lines.map((l) => ({ character: l.character, text: l.text, startTime: l.startTime, endTime: l.endTime }))
          ),
        });

        const finalJob = await pollExportUntilDone(job.jobId, (pct) => {
          setProgress(pct);
          progressAnim.setValue(pct / 100);
        });

        setOutputUrl(finalJob.outputUrl ?? null);
      } else {
        // Simulate export
        const interval = setInterval(() => {
          setProgress((p) => {
            if (p >= 100) { clearInterval(interval); return 100; }
            return Math.min(p + Math.floor(Math.random() * 6) + 2, 100);
          });
        }, 180);
        await exportProject(activeStudio.id, selectedFormat);
        clearInterval(interval);
        setProgress(100);
      }

      setExportDone(true);
      setIsExporting(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setIsExporting(false);
      Alert.alert("Export Failed", String(e));
    }
  }

  async function handleShare() {
    if (outputUrl) {
      await Share.share({ url: outputUrl, message: `Exported from BD Dubbing Studio: ${outputUrl}` });
    } else {
      Alert.alert("Download", "Configure EXPO_PUBLIC_FFMPEG_SERVER_URL to enable cloud download.");
    }
  }

  const currentStage = STAGE_LABELS.filter((s) => progress >= s.threshold).slice(-1)[0]?.label ?? "Initializing...";
  const totalTracks = activeStudio?.audioTracks.length ?? 0;
  const totalScenes = activeStudio?.scenes.length ?? 0;
  const totalLines = activeStudio?.scenes.reduce((acc, s) => acc + s.lines.length, 0) ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={{ paddingTop: topPad + 12, paddingHorizontal: 20, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}>
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontSize: 16, fontFamily: "Inter_700Bold" }}>Export Project</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>{activeStudio?.name}</Text>
        </View>
        {serverHealthy !== null && (
          <Badge
            label={serverHealthy ? "Server Online" : "Local Mode"}
            color={serverHealthy ? colors.success + "22" : colors.secondary}
            textColor={serverHealthy ? colors.success : colors.mutedForeground}
          />
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: bottomPad, gap: 16 }} showsVerticalScrollIndicator={false}>

        {/* Project summary */}
        <Card>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>
            Project Summary
          </Text>
          <View style={{ flexDirection: "row", gap: 12 }}>
            {[
              { icon: "layers" as const, value: totalTracks, label: "Tracks" },
              { icon: "film" as const, value: totalScenes, label: "Scenes" },
              { icon: "file-text" as const, value: totalLines, label: "Lines" },
              { icon: "clock" as const, value: `${activeStudio?.projectDuration ?? 0}s`, label: "Duration" },
            ].map((stat) => (
              <View key={stat.label} style={{ flex: 1, alignItems: "center", gap: 4 }}>
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}>
                  <Feather name={stat.icon} size={16} color={colors.primary} />
                </View>
                <Text style={{ color: colors.foreground, fontSize: 15, fontFamily: "Inter_700Bold" }}>{stat.value}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Format selection */}
        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
            Export Format
          </Text>
          <View style={{ gap: 8 }}>
            {EXPORT_FORMATS.map((fmt) => (
              <Pressable
                key={fmt.id}
                onPress={() => { setSelectedFormat(fmt.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                style={({ pressed }) => ({ backgroundColor: selectedFormat === fmt.id ? "#1A0000" : colors.card, borderRadius: 14, padding: 14, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: selectedFormat === fmt.id ? colors.primary + "66" : colors.border, opacity: pressed ? 0.85 : 1 })}
              >
                <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: selectedFormat === fmt.id ? colors.primary + "22" : colors.secondary, alignItems: "center", justifyContent: "center" }}>
                  <Feather name={fmt.icon} size={18} color={selectedFormat === fmt.id ? colors.primary : colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>{fmt.label}</Text>
                    {fmt.badge && <Badge label={fmt.badge} color={colors.primary + "22"} textColor={colors.primary} />}
                    {fmt.needsServer && !serverHealthy && <Badge label="Needs Server" color={colors.secondary} textColor={colors.mutedForeground} />}
                    {!fmt.needsServer && <Badge label="Offline OK" color={colors.success + "18"} textColor={colors.success} />}
                  </View>
                  <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 }}>{fmt.description}</Text>
                </View>
                <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: selectedFormat === fmt.id ? colors.primary : colors.border, alignItems: "center", justifyContent: "center" }}>
                  {selectedFormat === fmt.id && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} />}
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Export progress */}
        {(isExporting || exportDone) && (
          <Card>
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>
                  {exportDone ? "Export Complete" : "Exporting..."}
                </Text>
                <Text style={{ color: exportDone ? colors.success : colors.primary, fontSize: 14, fontFamily: "Inter_700Bold" }}>
                  {Math.min(progress, 100)}%
                </Text>
              </View>
              <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden" }}>
                <Animated.View
                  style={{ height: 6, borderRadius: 3, backgroundColor: exportDone ? colors.success : colors.primary, width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }}
                />
              </View>
              <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>
                {exportDone ? "Your project has been exported successfully" : currentStage}
              </Text>
              {exportDone && (
                <Button label="Share / Download" onPress={handleShare} variant="primary" size="md" fullWidth iconLeft="share" />
              )}
            </View>
          </Card>
        )}

        {!isExporting && (
          <Button
            label={exportDone ? "Export Again" : "Start Export"}
            onPress={handleExport}
            variant="primary"
            size="lg"
            fullWidth
            iconLeft="download"
          />
        )}

        {/* Info */}
        <Card>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Feather name="info" size={14} color={colors.mutedForeground} style={{ marginTop: 1 }} />
            <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 }}>
              {serverHealthy
                ? "FFmpeg server is online. Full video/audio export is available."
                : "FFmpeg server offline — Subtitle and Project File exports work without a server. Set EXPO_PUBLIC_FFMPEG_SERVER_URL to enable video export."
              }
            </Text>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
