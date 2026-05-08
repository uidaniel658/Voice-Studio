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
import { useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function JoinStudioScreen() {
  const { joinStudio, loadStudio } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleJoin() {
    if (!link.trim()) { setError("Invite link is required"); return; }
    setError("");
    setLoading(true);
    try {
      const studio = await joinStudio(link.trim());
      if (!studio) { setError("Studio not found. Check the invite link."); return; }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      loadStudio(studio.id);
      router.replace(`/studio/${studio.id}`);
    } catch (e: any) {
      setError(e.message ?? "Failed to join studio");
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
        </Pressable>

        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: colors.secondary,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Feather name="link" size={26} color={colors.accent} />
        </View>

        <Text style={{ color: colors.foreground, fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 6 }}>
          Join Studio
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginBottom: 32 }}>
          Paste the invite link you received from your director
        </Text>

        <Input
          label="Invite Link"
          value={link}
          onChangeText={setLink}
          placeholder="bds://join/..."
          icon="link"
          autoCapitalize="none"
          error={error}
        />

        <Button
          label="Join Studio"
          onPress={handleJoin}
          variant="accent"
          size="lg"
          loading={loading}
          fullWidth
          style={{ marginTop: 24 }}
          iconLeft="log-in"
        />

        <Pressable
          onPress={() => router.push("/studios")}
          style={{ alignItems: "center", paddingVertical: 20 }}
        >
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular" }}>
            Go to My Studios
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
