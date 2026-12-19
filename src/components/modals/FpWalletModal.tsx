// src/components/modals/FpWalletModal.tsx
import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { X, Pencil, Trash2 } from 'lucide-react-native';
import { FpRedemption } from '../../types/motovault';
import { ALLOW_WRITES } from '../../config/env';
import {
  FP_RATE,
  formatDisplayDate,
  getTodayISTISO,
} from '../../utils/calculations';
import MobileSingleDatePicker from '../MobileSingleDatePicker';

interface FpWalletModalProps {
  visible: boolean;
  onClose: () => void;
  walletStats: {
    totalEarnedFP: number;
    totalRedeemedFP: number;
    availableFP: number;
    availableRoundedFP: number;
    availableRupees: number;
    redemptions: FpRedemption[];
  };
  onAddRedemption: (
    fp: number,
    note: string,
    isoDate: string
  ) => Promise<void>;
  onUpdateRedemption: (
    id: string,
    fp: number,
    note: string,
    isoDate: string
  ) => Promise<void>;
  onDeleteRedemption: (id: string) => Promise<void>;
}

export default function FpWalletModal({
  visible,
  onClose,
  walletStats,
  onAddRedemption,
  onUpdateRedemption,
  onDeleteRedemption,
}: FpWalletModalProps) {
  const [fpInput, setFpInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [dateInput, setDateInput] = useState(getTodayISTISO());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!visible) return null;

  const resetForm = () => {
    setFpInput('');
    setNoteInput('');
    setDateInput(getTodayISTISO());
    setEditingId(null);
  };

  const handleSave = async () => {
    const fp = Number(fpInput);
    if (!fp || fp <= 0) return;
    setBusy(true);
    try {
      if (editingId) {
        await onUpdateRedemption(
          editingId,
          fp,
          noteInput.trim() || 'FP Redemption',
          dateInput
        );
      } else {
        await onAddRedemption(fp, noteInput.trim() || 'FP Redemption', dateInput);
      }
      resetForm();
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item: FpRedemption) => {
    setEditingId(item.id);
    setFpInput(String(item.fp));
    setNoteInput(item.note || '');
    setDateInput(item.iso_date || getTodayISTISO());
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-vaultBg/85 justify-end">
        <View className="bg-vaultSurface border-t border-vaultBorder rounded-t-[24px] max-h-[90%] p-4 gap-3">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-white text-base font-extrabold">
                Fuel Points Wallet
              </Text>
              <Text className="text-slate-400 text-[11px] mt-0.5">
                1 FP = ₹{FP_RATE} • Earned {walletStats.totalEarnedFP} • Redeemed{' '}
                {walletStats.totalRedeemedFP}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="p-1.5 rounded-[10px] bg-vaultBg"
            >
              <X color="#94a3b8" size={18} />
            </TouchableOpacity>
          </View>

          <View className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3 flex-row justify-between items-center">
            <Text className="text-slate-300 text-xs font-semibold">
              Available Balance
            </Text>
            <Text className="text-amber-400 text-sm font-black">
              {walletStats.availableFP} FP (₹{walletStats.availableRupees})
            </Text>
          </View>

          {ALLOW_WRITES && (
            <View className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3 gap-2.5">
              <Text className="text-white text-xs font-bold">
                {editingId ? 'Edit Redemption' : 'Log FP Redemption'}
              </Text>

              <View className="flex-row gap-2">
                <TextInput
                  value={fpInput}
                  onChangeText={setFpInput}
                  keyboardType="numeric"
                  placeholder="FP redeemed"
                  placeholderTextColor="#64748b"
                  className="flex-1 bg-vaultSurface border border-vaultBorder rounded-xl px-3 py-2 text-white text-xs"
                />
                <View className="flex-1">
                  <MobileSingleDatePicker
                    value={dateInput}
                    onChange={setDateInput}
                  />
                </View>
              </View>

              <TextInput
                value={noteInput}
                onChangeText={setNoteInput}
                placeholder="Note (e.g., Statement credit / Voucher)"
                placeholderTextColor="#64748b"
                className="bg-vaultSurface border border-vaultBorder rounded-xl px-3 py-2 text-white text-xs"
              />

              <View className="flex-row gap-2">
                {editingId && (
                  <TouchableOpacity
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 items-center"
                    onPress={resetForm}
                    disabled={busy}
                  >
                    <Text className="text-slate-300 text-xs font-bold">
                      Cancel
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  className="py-2.5 rounded-xl bg-vaultAmber items-center"
                  style={{ flex: 1.5 }}
                  onPress={handleSave}
                  disabled={busy}
                >
                  <Text className="text-vaultBg text-xs font-black">
                    {busy
                      ? 'Saving...'
                      : editingId
                        ? 'Update Redemption'
                        : 'Add Redemption'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <ScrollView
            contentContainerClassName="gap-2 pb-6"
            showsVerticalScrollIndicator={false}
          >
            {walletStats.redemptions.length === 0 ? (
              <Text className="text-slate-500 text-xs text-center p-5">
                No redemptions logged yet.
              </Text>
            ) : (
              walletStats.redemptions.map((item) => (
                <View
                  key={item.id}
                  className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3 flex-row items-center justify-between gap-2"
                >
                  <View className="flex-1">
                    <Text className="text-white text-xs font-bold">
                      {item.fp} FP (₹{item.rupee_value}) •{' '}
                      {formatDisplayDate(item.iso_date)}
                    </Text>
                    <Text className="text-slate-400 text-[11px] mt-0.5">
                      {item.note || 'Redemption'}
                    </Text>
                  </View>

                  {ALLOW_WRITES && (
                    <View className="flex-row gap-1.5">
                      <TouchableOpacity
                        className="p-2 rounded-[10px] bg-sky-500/15"
                        onPress={() => startEdit(item)}
                      >
                        <Pencil color="#38bdf8" size={14} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        className="p-2 rounded-[10px] bg-rose-500/15"
                        onPress={() => onDeleteRedemption(item.id)}
                      >
                        <Trash2 color="#fb7185" size={14} />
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