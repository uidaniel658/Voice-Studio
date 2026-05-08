import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, Button, Card, Divider, StatusDot } from "@/components/UI";
import { RecordingPulse, TimelineBar, WaveformVisualizer } from "@/components/WaveformVisualizer";
import { StudioActor, useAuth, useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

// ─── Director View ────────────────────────────────────────────────────────────

function DirectorView() {
  const {
    activeStudio,
    isRecording,
    playheadTime,
    toggleRecording,
    togglePlay,
    seekTo,
    enableActorMic,
    retakeScene,
  } = useStudio();
  const colors = useColors();
  const [showActors, setShowActors] = useState(true);

  if (!activeStudio) return null;

  const currentScene = activeStudio.scenes[0];

  function handleMicToggle(actor: StudioActor) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    enableActorMic(actor.id, !actor.micEnabled);
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 14, paddingBottom: 20 }}
    >
      {/* Video Placeholder */}
      <Card padding={0} style={{ overflow: "hidden", borderRadius: 16 }}>
        <View
          style={{
            height: 200,
            backgroundColor: "#0F0000",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
          }}
        >
          {activeStudio.videoUrl ? (
            <View style={{ alignItems: "center", gap: 8 }}>
              <Feather name="check-circle" size={28} color={colors.success} />
              <Text style={{ color: colors.success, fontFamily: "Inter_500Medium", fontSize: 13 }}>
                Video Loaded
              </Text>
            </View>
          ) : (
            <View style={{ alignItems: "center", gap: 10 }}>
              <Feather name="video-off" size={36} color={colors.mutedForeground} />
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }}>
                No video loaded
              </Text>
              <Button
                label="Load Video"
                onPress={() =>
                  Alert.alert(
                    "Load Video",
                    "Enter YouTube link or video URL",
                    [{ text: "OK" }]
                  )
                }
                variant="ghost"
                size="sm"
                iconLeft="link"
              />
            </View>
          )}
        </View>

        {/* Playback controls */}
        <View
          style={{
            padding: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
          }}
        >
          <Pressable
            onPress={togglePlay}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather
              name={activeStudio.isPlaying ? "pause" : "play"}
              size={20}
              color="#fff"
            />
          </Pressable>

          <View style={{ flex: 1, gap: 4 }}>
            <TimelineBar
              duration={activeStudio.projectDuration}
              currentTime={playheadTime}
              height={5}
            />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>
                {Math.floor(playheadTime / 60)}:{String(Math.floor(playheadTime % 60)).padStart(2, "0")}
              </Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>
                {Math.floor(activeStudio.projectDuration / 60)}:{String(activeStudio.projectDuration % 60).padStart(2, "0")}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => seekTo(0)}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.secondary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather name="skip-back" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </Card>

      {/* Recording Section */}
      <Card>
        <View style={{ alignItems: "center", gap: 14 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1.2, textTransform: "uppercase" }}>
            {isRecording ? "Recording in Progress" : "Recording Control"}
          </Text>

          <RecordingPulse active={isRecording} />

          <WaveformVisualizer isActive={isRecording} height={36} barCount={32} />

          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button
              label={isRecording ? "Stop Recording" : "Start Recording"}
              onPress={toggleRecording}
              variant={isRecording ? "danger" : "primary"}
              size="md"
              iconLeft={isRecording ? "square" : "circle"}
              style={{ flex: 1 }}
            />
            <Pressable
              onPress={() => {
                if (currentScene) retakeScene(currentScene.id);
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: colors.secondary,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Feather name="refresh-cw" size={18} color={colors.mutedForeground} />
            </Pressable>
          </View>
        </View>
      </Card>

      {/* Actors Panel */}
      <Card>
        <Pressable
          onPress={() => setShowActors(!showActors)}
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: showActors ? 12 : 0 }}
        >
          <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>
            Actors ({activeStudio.actors.length})
          </Text>
          <Feather name={showActors ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
        </Pressable>

        {showActors && (
          <View style={{ gap: 8 }}>
            {activeStudio.actors.length === 0 ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", paddingVertical: 8 }}>
                No actors joined yet
              </Text>
            ) : (
              activeStudio.actors.map((actor) => (
                <View
                  key={actor.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    backgroundColor: colors.secondary,
                    borderRadius: 10,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <StatusDot online={actor.isOnline} size={8} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_500Medium" }}>
                      {actor.name}
                    </Text>
                    {actor.character && (
                      <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>
                        {actor.character}
                      </Text>
                    )}
                  </View>
                  <Pressable
                    onPress={() => handleMicToggle(actor)}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      backgroundColor: actor.micEnabled ? colors.primary + "22" : colors.background,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 1,
                      borderColor: actor.micEnabled ? colors.primary : colors.border,
                    }}
                  >
                    <Feather
                      name={actor.micEnabled ? "mic" : "mic-off"}
                      size={15}
                      color={actor.micEnabled ? colors.primary : colors.mutedForeground}
                    />
                  </Pressable>
                </View>
              ))
            )}

            <Button
              label="Copy Invite Link"
              onPress={async () => {
                await Clipboard.setStringAsync(activeStudio.inviteLink);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert("Copied!", "Share this link with your actors");
              }}
              variant="ghost"
              size="sm"
              iconLeft="link"
              fullWidth
            />
          </View>
        )}
      </Card>

      {/* Quick Nav */}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[
          { icon: "file-text" as const, label: "Script", route: "script" },
          { icon: "sliders" as const, label: "Audio", route: "editor" },
          { icon: "message-circle" as const, label: "Chat", route: "chat" },
          { icon: "download" as const, label: "Export", route: "export" },
        ].map((item) => (
          <Pressable
            key={item.route}
            onPress={() => router.push(`/${item.route}/${activeStudio.id}` as any)}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: "center",
              gap: 6,
              backgroundColor: colors.card,
              borderRadius: 12,
              padding: 12,
              opacity: pressed ? 0.7 : 1,
              borderWidth: 1,
              borderColor: colors.border,
            })}
          >
            <Feather name={item.icon} size={20} color={colors.primary} />
            <Text style={{ color: colors.foreground, fontSize: 11, fontFamily: "Inter_500Medium" }}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

// ─── Actor View ───────────────────────────────────────────────────────────────

function ActorView() {
  const { activeStudio, isRecording, playheadTime, toggleRecording } = useStudio();
  const { user } = useAuth();
  const colors = useColors();

  if (!activeStudio) return null;

  const meAsActor = activeStudio.actors.find((a) => a.id === user?.id);
  const canRecord = meAsActor?.micEnabled ?? false;
  const currentScene = activeStudio.scenes[0];
  const myLines = currentScene?.lines.filter(
    (l) => !l.actorId || l.actorId === user?.id
  );

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 20 }}>
      {/* Video sync panel */}
      <Card padding={0} style={{ overflow: "hidden", borderRadius: 16 }}>
        <View
          style={{
            height: 180,
            backgroundColor: "#0F0000",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="monitor" size={40} color={colors.mutedForeground} />
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 10 }}>
            Synced with Director
          </Text>
        </View>
        <View style={{ padding: 12 }}>
          <TimelineBar
            duration={activeStudio.projectDuration}
            currentTime={playheadTime}
            height={4}
          />
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 4 }}>
            {Math.floor(playheadTime / 60)}:{String(Math.floor(playheadTime % 60)).padStart(2, "0")} / {Math.floor(activeStudio.projectDuration / 60)}:{String(activeStudio.projectDuration % 60).padStart(2, "0")}
          </Text>
        </View>
      </Card>

      {/* Mic status */}
      <Card>
        <View style={{ alignItems: "center", gap: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              backgroundColor: canRecord ? colors.primary + "18" : colors.secondary,
              borderRadius: 20,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderWidth: 1,
              borderColor: canRecord ? colors.primary + "44" : colors.border,
            }}
          >
            <Feather
              name={canRecord ? "mic" : "mic-off"}
              size={14}
              color={canRecord ? colors.primary : colors.mutedForeground}
            />
            <Text
              style={{
                color: canRecord ? colors.primary : colors.mutedForeground,
                fontSize: 13,
                fontFamily: "Inter_500Medium",
              }}
            >
              {canRecord ? "Mic Enabled by Director" : "Mic Disabled"}
            </Text>
          </View>

          <RecordingPulse active={isRecording && canRecord} />
          <WaveformVisualizer isActive={isRecording && canRecord} height={32} barCount={28} />

          <Button
            label={isRecording ? "Stop" : "Record"}
            onPress={() => {
              if (!canRecord) {
                Alert.alert("Mic Disabled", "Wait for the director to enable your microphone");
                return;
              }
              toggleRecording();
            }}
            variant={isRecording ? "danger" : canRecord ? "primary" : "secondary"}
            size="lg"
            iconLeft={isRecording ? "square" : "circle"}
            disabled={!canRecord}
            fullWidth
          />
        </View>
      </Card>

      {/* Script lines */}
      {myLines && myLines.length > 0 && (
        <Card>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
            Your Lines — {currentScene?.title}
          </Text>
          <View style={{ gap: 8 }}>
            {myLines.map((line, i) => (
              <View
                key={line.id}
                style={{
                  backgroundColor: colors.secondary,
                  borderRadius: 10,
                  padding: 12,
                  borderLeftWidth: 3,
                  borderLeftColor: colors.accent,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ color: colors.accent, fontSize: 11, fontFamily: "Inter_600SemiBold", marginBottom: 4 }}>
                  {line.character}
                </Text>
                <Text style={{ color: colors.foreground, fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 }}>
                  {line.text}
                </Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 4 }}>
                  {line.startTime}s – {line.endTime}s
                </Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Quick actions */}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button
          label="Full Script"
          onPress={() => router.push(`/script/${activeStudio.id}` as any)}
          variant="ghost"
          size="sm"
          iconLeft="file-text"
          style={{ flex: 1 }}
        />
        <Button
          label="Chat"
          onPress={() => router.push(`/chat/${activeStudio.id}` as any)}
          variant="ghost"
          size="sm"
          iconLeft="message-circle"
          style={{ flex: 1 }}
        />
      </View>
    </ScrollView>
  );
}

// ─── Main Studio Screen ───────────────────────────────────────────────────────

export default function StudioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { activeStudio, loadStudio, closeStudio } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (id && (!activeStudio || activeStudio.id !== id)) {
      loadStudio(id);
    }
  }, [id]);

  const isDirector = user?.role === "director";
  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 16;

  if (!activeStudio) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>Loading studio...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View
        style={{
          paddingTop: topPad + 12,
          paddingHorizontal: 20,
          paddingBottom: 12,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.background,
        }}
      >
        <Pressable
          onPress={() => {
            closeStudio();
            router.back();
          }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: colors.secondary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontSize: 16, fontFamily: "Inter_700Bold" }} numberOfLines={1}>
            {activeStudio.name}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Badge
              label={isDirector ? "DIRECTOR" : "ACTOR"}
              color={isDirector ? colors.primary + "22" : colors.accent + "22"}
              textColor={isDirector ? colors.primary : colors.accent}
            />
            <Badge
              label={activeStudio.status.toUpperCase()}
              color={colors.secondary}
              textColor={colors.mutedForeground}
            />
          </View>
        </View>

        <Pressable
          onPress={() => router.push(`/settings`)}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: colors.secondary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="more-horizontal" size={18} color={colors.foreground} />
        </Pressable>
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: bottomPad,
        }}
        showsVerticalScrollIndicator={false}
      >
        {isDirector ? <DirectorView /> : <ActorView />}
      </ScrollView>
    </View>
  );
}
