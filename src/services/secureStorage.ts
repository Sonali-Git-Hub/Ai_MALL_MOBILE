import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

const TOKEN_KEY = 'aimall_jwt_token';
const USER_KEY = 'aimall_auth_user';
const DEVICE_FINGERPRINT_KEY = 'aimall_device_fingerprint';

const memoryStore = new Map<string, string>();
let cachedFingerprint: string | null = null;

const hasSecureStore = Boolean(requireOptionalNativeModule('ExpoSecureStore'));

function getSecureStoreModule() {
  if (!hasSecureStore) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-secure-store') as typeof import('expo-secure-store');
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  }

  const secureStore = getSecureStoreModule();
  if (secureStore) {
    try {
      return await secureStore.getItemAsync(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  }

  return memoryStore.get(key) ?? null;
}

async function setItem(key: string, value: string): Promise<void> {
  memoryStore.set(key, value);

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors
    }
    return;
  }

  const secureStore = getSecureStoreModule();
  if (secureStore) {
    try {
      await secureStore.setItemAsync(key, value);
    } catch {
      // Fallback already persisted in memoryStore
    }
  }
}

async function deleteItem(key: string): Promise<void> {
  memoryStore.delete(key);

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
    return;
  }

  const secureStore = getSecureStoreModule();
  if (secureStore) {
    try {
      await secureStore.deleteItemAsync(key);
    } catch {
      // Ignore
    }
  }
}

export async function getStoredAuthToken(): Promise<string | null> {
  return getItem(TOKEN_KEY);
}

export async function setStoredAuthToken(token: string): Promise<void> {
  await setItem(TOKEN_KEY, token);
}

export async function clearStoredAuthToken(): Promise<void> {
  await deleteItem(TOKEN_KEY);
}

export async function getStoredUser<T>(): Promise<T | null> {
  const raw = await getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function setStoredUser<T>(user: T | null): Promise<void> {
  if (!user) {
    await deleteItem(USER_KEY);
    return;
  }
  await setItem(USER_KEY, JSON.stringify(user));
}

function generateRandomId(): string {
  const randA = Math.random().toString(36).slice(2, 10);
  const randB = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `aimall-${Platform.OS}-${ts}-${randA}${randB}`;
}

/**
 * Returns a persistent unique device fingerprint generated once per install
 * and stored in SecureStore (iOS Keychain / Android EncryptedSharedPreferences)
 * or localStorage on web.
 */
export async function getOrCreateDeviceFingerprint(): Promise<string> {
  if (cachedFingerprint) {
    return cachedFingerprint;
  }
  const existing = await getItem(DEVICE_FINGERPRINT_KEY);
  if (existing) {
    cachedFingerprint = existing;
    return existing;
  }
  const created = generateRandomId();
  cachedFingerprint = created;
  await setItem(DEVICE_FINGERPRINT_KEY, created);
  return created;
}

