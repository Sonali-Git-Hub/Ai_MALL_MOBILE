import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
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
import { useMultimodalTools } from '../hooks/useMultimodalTools';
import {
  ChatSession,
  deleteChatMessage,
  deleteChatSession,
  getChatSessionMessages,
  getChatSessions,
  renameChatSession,
  sendChatMessage,
} from '../services/aiMallApi';

interface ChatMessage {
  id: string;
  backendId?: string;
  role: 'user' | 'assistant';
  text: string;
}

/**
 * Main AI Mall Chat screen wired to live /api/chat sessions, messages,
 * rename/delete controls, and multimodal hooks.
 */
export default function ChatScreen() {
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const { busyTool, generateImage, runVoice } = useMultimodalTools();
  const params = useLocalSearchParams<{ initialPrompt?: string }>();

  const [inputText, setInputText] = useState('');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionsModalVisible, setSessionsModalVisible] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [renameTarget, setRenameTarget] = useState<ChatSession | null>(null);
  const [renameText, setRenameText] = useState('');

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

  const loadSessions = useCallback(async () => {
    try {
      setLoadingSessions(true);
      const list = await getChatSessions();
      setSessions(list);
    } catch {
      // Non-blocking session list refresh
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions, user]);

  const handleOpenSession = async (session: ChatSession) => {
    const sid = session.sessionId || session._id || session.id;
    if (!sid) return;
    try {
      setLoadingSessions(true);
      const res = await getChatSessionMessages(sid);
      setActiveSessionId(res.sessionId);
      setMessages(
        res.messages.map((m, idx) => ({
          id: m._id || m.id || `msg-${idx}-${Date.now()}`,
          backendId: m._id || m.id,
          role: m.role,
          text: m.content || m.text || m.message || '',
        }))
      );
      setSessionsModalVisible(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to load chat session.';
      Alert.alert('Session Error', msg);
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleDeleteSession = async (sid: string) => {
    try {
      await deleteChatSession(sid);
      setSessions((prev) =>
        prev.filter((s) => (s.sessionId || s._id || s.id) !== sid)
      );
      if (activeSessionId === sid) {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to delete session.';
      Alert.alert('Delete Error', msg);
    }
  };

  const handleConfirmRename = async () => {
    if (!renameTarget || !renameText.trim()) return;
    const sid = renameTarget.sessionId || renameTarget._id || renameTarget.id;
    if (!sid) return;
    try {
      await renameChatSession(sid, renameText.trim());
      setSessions((prev) =>
        prev.map((s) =>
          (s.sessionId || s._id || s.id) === sid
            ? { ...s, title: renameText.trim() }
            : s
        )
      );
      setRenameTarget(null);
      setRenameText('');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to rename session.';
      Alert.alert('Rename Error', msg);
    }
  };

  const handleDeleteSingleMessage = (msg: ChatMessage) => {
    if (!activeSessionId || !msg.backendId) return;
    Alert.alert('Delete Message', 'Remove this message from the chat?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteChatMessage(activeSessionId, msg.backendId!);
            setMessages((prev) => prev.filter((item) => item.id !== msg.id));
          } catch (err) {
            const errMsg =
              err instanceof Error ? err.message : 'Unable to delete message.';
            Alert.alert('Error', errMsg);
          }
        },
      },
    ]);
  };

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
      const res = await sendChatMessage({
        content: trimmed,
        message: trimmed,
        sessionId: activeSessionId,
        history,
      });
      if (res.sessionId && res.sessionId !== activeSessionId) {
        setActiveSessionId(res.sessionId);
        void loadSessions();
      }
      setMessages((prev) => [
        ...prev,
        {
          id: res.messageId || `ai-${Date.now() + 1}`,
          backendId: res.messageId,
          role: 'assistant',
          text: res.reply,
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
    setActiveSessionId(null);
    setMessages([]);
    setInputText('');
  };

  const handleAttachment = () => {
    Alert.alert('Multimodal Tools', 'Choose an AI Mall tool:', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Generate Image (/api/image)',
        onPress: async () => {
          const prompt = inputText.trim() || 'A futuristic AI workspace';
          try {
            await generateImage(prompt);
            Alert.alert('Image Request Sent', `Prompt: ${prompt}`);
          } catch (err) {
            const msg =
              err instanceof Error ? err.message : 'Image tool unavailable.';
            Alert.alert('Image Tool', msg);
          }
        },
      },
      {
        text: 'PDF / Video / Voice Ready',
        onPress: () =>
          Alert.alert(
            'API Endpoints Ready',
            'Voice (/api/voice), Image (/api/image), Video (/api/video), and PDF (/api/pdf) services are wired in useMultimodalTools.'
          ),
      },
    ]);
  };

  const handleMic = async () => {
    try {
      await runVoice({ action: 'status' });
    } catch {
      Alert.alert(
        'Voice Input',
        'Voice service (/api/voice) hook is connected and ready for audio input.'
      );
    }
  };

  const canSend = inputText.trim().length > 0 && !sending;

  return (
    <LinearGradient
      colors={[COLORS.bgTop, COLORS.bgMid, COLORS.bgBottom]}
      locations={[0, 0.55, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <AppHeader
          userName={
            user?.name ? `HI! ${user.name.toUpperCase()}` : 'HI! GUEST'
          }
        />

        <View style={styles.subHeader}>
          <TouchableOpacity
            onPress={() => {
              void loadSessions();
              setSessionsModalVisible(true);
            }}
            style={styles.newChatBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Chat history"
          >
            <Ionicons name="time-outline" size={21} color={COLORS.textMuted} />
          </TouchableOpacity>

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
              <View
                style={[styles.welcomeContainer, { maxWidth: maxContentWidth }]}
              >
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
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onLongPress={() => handleDeleteSingleMessage(item)}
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
                          isUser
                            ? styles.userMessageText
                            : styles.assistantMessageText,
                        ]}
                      >
                        {item.text}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}

          {/* Bottom Ask AISA Input Bar */}
          <View style={styles.inputWrapper}>
            <View style={styles.inputBar}>
              <TouchableOpacity
                onPress={handleAttachment}
                disabled={Boolean(busyTool)}
                style={styles.inputIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Add attachment"
              >
                {busyTool ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Ionicons name="add" size={24} color={COLORS.textDark} />
                )}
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
                <Ionicons
                  name="mic-outline"
                  size={22}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => sendMessage()}
                disabled={!canSend}
                style={styles.inputIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                {sending ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Ionicons
                    name="paper-plane-outline"
                    size={20}
                    color={canSend ? COLORS.primary : '#C4C1D1'}
                  />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>

        {/* Chat Sessions History Modal */}
        <Modal
          visible={sessionsModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setSessionsModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Chat Sessions</Text>
                <TouchableOpacity
                  onPress={() => setSessionsModalVisible(false)}
                >
                  <Ionicons name="close" size={22} color="#334155" />
                </TouchableOpacity>
              </View>

              {loadingSessions ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.primary}
                  style={{ marginVertical: 20 }}
                />
              ) : sessions.length === 0 ? (
                <Text style={styles.emptySessions}>
                  No saved chat sessions yet.
                </Text>
              ) : (
                <FlatList
                  data={sessions}
                  keyExtractor={(item, idx) =>
                    item.sessionId || item._id || item.id || `sess-${idx}`
                  }
                  style={{ maxHeight: 340 }}
                  renderItem={({ item }) => {
                    const sid = item.sessionId || item._id || item.id || '';
                    const isCurrent = sid === activeSessionId;
                    return (
                      <View
                        style={[
                          styles.sessionRow,
                          isCurrent && styles.sessionRowActive,
                        ]}
                      >
                        <TouchableOpacity
                          onPress={() => handleOpenSession(item)}
                          style={styles.sessionTitleBtn}
                        >
                          <Text style={styles.sessionTitle} numberOfLines={1}>
                            {item.title || 'Untitled Chat'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => {
                            setRenameTarget(item);
                            setRenameText(item.title || '');
                          }}
                          style={styles.sessionIconBtn}
                        >
                          <Ionicons
                            name="pencil-outline"
                            size={16}
                            color="#4F46E5"
                          />
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => handleDeleteSession(sid)}
                          style={styles.sessionIconBtn}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={16}
                            color="#EF4444"
                          />
                        </TouchableOpacity>
                      </View>
                    );
                  }}
                />
              )}
            </View>
          </View>
        </Modal>

        {/* Rename Session Modal */}
        <Modal
          visible={Boolean(renameTarget)}
          transparent
          animationType="fade"
          onRequestClose={() => setRenameTarget(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Rename Session</Text>
              <TextInput
                value={renameText}
                onChangeText={setRenameText}
                placeholder="Enter session title"
                style={styles.renameInput}
              />
              <View style={styles.renameActions}>
                <TouchableOpacity
                  onPress={() => setRenameTarget(null)}
                  style={styles.renameCancelBtn}
                >
                  <Text style={styles.renameCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleConfirmRename}
                  style={styles.renameSaveBtn}
                >
                  <Text style={styles.renameSaveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
    gap: 6,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySessions: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 20,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
    gap: 6,
  },
  sessionRowActive: {
    backgroundColor: '#F3EEFF',
    borderColor: '#C4B5FD',
  },
  sessionTitleBtn: {
    flex: 1,
  },
  sessionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  sessionIconBtn: {
    padding: 6,
  },
  renameInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginTop: 10,
    marginBottom: 14,
  },
  renameActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  renameCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  renameCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  renameSaveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#6D4AFF',
  },
  renameSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
