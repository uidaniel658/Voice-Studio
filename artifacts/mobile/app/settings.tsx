import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, Button, Card, Divider } from "@/components/UI";
import { useAuth, useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { CONFIG } from "@/constants/config";

function SettingsRow({
  icon,
  label,
  subtitle,
  onPress,
  rightElement,
  danger,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  danger?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 14,
        paddingHorizontal: 16,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: danger ? colors.destructive + "18" : colors.secondary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name={icon} size={17} color={danger ? colors.destructive : colors.mutedForeground} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: danger ? colors.destructive : colors.foreground,
            fontSize: 15,
            fontFamily: "Inter_400Regular",
          }}
        >
          {label}
        </Text>
        {subtitle && (
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 }}>
            {subtitle}
          </Text>
        )}
      </View>
      {rightElement ?? (
        onPress && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      )}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { studios } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState(true);
  const [autoSave, setAutoSave] = useState(true);

  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 16;

  const myStudiosCount = user?.role === "director"
    ? studios.filter((s) => s.directorId === user?.id).length
    : studios.filter((s) => s.actors.some((a) => a.id === user?.id)).length;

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
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}
        >
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>
        <Text style={{ color: colors.foreground, fontSize: 18, fontFamily: "Inter_700Bold" }}>
          Settings
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingTop: 16, paddingBottom: bottomPad, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile card */}
        <View style={{ paddingHorizontal: 16 }}>
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: user?.role === "director" ? "#1A0000" : colors.secondary,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: user?.role === "director" ? colors.primary + "44" : colors.border,
                }}
              >
                <Feather
                  name={user?.role === "director" ? "video" : "mic"}
                  size={26}
                  color={user?.role === "director" ? colors.primary : colors.accent}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.foreground, fontSize: 17, fontFamily: "Inter_700Bold" }}>
                  {user?.name}
                </Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular" }}>
                  {user?.email}
                </Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                  <Badge
                    label={user?.role?.toUpperCase() ?? ""}
                    color={user?.role === "director" ? colors.primary + "22" : colors.accent + "22"}
                    textColor={user?.role === "director" ? colors.primary : colors.accent}
                  />
                  <Badge
                    label={`${myStudiosCount} studios`}
                    color={colors.secondary}
                    textColor={colors.mutedForeground}
                  />
                </View>
              </View>
            </View>
          </Card>
        </View>

        {/* App preferences */}
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, paddingLeft: 4 }}>
            App Preferences
          </Text>
          <Card padding={0} style={{ overflow: "hidden" }}>
            <SettingsRow
              icon="bell"
              label="Notifications"
              subtitle="Recording cues, director instructions"
              rightElement={
                <Switch
                  value={notifications}
                  onValueChange={setNotifications}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#fff"
                />
              }
            />
            <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />
            <SettingsRow
              icon="save"
              label="Auto Save"
              subtitle="Save project automatically on every action"
              rightElement={
                <Switch
                  value={autoSave}
                  onValueChange={setAutoSave}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#fff"
                />
              }
            />
          </Card>
        </View>

        {/* Config info */}
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, paddingLeft: 4 }}>
            Server Configuration
          </Text>
          <Card padding={0} style={{ overflow: "hidden" }}>
            {[
              { label: "Real-time Sync", enabled: CONFIG.FEATURES.REAL_TIME_SYNC, desc: "Socket.io" },
              { label: "Voice Streaming", enabled: CONFIG.FEATURES.WEBRTC_VOICE, desc: "WebRTC" },
              { label: "Cloud Export", enabled: CONFIG.FEATURES.CLOUD_EXPORT, desc: "FFmpeg" },
              { label: "YouTube Import", enabled: CONFIG.FEATURES.YOUTUBE_IMPORT, desc: "YouTube API" },
            ].map((item, i) => (
              <View key={item.label}>
                {i > 0 && <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />}
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_400Regular" }}>
                      {item.label}
                    </Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>
                      {item.desc}
                    </Text>
                  </View>
                  <Badge
                    label={item.enabled ? "ACTIVE" : "OFF"}
                    color={item.enabled ? colors.success + "22" : colors.secondary}
                    textColor={item.enabled ? colors.success : colors.mutedForeground}
                  />
                </View>
              </View>
            ))}
          </Card>
          <Pressable
            onPress={() => Alert.alert("Config File", "Edit config/keys.ts in the project root to configure API keys and server URLs. See the file for documentation.")}
            style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 8, paddingLeft: 4 }}
          >
            <Feather name="settings" size={12} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 12, fontFamily: "Inter_400Regular" }}>
              Configure in config/keys.ts
            </Text>
          </Pressable>
        </View>

        {/* About */}
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, paddingLeft: 4 }}>
            About
          </Text>
          <Card padding={0} style={{ overflow: "hidden" }}>
            <SettingsRow
              icon="info"
              label="App Version"
              subtitle={CONFIG.APP_VERSION}
              rightElement={<Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }}>v{CONFIG.APP_VERSION}</Text>}
            />
            <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />
            <SettingsRow
              icon="shield"
              label="Privacy & Security"
              onPress={() => Alert.alert("Privacy", "All studio data is stored locally. No data is shared without your consent.")}
            />
            <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />
            <SettingsRow
              icon="help-circle"
              label="Help & Support"
              onPress={() => Alert.alert("Support", "Configure your support email in config/keys.ts")}
            />
          </Card>
        </View>

        {/* Logout */}
        <View style={{ paddingHorizontal: 16 }}>
          <Card padding={0} style={{ overflow: "hidden" }}>
            <SettingsRow
              icon="log-out"
              label="Sign Out"
              onPress={() => {
                Alert.alert("Sign Out", "Are you sure you want to sign out?", [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Sign Out",
                    style: "destructive",
                    onPress: () => {
                      logout();
                      router.replace("/");
                    },
                  },
                ]);
              }}
              danger
            />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
