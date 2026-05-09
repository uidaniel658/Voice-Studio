import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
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
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 16, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: danger ? colors.destructive + "18" : colors.secondary, alignItems: "center", justifyContent: "center" }}>
        <Feather name={icon} size={17} color={danger ? colors.destructive : colors.mutedForeground} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: danger ? colors.destructive : colors.foreground, fontSize: 15, fontFamily: "Inter_400Regular" }}>{label}</Text>
        {subtitle && <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 }}>{subtitle}</Text>}
      </View>
      {rightElement ?? (onPress && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />)}
    </Pressable>
  );
}

interface ServiceStatus {
  label: string;
  desc: string;
  icon: keyof typeof Feather.glyphMap;
  status: "active" | "checking" | "offline" | "unconfigured";
}

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { studios, isConnected } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState(true);
  const [autoSave, setAutoSave] = useState(true);
  const [serviceStatuses, setServiceStatuses] = useState<ServiceStatus[]>([
    { label: "Real-time Sync", desc: "Socket.io · " + (CONFIG.SOCKET_URL || "Not configured"), icon: "wifi", status: "checking" },
    { label: "Firebase Cloud", desc: CONFIG.FIREBASE.PROJECT_ID || "Not configured", icon: "cloud", status: "checking" },
    { label: "Voice Isolation", desc: "ElevenLabs AI", icon: "zap", status: "checking" },
    { label: "Video Export", desc: CONFIG.FFMPEG_SERVER_URL || "Not configured", icon: "download", status: "checking" },
    { label: "YouTube Import", desc: CONFIG.YOUTUBE_API_KEY ? "Configured" : "Not configured", icon: "youtube", status: CONFIG.YOUTUBE_API_KEY ? "active" : "unconfigured" },
    { label: "Cloudinary", desc: CONFIG.CLOUDINARY_API_KEY ? "Configured" : "Not configured", icon: "image", status: CONFIG.CLOUDINARY_API_KEY ? "active" : "unconfigured" },
  ]);

  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 16;
  const myStudiosCount = user?.role === "director"
    ? studios.filter((s) => s.directorId === user?.id).length
    : studios.filter((s) => s.actors.some((a) => a.id === user?.id)).length;

  useEffect(() => {
    checkServices();
  }, [isConnected]);

  function checkServices() {
    // Use env-var presence for status — browser CORS blocks direct pings to
    // ElevenLabs and custom FFmpeg servers, so network checks always show offline.
    // Socket.io uses WebSockets (no CORS) so we use the live isConnected flag.
    const elevenLabsKey = process.env["EXPO_PUBLIC_ELEVENLABS_API_KEY"] ?? "";
    const ffmpegUrl = CONFIG.FFMPEG_SERVER_URL;

    setServiceStatuses((prev) =>
      prev.map((s) => {
        if (s.label === "Real-time Sync") {
          if (!CONFIG.SOCKET_URL) return { ...s, status: "unconfigured" };
          return { ...s, status: isConnected ? "active" : "offline", desc: "Socket.io · " + CONFIG.SOCKET_URL };
        }
        if (s.label === "Firebase Cloud") {
          return { ...s, status: CONFIG.FIREBASE.API_KEY ? "active" : "unconfigured" };
        }
        if (s.label === "Voice Isolation") {
          return {
            ...s,
            status: elevenLabsKey ? "active" : "unconfigured",
            desc: elevenLabsKey ? "ElevenLabs AI · Configured" : "ElevenLabs AI · Not configured",
          };
        }
        if (s.label === "Video Export") {
          return {
            ...s,
            status: ffmpegUrl ? "active" : "unconfigured",
            desc: ffmpegUrl ? "FFmpeg Server · Configured" : "Not configured",
          };
        }
        if (s.label === "YouTube Import") {
          return { ...s, status: CONFIG.YOUTUBE_API_KEY ? "active" : "unconfigured" };
        }
        if (s.label === "Cloudinary") {
          return { ...s, status: CONFIG.CLOUDINARY_API_KEY ? "active" : "unconfigured" };
        }
        return s;
      })
    );
  }

  function statusColor(status: ServiceStatus["status"]) {
    switch (status) {
      case "active": return colors.success;
      case "offline": return colors.destructive;
      case "checking": return colors.accent;
      default: return colors.mutedForeground;
    }
  }

  function statusLabel(status: ServiceStatus["status"]) {
    switch (status) {
      case "active": return "ACTIVE";
      case "offline": return "OFFLINE";
      case "checking": return "CHECKING";
      default: return "OFF";
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={{ paddingTop: topPad + 12, paddingHorizontal: 20, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}>
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>
        <Text style={{ color: colors.foreground, fontSize: 18, fontFamily: "Inter_700Bold" }}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: 16, paddingBottom: bottomPad, gap: 16 }} showsVerticalScrollIndicator={false}>

        {/* Profile card */}
        <View style={{ paddingHorizontal: 16 }}>
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: user?.role === "director" ? "#1A0000" : colors.secondary, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: user?.role === "director" ? colors.primary + "44" : colors.border }}>
                <Feather name={user?.role === "director" ? "video" : "mic"} size={26} color={user?.role === "director" ? colors.primary : colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.foreground, fontSize: 17, fontFamily: "Inter_700Bold" }}>{user?.name}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular" }}>{user?.email}</Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                  <Badge label={user?.role?.toUpperCase() ?? ""} color={user?.role === "director" ? colors.primary + "22" : colors.accent + "22"} textColor={user?.role === "director" ? colors.primary : colors.accent} />
                  <Badge label={`${myStudiosCount} studios`} color={colors.secondary} textColor={colors.mutedForeground} />
                  {user?.firebaseUid && <Badge label="Cloud Sync" color={colors.success + "22"} textColor={colors.success} />}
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
              rightElement={<Switch value={notifications} onValueChange={setNotifications} trackColor={{ false: colors.border, true: colors.primary }} thumbColor="#fff" />}
            />
            <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />
            <SettingsRow
              icon="save"
              label="Auto Save"
              subtitle="Save project on every action via Firebase"
              rightElement={<Switch value={autoSave} onValueChange={setAutoSave} trackColor={{ false: colors.border, true: colors.primary }} thumbColor="#fff" />}
            />
          </Card>
        </View>

        {/* Service Status */}
        <View style={{ paddingHorizontal: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6, paddingLeft: 4 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase" }}>
              Service Status
            </Text>
            <Pressable onPress={checkServices}>
              <Text style={{ color: colors.primary, fontSize: 12, fontFamily: "Inter_400Regular" }}>Refresh</Text>
            </Pressable>
          </View>
          <Card padding={0} style={{ overflow: "hidden" }}>
            {serviceStatuses.map((item, i) => (
              <View key={item.label}>
                {i > 0 && <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />}
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 12 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: statusColor(item.status) + "18", alignItems: "center", justifyContent: "center" }}>
                    <Feather name={item.icon} size={15} color={statusColor(item.status)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_400Regular" }}>{item.label}</Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }} numberOfLines={1}>{item.desc}</Text>
                  </View>
                  <Badge
                    label={statusLabel(item.status)}
                    color={statusColor(item.status) + "22"}
                    textColor={statusColor(item.status)}
                  />
                </View>
              </View>
            ))}
          </Card>
        </View>

        {/* About */}
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, paddingLeft: 4 }}>
            About
          </Text>
          <Card padding={0} style={{ overflow: "hidden" }}>
            <SettingsRow icon="info" label="App Version" subtitle={`BD Dubbing Studio v${CONFIG.APP_VERSION}`} rightElement={<Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }}>v{CONFIG.APP_VERSION}</Text>} />
            <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />
            <SettingsRow
              icon="copy"
              label="Copy Firebase Project ID"
              subtitle={CONFIG.FIREBASE.PROJECT_ID || "Not configured"}
              onPress={async () => {
                if (CONFIG.FIREBASE.PROJECT_ID) {
                  await Clipboard.setStringAsync(CONFIG.FIREBASE.PROJECT_ID);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }
              }}
            />
            <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />
            <SettingsRow icon="shield" label="Privacy & Security" onPress={() => Alert.alert("Privacy", "Studio data is synced to Firebase (creator-verse-4078c). Chat messages are real-time. No data is shared outside your studio.")} />
            <Divider style={{ marginVertical: 0, marginHorizontal: 16 }} />
            <SettingsRow icon="help-circle" label="Help & Support" onPress={() => Alert.alert("Support", "BD Dubbing Studio — Professional cloud dubbing platform.\n\nFirebase: creator-verse-4078c\nSocket: socket-server-wiop.onrender.com\nFFmpeg: ffmeg-server.onrender.com")} />
          </Card>
        </View>

        {/* Logout */}
        <View style={{ paddingHorizontal: 16 }}>
          <Card padding={0} style={{ overflow: "hidden" }}>
            <SettingsRow
              icon="log-out"
              label="Sign Out"
              onPress={() => Alert.alert("Sign Out", "Are you sure?", [
                { text: "Cancel", style: "cancel" },
                { text: "Sign Out", style: "destructive", onPress: () => { logout(); router.replace("/"); } },
              ])}
              danger
            />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
