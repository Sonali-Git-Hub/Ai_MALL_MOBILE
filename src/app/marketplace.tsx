import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  RefreshControl,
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
import { SvgUri } from 'react-native-svg';
import { router } from 'expo-router';
import {
  MARKETPLACE_CATEGORIES,
  MarketplaceCategory,
} from '../constants/theme';
import {
  buyAgent,
  getAgentDetails,
  getMarketplaceAgents,
  getMyAgents,
  NormalizedAgent,
} from '../services/aiMallApi';
import { useAuth } from '../context/AuthContext';

const API_CATEGORY_MAP: Record<string, Exclude<MarketplaceCategory, 'ALL CATEGORY'>> = {
  business: 'BUSINESS OS',
  'business os': 'BUSINESS OS',
  'data & intelligence': 'DATA & INTELLIGENCE',
  'sales & marketing': 'SALES & MARKETING',
  'hr & finance': 'HR & FINANCE',
  'design & creative': 'DESIGN & CREATIVE',
  medical: 'MEDICAL & HEALTH AI',
  'medical & health ai': 'MEDICAL & HEALTH AI',
  upcoming: 'SOON',
  soon: 'SOON',
};

function mapCategoryLabel(rawCategory?: string): Exclude<MarketplaceCategory, 'ALL CATEGORY'> {
  if (!rawCategory) return 'BUSINESS OS';
  const normalized = rawCategory.trim().toLowerCase();
  return API_CATEGORY_MAP[normalized] || 'BUSINESS OS';
}

function AgentAvatar({
  uri,
  name,
}: {
  uri: string | null;
  name: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    const initials = name
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .trim()
      .slice(0, 2)
      .toUpperCase() || 'AI';
    return (
      <View style={[styles.logoBox, styles.monogramBox]}>
        <Text style={styles.monogramText}>{initials}</Text>
      </View>
    );
  }

  if (uri.toLowerCase().endsWith('.svg')) {
    return (
      <View style={styles.logoBox}>
        <SvgUri
          uri={uri}
          width={42}
          height={42}
          onError={() => setFailed(true)}
        />
      </View>
    );
  }

  return (
    <View style={styles.logoBox}>
      <Image
        source={{ uri }}
        style={styles.logoImage}
        resizeMode="contain"
        onError={() => setFailed(true)}
      />
    </View>
  );
}

/**
 * Ai Mall Marketplace screen connected to live https://aimall24.com/api/agents
 * with relative/absolute avatar resolution, category filtering, and Deploy/Buy actions.
 */
export default function MarketplaceScreen() {
  const { width } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  const numColumns = width >= 768 ? 3 : 2;

  const [tabMode, setTabMode] = useState<'marketplace' | 'my'>('marketplace');
  const [agents, setAgents] = useState<NormalizedAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<MarketplaceCategory>('ALL CATEGORY');

  const fetchAgents = useCallback(
    async (isRefresh = false, mode = tabMode) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setErrorMsg(null);
        const data =
          mode === 'my'
            ? await getMyAgents()
            : await getMarketplaceAgents(isRefresh);
        setAgents(data);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to load AI Mall agents.';
        setErrorMsg(message);
        if (mode === 'my') {
          setAgents([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tabMode]
  );

  useEffect(() => {
    fetchAgents(false, tabMode);
  }, [fetchAgents, tabMode]);

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const mappedCategory = mapCategoryLabel(agent.category);
      const matchesCategory =
        selectedCategory === 'ALL CATEGORY' ||
        mappedCategory === selectedCategory;

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        agent.agentName.toLowerCase().includes(q) ||
        (agent.description || '').toLowerCase().includes(q) ||
        mappedCategory.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [agents, searchQuery, selectedCategory]);

  const handleDeploy = async (agent: NormalizedAgent) => {
    const targetUrl = agent.access?.redirectUrl || agent.url;
    if (targetUrl && targetUrl.startsWith('http')) {
      try {
        await Linking.openURL(targetUrl);
        return;
      } catch {
        // Fallback to Chat screen if URL cannot be opened
      }
    }

    router.navigate({
      pathname: '/',
      params: {
        initialPrompt: `Act as ${agent.agentName}: ${agent.description || ''}`,
      },
    });
  };

  const handleBuy = async (agent: NormalizedAgent) => {
    try {
      await buyAgent(agent.id || agent._id);
      Alert.alert(
        'Subscribed',
        `${agent.agentName} has been added to your agents.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Please log in to subscribe to this agent.';
      Alert.alert('Action Notice', msg);
    }
  };

  const handlePreview = async (agent: NormalizedAgent) => {
    let detail = agent;
    try {
      detail = await getAgentDetails(agent.id || agent._id, isAuthenticated);
    } catch {
      // Use list item summary if detail endpoint requires auth
    }
    const mappedCategory = mapCategoryLabel(detail.category);
    const pricingLabel = detail.pricing?.type || 'Free';
    Alert.alert(
      detail.agentName,
      `${detail.description || 'Specialized AI agent.'}\n\nCategory: ${mappedCategory}\nPricing: ${pricingLabel}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Get / Subscribe', onPress: () => handleBuy(detail) },
        { text: 'Deploy', onPress: () => handleDeploy(detail) },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ai Mall Marketplace</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        key={`marketplace-cols-${numColumns}`}
        data={filteredAgents}
        numColumns={numColumns}
        keyExtractor={(item) => item.id || item._id}
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnGap}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchAgents(true)}
            tintColor="#7C3AED"
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <LinearGradient
              colors={['#7C3AED', '#5B46F6', '#4F46E5']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <Text style={styles.heroTitle}>Discover Ai Agents</Text>
              <Text style={styles.heroEyebrow}>
                PREMIUM NEURAL ARCHITECTURE
              </Text>
              <Text style={styles.heroDesc}>
                Discover and deploy advanced neural agents to automate your
                digital workflow.
              </Text>
            </LinearGradient>

            <View style={styles.tabSwitchRow}>
              <TouchableOpacity
                onPress={() => setTabMode('marketplace')}
                style={[
                  styles.tabSwitchPill,
                  tabMode === 'marketplace' && styles.tabSwitchPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabSwitchText,
                    tabMode === 'marketplace' && styles.tabSwitchTextActive,
                  ]}
                >
                  Marketplace
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setTabMode('my')}
                style={[
                  styles.tabSwitchPill,
                  tabMode === 'my' && styles.tabSwitchPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabSwitchText,
                    tabMode === 'my' && styles.tabSwitchTextActive,
                  ]}
                >
                  My Agents
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color="#94A3B8" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search neural protocols..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            <FlatList
              data={MARKETPLACE_CATEGORIES}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item}
              contentContainerStyle={styles.categoryRow}
              renderItem={({ item }) => {
                const active = selectedCategory === item;
                return (
                  <TouchableOpacity
                    onPress={() => setSelectedCategory(item)}
                    style={[
                      styles.categoryChip,
                      active && styles.categoryChipActive,
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        active && styles.categoryTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />

            {errorMsg && (
              <TouchableOpacity
                onPress={() => fetchAgents()}
                style={styles.errorBanner}
              >
                <Text style={styles.errorText}>
                  {errorMsg} — Tap to retry
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color="#7C3AED" />
              <Text style={styles.loadingText}>Loading AI Mall agents...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No matching neural agents found.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const categoryLabel = mapCategoryLabel(item.category);
          return (
            <View style={styles.card}>
              <View style={styles.logoShadowWrap}>
                <AgentAvatar uri={item.resolvedAvatar} name={item.agentName} />
              </View>

              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.agentName}
              </Text>

              <Text style={styles.cardDesc} numberOfLines={2}>
                {item.description || 'Intelligent AI agent for your workflow.'}
              </Text>

              <View style={styles.categoryTag}>
                <Text style={styles.categoryTagText} numberOfLines={1}>
                  {categoryLabel}
                </Text>
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  onPress={() => handlePreview(item)}
                  style={styles.eyeBtn}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Preview ${item.agentName}`}
                >
                  <Ionicons name="eye-outline" size={16} color="#7C3AED" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDeploy(item)}
                  style={styles.deployBtn}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`Deploy ${item.agentName}`}
                >
                  <Ionicons name="play" size={11} color="#FFFFFF" />
                  <Text style={styles.deployText}>Deploy</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9FF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerSpacer: {
    width: 36,
  },
  headerContent: {
    paddingBottom: 8,
  },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#5B46F6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: 1.4,
    marginTop: 4,
  },
  heroDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.92)',
    marginTop: 10,
  },
  tabSwitchRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tabSwitchPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabSwitchPillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  tabSwitchText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
  },
  tabSwitchTextActive: {
    color: '#FFFFFF',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  categoryRow: {
    paddingVertical: 14,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryChipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: 0.3,
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 24,
    gap: 12,
  },
  columnGap: {
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  logoShadowWrap: {
    padding: 5,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 10,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
  },
  logoImage: {
    width: 42,
    height: 42,
  },
  monogramBox: {
    backgroundColor: '#6366F1',
  },
  monogramText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  cardDesc: {
    fontSize: 11,
    lineHeight: 15,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 5,
    minHeight: 30,
  },
  categoryTag: {
    marginTop: 8,
    backgroundColor: '#F3EEFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  categoryTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 0.4,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    width: '100%',
  },
  eyeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deployBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#7C3AED',
    height: 32,
    borderRadius: 999,
  },
  deployText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyBox: {
    paddingVertical: 44,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
  },
});
