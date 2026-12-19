// src/components/tabs/ServiceTab.tsx
import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {
  BellRing,
  Calendar,
  Wrench,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { ProcessedFuelLog, VehicleDocs } from '../../types/motovault';
import { ALLOW_WRITES } from '../../config/env';
import { formatDisplayDate, isJupiterVehicle } from '../../utils/calculations';

interface ServiceTabProps {
  logsNewestFirst: ProcessedFuelLog[];
  docs: VehicleDocs;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenDocs: () => void;
  onSyncReminders: () => void;
  onEditLog: (log: ProcessedFuelLog) => void;
  onDeleteLog: (log: ProcessedFuelLog) => void;
}

function getDaysRemaining(isoDate?: string): {
  label: string;
  toneClass: string;
} {
  if (!isoDate) {
    return { label: 'Not set', toneClass: 'text-slate-400 bg-slate-800' };
  }
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) {
    return { label: isoDate, toneClass: 'text-slate-400 bg-slate-800' };
  }
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) {
    return {
      label: `Expired ${Math.abs(diffDays)}d ago`,
      toneClass: 'text-rose-400 bg-rose-500/15',
    };
  }
  if (diffDays <= 15) {
    return {
      label: `${diffDays}d left`,
      toneClass: 'text-amber-300 bg-amber-500/15',
    };
  }
  return {
    label: `${diffDays}d left`,
    toneClass: 'text-emerald-400 bg-emerald-500/15',
  };
}

export default function ServiceTab({
  logsNewestFirst,
  docs,
  refreshing,
  onRefresh,
  onOpenDocs,
  onSyncReminders,
  onEditLog,
  onDeleteLog,
}: ServiceTabProps) {
  const maintenanceLogs = useMemo(
    () => logsNewestFirst.filter((l) => l.entry_type === 'maintenance'),
    [logsNewestFirst]
  );

  const apachePuc = getDaysRemaining(docs.apache_puc);
  const apacheIns = getDaysRemaining(docs.apache_insurance);
  const jupiterPuc = getDaysRemaining(docs.jupiter_puc);
  const jupiterIns = getDaysRemaining(docs.jupiter_insurance);

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-3.5 pt-3 pb-28 gap-3"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#f59e0b"
          colors={['#f59e0b']}
        />
      }
    >
      {/* Documents & Reminders Header */}
      <View className="flex-row gap-2.5">
        <TouchableOpacity
          className="flex-1 bg-vaultSurface border border-vaultBorder rounded-2xl p-3 flex-row items-center justify-center gap-2"
          onPress={onOpenDocs}
        >
          <Calendar color="#fbbf24" size={16} />
          <Text className="text-white text-xs font-extrabold">Edit Dates</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 bg-vaultAmber rounded-2xl p-3 flex-row items-center justify-center gap-2"
          onPress={onSyncReminders}
        >
          <BellRing color="#020617" size={16} />
          <Text className="text-vaultBg text-xs font-black">Sync Alerts</Text>
        </TouchableOpacity>
      </View>

      {/* Apache RTR 160 4V Docs */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2.5">
        <Text className="text-sky-300 text-[13px] font-extrabold">
          Apache RTR 160 4V — Documents
        </Text>
        <View className="flex-row gap-2.5">
          <View className="flex-1 bg-vaultBg border border-vaultBorder rounded-xl p-2.5 gap-1">
            <Text className="text-slate-400 text-[10px] font-bold">PUC</Text>
            <Text className="text-white text-xs font-extrabold">
              {formatDisplayDate(docs.apache_puc) || 'Not set'}
            </Text>
            <Text
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded self-start ${apachePuc.toneClass}`}
            >
              {apachePuc.label}
            </Text>
          </View>
          <View className="flex-1 bg-vaultBg border border-vaultBorder rounded-xl p-2.5 gap-1">
            <Text className="text-slate-400 text-[10px] font-bold">
              INSURANCE
            </Text>
            <Text className="text-white text-xs font-extrabold">
              {formatDisplayDate(docs.apache_insurance) || 'Not set'}
            </Text>
            <Text
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded self-start ${apacheIns.toneClass}`}
            >
              {apacheIns.label}
            </Text>
          </View>
        </View>
      </View>

      {/* TVS Jupiter Docs */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2.5">
        <Text className="text-purple-300 text-[13px] font-extrabold">
          Abhijit's TVS Jupiter — Documents
        </Text>
        <View className="flex-row gap-2.5">
          <View className="flex-1 bg-vaultBg border border-vaultBorder rounded-xl p-2.5 gap-1">
            <Text className="text-slate-400 text-[10px] font-bold">PUC</Text>
            <Text className="text-white text-xs font-extrabold">
              {formatDisplayDate(docs.jupiter_puc) || 'Not set'}
            </Text>
            <Text
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded self-start ${jupiterPuc.toneClass}`}
            >
              {jupiterPuc.label}
            </Text>
          </View>
          <View className="flex-1 bg-vaultBg border border-vaultBorder rounded-xl p-2.5 gap-1">
            <Text className="text-slate-400 text-[10px] font-bold">
              INSURANCE
            </Text>
            <Text className="text-white text-xs font-extrabold">
              {formatDisplayDate(docs.jupiter_insurance) || 'Not set'}
            </Text>
            <Text
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded self-start ${jupiterIns.toneClass}`}
            >
              {jupiterIns.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Maintenance History */}
      <View className="gap-2">
        <View className="flex-row items-center gap-1.5 px-0.5">
          <Wrench color="#38bdf8" size={15} />
          <Text className="text-white text-[13px] font-extrabold">
            Maintenance Logs ({maintenanceLogs.length})
          </Text>
        </View>

        {maintenanceLogs.length === 0 ? (
          <View className="bg-vaultSurface border border-vaultBorder rounded-2xl p-5 items-center">
            <Text className="text-slate-400 text-xs">
              No service records yet. Use + → Add Service to log oil changes or
              repairs.
            </Text>
          </View>
        ) : (
          maintenanceLogs.map((log) => {
            const jup = isJupiterVehicle(log.vehicle);
            return (
              <View
                key={log.id}
                className="bg-vaultSurface border border-vaultBorder rounded-2xl p-3 flex-row items-center justify-between gap-2"
              >
                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-white text-xs font-extrabold">
                      {log.service_type || 'Maintenance'}
                    </Text>
                    <Text
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        jup
                          ? 'bg-purple-500/15 text-purple-300'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {jup ? 'Jupiter' : 'Apache'}
                    </Text>
                  </View>
                  <Text className="text-slate-400 text-[11px] mt-0.5">
                    {log.displayDate} • ₹{log.total_cost}
                    {log.notes ? ` • ${log.notes}` : ''}
                  </Text>
                </View>

                {ALLOW_WRITES && (
                  <View className="flex-row gap-1.5">
                    <TouchableOpacity
                      className="p-2 rounded-[10px] bg-sky-500/15"
                      onPress={() => onEditLog(log)}
                    >
                      <Pencil color="#38bdf8" size={14} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="p-2 rounded-[10px] bg-rose-500/15"
                      onPress={() => onDeleteLog(log)}
                    >
                      <Trash2 color="#fb7185" size={14} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}