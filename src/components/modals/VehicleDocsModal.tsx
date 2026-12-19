// src/components/modals/VehicleDocsModal.tsx
import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { X, RotateCcw } from 'lucide-react-native';
import { VehicleDocs } from '../../types/motovault';
import MobileSingleDatePicker from '../MobileSingleDatePicker';

interface VehicleDocsModalProps {
  visible: boolean;
  onClose: () => void;
  docs: VehicleDocs;
  onSave: (updated: Partial<VehicleDocs>) => Promise<void> | void;
}

export default function VehicleDocsModal({
  visible,
  onClose,
  docs,
  onSave,
}: VehicleDocsModalProps) {
  const [form, setForm] = useState<VehicleDocs>(docs);

  useEffect(() => {
    if (visible) {
      setForm(docs);
    }
  }, [visible, docs]);

  if (!visible) return null;

  const renderPickerField = (
    label: string,
    field: keyof Pick<
      VehicleDocs,
      'apache_puc' | 'apache_insurance' | 'jupiter_puc' | 'jupiter_insurance'
    >
  ) => (
    <View className="gap-[5px]">
      <View className="flex-row justify-between items-center">
        <Text className="text-slate-300 text-xs font-semibold">{label}</Text>
        {form[field] ? (
          <TouchableOpacity
            onPress={() => setForm((prev) => ({ ...prev, [field]: '' }))}
          >
            <RotateCcw color="#94a3b8" size={13} />
          </TouchableOpacity>
        ) : null}
      </View>
      <MobileSingleDatePicker
        value={form[field]}
        onChange={(iso) => setForm((prev) => ({ ...prev, [field]: iso }))}
        placeholder="Pick expiry date"
      />
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-vaultBg/85 justify-end">
        <View className="bg-vaultSurface border-t border-vaultBorder rounded-t-[24px] max-h-[88%] p-4">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white text-base font-extrabold">
              PUC & Insurance Expiry Dates
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="p-1.5 rounded-[10px] bg-vaultBg"
            >
              <X color="#94a3b8" size={18} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerClassName="gap-2.5 pb-3"
            showsVerticalScrollIndicator={false}
          >
            <Text className="text-sky-300 text-xs font-extrabold mt-0.5">
              Apache RTR 160 4V
            </Text>
            {renderPickerField('PUC Expiry Date', 'apache_puc')}
            {renderPickerField('Insurance Expiry Date', 'apache_insurance')}

            <Text className="text-purple-300 text-xs font-extrabold mt-2">
              Abhijit's Jupiter
            </Text>
            {renderPickerField('PUC Expiry Date', 'jupiter_puc')}
            {renderPickerField('Insurance Expiry Date', 'jupiter_insurance')}
          </ScrollView>

          <View className="flex-row gap-2.5 pt-2.5 border-t border-vaultBorder">
            <TouchableOpacity
              className="flex-1 py-3 rounded-[13px] bg-vaultBg border border-slate-700 items-center"
              onPress={onClose}
            >
              <Text className="text-slate-300 text-[13px] font-bold">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="py-3 rounded-[13px] bg-vaultAmber items-center"
              style={{ flex: 1.4 }}
              onPress={async () => {
                await onSave(form);
                onClose();
              }}
            >
              <Text className="text-vaultBg text-[13px] font-black">
                Save Dates
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}