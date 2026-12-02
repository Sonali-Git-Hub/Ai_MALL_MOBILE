import React from 'react';
import { useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Drawer } from 'expo-router/drawer';
import { CustomDrawerContent } from '../components/CustomDrawerContent';

/**
 * Root layout configuring the responsive Drawer (sidebar) navigator
 * with Chat and Marketplace screens for iOS and Android.
 */
export default function RootLayout() {
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.78, 320);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Drawer
          drawerContent={(props) => <CustomDrawerContent {...props} />}
          screenOptions={{
            headerShown: false,
            drawerType: 'front',
            swipeEdgeWidth: 60,
            drawerStyle: {
              width: drawerWidth,
              backgroundColor: 'transparent',
            },
          }}
        >
          <Drawer.Screen
            name="index"
            options={{
              drawerLabel: 'Chat',
              title: 'AI MALL Chat',
            }}
          />
          <Drawer.Screen
            name="marketplace"
            options={{
              drawerLabel: 'Marketplace',
              title: 'AI MALL Marketplace',
            }}
          />
          <Drawer.Screen
            name="notifications"
            options={{
              drawerLabel: 'Notifications',
              title: 'AI Mall Notifications',
            }}
          />
          <Drawer.Screen
            name="help"
            options={{
              drawerLabel: 'Help & Support',
              title: 'Help & Support',
            }}
          />
          <Drawer.Screen
            name="profile"
            options={{
              drawerLabel: 'Profile',
              title: 'Profile & Settings',
            }}
          />
        </Drawer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

