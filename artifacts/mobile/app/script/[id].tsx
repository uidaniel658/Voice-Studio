import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, Button, Input } from "@/components/UI";
import { ScriptLine, ScriptScene, useAuth, useStudio } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
}

function ScriptLineCard({
  line,
  isDirector,
  isHighlighted,
  onEdit,
  onDelete,
}: {
  line: ScriptLine;
  isDirector: boolean;
  isHighlighted: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={isDirector ? onEdit : undefined}
      style={({ pressed }) => ({
        backgroundColor: isHighlighted ? colors.accent + "18" : colors.card,
        borderRadius: 12,
        padding: 14,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: isHighlighted ? colors.accent + "66" : colors.border,
        borderLeftWidth: 3,
        borderLeftColor: isHighlighted ? colors.accent : colors.primary + "44",
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.accent, fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, marginBottom: 4 }}>
            {line.character.toUpperCase()}
          </Text>
          <Text style={{ color: colors.foreground, fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 }}>
            {line.text}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 6 }}>
            {line.startTime}s – {line.endTime}s
          </Text>
        </View>
        {isDirector && (
          <View style={{ flexDirection: "row", gap: 4, marginLeft: 8 }}>
            <Pressable
              onPress={onEdit}
              style={{ padding: 6, borderRadius: 8, backgroundColor: colors.secondary }}
            >
              <Feather name="edit-2" size={13} color={colors.mutedForeground} />
            </Pressable>
            <Pressable
              onPress={onDelete}
              style={{ padding: 6, borderRadius: 8, backgroundColor: colors.secondary }}
            >
              <Feather name="trash-2" size={13} color={colors.destructive} />
            </Pressable>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function ScriptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { activeStudio, updateScene } = useStudio();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const isDirector = user?.role === "director";
  const scenes = activeStudio?.scenes ?? [];

  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [showAddLine, setShowAddLine] = useState(false);
  const [showAddScene, setShowAddScene] = useState(false);
  const [editingLine, setEditingLine] = useState<ScriptLine | null>(null);

  const [newChar, setNewChar] = useState("");
  const [newText, setNewText] = useState("");
  const [newStart, setNewStart] = useState("0");
  const [newEnd, setNewEnd] = useState("3");
  const [newSceneTitle, setNewSceneTitle] = useState("");

  const activeScene = scenes[activeSceneIdx];

  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 48 : insets.bottom + 16;

  async function handleSaveLine() {
    if (!activeStudio || !newChar.trim() || !newText.trim()) return;
    const line: ScriptLine = {
      id: editingLine?.id ?? generateId(),
      character: newChar.trim(),
      text: newText.trim(),
      startTime: parseFloat(newStart) || 0,
      endTime: parseFloat(newEnd) || 3,
    };

    const updatedScenes = scenes.map((scene, idx) => {
      if (idx !== activeSceneIdx) return scene;
      if (editingLine) {
        return { ...scene, lines: scene.lines.map((l) => (l.id === editingLine.id ? line : l)) };
      }
      return { ...scene, lines: [...scene.lines, line] };
    });

    await updateScene(activeStudio.id, updatedScenes);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowAddLine(false);
    setEditingLine(null);
    setNewChar(""); setNewText(""); setNewStart("0"); setNewEnd("3");
  }

  async function handleDeleteLine(lineId: string) {
    if (!activeStudio) return;
    const updatedScenes = scenes.map((scene, idx) => {
      if (idx !== activeSceneIdx) return scene;
      return { ...scene, lines: scene.lines.filter((l) => l.id !== lineId) };
    });
    await updateScene(activeStudio.id, updatedScenes);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  async function handleAddScene() {
    if (!activeStudio || !newSceneTitle.trim()) return;
    const scene: ScriptScene = {
      id: generateId(),
      title: newSceneTitle.trim(),
      lines: [],
    };
    await updateScene(activeStudio.id, [...scenes, scene]);
    setActiveSceneIdx(scenes.length);
    setNewSceneTitle("");
    setShowAddScene(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function startEdit(line: ScriptLine) {
    setEditingLine(line);
    setNewChar(line.character);
    setNewText(line.text);
    setNewStart(String(line.startTime));
    setNewEnd(String(line.endTime));
    setShowAddLine(true);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={{ paddingTop: topPad + 12, paddingHorizontal: 20, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}>
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontSize: 16, fontFamily: "Inter_700Bold" }}>Script Editor</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>
            {scenes.length} scenes · {scenes.reduce((acc, s) => acc + s.lines.length, 0)} lines
          </Text>
        </View>
        {isDirector && (
          <Pressable
            onPress={() => setShowAddScene(true)}
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border }}
          >
            <Feather name="folder-plus" size={16} color={colors.foreground} />
          </Pressable>
        )}
      </View>

      {/* Scene tabs */}
      <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
        <FlatList
          data={scenes}
          keyExtractor={(s) => s.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => setActiveSceneIdx(index)}
              style={{
                backgroundColor: activeSceneIdx === index ? colors.primary : colors.secondary,
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderWidth: 1,
                borderColor: activeSceneIdx === index ? colors.primary : colors.border,
              }}
            >
              <Text style={{ color: activeSceneIdx === index ? "#fff" : colors.foreground, fontSize: 13, fontFamily: "Inter_500Medium" }}>
                {item.title}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {/* Lines */}
      <FlatList
        data={activeScene?.lines ?? []}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomPad + (isDirector ? 80 : 20), flexGrow: 1 }}
        renderItem={({ item }) => (
          <ScriptLineCard
            line={item}
            isDirector={isDirector}
            isHighlighted={item.isHighlighted ?? false}
            onEdit={() => startEdit(item)}
            onDelete={() => handleDeleteLine(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingVertical: 48, gap: 10 }}>
            <Feather name="file-text" size={36} color={colors.mutedForeground} />
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center" }}>
              {isDirector ? "No lines yet. Add your first line." : "Script coming soon from your director."}
            </Text>
          </View>
        }
      />

      {/* Add line button */}
      {isDirector && !showAddLine && (
        <View style={{ position: "absolute", bottom: bottomPad + 16, right: 20 }}>
          <Pressable
            onPress={() => setShowAddLine(true)}
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.5,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <Feather name="plus" size={24} color="#fff" />
          </Pressable>
        </View>
      )}

      {/* Add/Edit line panel */}
      {showAddLine && (
        <View
          style={{
            backgroundColor: colors.card,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            padding: 16,
            gap: 12,
            paddingBottom: insets.bottom + 16,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>
              {editingLine ? "Edit Line" : "Add New Line"}
            </Text>
            <Pressable onPress={() => { setShowAddLine(false); setEditingLine(null); setNewChar(""); setNewText(""); }}>
              <Feather name="x" size={20} color={colors.mutedForeground} />
            </Pressable>
          </View>
          <Input label="Character" value={newChar} onChangeText={setNewChar} placeholder="e.g. Hero, Villain A" autoCapitalize="words" />
          <Input label="Dialogue" value={newText} onChangeText={setNewText} placeholder="Enter dialogue..." multiline numberOfLines={3} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Input label="Start (s)" value={newStart} onChangeText={setNewStart} placeholder="0" keyboardType="numeric" style={{ flex: 1 }} />
            <Input label="End (s)" value={newEnd} onChangeText={setNewEnd} placeholder="3" keyboardType="numeric" style={{ flex: 1 }} />
          </View>
          <Button label={editingLine ? "Save Changes" : "Add Line"} onPress={handleSaveLine} variant="primary" size="md" fullWidth iconLeft="check" />
        </View>
      )}

      {/* Add scene modal */}
      {showAddScene && (
        <View style={{ backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, padding: 16, gap: 12, paddingBottom: insets.bottom + 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>New Scene</Text>
            <Pressable onPress={() => setShowAddScene(false)}>
              <Feather name="x" size={20} color={colors.mutedForeground} />
            </Pressable>
          </View>
          <Input label="Scene Title" value={newSceneTitle} onChangeText={setNewSceneTitle} placeholder="e.g. Scene 2 - Forest" autoCapitalize="words" />
          <Button label="Create Scene" onPress={handleAddScene} variant="primary" size="md" fullWidth iconLeft="folder-plus" />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
