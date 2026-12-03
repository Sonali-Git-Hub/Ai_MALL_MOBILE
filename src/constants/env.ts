import Constants from 'expo-constants';

export type AppEnvironment = 'development' | 'preview' | 'production';

export const AIMALL_API = 'https://aimall24.com/api';
export const AIMALL_ASSET_BASE_URL = 'https://aimall24.com';

interface EnvConfig {
  appEnv: AppEnvironment;
  apiBaseUrl: string;
  assetBaseUrl: string;
  googleClientId: string;
  googleAndroidClientId: string;
  googleIosClientId: string;
  enableDebugLogs: boolean;
}

function resolveEnvironment(): AppEnvironment {
  const raw = Constants.expoConfig?.extra?.appEnv;
  if (raw === 'development' || raw === 'preview' || raw === 'production') {
    return raw;
  }
  return __DEV__ ? 'development' : 'production';
}

const currentEnv = resolveEnvironment();
const extra = Constants.expoConfig?.extra ?? {};

const rawPublicApiUrl =
  typeof process.env.EXPO_PUBLIC_AIMALL_API === 'string'
    ? process.env.EXPO_PUBLIC_AIMALL_API.trim()
    : '';
const rawExtraApiUrl =
  typeof extra.apiBaseUrl === 'string' ? extra.apiBaseUrl.trim() : '';
const chosenApiUrl = rawPublicApiUrl || rawExtraApiUrl;
const isPlaceholderUrl =
  chosenApiUrl.includes('aimall.app') || chosenApiUrl.length === 0;

const rawPublicAssetUrl =
  typeof process.env.EXPO_PUBLIC_ASSET_BASE_URL === 'string'
    ? process.env.EXPO_PUBLIC_ASSET_BASE_URL.trim()
    : '';
const rawExtraAssetUrl =
  typeof extra.assetBaseUrl === 'string' ? extra.assetBaseUrl.trim() : '';

export const ENV: EnvConfig = {
  appEnv: currentEnv,
  apiBaseUrl: isPlaceholderUrl ? AIMALL_API : chosenApiUrl,
  assetBaseUrl: rawPublicAssetUrl || rawExtraAssetUrl || AIMALL_ASSET_BASE_URL,
  googleClientId:
    typeof process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID === 'string'
      ? process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID.trim()
      : '',
  googleAndroidClientId:
    typeof process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID === 'string'
      ? process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID.trim()
      : '',
  googleIosClientId:
    typeof process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID === 'string'
      ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID.trim()
      : '',
  enableDebugLogs:
    typeof extra.enableDebugLogs === 'boolean'
      ? extra.enableDebugLogs
      : currentEnv !== 'production',
};
