import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { AppHeader } from '../components/AppHeader';
import { AiMallLogo } from '../components/AiMallLogo';
import { COLORS, SUGGESTIONS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { sendChatMessage } from '../services/aiMallApi';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

/**
 * Main AI Mall Chat screen wired to live POST /chat endpoint.
 */
export default function ChatScreen() {
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ initialPrompt?: string }>();
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const isCompact = width < 360;
  const maxContentWidth = Math.min(width - 32, 520);

  useEffect(() => {
    if (params.initialPrompt) {
      setInputText(params.initialPrompt);
    }
  }, [params.initialPrompt]);

  const sendMessage = async (overrideText?: string) => {
    const trimmed = (overrideText ?? inputText).trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const history = messages.map((m) => ({ role: m.role, content: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) {
      setInputText('');
    }
    setSending(true);

    try {
      const replyText = await sendChatMessage({
        content: trimmed,
        message: trimmed,
        history,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now() + 1}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Unable to reach AI service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now() + 1}`,
          role: 'assistant',
          text: `Error: ${errText}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setInputText('');
  };

  const handleAttachment = () => {
    Alert.alert('Attachments', 'File & image attachment picker can be connected here.');
  };

  const handleMic = () => {
    Alert.alert('Voice Input', 'Voice-to-text microphone input can be connected here.');
  };

  const canSend = inputText.trim().length > 0;

  return (
    <LinearGradient
      colors={[COLORS.bgTop, COLORS.bgMid, COLORS.bgBottom]}
      locations={[0, 0.55, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <AppHeader userName={`HI! ${(user?.name || 'SONALI').toUpperCase()}`} />

        <View style={styles.subHeader}>
          <TouchableOpacity
            onPress={handleNewChat}
            style={styles.newChatBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Start new chat"
          >
            <Ionicons
              name="chatbox-outline"
              size={22}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        >
          {messages.length === 0 ? (
            <ScrollView
              contentContainerStyle={styles.welcomeScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={[styles.welcomeContainer, { maxWidth: maxContentWidth }]}>
                <AiMallLogo size={isCompact ? 74 : 88} />

                <Text
                  style={[
                    styles.welcomeTitle,
                    isCompact && styles.welcomeTitleCompact,
                  ]}
                >
                  Ai Mall Assistant
                </Text>

                <Text style={styles.welcomeDesc}>Ai Mall Welcome Desc</Text>

                <View style={styles.suggestionsList}>
                  {SUGGESTIONS.map((item) => (
                    <TouchableOpacity
                      key={item}
                      style={styles.suggestionPill}
                      onPress={() => sendMessage(item)}
                      activeOpacity={0.78}
                      accessibilityRole="button"
                    >
                      <Ionicons
                        name="sparkles-outline"
                        size={16}
                        color={COLORS.primaryText}
                      />
                      <Text style={styles.suggestionText}>{item}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.chatList}
              onContentSizeChange={() =>
                listRef.current?.scrollToEnd({ animated: true })
              }
              renderItem={({ item }) => {
                const isUser = item.role === 'user';
                return (
                  <View
                    style={[
                      styles.messageRow,
                      isUser ? styles.messageRowUser : styles.messageRowAssistant,
                    ]}
                  >
                    {!isUser && (
                      <View style={styles.botBadge}>
                        <AiMallLogo size={24} />
                      </View>
                    )}
                    <View
                      style={[
                        styles.messageBubble,
                        isUser ? styles.userBubble : styles.assistantBubble,
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageText,
                          isUser ? styles.userMessageText : styles.assistantMessageText,
                        ]}
                      >
                        {item.text}
                      </Text>
                    </View>
                  </View>
                );
              }}
            />
          )}

          {/* Bottom Ask AISA Input Bar */}
          <View style={styles.inputWrapper}>
            <View style={styles.inputBar}>
              <TouchableOpacity
                onPress={handleAttachment}
                style={styles.inputIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Add attachment"
              >
                <Ionicons name="add" size={24} color={COLORS.textDark} />
              </TouchableOpacity>

              <TextInput
                value={inputText}
                onChangeText={setInputText}
                placeholder="Ask AISA"
                placeholderTextColor={COLORS.textSubtle}
                style={styles.textInput}
                multiline
                maxLength={2000}
                returnKeyType="send"
                onSubmitEditing={() => sendMessage()}
              />

              <TouchableOpacity
                onPress={handleMic}
                style={styles.inputIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Voice input"
              >
                <Ionicons name="mic-outline" size={22} color={COLORS.textMuted} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => sendMessage()}
                disabled={!canSend}
                style={styles.inputIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                <Ionicons
                  name="paper-plane-outline"
                  size={20}
                  color={canSend ? COLORS.primary : '#C4C1D1'}
                />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
  },
  newChatBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  welcomeContainer: {
    width: '100%',
    alignItems: 'center',
  },
  welcomeTitle: {
    marginTop: 14,
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textDark,
    letterSpacing: 1.2,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  welcomeTitleCompact: {
    fontSize: 17,
  },
  welcomeDesc: {
    marginTop: 14,
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  suggestionsList: {
    marginTop: 22,
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  suggestionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.suggestionBg,
    borderWidth: 1,
    borderColor: COLORS.suggestionBorder,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    maxWidth: '92%',
  },
  suggestionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primaryText,
  },
  chatList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAssistant: {
    justifyContent: 'flex-start',
  },
  botBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  userBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
  },
  userMessageText: {
    color: COLORS.white,
  },
  assistantMessageText: {
    color: COLORS.textDark,
  },
  inputWrapper: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 6 : 12,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 28,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    minHeight: 52,
    shadowColor: '#3B2FA3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  inputIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textDark,
    paddingHorizontal: 8,
    paddingVertical: 6,
    maxHeight: 110,
  },
});

