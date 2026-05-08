import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, Input } from "@/components/UI";
import { useAuth } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function DirectorLoginScreen() {
  const { loginAsDirector } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [studioName, setStudioName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretCode, setSecretCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const secretRef = useRef<TextInput>(null);

  async function handleLogin() {
    setError("");
    if (!studioName.trim()) { setError("Studio name is required"); return; }
    if (!email.trim() || !email.includes("@")) { setError("Valid email required"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    if (!secretCode.trim()) { setError("Authorization code is required"); return; }

    setLoading(true);
    try {
      await loginAsDirector(studioName.trim(), email.trim(), password, secretCode);
      router.replace("/studios");
    } catch (e: any) {
      setError("Invalid authorization code. Director access denied.");
      setSecretCode("");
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
        {/* Back */}
        <Pressable
          onPress={() => router.back()}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginBottom: 32,
          }}
        >
          <Feather name="chevron-left" size={20} color={colors.mutedForeground} />
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 14 }}>
            Back
          </Text>
        </Pressable>

        {/* Header icon */}
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: "#1A0000",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.primary + "44",
          }}
        >
          <Feather name="video" size={26} color={colors.primary} />
        </View>

        <Text style={{ color: colors.foreground, fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 6 }}>
          Director Login
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginBottom: 32 }}>
          Create and manage your professional dubbing studio
        </Text>

        <View style={{ gap: 16 }}>
          <Input
            label="Studio Name"
            value={studioName}
            onChangeText={setStudioName}
            placeholder="My Dubbing Studio"
            icon="film"
            autoCapitalize="words"
          />
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="director@example.com"
            icon="mail"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            icon="lock"
            secureTextEntry
            autoCapitalize="none"
          />

          {/* Secret code — hidden field */}
          <View style={{ gap: 6 }}>
            <Text style={{
              color: colors.mutedForeground,
              fontSize: 12,
              fontFamily: "Inter_500Medium",
              letterSpacing: 0.8,
              textTransform: "uppercase",
            }}>
              Authorization Code
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#0F0000",
                borderRadius: colors.radius,
                borderWidth: 1,
                borderColor: error.includes("authorization") ? colors.destructive : colors.primary + "33",
                paddingHorizontal: 14,
                gap: 10,
              }}
            >
              <Feather name="shield" size={16} color={colors.primary} />
              <TextInput
                ref={secretRef}
                value={secretCode}
                onChangeText={setSecretCode}
                placeholder="Enter authorization code"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry
                autoCapitalize="none"
                style={{
                  flex: 1,
                  color: colors.foreground,
                  fontSize: 15,
                  fontFamily: "Inter_400Regular",
                  paddingVertical: 14,
                }}
              />
            </View>
            {error && (
              <Text style={{ color: colors.destructive, fontSize: 12, fontFamily: "Inter_400Regular" }}>
                {error}
              </Text>
            )}
          </View>
        </View>

        <Button
          label="Access Director Panel"
          onPress={handleLogin}
          variant="primary"
          size="lg"
          loading={loading}
          fullWidth
          style={{ marginTop: 28 }}
          iconLeft="video"
        />

        {/* Security notice — no hint about code */}
        <View
          style={{
            flexDirection: "row",
            gap: 8,
            backgroundColor: "#0F0000",
            borderRadius: colors.radius,
            padding: 14,
            marginTop: 24,
            borderWidth: 1,
            borderColor: colors.primary + "22",
          }}
        >
          <Feather name="lock" size={14} color={colors.primary} style={{ marginTop: 1 }} />
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 }}>
            Director access is restricted. A valid authorization code is required. Contact your administrator if you need access.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
