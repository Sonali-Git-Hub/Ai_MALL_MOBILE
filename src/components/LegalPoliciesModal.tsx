import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export type LegalTab = 'privacy' | 'terms' | 'cookies';

interface LegalPoliciesModalProps {
  visible: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

/**
 * Full-page Privacy Policy, Terms of Service, and Cookie Policy viewer
 * shared by Profile & Signup screens.
 */
export function LegalPoliciesModal({
  visible,
  initialTab = 'privacy',
  onClose,
}: LegalPoliciesModalProps) {
  const { colors } = useTheme();
  const [legalTab, setLegalTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (visible) {
      setLegalTab(initialTab);
    }
  }, [visible, initialTab]);

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <LinearGradient
        colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
        locations={[0, 0.55, 1]}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <View style={styles.pageWrapper}>
            <View style={styles.topBar}>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.backBtn, { backgroundColor: colors.backBtnBg }]}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Close Privacy and Terms"
              >
                <Ionicons name="arrow-back" size={20} color={colors.textDark} />
              </TouchableOpacity>
              <Text style={[styles.screenTitle, { color: colors.textDark }]}>
                Privacy &amp; Terms
              </Text>
              <View style={styles.headerSpacer} />
            </View>

            <View
              style={[
                styles.tabBar,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => setLegalTab('privacy')}
                style={[
                  styles.tabBtn,
                  legalTab === 'privacy' && { backgroundColor: colors.primary },
                ]}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: legalTab === 'privacy' ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  Privacy Policy
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLegalTab('terms')}
                style={[
                  styles.tabBtn,
                  legalTab === 'terms' && { backgroundColor: colors.primary },
                ]}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: legalTab === 'terms' ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  Terms of Service
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLegalTab('cookies')}
                style={[
                  styles.tabBtn,
                  legalTab === 'cookies' && { backgroundColor: colors.primary },
                ]}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: legalTab === 'cookies' ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  Cookies
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.pageScroll}
              contentContainerStyle={styles.pageScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {legalTab === 'privacy' ? (
                <>
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      1. Data Collection &amp; Privacy
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      AI Mall™ collects only the data needed to run your account and AI workspace:
                      {'\n'}• Identity Data: Name, email address, profile photo, and auth credentials.
                      {'\n'}• Usage Data: Chat prompts and marketplace agent interactions when history is enabled.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      2. How We Use Data
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      We use this information for account authentication, service personalization, security audits, and improving AI response quality across the UWO™ ecosystem.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      3. Security &amp; Device Storage
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      Your authentication tokens are encrypted in device secure storage. Personal data is stored in protected environments following modern data protection standards.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      4. Your Privacy Controls
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      You can turn off Chat Conversation History anytime in Preferences, or permanently delete your account and saved history from Profile.
                    </Text>
                  </View>
                </>
              ) : legalTab === 'terms' ? (
                <>
                  <Text style={[styles.metaLine, { color: colors.textMuted }]}>
                    Effective Date: October 2026 • Version: 2.4
                  </Text>

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      1. Terms of Use
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      By accessing or using the digital platforms, website, or APIs provided by UWO™ - Unified Web Options &amp; Services Pvt. Ltd. (including AI Mall™), you agree to be bound by these Terms &amp; Conditions and all applicable laws and regulations.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      2. Intellectual Property Rights
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      All content, trademarks, patents, proprietary algorithms, and brand assets associated with UWO™, AISA™, AI Legal™, UWO Connect™, AI ADS™, and EFV™ are the sole property of Unified Web Options &amp; Services Pvt. Ltd. No material may be reproduced or distributed without express written permission. Marketplace agents remain subject to their respective vendor licensing terms.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      3. Partner &amp; Referral Program
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      Participation in the UWO™ Earn &amp; Refer program is subject to compliance with ethical marketing practices. Fraudulent clicks, spamming, self-referrals, or misrepresentation will result in immediate termination of partner access and forfeiture of accrued balances.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      4. Professional Disclaimer
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      Our platforms leverage generative AI and machine learning workflows. Outputs, draft documents, statutory summaries, and analytics are designed to assist human professionals and should be independently verified prior to mission-critical or formal deployment.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      5. Agent Usage &amp; Compliance
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      You are responsible for your interactions with AI agents. You agree not to generate harmful content, infringe intellectual property, or attempt to bypass platform security controls.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      6. Account &amp; Termination
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      We follow GDPR-style consent principles. You may stop using the service or permanently delete your account at any time via Profile settings.
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      1. What Are Cookies &amp; Device Storage?
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      AI Mall™ uses browser cookies (on web) and encrypted local device storage (on iOS and Android) to maintain secure sessions, remember preferences, and ensure reliable platform performance.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      2. Essential Storage (Always Active)
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      Strictly necessary storage keeps you signed in safely, protects authentication tokens, tracks active device sessions, and enforces security protections. These cannot be disabled without breaking core functionality.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      3. Non-Essential &amp; Preference Storage
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      Optional storage helps remember your selected appearance theme (Lavender, Light, or Dark), personalization settings, and diagnostic usage metrics to enhance AI responsiveness.
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>
                      4. Your Consent Controls
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textDark }]}>
                      On your first visit, you can choose Accept All or Reject Non-Essential to control non-essential cookies and preference storage.
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
  pageWrapper: {
    flex: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  headerSpacer: {
    width: 38,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 6,
    marginTop: 8,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  pageScroll: {
    flex: 1,
  },
  pageScrollContent: {
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 32,
  },
  sectionBlock: {
    paddingVertical: 10,
    gap: 6,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  metaLine: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  bodyText: {
    fontSize: 13.5,
    lineHeight: 20.5,
  },
});

