// src/components/modals/AbhijitSettlementModal.tsx
import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { X, Pencil, Trash2, RotateCcw } from 'lucide-react-native';
import {
  PartialPayment,
  SettlementCycle,
  SettlementMode,
} from '../../types/motovault';
import { ALLOW_WRITES } from '../../config/env';
import { formatDisplayDate, getTodayISTISO } from '../../utils/calculations';
import MobileSingleDatePicker from '../MobileSingleDatePicker';

interface AbhijitSettlementModalProps {
  visible: boolean;
  onClose: () => void;
  stats: {
    unsettledLogs: Array<{ id: string }>;
    partialPayments: PartialPayment[];
    settlementHistory: SettlementCycle[];
    count: number;
    grossTotal: number;
    totalFP: number;
    roundedFP: number;
    fpDiscount: number;
    netTotal: number;
    totalPartialPaid: number;
    remainingNetDue: number;
    remainingGrossDue: number;
    dateRangeLabel: string;
  };
  onAddPartial: (
    amount: number,
    note: string,
    isoDate: string
  ) => Promise<void>;
  onUpdatePartial: (
    id: string,
    amount: number,
    note: string,
    isoDate: string
  ) => Promise<void>;
  onDeletePartial: (id: string) => Promise<void>;
  onSettleCycle: (
    logIds: string[],
    amount: number,
    mode: SettlementMode,
    dateRangeLabel: string,
    activeBits: PartialPayment[],
    paidDate?: string
  ) => Promise<void>;
  onRevertCycle: (cycle: SettlementCycle) => Promise<void>;
}

export default function AbhijitSettlementModal({
  visible,
  onClose,
  stats,
  onAddPartial,
  onUpdatePartial,
  onDeletePartial,
  onSettleCycle,
  onRevertCycle,
}: AbhijitSettlementModalProps) {
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [dateInput, setDateInput] = useState(getTodayISTISO());
  const [editingPartialId, setEditingPartialId] = useState<string | null>(null);
  const [paidDate, setPaidDate] = useState(getTodayISTISO());
  const [busy, setBusy] = useState(false);

  if (!visible) return null;

  const resetPartialForm = () => {
    setAmountInput('');
    setNoteInput('');
    setDateInput(getTodayISTISO());
    setEditingPartialId(null);
  };

  const handleSavePartial = async () => {
    const amt = Number(amountInput);
    if (!amt || amt <= 0) return;
    setBusy(true);
    try {
      if (editingPartialId) {
        await onUpdatePartial(
          editingPartialId,
          amt,
          noteInput.trim() || 'Partial payment',
          dateInput
        );
      } else {
        await onAddPartial(amt, noteInput.trim() || 'Partial payment', dateInput);
      }
      resetPartialForm();
    } finally {
      setBusy(false);
    }
  };

  const startEditPartial = (p: PartialPayment) => {
    setEditingPartialId(p.id);
    setAmountInput(String(p.amount));
    setNoteInput(p.note || '');
    setDateInput(p.iso_date || getTodayISTISO());
  };

  const handleSettle = async (mode: SettlementMode) => {
    const ids = stats.unsettledLogs.map((l) => l.id);
    if (!ids.length) return;
    const settleAmount =
      mode === 'net'
        ? stats.remainingNetDue
        : stats.remainingGrossDue;

    setBusy(true);
    try {
      await onSettleCycle(
        ids,
        settleAmount,
        mode,
        stats.dateRangeLabel,
        stats.partialPayments,
        paidDate
      );
      resetPartialForm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-vaultBg/85 justify-end">
        <View className="bg-vaultSurface border-t border-vaultBorder rounded-t-[24px] max-h-[92%] p-4 gap-3">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-white text-base font-extrabold">
                Abhijit Jupiter Settlement
              </Text>
              <Text className="text-slate-400 text-[11px] mt-0.5">
                {stats.count} unsettled fills • {stats.dateRangeLabel}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="p-1.5 rounded-[10px] bg-vaultBg"
            >
              <X color="#94a3b8" size={18} />
            </TouchableOpacity>
          </View>

          <View className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3 gap-1">
            <Text className="text-slate-300 text-xs">
              Gross: <Text className="text-white font-bold">₹{stats.grossTotal}</Text> • FP Discount:{' '}
              <Text className="text-emerald-400 font-bold">
                -₹{stats.fpDiscount} ({stats.roundedFP} FP)
              </Text>
            </Text>
            <Text className="text-slate-300 text-xs">
              Partial Paid:{' '}
              <Text className="text-sky-300 font-bold">
                ₹{stats.totalPartialPaid}
              </Text>
            </Text>
            <Text className="text-amber-400 text-[13px] font-black mt-0.5">
              Remaining Net Due: ₹{stats.remainingNetDue} (Gross: ₹
              {stats.remainingGrossDue})
            </Text>
          </View>

          <ScrollView
            contentContainerClassName="gap-3 pb-6"
            showsVerticalScrollIndicator={false}
          >
            {ALLOW_WRITES && (
              <View className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3 gap-2.5">
                <Text className="text-white text-xs font-bold">
                  {editingPartialId
                    ? 'Edit Partial Payment'
                    : 'Record Partial Payment'}
                </Text>
                <View className="flex-row gap-2">
                  <TextInput
                    value={amountInput}
                    onChangeText={setAmountInput}
                    keyboardType="numeric"
                    placeholder="Amount (₹)"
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
                  placeholder="Note (e.g., UPI advance)"
                  placeholderTextColor="#64748b"
                  className="bg-vaultSurface border border-vaultBorder rounded-xl px-3 py-2 text-white text-xs"
                />
                <View className="flex-row gap-2">
                  {editingPartialId && (
                    <TouchableOpacity
                      className="flex-1 py-2.5 rounded-xl bg-slate-800 items-center"
                      onPress={resetPartialForm}
                      disabled={busy}
                    >
                      <Text className="text-slate-300 text-xs font-bold">
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    className="py-2.5 rounded-xl bg-sky-500 items-center"
                    style={{ flex: 1.5 }}
                    onPress={handleSavePartial}
                    disabled={busy}
                  >
                    <Text className="text-vaultBg text-xs font-black">
                      {busy
                        ? 'Saving...'
                        : editingPartialId
                          ? 'Update Partial'
                          : 'Add Partial'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {stats.partialPayments.length > 0 && (
              <View className="gap-2">
                <Text className="text-slate-300 text-xs font-bold">
                  Active Partial Payments
                </Text>
                {stats.partialPayments.map((p) => (
                  <View
                    key={p.id}
                    className="bg-vaultBg border border-vaultBorder rounded-[12px] p-2.5 flex-row items-center justify-between gap-2"
                  >
                    <View className="flex-1">
                      <Text className="text-white text-xs font-bold">
                        ₹{p.amount} • {formatDisplayDate(p.iso_date)}
                      </Text>
                      <Text className="text-slate-400 text-[11px]">
                        {p.note || 'Partial payment'}
                      </Text>
                    </View>
                    {ALLOW_WRITES && (
                      <View className="flex-row gap-1.5">
                        <TouchableOpacity
                          className="p-1.5 rounded-[9px] bg-sky-500/15"
                          onPress={() => startEditPartial(p)}
                        >
                          <Pencil color="#38bdf8" size={13} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          className="p-1.5 rounded-[9px] bg-rose-500/15"
                          onPress={() => onDeletePartial(p.id)}
                        >
                          <Trash2 color="#fb7185" size={13} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}

            {ALLOW_WRITES && stats.count > 0 && (
              <View className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3 gap-2.5">
                <Text className="text-white text-xs font-bold">
                  Settle Current Cycle
                </Text>
                <MobileSingleDatePicker
                  value={paidDate}
                  onChange={setPaidDate}
                  placeholder="Settlement date"
                />
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 items-center"
                    onPress={() => handleSettle('net')}
                    disabled={busy}
                  >
                    <Text className="text-vaultBg text-xs font-black">
                      Settle Net (₹{stats.remainingNetDue})
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="flex-1 py-2.5 rounded-xl bg-vaultAmber items-center"
                    onPress={() => handleSettle('gross')}
                    disabled={busy}
                  >
                    <Text className="text-vaultBg text-xs font-black">
                      Settle Gross (₹{stats.remainingGrossDue})
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View className="gap-2">
              <Text className="text-slate-300 text-xs font-bold">
                Settlement History ({stats.settlementHistory.length})
              </Text>
              {stats.settlementHistory.length === 0 ? (
                <Text className="text-slate-500 text-xs text-center py-3">
                  No past settlements yet.
                </Text>
              ) : (
                stats.settlementHistory.map((cycle) => (
                  <View
                    key={cycle.id}
                    className="bg-vaultBg border border-vaultBorder rounded-[12px] p-2.5 flex-row items-center justify-between gap-2"
                  >
                    <View className="flex-1">
                      <Text className="text-white text-xs font-bold">
                        ₹{cycle.amount} • {cycle.settled_date}
                      </Text>
                      <Text className="text-slate-400 text-[11px]">
                        {cycle.log_count} fills • {cycle.date_range} •{' '}
                        {cycle.mode === 'net' ? 'Net' : 'Gross'}
                      </Text>
                    </View>
                    {ALLOW_WRITES && (
                      <TouchableOpacity
                        className="p-2 rounded-[10px] bg-amber-500/15"
                        onPress={() => onRevertCycle(cycle)}
                      >
                        <RotateCcw color="#fbbf24" size={14} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}