// src/components/TopHeader.tsx
import React from 'react';
import {
  Image,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { User } from 'lucide-react-native';
import { IS_PROD } from '../config/env';

interface TopHeaderProps {
  onOpenProfile: () => void;
}

export default function TopHeader({ onOpenProfile }: TopHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="bg-vaultSurface border-b border-vaultBorder px-3.5 pb-2.5"
      style={{ paddingTop: Math.max(insets.top, 10) + 6 }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <Image
            source={require('../../assets/icon.png')}
            className="w-[34px] h-[34px] rounded-[10px] overflow-hidden"
            resizeMode="cover"
          />
          <View className="flex-row items-center gap-2">
            <Text className="text-white font-extrabold text-base">
              MotoVault
            </Text>
            <View
              className={`px-[7px] py-[2px] rounded-[6px] border ${
                IS_PROD
                  ? 'bg-emerald-500/15 border-emerald-400/35'
                  : 'bg-amber-500/15 border-amber-400/35'
              }`}
            >
              <Text
                className={`text-[10px] font-extrabold tracking-[0.4px] ${
                  IS_PROD ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {IS_PROD ? 'PROD' : 'TEST'}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          className="w-9 h-9 rounded-[11px] bg-vaultBg border border-vaultBorder justify-center items-center"
          onPress={onOpenProfile}
          activeOpacity={0.75}
        >
          <User color="#38bdf8" size={18} />
        </TouchableOpacity>
      </View>
    </View>
  );
}