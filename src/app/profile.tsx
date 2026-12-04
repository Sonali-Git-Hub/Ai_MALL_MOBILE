import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import {
  getUserProfile,
  resetPersonalizations,
  updatePersonalizations,
  updateUserProfile,
} from '../services/userWorkspaceApi';

interface DeviceSession {
  id: string;
  device: string;
  location: string;
}

const INITIAL_SESSIONS: DeviceSession[] = [
  { id: '1', device: 'Desktop', location: 'Unknown Location' },
  { id: '2', device: 'Desktop', location: 'Unknown Location' },
];

/**
 * User Profile & Settings screen featuring profile card, edit profile modal,
 * chat history toggle, and active device session management.
 */
export default function ProfileScreen() {
  const { user, isAuthenticated, updateLocalUser } = useAuth();
  const [name, setName] = useState(user?.name || 'Guest');
  const [email, setEmail] = useState(user?.email || 'Not signed in');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user?.avatar);
  const [saveHistory, setSaveHistory] = useState(true);
  const [sessions, setSessions] = useState<DeviceSession[]>(INITIAL_SESSIONS);

  const [editVisible, setEditVisible] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftEmail, setDraftEmail] = useState(email);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const profile = await getUserProfile();
        if (profile.name) setName(profile.name);
        if (profile.email) setEmail(profile.email);
        if (profile.avatar) setAvatarUrl(profile.avatar);
        if (typeof profile.personalizations?.saveHistory === 'boolean') {
          setSaveHistory(profile.personalizations.saveHistory);
        }
      } catch {
        // Keep local auth state if profile fetch fails
      }
    })();
  }, [isAuthenticated]);

  const openEditModal = () => {
    setDraftName(name);
    setDraftEmail(email);
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!draftName.trim() || !draftEmail.trim()) {
      Alert.alert('Invalid Input', 'Name and email cannot be empty.');
      return;
    }
    const nextName = draftName.trim();
    const nextEmail = draftEmail.trim();
    setName(nextName);
    setEmail(nextEmail);
    updateLocalUser({ name: nextName, email: nextEmail });
    setEditVisible(false);

    if (isAuthenticated) {
      try {
        await updateUserProfile({ name: nextName, email: nextEmail });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not sync profile update.';
        Alert.alert('Sync Notice', msg);
      }
    }
  };

  const handleToggleHistory = async (nextValue: boolean) => {
    setSaveHistory(nextValue);
    if (isAuthenticated) {
      try {
        await updatePersonalizations({ saveHistory: nextValue });
      } catch {
        // Non-blocking personalization sync
      }
    }
  };

  const handleResetPersonalizations = async () => {
    setSaveHistory(true);
    if (isAuthenticated) {
      try {
        await resetPersonalizations();
        Alert.alert('Reset', 'Personalization settings reset to defaults.');
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to reset settings.';
        Alert.alert('Reset Notice', msg);
      }
    } else {
      Alert.alert('Reset', 'Personalization settings reset to defaults.');
    }
  };

  const handleLogoutSession = (id: string) => {
    setSessions((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <LinearGradient
      colors={['#E3D5FF', '#CFCBFF', '#BCC4FF']}
      locations={[0, 0.5, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Back Button */}
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color="#111827" />
            </TouchableOpacity>
          </View>

          {/* Profile Summary Card */}
          <View style={styles.card}>
            <View style={styles.profileRow}>
              <View style={styles.avatarColumn}>
                {avatarUrl ? (
                  <Image
                    source={{ uri: avatarUrl }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder} />
                )}
                <View style={styles.onlineBadgeOuter}>
                  <View style={styles.onlineBadgeInner} />
                </View>
              </View>

              <View style={styles.profileDetails}>
                <Text style={styles.profileName}>{name}</Text>
                <Text style={styles.profileEmail} numberOfLines={1}>
                  {email}
                </Text>

                <TouchableOpacity
                  onPress={openEditModal}
                  style={styles.editBtn}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                >
                  <Ionicons name="pencil-outline" size={14} color="#334155" />
                  <Text style={styles.editBtnText}>EDIT PROFILE</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Settings Card */}
          <View style={styles.card}>
            <View style={styles.settingsHeader}>
              <View style={styles.settingsIconBox}>
                <Ionicons name="settings-outline" size={18} color="#7C3AED" />
              </View>
              <Text style={styles.settingsTitle}>SETTINGS</Text>
            </View>

            {/* Chat Conversation History Toggle */}
            <View style={styles.historyRow}>
              <View style={styles.historyTextCol}>
                <Text style={styles.historyTitle}>
                  Chat Conversation History
                </Text>
                <Text style={styles.historyDesc}>
                  Save conversations to improve AI experience.
                </Text>
              </View>

              <Switch
                value={saveHistory}
                onValueChange={handleToggleHistory}
                trackColor={{ false: '#CBD5E1', true: '#A78BFA' }}
                thumbColor={saveHistory ? '#0D9488' : '#F8FAFC'}
              />
            </View>

            <TouchableOpacity
              onPress={handleResetPersonalizations}
              style={styles.resetPersonalizationBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="refresh-outline" size={14} color="#6D28D9" />
              <Text style={styles.resetPersonalizationText}>
                Reset Personalization Settings
              </Text>
            </TouchableOpacity>

            {/* Active Device Sessions */}
            <View style={styles.sessionsHeader}>
              <Ionicons name="laptop-outline" size={16} color="#94A3B8" />
              <Text style={styles.sessionsTitle}>ACTIVE DEVICE SESSIONS</Text>
            </View>

            <View style={styles.sessionsList}>
              {sessions.length === 0 ? (
                <Text style={styles.emptySessions}>
                  No other active device sessions.
                </Text>
              ) : (
                sessions.map((session) => (
                  <View key={session.id} style={styles.sessionCard}>
                    <View>
                      <Text style={styles.sessionDevice}>{session.device}</Text>
                      <Text style={styles.sessionLocation}>
                        {session.location}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => handleLogoutSession(session.id)}
                      style={styles.sessionLogoutBtn}
                      activeOpacity={0.82}
                      accessibilityRole="button"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={13}
                        color="#EF4444"
                      />
                      <Text style={styles.sessionLogoutText}>LOG OUT</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </View>
        </ScrollView>

        {/* Edit Profile Modal */}
        <Modal
          visible={editVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setEditVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Edit Profile</Text>

              <Text style={styles.modalLabel}>Name</Text>
              <TextInput
                value={draftName}
                onChangeText={setDraftName}
                style={styles.modalInput}
                placeholder="Your name"
              />

              <Text style={styles.modalLabel}>Email</Text>
              <TextInput
                value={draftEmail}
                onChangeText={setDraftEmail}
                style={styles.modalInput}
                placeholder="Your email"
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  onPress={() => setEditVisible(false)}
                  style={styles.modalCancelBtn}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSaveProfile}
                  style={styles.modalSaveBtn}
                >
                  <Text style={styles.modalSaveText}>Save</Text>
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
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 18,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 26,
    padding: 20,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarColumn: {
    width: 72,
    height: 82,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  avatarPlaceholder: {
    ...StyleSheet.absoluteFill,
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  resetPersonalizationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#F3EEFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 16,
  },
  resetPersonalizationText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6D28D9',
  },
  onlineBadgeOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  onlineBadgeInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  profileEmail: {
    fontSize: 13.5,
    color: '#334155',
    marginTop: 2,
    marginBottom: 12,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignSelf: 'stretch',
  },
  editBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: 0.5,
  },
  settingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  settingsIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#EFEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 2.4,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 22,
  },
  historyTextCol: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  historyDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  sessionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sessionsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.6,
  },
  sessionsList: {
    gap: 10,
  },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  sessionDevice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  sessionLocation: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  sessionLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  sessionLogoutText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#EF4444',
  },
  emptySessions: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  modalSaveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#6D4AFF',
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
