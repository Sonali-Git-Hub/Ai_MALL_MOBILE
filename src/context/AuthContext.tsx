import React, { createContext, useContext, useState } from 'react';
import { apiClient, clearAuthToken, setAuthToken } from '../services/apiClient';

export interface AuthUser {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  avatar?: string;
}

interface AuthResponse {
  token?: string;
  accessToken?: string;
  access_token?: string;
  user?: AuthUser;
  data?: {
    token?: string;
    user?: AuthUser;
  };
  message?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: {
    name: string;
    email: string;
    password: string;
    gender?: string;
    role?: string;
  }) => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  resetPasswordWithOtp: (payload: {
    email: string;
    otp: string;
    newPassword: string;
  }) => Promise<string>;
  googleLogin: (token: string) => Promise<void>;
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
        name: rawUser.name || fallbackEmail?.split('@')[0] || 'Sonali',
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
  const [user, setUser] = useState<AuthUser | null>({
    name: 'Sonali',
    email: 'sonalii661133@gmail.com',
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const login = async (email: string, password: string) => {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', {
      email,
      password,
    });
    const result = extractAuthResult(data, email);
    if (result.token) {
      setAuthToken(result.token);
    }
    if (result.user) {
      setUser(result.user);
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
    const { data } = await apiClient.post<AuthResponse>('/auth/signup', payload);
    const result = extractAuthResult(data, payload.email);
    if (result.token) {
      setAuthToken(result.token);
    }
    setUser({
      ...(result.user || {}),
      name: payload.name,
      email: payload.email,
    });
    setIsAuthenticated(true);
  };

  const forgotPassword = async (email: string) => {
    const { data } = await apiClient.post<{ message?: string }>(
      '/auth/forgot-password',
      { email }
    );
    return (
      data?.message || `Password reset instructions / OTP sent to ${email}.`
    );
  };

  const resetPasswordWithOtp = async (payload: {
    email: string;
    otp: string;
    newPassword: string;
  }) => {
    const { data } = await apiClient.post<{ message?: string }>(
      '/auth/verify-otp',
      {
        email: payload.email,
        otp: payload.otp,
        newPassword: payload.newPassword,
        password: payload.newPassword,
      }
    );
    return data?.message || 'Password updated successfully.';
  };

  const googleLogin = async (token: string) => {
    const { data } = await apiClient.post<AuthResponse>('/auth/google', {
      token,
      access_token: token,
    });
    const result = extractAuthResult(data);
    if (result.token) {
      setAuthToken(result.token);
    }
    if (result.user) {
      setUser(result.user);
    }
    setIsAuthenticated(true);
  };

  const logout = () => {
    clearAuthToken();
    setIsAuthenticated(false);
  };

  const updateLocalUser = (patch: Partial<AuthUser>) => {
    setUser((prev) =>
      prev
        ? { ...prev, ...patch }
        : { name: patch.name || 'Sonali', email: patch.email || '' }
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        login,
        signup,
        forgotPassword,
        resetPasswordWithOtp,
        googleLogin,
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

