import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { router } from 'expo-router';
import { ENV } from '../constants/env';
import { useAuth } from '../context/AuthContext';

const hasNativeGoogleAuth = Boolean(
  requireOptionalNativeModule('ExpoWebBrowser') &&
    requireOptionalNativeModule('ExpoCrypto')
);

/**
 * Safe Google OAuth hook: avoids crashing older APKs that don't yet include
 * ExpoWebBrowser / ExpoCrypto native modules, and launches Google Sign-In
 * whenever those native modules are built into the APK.
 */
export function useGoogleAuth() {
  const { googleLogin } = useAuth();
  const [loading, setLoading] = useState(false);

  if (!hasNativeGoogleAuth) {
    return {
      googleLoading: false,
      signInWithGoogle: () => {
        Alert.alert(
          'Rebuild Required',
          'Google Sign-In requires the new APK build (with ExpoWebBrowser). Please push to GitHub and install the latest APK from GitHub Actions.'
        );
      },
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const WebBrowser = require('expo-web-browser') as typeof import('expo-web-browser');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const AuthSession = require('expo-auth-session') as typeof import('expo-auth-session');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Google = require('expo-auth-session/providers/google') as typeof import('expo-auth-session/providers/google');

  WebBrowser.maybeCompleteAuthSession();

  const webClientId = ENV.googleClientId || undefined;
  const androidClientId = ENV.googleAndroidClientId || webClientId;
  const iosClientId = ENV.googleIosClientId || webClientId;

  const androidReversedScheme = ENV.googleAndroidClientId
    ? `com.googleusercontent.apps.${ENV.googleAndroidClientId.replace('.apps.googleusercontent.com', '')}:/oauthredirect`
    : undefined;

  const redirectUri = AuthSession.makeRedirectUri({
    native: androidReversedScheme,
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId,
    androidClientId,
    iosClientId,
    redirectUri,
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const token =
        response.authentication?.accessToken ||
        response.authentication?.idToken;
      if (!token) {
        Alert.alert('Google Sign-In', 'No access token returned by Google.');
        return;
      }
      (async () => {
        try {
          setLoading(true);
          await googleLogin(token);
          router.replace('/');
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : 'Google authentication failed.';
          Alert.alert('Google Sign-In Error', msg);
        } finally {
          setLoading(false);
        }
      })();
    } else if (response.type === 'error') {
      Alert.alert(
        'Google Sign-In Error',
        response.error?.message || 'Unable to complete Google Sign-In.'
      );
    }
  }, [response, googleLogin]);

  const signInWithGoogle = async () => {
    if (!ENV.googleClientId) {
      Alert.alert(
        'Google Sign-In',
        'EXPO_PUBLIC_GOOGLE_CLIENT_ID is not configured in .env.'
      );
      return;
    }
    if (!request) {
      Alert.alert(
        'Google Sign-In',
        'Google OAuth is still initializing. Please try again.'
      );
      return;
    }
    await promptAsync();
  };

  return {
    signInWithGoogle,
    googleLoading: loading,
  };
}
