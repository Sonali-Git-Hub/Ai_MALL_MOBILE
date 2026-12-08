import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { AiMallLogo } from '../components/AiMallLogo';
import { AppTextInput as TextInput } from '../components/AppTextInput';
import { ensureDeviceFolderPermission } from '../components/DeviceFolderPermissionModal';
import { LegalPoliciesModal } from '../components/LegalPoliciesModal';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { AppThemeName, useTheme } from '../context/ThemeContext';
import { resolveAssetUrl, resolveUserAvatarUrl } from '../services/apiClient';
import { setStoredRememberedEmail } from '../services/secureStorage';
import { dismissKeyboardOnOutsideTap } from '../utils/keyboardDismiss';
import {
  changeMyPassword,
  deleteMyAccount,
  getUserProfile,
  updatePersonalizations,
  updateUserProfile,
  uploadUserAvatar,
} from '../services/userWorkspaceApi';

function getCurrentDeviceLabel(): string {
  const name = Constants.deviceName?.trim();
  if (name) return name;
  if (Platform.OS === 'android') return 'Android Device';
  if (Platform.OS === 'ios') return 'iOS Device';
  return 'Web Browser';
}

/**
 * Profile & Account Security screen styled in AI Mall's frosted-lavender & indigo theme.
 */
export default function ProfileScreen() {
  const { user, isAuthenticated, updateLocalUser, logout } = useAuth();
  const { themeName, colors, setThemeName } = useTheme();
  const [name, setName] = useState(user?.name || 'Guest');
  const [email, setEmail] = useState(user?.email || 'Not signed in');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(
    resolveUserAvatarUrl(user?.avatar) ?? undefined
  );
  const [displayNameInput, setDisplayNameInput] = useState(user?.name || '');
  const [saveHistory, setSaveHistory] = useState(
    user?.personalizations?.saveHistory !== false
  );

  const [savingName, setSavingName] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [showActiveSessions, setShowActiveSessions] = useState(false);
  const [legalModalVisible, setLegalModalVisible] = useState(false);
  const [aboutModalVisible, setAboutModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [changePwVisible, setChangePwVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setName(user?.name || 'Guest');
    setDisplayNameInput(user?.name || '');
    setEmail(user?.email || 'Not signed in');
    setAvatarUrl(resolveUserAvatarUrl(user?.avatar) ?? undefined);
  }, [user?.name, user?.email, user?.avatar]);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const profile = await getUserProfile();
        if (profile.name) {
          setName(profile.name);
          setDisplayNameInput(profile.name);
        }
        if (profile.email) setEmail(profile.email);
        const resolvedAvatar = resolveUserAvatarUrl(profile.avatar) ?? undefined;
        setAvatarUrl(resolvedAvatar);
        updateLocalUser({ avatar: resolvedAvatar });
        if (typeof profile.personalizations?.saveHistory === 'boolean') {
          setSaveHistory(profile.personalizations.saveHistory);
        }
        const savedTheme = profile.personalizations?.theme;
        if (savedTheme === 'Lavender' || savedTheme === 'Light' || savedTheme === 'Dark') {
          setThemeName(savedTheme);
        }
      } catch {
        // Keep local auth state if profile fetch fails
      }
    })();
  }, [isAuthenticated]);

  const handleRemoveAvatar = () => {
    if (!avatarUrl) {
      Alert.alert('No Photo', 'No profile photo is currently set.');
      return;
    }
    Alert.alert('Remove Photo', 'Remove your current profile photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setAvatarUrl(undefined);
          updateLocalUser({ avatar: undefined });
          if (isAuthenticated) {
            try {
              await updateUserProfile({ avatar: '' });
            } catch {
              // Non-blocking
            }
          }
        },
      },
    ]);
  };

  const processSelectedPhoto = async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setAvatarUrl(asset.uri);
    if (!isAuthenticated || !asset.base64) return;

    try {
      setUploadingAvatar(true);
      const dataUri = `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`;
      const uploadedUrl = await uploadUserAvatar(dataUri);
      if (uploadedUrl) {
        setAvatarUrl(uploadedUrl);
        updateLocalUser({ avatar: uploadedUrl });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to upload profile photo.';
      Alert.alert('Upload Error', msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleChangePhoto = () => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please sign in to update your profile photo.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/login') },
      ]);
      return;
    }

    Alert.alert('Profile Photo', 'Choose how you want to set your photo:', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Take Photo',
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission Required', 'Camera permission is needed to take a photo.');
            return;
          }
          const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
            base64: true,
          });
          await processSelectedPhoto(result);
        },
      },
      {
        text: 'Choose from Gallery',
        onPress: async () => {
          const folderAllowed = await ensureDeviceFolderPermission();
          if (!folderAllowed) return;
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission Required', 'Gallery permission is needed to choose a photo.');
            return;
          }
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
            base64: true,
          });
          await processSelectedPhoto(result);
        },
      },
    ]);
  };

  const handleSaveDisplayName = async () => {
    const trimmed = displayNameInput.trim();
    if (!trimmed) {
      Alert.alert('Invalid Name', 'Display name cannot be empty.');
      return;
    }
    setName(trimmed);
    updateLocalUser({ name: trimmed });

    if (!isAuthenticated) {
      Alert.alert('Saved Locally', 'Display name updated.');
      return;
    }

    try {
      setSavingName(true);
      await updateUserProfile({ name: trimmed });
      Alert.alert('Saved', 'Your display name has been updated.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not update display name.';
      Alert.alert('Save Error', msg);
    } finally {
      setSavingName(false);
    }
  };

  const handleSubmitChangePassword = async () => {
    if (!currentPassword.trim() || !newPassword.trim()) {
      Alert.alert('Missing Fields', 'Please fill in current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Invalid Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirm password do not match.');
      return;
    }
    try {
      setSavingPassword(true);
      const msg = await changeMyPassword({
        currentPassword,
        newPassword,
      });
      setChangePwVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to change password.';
      Alert.alert('Password Error', msg);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleActiveSessionsPress = () => {
    setShowActiveSessions((prev) => !prev);
  };

  const handleToggleHistory = async (nextValue: boolean) => {
    setSaveHistory(nextValue);
    updateLocalUser({
      personalizations: {
        ...(user?.personalizations || {}),
        saveHistory: nextValue,
      },
    });
    if (isAuthenticated) {
      try {
        await updatePersonalizations({ saveHistory: nextValue });
      } catch {
        // Non-blocking personalization sync
      }
    }
  };

  const handleThemeSelect = () => {
    const applyTheme = async (next: AppThemeName) => {
      setThemeName(next);
      updateLocalUser({
        personalizations: { ...(user?.personalizations || {}), theme: next },
      });
      if (isAuthenticated) {
        try {
          await updatePersonalizations({ theme: next });
        } catch {
          // Non-blocking theme sync
        }
      }
    };

    Alert.alert('App Theme', `Current theme: ${themeName}. Choose appearance:`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Lavender (Default)', onPress: () => void applyTheme('Lavender') },
      { text: 'Light', onPress: () => void applyTheme('Light') },
      { text: 'Dark', onPress: () => void applyTheme('Dark') },
    ]);
  };

  const handlePrivacySecurity = () => {
    setLegalModalVisible(true);
  };

  const handleAbout = () => {
    setAboutModalVisible(true);
  };

  const handleLogOut = () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    Alert.alert('Log Out', 'Sign out from this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => {
          logout();
          router.replace('/login');
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please sign in first to manage your account.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/login') },
      ]);
      return;
    }

    setDeleteConfirmEmail('');
    setDeleteModalVisible(true);
  };

  const isDeleteConfirmed =
    deleteConfirmEmail.trim().toLowerCase() === 'delete';

  const handleConfirmDeleteAccount = async () => {
    if (!isDeleteConfirmed || deletingAccount) return;
    try {
      setDeletingAccount(true);
      await deleteMyAccount();
      await setStoredRememberedEmail(null);
      setDeleteModalVisible(false);
      logout();
      router.replace('/login');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to delete account.';
      Alert.alert('Delete Error', msg);
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <LinearGradient
      colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
      locations={[0, 0.55, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Top Header */}
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={[styles.backBtn, { backgroundColor: colors.backBtnBg }]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color={colors.textDark} />
            </TouchableOpacity>
            <Text style={[styles.screenTitle, { color: colors.textDark }]}>Profile</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Hero Profile Card */}
          <LinearGradient
            colors={colors.modalGradient}
            locations={[0, 0.5, 1]}
            style={[styles.heroCard, { borderColor: colors.suggestionBorder }]}
          >
            <TouchableOpacity
              onPress={handleChangePhoto}
              activeOpacity={0.86}
              style={styles.avatarWrap}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
            >
              {avatarUrl ? (
                <Image
                  source={{ uri: resolveAssetUrl(avatarUrl) || avatarUrl }}
                  style={styles.avatarImage}
                  onError={() => setAvatarUrl(undefined)}
                />
              ) : (
                <LinearGradient
                  colors={[colors.primary, '#7C3AED']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.avatarFallback}
                >
                  <Text style={styles.avatarInitial}>
                    {name.charAt(0).toUpperCase()}
                  </Text>
                </LinearGradient>
              )}

              {uploadingAvatar ? (
                <View style={styles.avatarLoadingOverlay}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                </View>
              ) : null}

              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={14} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            <View style={styles.nameRow}>
              <Text style={[styles.heroName, { color: colors.textDark }]}>{name}</Text>
              {isAuthenticated ? (
                <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              ) : null}
            </View>

            <View
              style={[
                styles.emailPill,
                {
                  backgroundColor: colors.surfaceBg,
                  borderColor: colors.borderLight,
                },
              ]}
            >
              <Ionicons name="mail-outline" size={13} color={colors.primaryText} />
              <Text
                style={[styles.emailPillText, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {email}
              </Text>
            </View>

            <View style={styles.heroActionsRow}>
              <TouchableOpacity
                onPress={handleRemoveAvatar}
                activeOpacity={0.82}
                style={[
                  styles.removeBtn,
                  colors.isDark && {
                    backgroundColor: 'rgba(239, 68, 68, 0.14)',
                    borderColor: 'rgba(239, 68, 68, 0.35)',
                  },
                ]}
              >
                <Ionicons name="trash-outline" size={15} color="#DC2626" />
                <Text style={styles.removeBtnText}>REMOVE</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* Display Name Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
            ]}
          >
            <View style={styles.displayNameHeader}>
              <View style={[styles.sectionIconBox, { backgroundColor: colors.pillBg }]}>
                <Ionicons name="person-add-outline" size={18} color={colors.primaryText} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.displayNameTitle, { color: colors.textDark }]}>
                  DISPLAY NAME
                </Text>
                <Text style={[styles.displayNameSub, { color: colors.textMuted }]}>
                  Update how you appear in chats.
                </Text>
              </View>
            </View>

            <View style={styles.displayNameRow}>
              <View
                style={[
                  styles.displayNameInputWrap,
                  {
                    backgroundColor: colors.surfaceBg,
                    borderColor: colors.borderLight,
                  },
                ]}
              >
                <Ionicons name="person-outline" size={16} color={colors.primaryText} />
                <TextInput
                  value={displayNameInput}
                  onChangeText={setDisplayNameInput}
                  placeholder="Your display name"
                  placeholderTextColor={colors.textSubtle}
                  style={[styles.displayNameInput, { color: colors.textDark }]}
                />
              </View>

              <TouchableOpacity
                onPress={handleSaveDisplayName}
                disabled={savingName}
                activeOpacity={0.86}
                style={styles.saveBtnWrap}
              >
                <LinearGradient
                  colors={[colors.primary, '#7C3AED']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.saveBtn}
                >
                  {savingName ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                      <Text style={styles.saveBtnText}>Save</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          {/* Account Security Section */}
          <View style={styles.sectionHeaderBlock}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="shield-outline" size={18} color={colors.primaryText} />
              <Text style={[styles.sectionHeading, { color: colors.textDark }]}>
                Account Security
              </Text>
            </View>
            <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
              Manage your password and active sessions.
            </Text>
          </View>

          <View style={styles.securityStack}>
            <TouchableOpacity
              onPress={() => {
                if (!isAuthenticated) {
                  Alert.alert('Login Required', 'Please sign in to change your password.');
                  return;
                }
                setChangePwVisible(true);
              }}
              activeOpacity={0.8}
              style={[
                styles.securityCard,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
              ]}
            >
              <View style={styles.securityLeft}>
                <View style={[styles.securityIconBox, { backgroundColor: colors.pillBg }]}>
                  <Ionicons name="lock-closed-outline" size={18} color="#7C3AED" />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.securityTitle, { color: colors.textDark }]}>
                    Change Password
                  </Text>
                  <Text style={[styles.securityDesc, { color: colors.textMuted }]}>
                    Update your account login password
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: '/reset-password',
                  params: { from: 'profile' },
                })
              }
              activeOpacity={0.8}
              style={[
                styles.securityCard,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
              ]}
            >
              <View style={styles.securityLeft}>
                <View style={[styles.securityIconBox, { backgroundColor: colors.pillBg }]}>
                  <Ionicons name="key-outline" size={18} color={colors.primaryText} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.securityTitle, { color: colors.textDark }]}>
                    Reset Password
                  </Text>
                  <Text style={[styles.securityDesc, { color: colors.textMuted }]}>
                    Send 6-digit recovery OTP to email
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleActiveSessionsPress}
              activeOpacity={0.8}
              style={[
                styles.securityCard,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
              ]}
            >
              <View style={styles.securityLeft}>
                <View style={[styles.securityIconBox, { backgroundColor: colors.pillBg }]}>
                  <Ionicons name="pulse-outline" size={18} color="#059669" />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.securityTitle, { color: colors.textDark }]}>
                    Active Sessions
                  </Text>
                  <Text style={[styles.securityDesc, { color: colors.textMuted }]}>
                    Manage connected devices &amp; access
                  </Text>
                </View>
              </View>
              <View style={styles.activePillRow}>
                <View style={styles.activePill}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activePillText}>ACTIVE</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={colors.textSubtle}
                />
              </View>
            </TouchableOpacity>
          </View>

          {/* Preferences Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
            ]}
          >
            <View style={styles.historyRow}>
              <View style={styles.flex}>
                <Text style={[styles.securityTitle, { color: colors.textDark }]}>
                  Chat Conversation History
                </Text>
                <Text style={[styles.securityDesc, { color: colors.textMuted }]}>
                  Save conversations to your history.
                </Text>
              </View>
              <Switch
                value={saveHistory}
                onValueChange={handleToggleHistory}
                trackColor={{ false: '#CBD5E1', true: '#A78BFA' }}
                thumbColor={saveHistory ? colors.primary : '#F8FAFC'}
              />
            </View>

            <View style={[styles.prefDivider, { backgroundColor: colors.borderLight }]} />

            <TouchableOpacity
              onPress={handleThemeSelect}
              style={styles.prefRow}
              activeOpacity={0.75}
            >
              <View style={styles.prefLeft}>
                <Ionicons name="color-palette-outline" size={17} color={colors.primaryText} />
                <Text style={[styles.prefLabel, { color: colors.textDark }]}>Theme</Text>
              </View>
              <View style={styles.prefRight}>
                <Text style={[styles.prefValue, { color: colors.primaryText }]}>
                  {themeName}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handlePrivacySecurity}
              style={styles.prefRow}
              activeOpacity={0.75}
            >
              <View style={styles.prefLeft}>
                <Ionicons name="shield-checkmark-outline" size={17} color={colors.primaryText} />
                <Text style={[styles.prefLabel, { color: colors.textDark }]}>
                  Privacy &amp; Security
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleAbout}
              style={styles.prefRow}
              activeOpacity={0.75}
            >
              <View style={styles.prefLeft}>
                <Ionicons name="information-circle-outline" size={17} color={colors.primaryText} />
                <Text style={[styles.prefLabel, { color: colors.textDark }]}>
                  About AI MALL™
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
            </TouchableOpacity>
          </View>

          {/* Bottom Log Out & Delete Account Row */}
          <View style={styles.bottomActionsRow}>
            <TouchableOpacity
              onPress={handleLogOut}
              activeOpacity={0.82}
              style={[
                styles.bottomDangerBtn,
                colors.isDark && {
                  backgroundColor: 'rgba(239, 68, 68, 0.14)',
                  borderColor: 'rgba(239, 68, 68, 0.35)',
                },
              ]}
            >
              <Ionicons name="log-out-outline" size={16} color="#DC2626" />
              <Text style={styles.bottomDangerText}>
                {isAuthenticated ? 'Log Out' : 'Sign In'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleDeleteAccount}
              activeOpacity={0.82}
              style={[
                styles.bottomDangerBtn,
                colors.isDark && {
                  backgroundColor: 'rgba(239, 68, 68, 0.14)',
                  borderColor: 'rgba(239, 68, 68, 0.35)',
                },
              ]}
            >
              <Ionicons name="trash-outline" size={16} color="#DC2626" />
              <Text style={styles.bottomDangerText}>Delete Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* About AI MALL™ Modal */}
        <Modal
          visible={aboutModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setAboutModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setAboutModalVisible(false)}
            />
            <LinearGradient
              colors={colors.modalGradient}
              locations={[0, 0.5, 1]}
              style={[styles.modalCard, { borderColor: colors.suggestionBorder }]}
            >
              <View style={styles.sessionsModalHeader}>
                <View style={styles.aboutHeaderLeft}>
                  <AiMallLogo size={34} />
                  <View>
                    <Text style={[styles.modalTitleNoMargin, { color: colors.textDark }]}>
                      About AI MALL™
                    </Text>
                    <Text style={[styles.aboutVersionText, { color: colors.primaryText }]}>
                      Version {Constants.expoConfig?.version || '1.0.0'} • UWO™ Ecosystem
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setAboutModalVisible(false)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.legalScroll}
                contentContainerStyle={styles.legalScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <Text style={[styles.legalSectionTitle, { color: colors.primaryText }]}>
                  Unified AI Workspace
                </Text>
                <Text style={[styles.legalBodyText, { color: colors.textMuted }]}>
                  AI MALL™ is powered by Unified Web Options &amp; Services (UWO™) — bringing conversational AI and a curated marketplace of specialized neural agents together in one place.
                </Text>

                <Text style={[styles.legalSectionTitle, { color: colors.primaryText }]}>
                  Key Capabilities
                </Text>
                <Text style={[styles.legalBodyText, { color: colors.textMuted }]}>
                  • AISA™ Assistant: Fast, intelligent chat with voice input, multimodal tools, and persistent chat history.
                  {'\n'}• Specialized Agent Marketplace: Discover and deploy dedicated AI agents across Business OS, Sales &amp; Marketing, HR &amp; Finance, Design, Legal, and Medical &amp; Health.
                  {'\n'}• UWO Ecosystem Routing: Seamless access across AI Mall™, AI Ads, UWO Connect, AIEducation™, and AI Legal™.
                  {'\n'}• Security &amp; Personalization: Encrypted token storage, active device visibility, and customizable Lavender, Light, and Dark themes.
                </Text>

                <Text style={[styles.legalSectionTitle, { color: colors.primaryText }]}>
                  Official Platforms
                </Text>
                <Text style={[styles.legalBodyText, { color: colors.textMuted }]}>
                  AI Mall Website:{' '}
                  <Text
                    onPress={() => void Linking.openURL('https://aimall24.com')}
                    style={{
                      color: colors.primaryText,
                      fontWeight: '700',
                      textDecorationLine: 'underline',
                    }}
                  >
                    https://aimall24.com
                  </Text>
                  {'\n'}UWO Website:{' '}
                  <Text
                    onPress={() => void Linking.openURL('https://uwo24.com')}
                    style={{
                      color: colors.primaryText,
                      fontWeight: '700',
                      textDecorationLine: 'underline',
                    }}
                  >
                    https://uwo24.com
                  </Text>
                  {'\n'}© {new Date().getFullYear()} UWO™ Ecosystem. All rights reserved.
                </Text>
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  onPress={() => setAboutModalVisible(false)}
                  style={[
                    styles.modalCancelBtn,
                    {
                      backgroundColor: colors.surfaceBg,
                      borderColor: colors.borderLight,
                    },
                  ]}
                >
                  <Text style={[styles.modalCancelText, { color: colors.textMuted }]}>
                    Close
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setAboutModalVisible(false);
                    void Linking.openURL('https://aimall24.com');
                  }}
                  activeOpacity={0.86}
                  style={styles.modalSaveWrap}
                >
                  <LinearGradient
                    colors={[colors.primary, '#7C3AED']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modalSaveBtn}
                  >
                    <Text style={styles.modalSaveText}>Visit Website</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>
        </Modal>

        {/* Privacy Policy, Terms of Service & Cookies Full-Page Modal */}
        <LegalPoliciesModal
          visible={legalModalVisible}
          initialTab="privacy"
          onClose={() => setLegalModalVisible(false)}
        />

        {/* Active Sessions Modal */}
        <Modal
          visible={showActiveSessions}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setShowActiveSessions(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setShowActiveSessions(false)}
            />
            <LinearGradient
              colors={colors.modalGradient}
              locations={[0, 0.5, 1]}
              style={[styles.modalCard, { borderColor: colors.suggestionBorder }]}
            >
              <View style={styles.sessionsModalHeader}>
                <Text style={[styles.modalTitleNoMargin, { color: colors.textDark }]}>
                  Active Login Devices ({isAuthenticated ? 1 : 0})
                </Text>
                <TouchableOpacity
                  onPress={() => setShowActiveSessions(false)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              {!isAuthenticated ? (
                <Text style={[styles.sessionsExpandedEmpty, { color: colors.textMuted }]}>
                  No active device sessions (Guest mode).
                </Text>
              ) : (
                <View
                  style={[
                    styles.deviceRowCard,
                    {
                      backgroundColor: colors.surfaceBg,
                      borderColor: colors.borderLight,
                    },
                  ]}
                >
                  <View style={[styles.deviceIconCircle, { backgroundColor: colors.pillBg }]}>
                    <Ionicons
                      name={
                        Platform.OS === 'web'
                          ? 'laptop-outline'
                          : 'phone-portrait-outline'
                      }
                      size={18}
                      color={colors.primaryText}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.deviceName, { color: colors.textDark }]}>
                      {getCurrentDeviceLabel()}
                    </Text>
                    <Text style={styles.deviceMeta}>
                      {Platform.OS === 'android'
                        ? 'Android'
                        : Platform.OS === 'ios'
                          ? 'iOS'
                          : 'Web'}{' '}
                      • This Device • Active Now
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      setShowActiveSessions(false);
                      handleLogOut();
                    }}
                    style={styles.deviceLogoutBtn}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="log-out-outline" size={13} color="#DC2626" />
                    <Text style={styles.deviceLogoutText}>Log Out</Text>
                  </TouchableOpacity>
                </View>
              )}
            </LinearGradient>
          </View>
        </Modal>

        {/* Change Password Modal */}
        <Modal
          visible={changePwVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setChangePwVisible(false)}
        >
          <View
            style={styles.modalOverlay}
            onTouchEnd={dismissKeyboardOnOutsideTap}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setChangePwVisible(false)}
            />
            <LinearGradient
              colors={colors.modalGradient}
              locations={[0, 0.5, 1]}
              style={[styles.modalCard, { borderColor: colors.suggestionBorder }]}
            >
              <Text style={[styles.modalTitle, { color: colors.textDark }]}>
                Change Password
              </Text>

              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                Current Password
              </Text>
              <View
                style={[
                  styles.modalInputRow,
                  {
                    backgroundColor: colors.surfaceBg,
                    borderColor: colors.borderLight,
                  },
                ]}
              >
                <TextInput
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry={!showCurrentPw}
                  placeholder="Enter current password"
                  placeholderTextColor={colors.textSubtle}
                  style={[styles.modalInputField, { color: colors.textDark }]}
                />
                <TouchableOpacity
                  onPress={() => setShowCurrentPw((v) => !v)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle current password visibility"
                >
                  <Ionicons
                    name={showCurrentPw ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                New Password
              </Text>
              <View
                style={[
                  styles.modalInputRow,
                  {
                    backgroundColor: colors.surfaceBg,
                    borderColor: colors.borderLight,
                  },
                ]}
              >
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNewPw}
                  placeholder="At least 6 characters"
                  placeholderTextColor={colors.textSubtle}
                  style={[styles.modalInputField, { color: colors.textDark }]}
                />
                <TouchableOpacity
                  onPress={() => setShowNewPw((v) => !v)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle new password visibility"
                >
                  <Ionicons
                    name={showNewPw ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                Confirm Password
              </Text>
              <View
                style={[
                  styles.modalInputRow,
                  {
                    backgroundColor: colors.surfaceBg,
                    borderColor: colors.borderLight,
                  },
                ]}
              >
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPw}
                  placeholder="Confirm new password"
                  placeholderTextColor={colors.textSubtle}
                  style={[styles.modalInputField, { color: colors.textDark }]}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPw((v) => !v)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle confirm password visibility"
                >
                  <Ionicons
                    name={showConfirmPw ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  onPress={() => setChangePwVisible(false)}
                  style={[
                    styles.modalCancelBtn,
                    {
                      backgroundColor: colors.surfaceBg,
                      borderColor: colors.borderLight,
                    },
                  ]}
                >
                  <Text style={[styles.modalCancelText, { color: colors.textMuted }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSubmitChangePassword}
                  disabled={savingPassword}
                  style={styles.modalSaveWrap}
                >
                  <LinearGradient
                    colors={[colors.primary, '#7C3AED']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modalSaveBtn}
                  >
                    {savingPassword ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.modalSaveText}>Update</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>
        </Modal>

        {/* Delete Account Confirmation Modal */}
        <Modal
          visible={deleteModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => {
            if (!deletingAccount) setDeleteModalVisible(false);
          }}
        >
          <View
            style={styles.modalOverlay}
            onTouchEnd={dismissKeyboardOnOutsideTap}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => {
                if (!deletingAccount) setDeleteModalVisible(false);
              }}
            />
            <LinearGradient
              colors={colors.modalGradient}
              locations={[0, 0.5, 1]}
              style={[styles.modalCard, { borderColor: colors.suggestionBorder }]}
            >
              <View style={styles.deleteHeaderCenter}>
                <View style={styles.deleteIconBadge}>
                  <Ionicons name="warning-outline" size={24} color="#DC2626" />
                </View>
                <Text style={[styles.modalTitleNoMargin, { color: colors.textDark }]}>
                  Delete Account
                </Text>
                <Text style={[styles.deleteDescText, { color: colors.textMuted }]}>
                  Are you sure you want to permanently delete your account and all saved chat history? This cannot be undone.
                </Text>
              </View>

              <Text style={[styles.deleteConfirmLabel, { color: colors.textMuted }]}>
                Type{' '}
                <Text style={{ color: colors.textDark, fontWeight: '800' }}>
                  Delete
                </Text>{' '}
                to confirm:
              </Text>
              <View
                style={[
                  styles.modalInputRow,
                  {
                    backgroundColor: colors.surfaceBg,
                    borderColor:
                      deleteConfirmEmail.length > 0 && !isDeleteConfirmed
                        ? '#FCA5A5'
                        : colors.borderLight,
                  },
                ]}
              >
                <TextInput
                  value={deleteConfirmEmail}
                  onChangeText={setDeleteConfirmEmail}
                  placeholder="Delete"
                  placeholderTextColor={colors.textSubtle}
                  autoCapitalize="words"
                  autoCorrect={false}
                  editable={!deletingAccount}
                  style={[styles.modalInputField, { color: colors.textDark }]}
                />
              </View>

              {deleteConfirmEmail.length > 0 && !isDeleteConfirmed ? (
                <Text style={styles.deleteHintText}>
                  Please type Delete to continue.
                </Text>
              ) : null}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  onPress={() => setDeleteModalVisible(false)}
                  disabled={deletingAccount}
                  style={[
                    styles.modalCancelBtn,
                    {
                      backgroundColor: colors.surfaceBg,
                      borderColor: colors.borderLight,
                    },
                  ]}
                >
                  <Text style={[styles.modalCancelText, { color: colors.textMuted }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleConfirmDeleteAccount}
                  disabled={!isDeleteConfirmed || deletingAccount}
                  activeOpacity={0.86}
                  style={[
                    styles.modalSaveWrap,
                    (!isDeleteConfirmed || deletingAccount) && styles.modalSaveWrapDisabled,
                  ]}
                >
                  <LinearGradient
                    colors={['#EF4444', '#DC2626']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modalSaveBtn}
                  >
                    {deletingAccount ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.modalSaveText}>Delete Forever</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  headerSpacer: {
    width: 38,
  },
  heroCard: {
    borderRadius: 26,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.suggestionBorder,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 5,
  },
  avatarWrap: {
    width: 88,
    height: 88,
    position: 'relative',
    marginBottom: 12,
  },
  avatarImage: {
    width: 88,
    height: 88,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  avatarFallback: {
    width: 88,
    height: 88,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  avatarLoadingOverlay: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#7C3AED',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 16,
  },
  emailPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  heroActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  removeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  removeBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#DC2626',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  displayNameHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  sectionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  displayNameTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textDark,
    letterSpacing: 0.5,
  },
  displayNameSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  displayNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  displayNameInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8F7FF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 11 : 8,
  },
  displayNameInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  saveBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  saveBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sectionHeaderBlock: {
    paddingHorizontal: 4,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  sectionSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  securityStack: {
    gap: 10,
  },
  securityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  securityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  securityIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  securityDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  activePillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sessionsExpandedCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.suggestionBorder,
    gap: 10,
  },
  sessionsExpandedHeader: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: COLORS.primaryText,
  },
  sessionsExpandedEmpty: {
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  deviceRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8F7FF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  deviceIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  deviceMeta: {
    fontSize: 11.5,
    color: '#059669',
    fontWeight: '600',
    marginTop: 2,
  },
  deviceLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  deviceLogoutText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  activePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.5,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  prefDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 12,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  prefLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prefRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prefLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  prefValue: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.primaryText,
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  bottomDangerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 16,
    paddingVertical: 13,
  },
  bottomDangerText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 17, 26, 0.52)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1.2,
    borderColor: COLORS.suggestionBorder,
  },
  sessionsModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitleNoMargin: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 14,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  modalInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  modalInputField: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textDark,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  modalSaveWrap: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  modalSaveBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  legalScroll: {
    maxHeight: 320,
    marginBottom: 14,
  },
  legalScrollContent: {
    gap: 6,
    paddingRight: 4,
  },
  legalSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 6,
  },
  legalBodyText: {
    fontSize: 12.5,
    lineHeight: 18.5,
  },
  aboutHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  aboutVersionText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 1,
  },
  deleteHeaderCenter: {
    alignItems: 'center',
    marginBottom: 14,
  },
  deleteIconBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  deleteDescText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
  },
  deleteConfirmLabel: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 8,
  },
  deleteHintText: {
    fontSize: 11.5,
    color: '#DC2626',
    marginTop: -6,
    marginBottom: 10,
  },
  modalSaveWrapDisabled: {
    opacity: 0.45,
  },
});
