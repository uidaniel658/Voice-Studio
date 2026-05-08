import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useColors } from "@/hooks/useColors";

// ─── Button ───────────────────────────────────────────────────────────────────

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "accent";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  iconLeft?: keyof typeof Feather.glyphMap;
  iconRight?: keyof typeof Feather.glyphMap;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  fullWidth = false,
  style,
}: ButtonProps) {
  const colors = useColors();

  const bg = {
    primary: colors.primary,
    secondary: colors.secondary,
    ghost: "transparent",
    danger: colors.destructive,
    accent: colors.accent,
  }[variant];

  const fg = {
    primary: colors.primaryForeground,
    secondary: colors.secondaryForeground,
    ghost: colors.mutedForeground,
    danger: colors.destructiveForeground,
    accent: colors.accentForeground,
  }[variant];

  const padding = { sm: 8, md: 14, lg: 18 }[size];
  const fontSize = { sm: 13, md: 15, lg: 17 }[size];
  const iconSize = { sm: 14, md: 16, lg: 18 }[size];

  return (
    <Pressable
      onPress={() => {
        if (disabled || loading) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: colors.radius,
          paddingVertical: padding,
          paddingHorizontal: padding * 1.5,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: pressed || disabled ? 0.6 : 1,
          ...(fullWidth ? { width: "100%" } : {}),
          borderWidth: variant === "ghost" ? 1 : 0,
          borderColor: colors.border,
        },
        style,
      ]}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {iconLeft && (
            <Feather name={iconLeft} size={iconSize} color={fg} />
          )}
          <Text
            style={{
              color: fg,
              fontSize,
              fontFamily: "Inter_600SemiBold",
              letterSpacing: 0.3,
            }}
          >
            {label}
          </Text>
          {iconRight && (
            <Feather name={iconRight} size={iconSize} color={fg} />
          )}
        </>
      )}
    </Pressable>
  );
}

// ─── Input ────────────────────────────────────────────────────────────────────

interface InputProps {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  label?: string;
  secureTextEntry?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  icon?: keyof typeof Feather.glyphMap;
  error?: string;
  style?: ViewStyle;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: "default" | "email-address" | "numeric" | "url";
}

export function Input({
  value,
  onChangeText,
  placeholder,
  label,
  secureTextEntry,
  multiline,
  numberOfLines = 4,
  icon,
  error,
  style,
  autoCapitalize = "sentences",
  keyboardType = "default",
}: InputProps) {
  const colors = useColors();

  return (
    <View style={[{ gap: 6 }, style]}>
      {label && (
        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: 12,
            fontFamily: "Inter_500Medium",
            letterSpacing: 0.8,
            textTransform: "uppercase",
          }}
        >
          {label}
        </Text>
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: multiline ? "flex-start" : "center",
          backgroundColor: colors.input,
          borderRadius: colors.radius,
          borderWidth: 1,
          borderColor: error ? colors.destructive : colors.border,
          paddingHorizontal: 14,
          paddingVertical: multiline ? 12 : 0,
          gap: 10,
        }}
      >
        {icon && !multiline && (
          <Feather name={icon} size={16} color={colors.mutedForeground} />
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          style={{
            flex: 1,
            color: colors.foreground,
            fontSize: 15,
            fontFamily: "Inter_400Regular",
            paddingVertical: multiline ? 0 : 14,
            textAlignVertical: multiline ? "top" : "center",
            minHeight: multiline ? numberOfLines * 22 : undefined,
          }}
        />
      </View>
      {error && (
        <Text
          style={{
            color: colors.destructive,
            fontSize: 12,
            fontFamily: "Inter_400Regular",
          }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  padding?: number;
}

export function Card({ children, style, onPress, padding = 16 }: CardProps) {
  const colors = useColors();

  const inner = (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius + 2,
          padding,
          borderWidth: 1,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        {inner}
      </Pressable>
    );
  }
  return inner;
}

// ─── Badge ────────────────────────────────────────────────────────────────────

interface BadgeProps {
  label: string;
  color?: string;
  textColor?: string;
}

export function Badge({ label, color, textColor }: BadgeProps) {
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: color ?? colors.secondary,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 3,
        alignSelf: "flex-start",
      }}
    >
      <Text
        style={{
          color: textColor ?? colors.mutedForeground,
          fontSize: 11,
          fontFamily: "Inter_500Medium",
          letterSpacing: 0.5,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────

interface SectionHeaderProps {
  title: string;
  action?: { label: string; onPress: () => void };
  style?: ViewStyle;
}

export function SectionHeader({ title, action, style }: SectionHeaderProps) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        },
        style,
      ]}
    >
      <Text
        style={{
          color: colors.foreground,
          fontSize: 16,
          fontFamily: "Inter_600SemiBold",
        }}
      >
        {title}
      </Text>
      {action && (
        <Pressable onPress={action.onPress}>
          <Text
            style={{
              color: colors.primary,
              fontSize: 13,
              fontFamily: "Inter_500Medium",
            }}
          >
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ─── Divider ──────────────────────────────────────────────────────────────────

export function Divider({ style }: { style?: ViewStyle }) {
  const colors = useColors();
  return (
    <View
      style={[
        { height: 1, backgroundColor: colors.border, marginVertical: 12 },
        style,
      ]}
    />
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

interface EmptyStateProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon, title, subtitle, action }: EmptyStateProps) {
  const colors = useColors();
  return (
    <View style={{ alignItems: "center", paddingVertical: 48, gap: 12 }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: colors.secondary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name={icon} size={28} color={colors.mutedForeground} />
      </View>
      <Text
        style={{
          color: colors.foreground,
          fontSize: 17,
          fontFamily: "Inter_600SemiBold",
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      {subtitle && (
        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: 14,
            fontFamily: "Inter_400Regular",
            textAlign: "center",
            maxWidth: 260,
            lineHeight: 20,
          }}
        >
          {subtitle}
        </Text>
      )}
      {action && (
        <Button
          label={action.label}
          onPress={action.onPress}
          variant="primary"
          size="md"
          style={{ marginTop: 8 }}
        />
      )}
    </View>
  );
}

// ─── Screen Header ────────────────────────────────────────────────────────────

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  style?: ViewStyle;
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  rightAction,
  style,
}: ScreenHeaderProps) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingBottom: 16,
        },
        style,
      ]}
    >
      {onBack && (
        <Pressable
          onPress={onBack}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: colors.secondary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="chevron-left" size={20} color={colors.foreground} />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: colors.foreground,
            fontSize: 20,
            fontFamily: "Inter_700Bold",
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 13,
              fontFamily: "Inter_400Regular",
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {rightAction}
    </View>
  );
}

// ─── Status Dot ───────────────────────────────────────────────────────────────

export function StatusDot({
  online,
  size = 8,
}: {
  online: boolean;
  size?: number;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: online ? colors.success : colors.mutedForeground,
      }}
    />
  );
}

const styles = StyleSheet.create({});
