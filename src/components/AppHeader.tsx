import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from 'expo-router';
import { COLORS } from '../constants/theme';

interface AppHeaderProps {
  userName?: string;
}

/**
 * Shared top navigation bar with hamburger drawer trigger, AI MALL™ brand,
 * and user greeting pill.
 */
export function AppHeader({ userName = 'HI! SONALI' }: AppHeaderProps) {
  const navigation = useNavigation();

  const handleOpenDrawer = () => {
    navigation.dispatch({ type: 'OPEN_DRAWER' });
  };

  return (
    <View style={styles.header}>
      <View style={styles.leftGroup}>
        <TouchableOpacity
          onPress={handleOpenDrawer}
          style={styles.menuButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
        >
          <Ionicons name="menu" size={26} color={COLORS.textDark} />
        </TouchableOpacity>

        <Text style={styles.brandText} numberOfLines={1}>
          AI MALL<Text style={styles.tmText}>™</Text>
        </Text>
      </View>

      <View style={styles.userPill}>
        <Text style={styles.userPillText} numberOfLines={1}>
          {userName}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.4,
  },
  tmText: {
    fontSize: 13,
    fontWeight: '800',
  },
  userPill: {
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    marginLeft: 8,
  },
  userPillText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
});

