import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Card } from "@/components/Card";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { getChapterById } from "@/data/demo-data";
import { useAppStore } from "@/store/app-store";
import { colors, spacing } from "@/theme/tokens";
import { AiMode } from "@/types/models";

export default function AiModeScreen() {
  const params = useLocalSearchParams<{ mode: AiMode; chapterId?: string }>();
  const { aiSessions, bootstrapped, sendAiMessage, startAiSession } = useAppStore();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const activeSession = useRef<{ mode: AiMode; chapterId: string } | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const mode = params.mode === "viva" || params.mode === "doubt" || params.mode === "simplify"
    ? params.mode
    : undefined;
  const chapter = typeof params.chapterId === "string" ? getChapterById(params.chapterId) : undefined;
  const chapterId = chapter?.id;

  useEffect(() => {
    if (!bootstrapped || !mode || !chapterId) {
      activeSession.current = null;
      setSessionId(null);
      return;
    }

    if (activeSession.current?.mode === mode && activeSession.current.chapterId === chapterId) {
      return;
    }

    const createdId = startAiSession(mode, chapterId);
    activeSession.current = { mode, chapterId };
    setSessionId(createdId);
    setInput("");
  }, [bootstrapped, chapterId, mode, startAiSession]);

  const currentSession = sessionId ? aiSessions[sessionId] : undefined;
  const session = currentSession?.mode === mode && currentSession?.chapterId === chapterId
    ? currentSession
    : undefined;

  async function handleSend() {
    if (!session || !input.trim()) {
      return;
    }

    setSending(true);
    const prompt = input;
    setInput("");
    await sendAiMessage(session.id, prompt);
    setSending(false);
  }

  return (
    <Screen scroll={false} style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>Back</Text>
        </Pressable>
        <Text style={styles.mode}>{mode?.toUpperCase()}</Text>
      </View>

      <Text style={styles.title}>{chapter?.title}</Text>
      <Text style={styles.subtitle}>Context-aware demo session with local scripted intelligence.</Text>

      {!mode || !chapter ? (
        <Text style={styles.subtitle}>Open an AI tool from a chapter to start a session.</Text>
      ) : !session ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <>
          <View style={styles.messages}>
            {session.messages.map((message) => (
              <Card
                key={message.id}
                style={message.role === "user" ? styles.userMessage : styles.assistantMessage}
              >
                <Text style={styles.messageRole}>{message.role === "user" ? "You" : "AI coach"}</Text>
                <Text style={styles.messageText}>{message.text}</Text>
              </Card>
            ))}
          </View>

          <View style={styles.composer}>
            <TextInput
              multiline
              onChangeText={setInput}
              placeholder={
                mode === "viva"
                  ? "Speak your answer..."
                  : mode === "doubt"
                    ? "Ask your doubt..."
                    : "Paste the concept to simplify..."
              }
              placeholderTextColor={colors.muted}
              style={styles.input}
              textAlignVertical="top"
              value={input}
            />
            <PrimaryButton
              disabled={sending || !input.trim()}
              label={sending ? "Thinking..." : "Send"}
              onPress={handleSend}
            />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.sm,
    marginBottom: spacing.md
  },
  back: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700"
  },
  mode: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "800"
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginBottom: spacing.md
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  messages: {
    flex: 1,
    gap: spacing.sm
  },
  assistantMessage: {
    backgroundColor: colors.surface
  },
  userMessage: {
    backgroundColor: colors.surfaceAlt
  },
  messageRole: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800"
  },
  messageText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20
  },
  composer: {
    gap: spacing.sm,
    marginTop: spacing.md
  },
  input: {
    minHeight: 110,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    padding: spacing.md,
    fontSize: 14
  }
});
