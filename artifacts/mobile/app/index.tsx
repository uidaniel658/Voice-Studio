import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function LandingScreen() {
  const { user, isLoading } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const fadeAnim = new Animated.Value(0);
  const slideAnim = new Animated.Value(40);

  useEffect(() => {
    if (user && !isLoading) {
      router.replace("/studios");
    }
  }, [user, isLoading]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  if (isLoading || user) return null;

  const topPad = Platform.OS === "web" ? 80 : insets.top + 24;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 32;

  return (
    <View style={{ flex: 1, backgroundColor: "#0A0A0A" }}>
      <LinearGradient
        colors={["#1A0000", "#0A0A0A", "#0A0A0A"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.6 }}
      />

      {/* Red accent top glow */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: "10%",
          right: "10%",
          height: 2,
          backgroundColor: colors.primary,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 1,
          shadowRadius: 20,
          elevation: 10,
        }}
      />

      <Animated.View
        style={{
          flex: 1,
          paddingHorizontal: 28,
          paddingTop: topPad,
          paddingBottom: bottomPad,
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }}
      >
        {/* Logo & Brand */}
        <View style={{ alignItems: "center", flex: 1, justifyContent: "center", gap: 0 }}>
          <View
            style={{
              width: 90,
              height: 90,
              borderRadius: 22,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 24,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.4,
              shadowRadius: 20,
              elevation: 12,
            }}
          >
            <Feather name="film" size={42} color={colors.primary} />
          </View>

          <Text
            style={{
              color: colors.foreground,
              fontSize: 32,
              fontFamily: "Inter_700Bold",
              textAlign: "center",
              letterSpacing: -0.5,
            }}
          >
            BD Dubbing
          </Text>
          <Text
            style={{
              color: colors.primary,
              fontSize: 32,
              fontFamily: "Inter_700Bold",
              textAlign: "center",
              letterSpacing: -0.5,
            }}
          >
            Studio
          </Text>

          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 14,
              fontFamily: "Inter_400Regular",
              textAlign: "center",
              marginTop: 14,
              lineHeight: 20,
              maxWidth: 260,
            }}
          >
            Professional cloud dubbing studio for filmmakers and voice artists
          </Text>

          {/* Feature pills */}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              justifyContent: "center",
              marginTop: 28,
            }}
          >
            {[
              { icon: "mic" as const, label: "Live Recording" },
              { icon: "layers" as const, label: "Multi-Track" },
              { icon: "zap" as const, label: "Real-time Sync" },
            ].map((f) => (
              <View
                key={f.label}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  backgroundColor: colors.secondary,
                  borderRadius: 20,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Feather name={f.icon} size={12} color={colors.accent} />
                <Text
                  style={{
                    color: colors.secondaryForeground,
                    fontSize: 12,
                    fontFamily: "Inter_500Medium",
                  }}
                >
                  {f.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Role Selection */}
        <View style={{ gap: 12 }}>
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 11,
              fontFamily: "Inter_500Medium",
              textAlign: "center",
              letterSpacing: 1.5,
              textTransform: "uppercase",
              marginBottom: 4,
            }}
          >
            Select Your Role
          </Text>

          {/* Director button */}
          <Pressable
            onPress={() => router.push("/auth/director")}
            style={({ pressed }) => ({
              backgroundColor: colors.primary,
              borderRadius: colors.radius + 2,
              padding: 18,
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              opacity: pressed ? 0.85 : 1,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.4,
              shadowRadius: 16,
              elevation: 8,
            })}
          >
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                backgroundColor: "rgba(255,255,255,0.15)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather name="video" size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: "#fff",
                  fontSize: 17,
                  fontFamily: "Inter_700Bold",
                }}
              >
                Director Login
              </Text>
              <Text
                style={{
                  color: "rgba(255,255,255,0.7)",
                  fontSize: 12,
                  fontFamily: "Inter_400Regular",
                  marginTop: 2,
                }}
              >
                Create & manage dubbing studios
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.7)" />
          </Pressable>

          {/* Actor button */}
          <Pressable
            onPress={() => router.push("/auth/actor")}
            style={({ pressed }) => ({
              backgroundColor: colors.card,
              borderRadius: colors.radius + 2,
              padding: 18,
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              opacity: pressed ? 0.85 : 1,
              borderWidth: 1,
              borderColor: colors.border,
            })}
          >
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                backgroundColor: colors.secondary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather name="mic" size={22} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: colors.foreground,
                  fontSize: 17,
                  fontFamily: "Inter_700Bold",
                }}
              >
                Actor Login
              </Text>
              <Text
                style={{
                  color: colors.mutedForeground,
                  fontSize: 12,
                  fontFamily: "Inter_400Regular",
                  marginTop: 2,
                }}
              >
                Join a studio and perform
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.mutedForeground} />
          </Pressable>

          {/* Join via link */}
          <Pressable
            onPress={() => router.push("/join")}
            style={{ alignItems: "center", paddingVertical: 12 }}
          >
            <Text
              style={{
                color: colors.mutedForeground,
                fontSize: 13,
                fontFamily: "Inter_400Regular",
              }}
            >
              Have an invite link?{" "}
              <Text style={{ color: colors.primary, fontFamily: "Inter_500Medium" }}>
                Join Studio
              </Text>
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}
