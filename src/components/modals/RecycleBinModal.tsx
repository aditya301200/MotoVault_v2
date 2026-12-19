// src/components/modals/RecycleBinModal.tsx
import React from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { RotateCcw, Trash2, X } from 'lucide-react-native';
import { VehicleLogRow } from '../../types/motovault';
import { ALLOW_WRITES } from '../../config/env';
import { formatDisplayDate, normalizeDate } from '../../utils/calculations';

interface RecycleBinModalProps {
  visible: boolean;
  onClose: () => void;
  deletedLogs: VehicleLogRow[];
  onRestore: (id: string) => Promise<void>;
  onRestoreAll: () => Promise<void>;
  onPermanentDelete: (id: string) => Promise<void>;
  onPermanentDeleteAll: () => Promise<void>;
}

export default function RecycleBinModal({
  visible,
  onClose,
  deletedLogs,
  onRestore,
  onRestoreAll,
  onPermanentDelete,
  onPermanentDeleteAll,
}: RecycleBinModalProps) {
  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-vaultBg/85 justify-end">
        <View className="bg-vaultSurface border-t border-vaultBorder rounded-t-[24px] max-h-[85%] p-4 gap-3">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-white text-base font-extrabold">
                3-Day Recycle Bin ({deletedLogs.length})
              </Text>
              <Text className="text-slate-500 text-[11px] mt-0.5">
                Entries auto-purge after 72 hours
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="p-1.5 rounded-[10px] bg-vaultBg"
            >
              <X color="#94a3b8" size={18} />
            </TouchableOpacity>
          </View>

          {ALLOW_WRITES && deletedLogs.length > 0 && (
            <View className="flex-row gap-2.5">
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center gap-1.5 bg-emerald-500 py-[9px] rounded-xl"
                onPress={onRestoreAll}
              >
                <RotateCcw color="#020617" size={13} />
                <Text className="text-vaultBg text-xs font-extrabold">
                  Restore All
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center gap-1.5 bg-rose-500 py-[9px] rounded-xl"
                onPress={onPermanentDeleteAll}
              >
                <Trash2 color="#ffffff" size={13} />
                <Text className="text-white text-xs font-extrabold">
                  Delete All
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <ScrollView contentContainerClassName="gap-2 pb-6">
            {deletedLogs.length === 0 ? (
              <Text className="text-slate-500 text-xs text-center p-6">
                Recycle Bin is empty.
              </Text>
            ) : (
              deletedLogs.map((item) => (
                <View
                  key={item.id}
                  className="bg-vaultBg border border-vaultBorder rounded-[14px] p-[11px] flex-row items-center justify-between gap-2"
                >
                  <View className="flex-1">
                    <Text className="text-white text-xs font-bold">
                      {formatDisplayDate(normalizeDate(item.log_date))} •{' '}
                      {item.vehicle}
                    </Text>
                    <Text className="text-slate-400 text-[11px] mt-0.5">
                      ₹{Number(item.total_cost || 0).toFixed(2)} •{' '}
                      {item.entry_type === 'maintenance'
                        ? item.service_type || 'Service'
                        : `${item.litres || 0} L`}
                    </Text>
                  </View>

                  {ALLOW_WRITES && (
                    <View className="flex-row gap-2">
                      <TouchableOpacity
                        className="p-2 rounded-[10px] bg-emerald-500/15"
                        onPress={() => onRestore(item.id)}
                      >
                        <RotateCcw color="#34d399" size={15} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        className="p-2 rounded-[10px] bg-rose-500/15"
                        onPress={() => onPermanentDelete(item.id)}
                      >
                        <Trash2 color="#fb7185" size={15} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}