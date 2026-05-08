import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, Button, Card, EmptyState } from "@/components/UI";
import { Studio, useAuth, useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function formatTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function StudioCard({ studio, isDirector }: { studio: Studio; isDirector: boolean }) {
  const colors = useColors();
  const { loadStudio } = useStudio();

  const statusColor: Record<string, string> = {
    idle: colors.mutedForeground,
    recording: colors.recording,
    editing: colors.accent,
    exported: colors.success,
  };

  function handleOpen() {
    loadStudio(studio.id);
    router.push(`/studio/${studio.id}`);
  }

  async function handleCopyLink() {
    await Clipboard.setStringAsync(studio.inviteLink);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Link Copied", "Invite link copied to clipboard!");
  }

  return (
    <Card onPress={handleOpen} style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            backgroundColor: "#1A0000",
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: colors.primary + "33",
          }}
        >
          <Feather name="film" size={24} color={colors.primary} />
        </View>

        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={{
              color: colors.foreground,
              fontSize: 16,
              fontFamily: "Inter_600SemiBold",
            }}
          >
            {studio.name}
          </Text>
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 12,
              fontFamily: "Inter_400Regular",
            }}
          >
            {isDirector ? "Your studio" : `Director: ${studio.directorName}`} · {formatTime(studio.createdAt)}
          </Text>

          <View style={{ flexDirection: "row", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
            <Badge
              label={studio.status.toUpperCase()}
              color={statusColor[studio.status] + "22"}
              textColor={statusColor[studio.status]}
            />
            <Badge
              label={`${studio.actors.length} actors`}
              color={colors.secondary}
              textColor={colors.mutedForeground}
            />
            <Badge
              label={studio.version}
              color={colors.secondary}
              textColor={colors.mutedForeground}
            />
          </View>
        </View>

        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </View>

      {isDirector && (
        <Pressable
          onPress={handleCopyLink}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: colors.secondary,
            borderRadius: 8,
            padding: 10,
            marginTop: 12,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Feather name="link" size={13} color={colors.mutedForeground} />
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 12,
              fontFamily: "Inter_400Regular",
              flex: 1,
            }}
            numberOfLines={1}
          >
            {studio.inviteLink}
          </Text>
          <Feather name="copy" size={13} color={colors.accent} />
        </Pressable>
      )}
    </Card>
  );
}

export default function StudiosScreen() {
  const { user, logout } = useAuth();
  const { studios } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const isDirector = user?.role === "director";
  const myStudios = isDirector
    ? studios.filter((s) => s.directorId === user?.id)
    : studios.filter((s) => s.actors.some((a) => a.id === user?.id));

  const topPad = Platform.OS === "web" ? 80 : insets.top + 16;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 24;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={myStudios}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: topPad,
          paddingBottom: bottomPad + 80,
          flexGrow: 1,
        }}
        ListHeaderComponent={
          <View style={{ marginBottom: 24 }}>
            {/* Header */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <View>
                <Text
                  style={{
                    color: colors.foreground,
                    fontSize: 24,
                    fontFamily: "Inter_700Bold",
                  }}
                >
                  {isDirector ? "My Studios" : "Joined Studios"}
                </Text>
                <Text
                  style={{
                    color: colors.mutedForeground,
                    fontSize: 13,
                    fontFamily: "Inter_400Regular",
                    marginTop: 2,
                  }}
                >
                  {user?.role === "director" ? user.studioName : user?.name} · {user?.role}
                </Text>
              </View>
              <Pressable
                onPress={() => logout()}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.secondary,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Feather name="log-out" size={16} color={colors.mutedForeground} />
              </Pressable>
            </View>

            {/* Quick actions */}
            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              {isDirector && (
                <Button
                  label="New Studio"
                  onPress={() => router.push("/create-studio")}
                  variant="primary"
                  size="sm"
                  iconLeft="plus"
                  style={{ flex: 1 }}
                />
              )}
              {!isDirector && (
                <Button
                  label="Join Studio"
                  onPress={() => router.push("/join")}
                  variant="accent"
                  size="sm"
                  iconLeft="link"
                  style={{ flex: 1 }}
                />
              )}
              <Button
                label="Settings"
                onPress={() => router.push("/settings")}
                variant="ghost"
                size="sm"
                iconLeft="settings"
              />
            </View>

            {myStudios.length > 0 && (
              <Text
                style={{
                  color: colors.mutedForeground,
                  fontSize: 11,
                  fontFamily: "Inter_500Medium",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  marginTop: 20,
                  marginBottom: 4,
                }}
              >
                {myStudios.length} {myStudios.length === 1 ? "Studio" : "Studios"}
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <StudioCard studio={item} isDirector={isDirector} />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="film"
            title={isDirector ? "No studios yet" : "No studios joined"}
            subtitle={
              isDirector
                ? "Create your first dubbing studio to get started"
                : "Ask a director for an invite link to join a studio"
            }
            action={
              isDirector
                ? { label: "Create Studio", onPress: () => router.push("/create-studio") }
                : { label: "Join Studio", onPress: () => router.push("/join") }
            }
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
