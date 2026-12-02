import Constants from 'expo-constants';

export type AppEnvironment = 'development' | 'preview' | 'production';

interface EnvConfig {
  appEnv: AppEnvironment;
  apiBaseUrl: string;
  enableDebugLogs: boolean;
}

const DEFAULT_API_URLS: Record<AppEnvironment, string> = {
  development: 'https://dev-api.aimall.app',
  preview: 'https://staging-api.aimall.app',
  production: 'https://api.aimall.app',
};

function resolveEnvironment(): AppEnvironment {
  const raw = Constants.expoConfig?.extra?.appEnv;
  if (raw === 'development' || raw === 'preview' || raw === 'production') {
    return raw;
  }
  return __DEV__ ? 'development' : 'production';
}

const currentEnv = resolveEnvironment();
const extra = Constants.expoConfig?.extra ?? {};

export const ENV: EnvConfig = {
  appEnv: currentEnv,
  apiBaseUrl:
    typeof extra.apiBaseUrl === 'string' && extra.apiBaseUrl.length > 0
      ? extra.apiBaseUrl
      : DEFAULT_API_URLS[currentEnv],
  enableDebugLogs:
    typeof extra.enableDebugLogs === 'boolean'
      ? extra.enableDebugLogs
      : currentEnv !== 'production',
};

