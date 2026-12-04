import React, { useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';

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
  icon: keyof typeof Ionicons.glyphMap;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    routeName: 'index',
    label: 'CHAT',
    icon: 'chatbox-outline',
  },
  {
    routeName: 'marketplace',
    label: 'MARKETPLACE',
    icon: 'bag-outline',
  },
  {
    routeName: 'tasks',
    label: 'TASKS & REMINDERS',
    icon: 'checkbox-outline',
  },
];

/**
 * Custom sidebar drawer matching the AI MALL™ icy-blue/lavender design
 * with top AISA / AI MALL™ switcher, CHAT & MARKETPLACE buttons,
 * and bottom NOTIFICATIONS, Profile, HELP & FAQ, and LOG OUT actions.
 */
export function CustomDrawerContent(props: CustomDrawerProps) {
  const { state, navigation } = props;
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated, logout } = useAuth();
  const activeRouteName = state.routes[state.index]?.name;
  const [brandMode, setBrandMode] = useState<'AISA' | 'AI MALL™'>('AI MALL™');
  const displayName = user?.name || 'Guest';
  const avatarLetter = displayName.charAt(0).toUpperCase();

  const handleActionAlert = (title: string, message: string) => {
    Alert.alert(title, message);
  };

  return (
    <LinearGradient
      colors={['#E3F1FE', '#E6EEFE', '#E5F0FD']}
      locations={[0, 0.55, 1]}
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 16) + 8,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      {/* Top Brand + Segmented Switcher */}
      <View style={styles.topRow}>
        <Text style={styles.brandTitle} numberOfLines={1}>
          AI MALL<Text style={styles.brandTm}>™</Text>
        </Text>

        <View style={styles.switcherTrack}>
          <TouchableOpacity
            onPress={() => setBrandMode('AISA')}
            style={[
              styles.switcherBtn,
              brandMode === 'AISA' && styles.switcherBtnActive,
            ]}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.switcherText,
                brandMode === 'AISA' && styles.switcherTextActive,
              ]}
            >
              AISA
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setBrandMode('AI MALL™')}
            style={[
              styles.switcherBtn,
              brandMode === 'AI MALL™' && styles.switcherBtnActive,
            ]}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.switcherText,
                brandMode === 'AI MALL™' && styles.switcherTextActive,
              ]}
            >
              AI MALL™
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Navigation Buttons: CHAT & MARKETPLACE */}
      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeRouteName === item.routeName;
          return (
            <TouchableOpacity
              key={item.routeName}
              style={[
                styles.navCard,
                isActive ? styles.navCardActive : styles.navCardInactive,
              ]}
              onPress={() => {
                navigation.navigate(item.routeName);
                navigation.closeDrawer();
              }}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
            >
              <View style={styles.navIconBadge}>
                <Ionicons name={item.icon} size={17} color="#FFFFFF" />
              </View>
              <Text
                style={[
                  styles.navLabel,
                  isActive ? styles.navLabelActive : styles.navLabelInactive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Bottom Action Stack */}
      <View style={styles.bottomStack}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            navigation.navigate('notifications');
            navigation.closeDrawer();
          }}
        >
          <LinearGradient
            colors={['#8F44FD', '#7C3AED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bottomGradientCard}
          >
            <View style={styles.bottomIconBox}>
              <Ionicons name="notifications-outline" size={16} color="#FFFFFF" />
            </View>
            <Text style={styles.bottomDarkLabel}>NOTIFICATIONS</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            navigation.navigate(isAuthenticated ? 'profile' : 'login');
            navigation.closeDrawer();
          }}
        >
          <LinearGradient
            colors={['#EB4899', '#A855F7', '#7C3AED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bottomGradientCard}
          >
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>{avatarLetter}</Text>
            </View>
            <Text style={styles.profileName} numberOfLines={1}>
              {displayName}
            </Text>
            <View style={styles.statusDot} />
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            navigation.navigate('help');
            navigation.closeDrawer();
          }}
        >
          <LinearGradient
            colors={['#8F44FD', '#7C3AED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bottomGradientCard}
          >
            <View style={styles.bottomIconBox}>
              <Ionicons name="help-circle-outline" size={17} color="#FFFFFF" />
            </View>
            <Text style={styles.bottomDarkLabel}>HELP & FAQ</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutCard}
          activeOpacity={0.82}
          onPress={() => {
            logout();
            navigation.closeDrawer();
            navigation.navigate('login');
          }}
        >
          <Ionicons
            name={isAuthenticated ? 'log-out-outline' : 'log-in-outline'}
            size={17}
            color="#EF4444"
          />
          <Text style={styles.logoutText}>
            {isAuthenticated ? 'LOG OUT' : 'LOG IN'}
          </Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.3,
  },
  brandTm: {
    fontSize: 11,
    fontWeight: '800',
  },
  switcherTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F6FA',
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },
  switcherBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  switcherBtnActive: {
    backgroundColor: '#8B3DFF',
  },
  switcherText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  switcherTextActive: {
    color: '#FFFFFF',
  },
  navList: {
    gap: 10,
  },
  navCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    gap: 12,
    borderWidth: 1,
  },
  navCardActive: {
    backgroundColor: '#F0EBFF',
    borderColor: '#D9CCFF',
  },
  navCardInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(203, 213, 225, 0.6)',
  },
  navIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#8B3DFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  navLabelActive: {
    color: '#6D28D9',
  },
  navLabelInactive: {
    color: '#475569',
  },
  bottomStack: {
    marginTop: 'auto',
    gap: 10,
  },
  bottomGradientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    gap: 12,
  },
  bottomIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomDarkLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E1B4B',
    letterSpacing: 0.5,
  },
  profileAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E9D5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6D28D9',
  },
  profileName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(30, 27, 75, 0.35)',
    marginRight: 4,
  },
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFBFB',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 11,
    borderRadius: 14,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EF4444',
    letterSpacing: 0.5,
  },
});
