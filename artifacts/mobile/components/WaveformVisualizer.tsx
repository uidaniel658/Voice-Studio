import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface WaveformVisualizerProps {
  isActive: boolean;
  barCount?: number;
  height?: number;
  color?: string;
}

export function WaveformVisualizer({
  isActive,
  barCount = 24,
  height = 40,
  color,
}: WaveformVisualizerProps) {
  const colors = useColors();
  const barColor = color ?? colors.primary;
  const animations = useRef<Animated.Value[]>(
    Array.from({ length: barCount }, () => new Animated.Value(0.15))
  ).current;

  useEffect(() => {
    if (!isActive) {
      animations.forEach((anim) => {
        Animated.timing(anim, {
          toValue: 0.15,
          duration: 300,
          useNativeDriver: false,
        }).start();
      });
      return;
    }

    const loops: Animated.CompositeAnimation[] = animations.map((anim, i) => {
      const delay = i * 40;
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay % 400),
          Animated.timing(anim, {
            toValue: 0.2 + Math.random() * 0.8,
            duration: 200 + Math.floor(Math.random() * 300),
            useNativeDriver: false,
          }),
          Animated.timing(anim, {
            toValue: 0.1 + Math.random() * 0.4,
            duration: 200 + Math.floor(Math.random() * 300),
            useNativeDriver: false,
          }),
        ])
      );
    });

    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [isActive]);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        height,
        gap: 2,
      }}
    >
      {animations.map((anim, i) => (
        <Animated.View
          key={i}
          style={{
            flex: 1,
            height: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [3, height],
            }),
            backgroundColor: barColor,
            borderRadius: 2,
            opacity: isActive ? 1 : 0.35,
          }}
        />
      ))}
    </View>
  );
}

// ─── Playhead Timeline ────────────────────────────────────────────────────────

interface TimelineBarProps {
  duration: number;
  currentTime: number;
  onSeek?: (time: number) => void;
  color?: string;
  height?: number;
}

export function TimelineBar({
  duration,
  currentTime,
  onSeek,
  color,
  height = 4,
}: TimelineBarProps) {
  const colors = useColors();
  const barColor = color ?? colors.primary;
  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <View
      style={{
        height,
        backgroundColor: colors.border,
        borderRadius: height / 2,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height,
          width: `${Math.min(progress * 100, 100)}%`,
          backgroundColor: barColor,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
}

// ─── Recording Pulse ──────────────────────────────────────────────────────────

export function RecordingPulse({ active }: { active: boolean }) {
  const colors = useColors();
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      scale.setValue(1);
      opacity.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.6,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: 0.4,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active]);

  return (
    <View style={{ alignItems: "center", justifyContent: "center", width: 80, height: 80 }}>
      <Animated.View
        style={{
          position: "absolute",
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: colors.recording,
          transform: [{ scale }],
          opacity,
        }}
      />
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: active ? colors.recording : colors.secondary,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 3,
          borderColor: active ? colors.recording : colors.border,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({});
