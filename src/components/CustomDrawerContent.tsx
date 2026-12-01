import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { AiMallLogo } from './AiMallLogo';

interface CustomDrawerProps {
  state: {
    index: number;
    routes: Array<{ name: string }>;
  };
  navigation: {
    navigate: (name: string) => void;
    closeDrawer: () => void;
  };
}

interface NavItemConfig {
  routeName: string;
  label: string;
  subtitle: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    routeName: 'index',
    label: 'Chat',
    subtitle: 'AI Mall Assistant',
    activeIcon: 'chatbubble-ellipses',
    inactiveIcon: 'chatbubble-ellipses-outline',
  },
  {
    routeName: 'marketplace',
    label: 'Marketplace',
    subtitle: 'Explore AI Agents',
    activeIcon: 'storefront',
    inactiveIcon: 'storefront-outline',
  },
];

/**
 * Custom sidebar drawer containing Chat and Marketplace navigation buttons.
 */
export function CustomDrawerContent(props: CustomDrawerProps) {
  const { state, navigation } = props;
  const insets = useSafeAreaInsets();
  const activeRouteName = state.routes[state.index]?.name;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 16) + 8,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View style={styles.brandRow}>
        <View style={styles.brandLeft}>
          <AiMallLogo size={34} />
          <View>
            <Text style={styles.brandTitle}>AI MALL™</Text>
            <Text style={styles.brandSub}>Your AI Workspace</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => navigation.closeDrawer()}
          style={styles.closeBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Close sidebar"
        >
          <Ionicons name="close" size={22} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={styles.divider} />

      <Text style={styles.sectionLabel}>MENU</Text>

      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeRouteName === item.routeName;
          return (
            <TouchableOpacity
              key={item.routeName}
              style={[styles.navItem, isActive && styles.navItemActive]}
              onPress={() => {
                navigation.navigate(item.routeName);
                navigation.closeDrawer();
              }}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
            >
              <View
                style={[
                  styles.iconWrap,
                  isActive ? styles.iconWrapActive : styles.iconWrapInactive,
                ]}
              >
                <Ionicons
                  name={isActive ? item.activeIcon : item.inactiveIcon}
                  size={20}
                  color={isActive ? COLORS.white : COLORS.primary}
                />
              </View>

              <View style={styles.navTextWrap}>
                <Text
                  style={[styles.navLabel, isActive && styles.navLabelActive]}
                >
                  {item.label}
                </Text>
                <Text style={styles.navSubtitle}>{item.subtitle}</Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={isActive ? COLORS.primary : COLORS.textSubtle}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.footer}>
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>S</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>Sonali</Text>
            <Text style={styles.userStatus}>AI Mall Member</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.drawerBg,
    paddingHorizontal: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.4,
  },
  brandSub: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSubtle,
    letterSpacing: 1.1,
    marginBottom: 10,
    paddingHorizontal: 6,
  },
  navList: {
    gap: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 12,
  },
  navItemActive: {
    backgroundColor: COLORS.drawerActiveBg,
    borderColor: COLORS.suggestionBorder,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: COLORS.primary,
  },
  iconWrapInactive: {
    backgroundColor: COLORS.pillBg,
  },
  navTextWrap: {
    flex: 1,
  },
  navLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  navLabelActive: {
    color: COLORS.primaryDark,
  },
  navSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  userStatus: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});
