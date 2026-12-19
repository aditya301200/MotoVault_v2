// src/components/tabs/HistoryTab.tsx
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {
  Search,
  Download,
  FileJson,
  Trash2,
  Pencil,
  CheckSquare,
  Square,
} from 'lucide-react-native';
import { ProcessedFuelLog } from '../../types/motovault';
import { ALLOW_WRITES } from '../../config/env';
import { isJupiterVehicle } from '../../utils/calculations';

interface HistoryTabProps {
  logsNewestFirst: ProcessedFuelLog[];
  refreshing: boolean;
  onRefresh: () => void;
  onEditLog: (log: ProcessedFuelLog) => void;
  onDeleteLog: (log: ProcessedFuelLog) => void;
  onBulkDelete: (ids: string[]) => void;
  onExportExcel: () => void;
  onExportJsonBackup: () => void;
}

export default function HistoryTab({
  logsNewestFirst,
  refreshing,
  onRefresh,
  onEditLog,
  onDeleteLog,
  onBulkDelete,
  onExportExcel,
  onExportJsonBackup,
}: HistoryTabProps) {
  const [query, setQuery] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState<'all' | 'apache' | 'jupiter'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'fuel' | 'maintenance'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logsNewestFirst.filter((l) => {
      const isJup = isJupiterVehicle(l.vehicle);
      if (vehicleFilter === 'apache' && isJup) return false;
      if (vehicleFilter === 'jupiter' && !isJup) return false;

      const isMaint = l.entry_type === 'maintenance';
      if (typeFilter === 'fuel' && isMaint) return false;
      if (typeFilter === 'maintenance' && !isMaint) return false;

      if (!q) return true;
      const hay = [
        l.displayDate,
        l.vehicle,
        l.station,
        l.payment_method,
        l.service_type,
        l.notes,
        String(l.total_cost),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [logsNewestFirst, query, vehicleFilter, typeFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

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
      {/* Search + Export Bar */}
      <View className="flex-row gap-2">
        <View className="flex-1 flex-row items-center gap-2 bg-vaultSurface border border-vaultBorder rounded-2xl px-3">
          <Search color="#64748b" size={16} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search date, station, notes..."
            placeholderTextColor="#64748b"
            className="flex-1 py-2.5 text-white text-xs"
          />
        </View>
        <TouchableOpacity
          className="bg-vaultSurface border border-vaultBorder rounded-2xl px-3 justify-center items-center"
          onPress={onExportExcel}
        >
          <Download color="#c084fc" size={17} />
        </TouchableOpacity>
        <TouchableOpacity
          className="bg-vaultSurface border border-vaultBorder rounded-2xl px-3 justify-center items-center"
          onPress={onExportJsonBackup}
        >
          <FileJson color="#38bdf8" size={17} />
        </TouchableOpacity>
      </View>

      {/* Filter Pills */}
      <View className="flex-row gap-1.5">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'apache', label: 'Apache' },
            { id: 'jupiter', label: 'Jupiter' },
          ] as const
        ).map((c) => (
          <TouchableOpacity
            key={c.id}
            className={`px-3 py-1.5 rounded-xl border ${
              vehicleFilter === c.id
                ? 'bg-vaultAmber border-vaultAmber'
                : 'bg-vaultSurface border-vaultBorder'
            }`}
            onPress={() => setVehicleFilter(c.id)}
          >
            <Text
              className={`text-[11px] font-extrabold ${
                vehicleFilter === c.id ? 'text-vaultBg' : 'text-slate-300'
              }`}
            >
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}

        {(
          [
            { id: 'all', label: 'All Types' },
            { id: 'fuel', label: 'Fuel' },
            { id: 'maintenance', label: 'Service' },
          ] as const
        ).map((t) => (
          <TouchableOpacity
            key={t.id}
            className={`px-2.5 py-1.5 rounded-xl border ${
              typeFilter === t.id
                ? 'bg-sky-500/20 border-sky-400'
                : 'bg-vaultSurface border-vaultBorder'
            }`}
            onPress={() => setTypeFilter(t.id)}
          >
            <Text
              className={`text-[11px] font-bold ${
                typeFilter === t.id ? 'text-sky-300' : 'text-slate-400'
              }`}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bulk Action Strip */}
      {ALLOW_WRITES && selectedIds.size > 0 && (
        <View className="bg-rose-500/15 border border-rose-500/40 rounded-2xl p-3 flex-row items-center justify-between">
          <Text className="text-rose-200 text-xs font-bold">
            {selectedIds.size} selected
          </Text>
          <View className="flex-row gap-2">
            <TouchableOpacity
              className="px-3 py-1.5 rounded-lg bg-slate-800"
              onPress={clearSelection}
            >
              <Text className="text-slate-300 text-xs font-bold">Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500"
              onPress={() => {
                onBulkDelete(Array.from(selectedIds));
                clearSelection();
              }}
            >
              <Trash2 color="#ffffff" size={13} />
              <Text className="text-white text-xs font-extrabold">
                Recycle
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Ledger Rows */}
      <Text className="text-slate-400 text-[11px] font-semibold px-0.5">
        Showing {filtered.length} entries
      </Text>

      {filtered.length === 0 ? (
        <View className="bg-vaultSurface border border-vaultBorder rounded-2xl p-6 items-center">
          <Text className="text-slate-400 text-xs">
            No matching log entries found.
          </Text>
        </View>
      ) : (
        filtered.map((log) => {
          const jup = isJupiterVehicle(log.vehicle);
          const isMaint = log.entry_type === 'maintenance';
          const checked = selectedIds.has(log.id);

          return (
            <View
              key={log.id}
              className={`bg-vaultSurface border rounded-2xl p-3 flex-row items-center gap-2.5 ${
                checked ? 'border-vaultAmber' : 'border-vaultBorder'
              }`}
            >
              {ALLOW_WRITES && (
                <TouchableOpacity onPress={() => toggleSelect(log.id)}>
                  {checked ? (
                    <CheckSquare color="#f59e0b" size={18} />
                  ) : (
                    <Square color="#64748b" size={18} />
                  )}
                </TouchableOpacity>
              )}

              <View className="flex-1">
                <View className="flex-row items-center gap-1.5 flex-wrap">
                  <Text className="text-white text-xs font-extrabold">
                    {log.displayDate}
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
                  <Text
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isMaint
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {isMaint ? log.service_type || 'Service' : 'Fuel'}
                  </Text>
                </View>

                <Text className="text-slate-300 text-[11px] font-semibold mt-0.5">
                  ₹{log.total_cost}
                  {!isMaint && ` • ${log.litres} L`}
                  {!isMaint && log.mileage_kmpl > 0
                    ? ` • ${log.mileage_kmpl} km/L`
                    : ''}
                  {!isMaint && log.roundedFP > 0 ? ` • +${log.roundedFP} FP` : ''}
                </Text>

                <Text className="text-slate-500 text-[10px] mt-0.5" numberOfLines={1}>
                  {isMaint
                    ? log.notes || 'Maintenance record'
                    : `${log.station} • ${log.payment_method}`}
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
    </ScrollView>
  );
}