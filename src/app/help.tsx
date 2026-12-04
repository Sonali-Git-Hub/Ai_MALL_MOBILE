import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supportApi } from '../services/userWorkspaceApi';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is',
    question: 'What is AI-Mall™?',
    answer:
      'AI-Mall™ is your central hub for discovering, testing, and deploying specialized AI agents tailored for various business needs and workflows.',
  },
  {
    id: 'subscription',
    question: 'How does the subscription work?',
    answer:
      'Subscriptions are tiered based on your usage and the complexity of the agents you deploy. You can manage your plan in the Billing section.',
  },
  {
    id: 'models',
    question: 'Which AI models are used?',
    answer:
      'We utilize a variety of cutting-edge models including GPT-4, Claude 3, and specialized open-source models, dynamically routed based on your task.',
  },
  {
    id: 'security',
    question: 'Is my data secure?',
    answer:
      'Yes, we employ enterprise-grade encryption and strict data isolation protocols. Your proprietary data is never used to train public models.',
  },
  {
    id: 'agents-limit',
    question: 'How many agents can I use?',
    answer:
      'Absolutely! You can use the AISA builder to configure custom instructions, knowledge bases, and tools for your bespoke agents.',
  },
];

/**
 * Help & Support screen featuring Knowledge Base (expandable FAQs)
 * and Support Desk (ticket submission form).
 */
export default function HelpSupportScreen() {
  const [activeTab, setActiveTab] = useState<'knowledge' | 'support'>(
    'knowledge'
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [issueText, setIssueText] = useState('');

  const toggleFaq = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleSubmitTicket = async () => {
    const trimmed = issueText.trim();
    if (!trimmed) {
      Alert.alert(
        'Missing Details',
        'Please describe your question or issue before submitting.'
      );
      return;
    }
    try {
      await supportApi.submitTicket({ message: trimmed });
      Alert.alert(
        'Ticket Submitted',
        'Thank you! Our AI-Mall™ support team has received your ticket and will respond shortly.'
      );
      setIssueText('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not submit support ticket right now.';
      Alert.alert('Support Notice', msg);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.closeBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Close Help and Support"
        >
          <Ionicons name="close" size={22} color="#0F172A" />
        </TouchableOpacity>
      </View>

      {/* Segmented Tab Pills */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          onPress={() => setActiveTab('knowledge')}
          style={[
            styles.tabPill,
            activeTab === 'knowledge' && styles.tabPillActive,
          ]}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'knowledge' && styles.tabTextActive,
            ]}
          >
            Knowledge Base
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('support')}
          style={[
            styles.tabPill,
            activeTab === 'support' && styles.tabPillActive,
          ]}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'support' && styles.tabTextActive,
            ]}
          >
            Support Desk
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'knowledge' ? (
            <View style={styles.faqList}>
              {FAQ_ITEMS.map((item) => {
                const isOpen = expandedId === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => toggleFaq(item.id)}
                    style={styles.faqCard}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isOpen }}
                  >
                    <View style={styles.faqHeader}>
                      <Text style={styles.faqQuestion}>{item.question}</Text>
                      <Ionicons
                        name={isOpen ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={isOpen ? '#6D4AFF' : '#64748B'}
                      />
                    </View>
                    {isOpen && (
                      <Text style={styles.faqAnswer}>{item.answer}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.supportForm}>
              <Text style={styles.formLabel}>Describe your issue</Text>
              <TextInput
                value={issueText}
                onChangeText={setIssueText}
                placeholder="Provide details about your question or issue..."
                placeholderTextColor="#94A3B8"
                multiline
                textAlignVertical="top"
                style={styles.textArea}
              />

              <TouchableOpacity
                onPress={handleSubmitTicket}
                style={styles.submitBtn}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                <Text style={styles.submitBtnText}>Submit Ticket</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#E5E9F0',
  },
  tabPillActive: {
    backgroundColor: '#6D4AFF',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
  },
  faqList: {
    gap: 12,
  },
  faqCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  faqAnswer: {
    marginTop: 10,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#475569',
  },
  supportForm: {
    gap: 12,
    marginTop: 4,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  textArea: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 14,
    minHeight: 132,
    fontSize: 14,
    color: '#0F172A',
  },
  submitBtn: {
    backgroundColor: '#6D4AFF',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

