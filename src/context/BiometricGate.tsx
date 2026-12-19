// src/context/BiometricGate.tsx
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  AppState,
  AppStateStatus,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { Fingerprint, Lock } from 'lucide-react-native';
import { useAuth } from './AuthContext';

const BACKGROUND_LOCK_MS = 30 * 1000; // Auto-lock if in background > 30 seconds
const LAST_BACKGROUND_KEY = '@motovault_v2_last_background_ms_v1';

interface BiometricContextValue {
  lockNow: () => void;
}

const BiometricContext = createContext<BiometricContextValue | null>(null);

export function BiometricGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [locked, setLocked] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const backgroundedAtRef = useRef<number | null>(null);
  const initializedForUserRef = useRef<string | null>(null);

  const promptUnlock = useCallback(async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        setLocked(false);
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock MotoVault',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setLocked(false);
      } else {
        setErrorMsg('Authentication cancelled or failed.');
      }
    } catch {
      setErrorMsg('Could not verify device lock.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      initializedForUserRef.current = null;
      backgroundedAtRef.current = null;
      setLocked(false);
      return;
    }

    // Lock on every fresh app launch / after clearing from background
    if (initializedForUserRef.current !== user.id) {
      initializedForUserRef.current = user.id;
      setLocked(true);
    }

    const handleState = async (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        const now = Date.now();
        if (backgroundedAtRef.current === null) {
          backgroundedAtRef.current = now;
        }
        try {
          await AsyncStorage.setItem(LAST_BACKGROUND_KEY, String(now));
        } catch {
          // Ignore storage write errors
        }
      } else if (nextState === 'active') {
        const memLeftAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;

        let persistedLeftAt: number | null = null;
        try {
          const raw = await AsyncStorage.getItem(LAST_BACKGROUND_KEY);
          if (raw) persistedLeftAt = Number(raw);
          await AsyncStorage.removeItem(LAST_BACKGROUND_KEY);
        } catch {
          // Ignore storage read errors
        }

        const leftAt = memLeftAt ?? persistedLeftAt;
        if (leftAt !== null && Date.now() - leftAt >= BACKGROUND_LOCK_MS) {
          setLocked(true);
        }
      }
    };

    const sub = AppState.addEventListener('change', handleState);
    return () => sub.remove();
  }, [user]);

  useEffect(() => {
    if (user && locked && !busy) {
      promptUnlock();
    }
  }, [user, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const lockNow = useCallback(() => {
    if (user) setLocked(true);
  }, [user]);

  return (
    <BiometricContext.Provider value={{ lockNow }}>
      {children}

      {user && locked && (
        <View
          className="absolute inset-0 bg-vaultBg/95 justify-center items-center p-6"
          style={{ zIndex: 999 }}
        >
          <View className="w-full max-w-[360px] bg-vaultSurface border border-vaultBorder rounded-3xl p-6 items-center">
            <View className="w-14 h-14 rounded-2xl bg-vaultAmber/15 justify-center items-center mb-3.5">
              <Lock color="#f59e0b" size={28} />
            </View>
            <Text className="text-lg font-extrabold text-white">
              MotoVault Auto-Locked
            </Text>
            <Text className="text-xs text-slate-400 text-center mt-1.5 leading-[18px]">
              App was in background for over 30 seconds. Unlock to continue.
            </Text>

            {errorMsg ? (
              <Text className="text-xs text-rose-400 text-center mt-2.5">
                {errorMsg}
              </Text>
            ) : null}

            <TouchableOpacity
              className="mt-5 bg-vaultAmber py-3 px-4 rounded-2xl flex-row items-center gap-2"
              onPress={promptUnlock}
              disabled={busy}
              activeOpacity={0.85}
            >
              <Fingerprint color="#020617" size={20} />
              <Text className="text-vaultBg font-extrabold text-[13px]">
                {busy ? 'Verifying...' : 'Unlock MotoVault'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </BiometricContext.Provider>
  );
}

export function useBiometric(): BiometricContextValue {
  const ctx = useContext(BiometricContext);
  if (!ctx) {
    throw new Error('useBiometric must be used inside BiometricGate');
  }
  return ctx;
}