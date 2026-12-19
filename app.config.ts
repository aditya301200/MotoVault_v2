// app.config.ts
import { ExpoConfig, ConfigContext } from 'expo/config';
import pkg from './package.json';

export default ({ config }: ConfigContext): ExpoConfig => {
  const appEnv =
    process.env.EXPO_PUBLIC_APP_ENV === 'production' ? 'production' : 'test';
  const isProd = appEnv === 'production';

  return {
    ...config,
    name: isProd ? 'MotoVault' : 'MotoVault (Test)',
    slug: 'motovault-v2',
    scheme: isProd ? 'motovault' : 'motovault-test',
    version: isProd
      ? pkg.version || '1.0.0'
      : (pkg as { testVersion?: string }).testVersion || pkg.version || '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'dark',
    android: {
      package: isProd
        ? 'com.aditya3012000.motovault'
        : 'com.aditya3012000.motovault.test',
      versionCode: isProd
        ? (pkg as { androidVersionCode?: number }).androidVersionCode || 1
        : (pkg as { testVersionCode?: number }).testVersionCode || 1,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#020617',
      },
      permissions: ['android.permission.REQUEST_INSTALL_PACKAGES'],
    },
    plugins: [
      '@react-native-google-signin/google-signin',
      'expo-local-authentication',
      'expo-notifications',
    ],
    extra: {
      appEnv,
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
      supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
      googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
      updateManifestUrl: process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL || '',
    },
  };
};