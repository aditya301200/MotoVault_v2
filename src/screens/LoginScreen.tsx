// src/screens/LoginScreen.tsx
import React from 'react';
import {
  Image,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShieldCheck, AlertTriangle } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { APP_ENV, IS_PROD, validateEnv } from '../config/env';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { loginWithGoogle, authLoading, authError, sessionExpired } = useAuth();
  const missingEnv = validateEnv();

  return (
    <View
      className="flex-1 bg-vaultBg justify-center px-5"
      style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}
    >
      <View className="bg-vaultSurface border border-vaultBorder rounded-[28px] p-6 gap-4">
        <View className="items-center gap-2.5">
          <Image
            source={require('../../assets/icon.png')}
            className="w-20 h-20 rounded-[22px] overflow-hidden"
            resizeMode="cover"
          />
          <View className="flex-row items-center gap-2">
            <Text className="text-white text-2xl font-black">MotoVault</Text>
            <View
              className={`px-2 py-0.5 rounded-md border ${
                IS_PROD
                  ? 'bg-emerald-500/15 border-emerald-400/35'
                  : 'bg-amber-500/15 border-amber-400/35'
              }`}
            >
              <Text
                className={`text-[10px] font-extrabold ${
                  IS_PROD ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {APP_ENV.toUpperCase()}
              </Text>
            </View>
          </View>
          <Text className="text-slate-400 text-xs text-center leading-[18px]">
            Fuel logs, HDFC IndianOil FP caps, Abhijit's Jupiter settlements,
            and PUC/Insurance tracking.
          </Text>
        </View>

        {sessionExpired && (
          <View className="bg-amber-500/15 border border-amber-400/40 rounded-2xl p-3 flex-row items-center gap-2.5">
            <AlertTriangle color="#fbbf24" size={18} />
            <Text className="text-amber-200 text-xs flex-1">
              Signed out after 15 days of inactivity. Sign in again to sync.
            </Text>
          </View>
        )}

        {missingEnv.length > 0 && (
          <View className="bg-rose-500/15 border border-rose-500/40 rounded-2xl p-3 gap-1">
            <Text className="text-rose-300 text-xs font-extrabold">
              Missing build configuration
            </Text>
            <Text className="text-rose-200 text-[11px]">
              {missingEnv.join(', ')}
            </Text>
          </View>
        )}

        {authError ? (
          <View className="bg-rose-500/15 border border-rose-500/40 rounded-2xl p-3">
            <Text className="text-rose-300 text-xs font-semibold">
              {authError}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          className="bg-vaultAmber py-3.5 px-4 rounded-2xl flex-row items-center justify-center gap-2.5 mt-1"
          onPress={loginWithGoogle}
          disabled={authLoading || missingEnv.length > 0}
          activeOpacity={0.85}
        >
          {authLoading ? (
            <ActivityIndicator size="small" color="#020617" />
          ) : (
            <ShieldCheck color="#020617" size={20} />
          )}
          <Text className="text-vaultBg text-sm font-black">
            {authLoading ? 'Signing in...' : 'Continue with Google'}
          </Text>
        </TouchableOpacity>

        <Text className="text-slate-500 text-[11px] text-center">
          {IS_PROD
            ? 'Connected to Production Supabase & RLS.'
            : 'Test build • Isolated sandbox & read-only write guard.'}
        </Text>
      </View>
    </View>
  );
}