import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, Input } from "@/components/UI";
import { useAuth, useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function CreateStudioScreen() {
  const { user } = useAuth();
  const { createStudio, loadStudio } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!name.trim()) { setError("Studio name is required"); return; }
    setError("");
    setLoading(true);
    try {
      const studio = await createStudio(name.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      loadStudio(studio.id);
      router.replace(`/studio/${studio.id}`);
    } catch (e: any) {
      setError(e.message ?? "Failed to create studio");
    } finally {
      setLoading(false);
    }
  }

  const topPad = Platform.OS === "web" ? 80 : insets.top + 16;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 24;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: topPad,
          paddingBottom: bottomPad,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 32 }}
        >
          <Feather name="x" size={20} color={colors.mutedForeground} />
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 14 }}>
            Cancel
          </Text>
        </Pressable>

        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            backgroundColor: "#1A0000",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.primary + "44",
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 8,
          }}
        >
          <Feather name="film" size={30} color={colors.primary} />
        </View>

        <Text style={{ color: colors.foreground, fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 6 }}>
          Create Studio
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginBottom: 32 }}>
          Set up a new professional dubbing workspace
        </Text>

        <Input
          label="Studio Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Dhaka Film Dub Studio"
          icon="film"
          autoCapitalize="words"
          error={error}
        />

        {/* What you get section */}
        <View style={{ marginTop: 28, gap: 12 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase" }}>
            What You Get
          </Text>
          {[
            { icon: "link" as const, label: "Unique invite link for actors" },
            { icon: "layers" as const, label: "Multi-track audio timeline" },
            { icon: "file-text" as const, label: "Scene-based script editor" },
            { icon: "mic" as const, label: "Live dubbing recording" },
            { icon: "message-circle" as const, label: "Director-Actor chat" },
            { icon: "download" as const, label: "HD export (voice + video)" },
          ].map((item) => (
            <View
              key={item.label}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                backgroundColor: colors.secondary,
                borderRadius: colors.radius,
                padding: 12,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: colors.primary + "18",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name={item.icon} size={15} color={colors.primary} />
              </View>
              <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_400Regular" }}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>

        <Button
          label="Create Studio"
          onPress={handleCreate}
          variant="primary"
          size="lg"
          loading={loading}
          fullWidth
          style={{ marginTop: 28 }}
          iconLeft="plus-circle"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
