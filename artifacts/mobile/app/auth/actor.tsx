import { Feather } from "@expo/vector-icons";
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
import { useAuth } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function ActorLoginScreen() {
  const { loginAsActor } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin() {
    setError("");
    if (!name.trim()) { setError("Name is required"); return; }
    if (!email.trim() || !email.includes("@")) { setError("Valid email required"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }

    setLoading(true);
    try {
      await loginAsActor(name.trim(), email.trim(), password);
      router.replace("/studios");
    } catch (e: any) {
      setError(e.message ?? "Login failed");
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

        {/* Header */}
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
          <Feather name="mic" size={26} color={colors.accent} />
        </View>

        <Text style={{ color: colors.foreground, fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 6 }}>
          Actor Login
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginBottom: 32 }}>
          Sign in to join a dubbing studio and start performing
        </Text>

        {/* Form */}
        <View style={{ gap: 16 }}>
          <Input
            label="Full Name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            icon="user"
            autoCapitalize="words"
          />
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="actor@example.com"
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
            error={error}
          />
        </View>

        <Button
          label="Sign In as Actor"
          onPress={handleLogin}
          variant="accent"
          size="lg"
          loading={loading}
          fullWidth
          style={{ marginTop: 28 }}
          iconLeft="mic"
        />

        {/* Info note */}
        <View
          style={{
            flexDirection: "row",
            gap: 8,
            backgroundColor: colors.secondary,
            borderRadius: colors.radius,
            padding: 14,
            marginTop: 24,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Feather name="info" size={14} color={colors.mutedForeground} style={{ marginTop: 1 }} />
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 }}>
            Actors can only join studios via invite link. You cannot create studios from this account.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
