import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { router } from 'expo-router';
import { ENV } from '../constants/env';
import {
  apiClient,
  checkBackendHealth,
  clearAuthToken,
  setAuthToken,
  setUnauthorizedHandler,
} from '../services/apiClient';
import {
  getStoredAuthToken,
  getStoredUser,
  setStoredUser,
} from '../services/secureStorage';

const hasNativeGoogleAuth = Boolean(
  requireOptionalNativeModule('ExpoWebBrowser') &&
    requireOptionalNativeModule('ExpoCrypto')
);

export interface AuthUser {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role?: string;
  avatar?: string;
}

interface AuthResponse {
  token?: string;
  accessToken?: string;
  access_token?: string;
  resetToken?: string;
  user?: AuthUser;
  data?: {
    token?: string;
    resetToken?: string;
    user?: AuthUser;
  };
  message?: string;
  msg?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: {
    name: string;
    email: string;
    password: string;
    gender?: string;
    role?: string;
  }) => Promise<{ requiresVerification: boolean; message?: string }>;
  verifyEmailOtp: (email: string, code: string) => Promise<void>;
  resendEmailOtp: (email: string) => Promise<string>;
  forgotPassword: (email: string) => Promise<string>;
  resetPasswordWithOtp: (payload: {
    email: string;
    otp: string;
    newPassword: string;
  }) => Promise<string>;
  googleLogin: (
    token: string,
    profileHint?: {
      name?: string;
      email?: string;
      avatar?: string;
      idToken?: string;
    }
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  googleLoading: boolean;
  logout: () => void;
  updateLocalUser: (patch: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractAuthResult(res: AuthResponse, fallbackEmail?: string) {
  const token =
    res.token ||
    res.accessToken ||
    res.access_token ||
    res.data?.token ||
    null;
  const rawUser = res.user || res.data?.user;
  const user: AuthUser | null = rawUser
    ? {
        ...rawUser,
        id: rawUser.id || rawUser._id,
        name: rawUser.name || fallbackEmail?.split('@')[0] || 'User',
        email: rawUser.email || fallbackEmail || '',
      }
    : fallbackEmail
      ? {
          name: fallbackEmail.split('@')[0],
          email: fallbackEmail,
        }
      : null;
  return { token, user };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const wasAuthenticatedRef = useRef(false);

  useEffect(() => {
    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      const shouldRedirect = wasAuthenticatedRef.current;
      setUser(null);
      setIsAuthenticated(false);
      if (shouldRedirect) {
        router.replace('/login');
      }
    });

    (async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          getStoredAuthToken(),
          getStoredUser<AuthUser>(),
        ]);

        if (storedToken) {
          setAuthToken(storedToken);
          if (storedUser) {
            setUser(storedUser);
          }
          try {
            const { data } = await apiClient.get<AuthUser | { user?: AuthUser }>(
              '/auth/me'
            );
            const me =
              typeof data === 'object' && data !== null && 'user' in data && data.user
                ? data.user
                : (data as AuthUser);
            if (me && (me.email || me.name || me.id || me._id)) {
              const normalizedMe: AuthUser = {
                ...me,
                id: me.id || me._id,
                name: me.name || me.email?.split('@')[0] || 'User',
                email: me.email || '',
              };
              setUser(normalizedMe);
              void setStoredUser(normalizedMe);
              setIsAuthenticated(true);
            }
          } catch {
            // Token invalid/expired — apiClient 401 handler clears it
          }
        }

        try {
          await checkBackendHealth();
        } catch {
          // Non-blocking startup health check
        }
      } finally {
        setIsBootstrapping(false);
      }
    })();

    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<AuthResponse>('/auth/login', {
      email: cleanEmail,
      password,
    });
    const result = extractAuthResult(data, cleanEmail);
    if (result.token) {
      setAuthToken(result.token);
    }
    if (result.user) {
      setUser(result.user);
      void setStoredUser(result.user);
    }
    setIsAuthenticated(true);
  };

  const signup = async (payload: {
    name: string;
    email: string;
    password: string;
    gender?: string;
    role?: string;
  }) => {
    const cleanEmail = payload.email.trim().toLowerCase();
    const { data } = await apiClient.post<AuthResponse>('/auth/signup', {
      ...payload,
      email: cleanEmail,
    });
    const result = extractAuthResult(data, cleanEmail);

    if (result.token) {
      setAuthToken(result.token);
      const nextUser: AuthUser = {
        ...(result.user || {}),
        name: payload.name,
        email: cleanEmail,
      };
      setUser(nextUser);
      void setStoredUser(nextUser);
      setIsAuthenticated(true);
      return { requiresVerification: false, message: data?.message };
    }

    return {
      requiresVerification: true,
      message:
        data?.message ||
        data?.msg ||
        `Verification code sent to ${cleanEmail}.`,
    };
  };

  const verifyEmailOtp = async (email: string, code: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<AuthResponse>('/email_varification', {
      email: cleanEmail,
      code: code.trim(),
    });
    const result = extractAuthResult(data, cleanEmail);
    if (result.token) {
      setAuthToken(result.token);
    }
    if (result.user) {
      setUser(result.user);
      void setStoredUser(result.user);
    }
    setIsAuthenticated(true);
  };

  const resendEmailOtp = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<{ message?: string; msg?: string }>(
      '/email_varification/resend',
      { email: cleanEmail }
    );
    return data?.message || data?.msg || `Verification code resent to ${cleanEmail}.`;
  };

  const forgotPassword = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<{ message?: string }>(
      '/auth/forgot-password',
      { email: cleanEmail }
    );
    return (
      data?.message || `Password reset instructions / OTP sent to ${cleanEmail}.`
    );
  };

  const resetPasswordWithOtp = async (payload: {
    email: string;
    otp: string;
    newPassword: string;
  }) => {
    const cleanEmail = payload.email.trim().toLowerCase();
    const { data: verifyData } = await apiClient.post<AuthResponse>(
      '/auth/verify-reset-otp',
      {
        email: cleanEmail,
        otp: payload.otp.trim(),
      }
    );

    const resetToken =
      verifyData?.resetToken ||
      verifyData?.token ||
      verifyData?.data?.resetToken ||
      verifyData?.data?.token;

    if (resetToken) {
      const { data: resetData } = await apiClient.post<{ message?: string }>(
        `/auth/reset-password/${encodeURIComponent(resetToken)}`,
        {
          newPassword: payload.newPassword,
          password: payload.newPassword,
          confirmPassword: payload.newPassword,
        }
      );
      return resetData?.message || 'Password updated successfully.';
    }

    return verifyData?.message || 'Password updated successfully.';
  };

  const googleLogin = async (
    token: string,
    profileHint?: {
      name?: string;
      email?: string;
      avatar?: string;
      idToken?: string;
    }
  ) => {
    const preferredToken = profileHint?.idToken || token;
    const { data } = await apiClient.post<AuthResponse>('/auth/google', {
      token: preferredToken,
      access_token: token,
      ...(profileHint?.idToken
        ? { id_token: profileHint.idToken, idToken: profileHint.idToken }
        : {}),
    });
    const result = extractAuthResult(data, profileHint?.email);
    if (result.token) {
      setAuthToken(result.token);
    }
    const resolvedUser: AuthUser | null = result.user
      ? {
          ...result.user,
          name: result.user.name || profileHint?.name || 'User',
          email: result.user.email || profileHint?.email || '',
          avatar: result.user.avatar || profileHint?.avatar,
        }
      : profileHint?.name || profileHint?.email
        ? {
            name: profileHint.name || profileHint.email?.split('@')[0] || 'User',
            email: profileHint.email || '',
            avatar: profileHint.avatar,
          }
        : null;

    if (resolvedUser) {
      setUser(resolvedUser);
      void setStoredUser(resolvedUser);
    }
    setIsAuthenticated(true);
  };

  const logout = () => {
    clearAuthToken();
    setUser(null);
    setIsAuthenticated(false);
  };

  const updateLocalUser = (patch: Partial<AuthUser>) => {
    setUser((prev) => {
      const next = prev
        ? { ...prev, ...patch }
        : { name: patch.name || 'Guest', email: patch.email || '' };
      void setStoredUser(next);
      return next;
    });
  };

  let googleRequest: unknown = null;
  let googleResponse: unknown = null;
  let googlePromptAsync: (() => Promise<unknown>) | null = null;

  if (hasNativeGoogleAuth) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Google = require('expo-auth-session/providers/google') as typeof import('expo-auth-session/providers/google');
    const webClientId = ENV.googleClientId || undefined;
    const androidClientId = ENV.googleAndroidClientId || webClientId;
    const iosClientId = ENV.googleIosClientId || webClientId;
    const redirectUri = ENV.googleAndroidClientId
      ? `com.googleusercontent.apps.${ENV.googleAndroidClientId.replace('.apps.googleusercontent.com', '')}:/oauthredirect`
      : undefined;

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [req, res, prompt] = Google.useAuthRequest({
      webClientId,
      androidClientId,
      iosClientId,
      redirectUri,
    });
    googleRequest = req;
    googleResponse = res;
    googlePromptAsync = prompt;
  }

  useEffect(() => {
    const currentRes = googleResponse as {
      type?: string;
      authentication?: { accessToken?: string; idToken?: string };
      error?: { message?: string };
    } | null;
    if (!currentRes) return;

    if (currentRes.type === 'success') {
      const accessToken = currentRes.authentication?.accessToken;
      const idToken = currentRes.authentication?.idToken;
      const token = idToken || accessToken;

      if (!token) {
        Alert.alert('Google Sign-In', 'No token returned by Google.');
        return;
      }

      (async () => {
        try {
          setGoogleLoading(true);
          let profileHint:
            | {
                name?: string;
                email?: string;
                avatar?: string;
                idToken?: string;
              }
            | undefined = idToken ? { idToken } : undefined;
          if (accessToken) {
            try {
              const infoRes = await fetch(
                'https://www.googleapis.com/oauth2/v3/userinfo',
                { headers: { Authorization: `Bearer ${accessToken}` } }
              );
              if (infoRes.ok) {
                const info = (await infoRes.json()) as {
                  name?: string;
                  email?: string;
                  picture?: string;
                };
                profileHint = {
                  name: info.name,
                  email: info.email,
                  avatar: info.picture,
                  idToken,
                };
              }
            } catch {
              // Optional profile hint fetch
            }
          }
          await googleLogin(accessToken || token, profileHint);
          router.replace('/');
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : 'Google authentication failed.';
          Alert.alert('Google Sign-In Error', msg);
        } finally {
          setGoogleLoading(false);
        }
      })();
    } else if (currentRes.type === 'error') {
      Alert.alert(
        'Google Sign-In Error',
        currentRes.error?.message || 'Unable to complete Google Sign-In.'
      );
    }
  }, [googleResponse]);

  const signInWithGoogle = async () => {
    if (!hasNativeGoogleAuth) {
      Alert.alert(
        'Rebuild Required',
        'Google Sign-In requires the new APK build with ExpoWebBrowser.'
      );
      return;
    }
    if (!ENV.googleAndroidClientId && !ENV.googleClientId) {
      Alert.alert(
        'Google Sign-In',
        'Google Client ID is not configured in .env.'
      );
      return;
    }
    if (!googleRequest || !googlePromptAsync) {
      Alert.alert(
        'Google Sign-In',
        'Google OAuth is still initializing. Please try again.'
      );
      return;
    }
    await googlePromptAsync();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isBootstrapping,
        login,
        signup,
        verifyEmailOtp,
        resendEmailOtp,
        forgotPassword,
        resetPasswordWithOtp,
        googleLogin,
        signInWithGoogle,
        googleLoading,
        logout,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
