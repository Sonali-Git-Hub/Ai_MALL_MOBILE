import React from 'react';
import { LogBox, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Drawer } from 'expo-router/drawer';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { CustomDrawerContent } from '../components/CustomDrawerContent';
import { AuthProvider } from '../context/AuthContext';

LogBox.ignoreAllLogs(true);

if (requireOptionalNativeModule('ExpoWebBrowser')) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const WebBrowser = require('expo-web-browser') as typeof import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();
}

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
        <AuthProvider>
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
            name="tasks"
            options={{
              drawerLabel: 'Tasks & Reminders',
              title: 'Tasks & Reminders',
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
          <Drawer.Screen
            name="login"
            options={{
              drawerLabel: 'Log In',
              title: 'AI Mall Login',
              swipeEnabled: false,
            }}
          />
          <Drawer.Screen
            name="reset-password"
            options={{
              drawerLabel: 'Reset Password',
              title: 'Reset Password',
              swipeEnabled: false,
            }}
          />
          <Drawer.Screen
            name="signup"
            options={{
              drawerLabel: 'Create Account',
              title: 'Create Account',
              swipeEnabled: false,
            }}
          />
          </Drawer>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

