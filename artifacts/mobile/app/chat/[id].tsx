import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChatMessage, useAuth, useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function ChatBubble({
  msg,
  isOwn,
}: {
  msg: ChatMessage;
  isOwn: boolean;
}) {
  const colors = useColors();
  const time = new Date(msg.timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <View
      style={{
        alignItems: isOwn ? "flex-end" : "flex-start",
        marginBottom: 10,
      }}
    >
      {!isOwn && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor:
                msg.senderRole === "director"
                  ? colors.primary + "44"
                  : colors.accent + "44",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather
              name={msg.senderRole === "director" ? "video" : "mic"}
              size={10}
              color={msg.senderRole === "director" ? colors.primary : colors.accent}
            />
          </View>
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 11,
              fontFamily: "Inter_500Medium",
            }}
          >
            {msg.senderName}
          </Text>
        </View>
      )}
      <View
        style={{
          maxWidth: "78%",
          backgroundColor: isOwn ? colors.primary : colors.card,
          borderRadius: 16,
          borderBottomRightRadius: isOwn ? 4 : 16,
          borderBottomLeftRadius: isOwn ? 16 : 4,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderWidth: 1,
          borderColor: isOwn ? colors.primary : colors.border,
        }}
      >
        <Text
          style={{
            color: isOwn ? "#fff" : colors.foreground,
            fontSize: 14,
            fontFamily: "Inter_400Regular",
            lineHeight: 20,
          }}
        >
          {msg.text}
        </Text>
        <Text
          style={{
            color: isOwn ? "rgba(255,255,255,0.6)" : colors.mutedForeground,
            fontSize: 10,
            fontFamily: "Inter_400Regular",
            marginTop: 4,
            textAlign: "right",
          }}
        >
          {time}
        </Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { chatMessages, sendMessage, activeStudio } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const flatListRef = useRef<FlatList>(null);

  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  function handleSend() {
    if (!text.trim()) return;
    sendMessage(text.trim());
    setText("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 50);
  }

  const quickMessages =
    user?.role === "director"
      ? ["Ready? Record!", "Cut!", "One more take", "Perfect!"]
      : ["Ready!", "Can you repeat?", "Got it!", "Need help"];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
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
          backgroundColor: colors.background,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: colors.secondary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: colors.foreground,
              fontSize: 16,
              fontFamily: "Inter_700Bold",
            }}
          >
            Studio Chat
          </Text>
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 12,
              fontFamily: "Inter_400Regular",
            }}
          >
            {activeStudio?.name ?? "Studio"}
          </Text>
        </View>
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.success,
          }}
        />
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={chatMessages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 8,
          flexGrow: 1,
        }}
        renderItem={({ item }) => (
          <ChatBubble msg={item} isOwn={item.senderId === user?.id} />
        )}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 60,
              gap: 12,
            }}
          >
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: colors.secondary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather
                name="message-circle"
                size={28}
                color={colors.mutedForeground}
              />
            </View>
            <Text
              style={{
                color: colors.foreground,
                fontSize: 16,
                fontFamily: "Inter_600SemiBold",
                textAlign: "center",
              }}
            >
              Start the conversation
            </Text>
            <Text
              style={{
                color: colors.mutedForeground,
                fontSize: 13,
                fontFamily: "Inter_400Regular",
                textAlign: "center",
                maxWidth: 240,
              }}
            >
              Director and actors can communicate here in real-time
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      {/* Quick messages */}
      <View
        style={{
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        <FlatList
          data={quickMessages}
          keyExtractor={(m) => m}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setText(item);
                handleSend();
              }}
              style={({ pressed }) => ({
                backgroundColor: colors.secondary,
                borderRadius: 16,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderWidth: 1,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text
                style={{
                  color: colors.foreground,
                  fontSize: 12,
                  fontFamily: "Inter_400Regular",
                }}
              >
                {item}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {/* Input */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          gap: 10,
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: bottomPad + 10,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.background,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: colors.input,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 16,
            paddingVertical: 10,
            maxHeight: 120,
          }}
        >
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            style={{
              color: colors.foreground,
              fontSize: 14,
              fontFamily: "Inter_400Regular",
              textAlignVertical: "center",
            }}
            onSubmitEditing={handleSend}
          />
        </View>
        <Pressable
          onPress={handleSend}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: text.trim() ? colors.primary : colors.secondary,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Feather
            name="send"
            size={18}
            color={text.trim() ? "#fff" : colors.mutedForeground}
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
