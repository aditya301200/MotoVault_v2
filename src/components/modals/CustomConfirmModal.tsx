// src/components/modals/CustomConfirmModal.tsx
import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { AlertTriangle, LogOut, Trash2 } from 'lucide-react-native';

export type ConfirmVariant = 'soft-delete' | 'full-delete' | 'logout' | 'warning';

interface CustomConfirmModalProps {
  visible: boolean;
  variant: ConfirmVariant;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function CustomConfirmModal({
  visible,
  variant,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: CustomConfirmModalProps) {
  if (!visible) return null;

  const isDanger = variant === 'full-delete' || variant === 'logout';
  const accentColor = isDanger ? '#f43f5e' : '#f59e0b';

  const renderIcon = () => {
    switch (variant) {
      case 'logout':
        return <LogOut color={accentColor} size={24} />;
      case 'full-delete':
        return <AlertTriangle color={accentColor} size={24} />;
      default:
        return <Trash2 color={accentColor} size={24} />;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 bg-vaultBg/85 justify-center items-center p-5">
        <View
          className={`w-full max-w-[360px] bg-vaultSurface border rounded-[24px] p-[22px] items-center ${
            isDanger ? 'border-rose-500/35' : 'border-amber-500/35'
          }`}
        >
          <View
            className={`w-[52px] h-[52px] rounded-2xl justify-center items-center mb-3.5 ${
              isDanger ? 'bg-rose-500/15' : 'bg-amber-500/15'
            }`}
          >
            {renderIcon()}
          </View>

          <Text className="text-white text-[17px] font-extrabold text-center">
            {title}
          </Text>
          <Text className="text-slate-400 text-[13px] text-center mt-2 leading-[19px]">
            {message}
          </Text>

          <View className="flex-row gap-2.5 w-full mt-5">
            <TouchableOpacity
              className="flex-1 py-3 rounded-[14px] bg-vaultBg border border-slate-700 items-center"
              onPress={onCancel}
              activeOpacity={0.8}
            >
              <Text className="text-slate-300 text-[13px] font-bold">
                {cancelLabel}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="py-3 rounded-[14px] items-center"
              style={{ flex: 1.2, backgroundColor: accentColor }}
              onPress={onConfirm}
              activeOpacity={0.85}
            >
              <Text
                className={`text-[13px] font-black ${
                  isDanger ? 'text-white' : 'text-vaultBg'
                }`}
              >
                {confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}