// src/components/QuickActionMenu.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Fuel,
  Wrench,
  Upload,
  Download,
  BellRing,
  FileJson,
  X,
} from 'lucide-react-native';
import { ALLOW_WRITES } from '../config/env';

interface QuickActionMenuProps {
  visible: boolean;
  onClose: () => void;
  onAddFuel: () => void;
  onAddMaintenance: () => void;
  onImportExcel: () => void;
  onExportExcel: () => void;
  onExportJsonBackup: () => void;
  onSyncReminders: () => void;
}

export default function QuickActionMenu({
  visible,
  onClose,
  onAddFuel,
  onAddMaintenance,
  onImportExcel,
  onExportExcel,
  onExportJsonBackup,
  onSyncReminders,
}: QuickActionMenuProps) {
  const insets = useSafeAreaInsets();
  const [rendered, setRendered] = useState(visible);
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (rendered) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [visible, rendered, slideAnim]);

  if (!rendered) return null;

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [260, 0],
  });

  const opacity = slideAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 1, 1],
  });

  const triggerAfterClose = (fn: () => void) => {
    onClose();
    setTimeout(fn, 170);
  };

  const bottomOffset = Math.max(insets.bottom, 10) + 74;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-0"
      style={{ zIndex: 40 }}
    >
      <Pressable className="absolute inset-0" onPress={onClose} />

      <Animated.View
        className="absolute left-3.5 right-3.5"
        style={{
          bottom: bottomOffset,
          opacity,
          transform: [{ translateY }],
          zIndex: 41,
        }}
      >
        <View
          className="bg-vaultSurface border border-slate-700 rounded-[24px] p-4"
          style={{ elevation: 8 }}
        >
          <View className="flex-row justify-between items-start mb-3.5">
            <View>
              <Text className="text-white text-base font-extrabold">
                Quick Actions
              </Text>
              <Text className="text-slate-400 text-[11px] mt-0.5">
                Logs, spreadsheets, JSON backup & reminders
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="p-1.5 rounded-[10px] bg-vaultBg"
            >
              <X color="#94a3b8" size={18} />
            </TouchableOpacity>
          </View>

          <View className="flex-row flex-wrap justify-between gap-y-2.5">
            {ALLOW_WRITES && (
              <>
                <TouchableOpacity
                  className="w-[48.4%] bg-vaultBg border border-vaultBorder rounded-2xl p-3 gap-1"
                  onPress={() => triggerAfterClose(onAddFuel)}
                >
                  <Fuel color="#f59e0b" size={20} />
                  <Text className="text-slate-50 text-[13px] font-bold mt-1">
                    Add Fuel Log
                  </Text>
                  <Text className="text-slate-500 text-[11px]">
                    Trip B or Odometer
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className="w-[48.4%] bg-vaultBg border border-vaultBorder rounded-2xl p-3 gap-1"
                  onPress={() => triggerAfterClose(onAddMaintenance)}
                >
                  <Wrench color="#38bdf8" size={20} />
                  <Text className="text-slate-50 text-[13px] font-bold mt-1">
                    Add Service
                  </Text>
                  <Text className="text-slate-500 text-[11px]">
                    Oil, puncture, or service
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className="w-[48.4%] bg-vaultBg border border-vaultBorder rounded-2xl p-3 gap-1"
                  onPress={() => triggerAfterClose(onImportExcel)}
                >
                  <Upload color="#34d399" size={20} />
                  <Text className="text-slate-50 text-[13px] font-bold mt-1">
                    Import Excel
                  </Text>
                  <Text className="text-slate-500 text-[11px]">
                    Dedupe & load rows
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              className="w-[48.4%] bg-vaultBg border border-vaultBorder rounded-2xl p-3 gap-1"
              onPress={() => triggerAfterClose(onExportExcel)}
            >
              <Download color="#c084fc" size={20} />
              <Text className="text-slate-50 text-[13px] font-bold mt-1">
                Export .xlsx
              </Text>
              <Text className="text-slate-500 text-[11px]">
                Choose save folder
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-[48.4%] bg-vaultBg border border-vaultBorder rounded-2xl p-3 gap-1"
              onPress={() => triggerAfterClose(onExportJsonBackup)}
            >
              <FileJson color="#38bdf8" size={20} />
              <Text className="text-slate-50 text-[13px] font-bold mt-1">
                JSON Backup
              </Text>
              <Text className="text-slate-500 text-[11px]">
                Full data snapshot
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-[48.4%] bg-vaultBg border border-vaultBorder rounded-2xl p-3 gap-1"
              onPress={() => triggerAfterClose(onSyncReminders)}
            >
              <BellRing color="#fbbf24" size={20} />
              <Text className="text-slate-50 text-[13px] font-bold mt-1">
                Sync Reminders
              </Text>
              <Text className="text-slate-500 text-[11px]">
                PUC & Insurance
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}