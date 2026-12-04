import { ExpoConfig, ConfigContext } from 'expo/config';
import baseConfig from './app.json';

type AppEnv = 'development' | 'preview' | 'production';

const ENV_SETTINGS: Record<
  AppEnv,
  {
    nameSuffix: string;
    bundleSuffix: string;
    defaultApiUrl: string;
    enableDebugLogs: boolean;
  }
> = {
  development: {
    nameSuffix: ' (Dev)',
    bundleSuffix: '.dev',
    defaultApiUrl: 'https://aimall24.com/api',
    enableDebugLogs: true,
  },
  preview: {
    nameSuffix: ' (Preview)',
    bundleSuffix: '.preview',
    defaultApiUrl: 'https://aimall24.com/api',
    enableDebugLogs: true,
  },
  production: {
    nameSuffix: '',
    bundleSuffix: '',
    defaultApiUrl: 'https://aimall24.com/api',
    enableDebugLogs: false,
  },
};

function resolveAppEnv(): AppEnv {
  const raw = (process.env.APP_ENV || 'development').toLowerCase();
  if (raw === 'preview' || raw === 'production') {
    return raw;
  }
  return 'development';
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const appEnv = resolveAppEnv();
  const envCfg = ENV_SETTINGS[appEnv];
  const baseExpo = baseConfig.expo as ExpoConfig;

  const parsedBuildNumber = Number.parseInt(
    process.env.BUILD_NUMBER || '1',
    10
  );
  const buildNumber =
    Number.isFinite(parsedBuildNumber) && parsedBuildNumber > 0
      ? parsedBuildNumber
      : 1;

  const apiBaseUrl = process.env.API_BASE_URL || envCfg.defaultApiUrl;
  const baseBundleId = baseExpo.ios?.bundleIdentifier || 'com.aimall.app';
  const basePackage = baseExpo.android?.package || 'com.aimall.app';
  const androidClientId = (
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || ''
  ).trim();
  const googleReversedScheme = androidClientId
    ? `com.googleusercontent.apps.${androidClientId.replace('.apps.googleusercontent.com', '')}`
    : '';
  const baseScheme = baseExpo.scheme || 'aimall';
  const baseSchemes = Array.isArray(baseScheme) ? baseScheme : [baseScheme];
  const appPackageScheme = `${basePackage}${envCfg.bundleSuffix}`;
  const schemes: string[] = Array.from(
    new Set([
      ...baseSchemes,
      appPackageScheme,
      ...(googleReversedScheme ? [googleReversedScheme] : []),
    ])
  );

  return {
    ...config,
    ...baseExpo,
    scheme: schemes,
    name: `${baseExpo.name}${envCfg.nameSuffix}`,
    version: baseExpo.version,
    ios: {
      ...baseExpo.ios,
      bundleIdentifier: `${baseBundleId}${envCfg.bundleSuffix}`,
      buildNumber: String(buildNumber),
      associatedDomains: ['applinks:aimall24.com', 'applinks:www.aimall24.com'],
    },
    android: {
      ...baseExpo.android,
      package: basePackage,
      versionCode: buildNumber,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            {
              scheme: 'https',
              host: 'aimall24.com',
              pathPrefix: '/reset-password',
            },
            {
              scheme: 'https',
              host: 'aimall24.com',
              pathPrefix: '/signup',
            },
            {
              scheme: 'https',
              host: 'aimall24.com',
              pathPrefix: '/login',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    extra: {
      appEnv,
      apiBaseUrl,
      assetBaseUrl: process.env.ASSET_BASE_URL || 'https://aimall24.com',
      enableDebugLogs: envCfg.enableDebugLogs,
      buildNumber,
    },
    plugins: [
      ...(baseExpo.plugins || []),
      'expo-web-browser',
      'expo-secure-store',
      './plugins/withAndroidBuildVariants',
    ],
  };
};
