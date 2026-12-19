// src/components/UndoToast.tsx
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { RotateCcw } from 'lucide-react-native';

interface UndoToastProps {
  label: string | null;
  onUndo: () => void;
  bottomOffset?: number;
}

export default function UndoToast({
  label,
  onUndo,
  bottomOffset = 92,
}: UndoToastProps) {
  if (!label) return null;

  return (
    <View
      className="absolute left-3.5 right-3.5 bg-vaultSurface border border-slate-700 rounded-2xl py-2.5 px-3.5 flex-row items-center justify-between gap-2.5"
      style={{ bottom: bottomOffset, zIndex: 80, elevation: 8 }}
    >
      <Text className="text-slate-100 text-xs flex-1" numberOfLines={1}>
        {label}
      </Text>
      <TouchableOpacity
        className="bg-vaultAmber py-1.5 px-[11px] rounded-[10px] flex-row items-center gap-[5px]"
        onPress={onUndo}
        activeOpacity={0.85}
      >
        <RotateCcw color="#020617" size={14} />
        <Text className="text-vaultBg text-xs font-extrabold">Undo</Text>
      </TouchableOpacity>
    </View>
  );
}