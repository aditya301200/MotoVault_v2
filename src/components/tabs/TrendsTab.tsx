// src/components/tabs/TrendsTab.tsx
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { ProcessedFuelLog, RollupMode } from '../../types/motovault';
import {
  computeStationStats,
  computeMonthlyGharKhataRollup,
  isJupiterVehicle,
} from '../../utils/calculations';
import MobileDateRangePicker from '../MobileDateRangePicker';

interface TrendsTabProps {
  logsChronological: ProcessedFuelLog[];
  refreshing: boolean;
  onRefresh: () => void;
}

export default function TrendsTab({
  logsChronological,
  refreshing,
  onRefresh,
}: TrendsTabProps) {
  const [vehicleFilter, setVehicleFilter] = useState<'all' | 'apache' | 'jupiter'>('all');
  const [rollupMode, setRollupMode] = useState<RollupMode>('billing');

  const fuelLogs = useMemo(
    () => logsChronological.filter((l) => l.entry_type !== 'maintenance'),
    [logsChronological]
  );

  const minDate = fuelLogs[0]?.isoDate || '2026-01-01';
  const maxDate = fuelLogs[fuelLogs.length - 1]?.isoDate || '2026-12-31';

  const [startDate, setStartDate] = useState(minDate);
  const [endDate, setEndDate] = useState(maxDate);

  const logDateSet = useMemo(
    () => new Set(fuelLogs.map((l) => l.isoDate).filter(Boolean)),
    [fuelLogs]
  );

  const filteredLogs = useMemo(() => {
    return fuelLogs.filter((l) => {
      if (startDate && l.isoDate < startDate) return false;
      if (endDate && l.isoDate > endDate) return false;
      const isJup = isJupiterVehicle(l.vehicle);
      if (vehicleFilter === 'apache' && isJup) return false;
      if (vehicleFilter === 'jupiter' && !isJup) return false;
      return true;
    });
  }, [fuelLogs, startDate, endDate, vehicleFilter]);

  const kmplSeries = useMemo(
    () =>
      filteredLogs
        .filter((l) => !l.isBaselineOdo && l.mileage_kmpl > 0)
        .slice(-14),
    [filteredLogs]
  );

  const maxKmpl = useMemo(
    () => Math.max(1, ...kmplSeries.map((l) => l.mileage_kmpl)),
    [kmplSeries]
  );

  const priceSeries = useMemo(
    () => filteredLogs.filter((l) => l.price_per_litre > 0).slice(-14),
    [filteredLogs]
  );

  const priceBounds = useMemo(() => {
    if (!priceSeries.length) return { min: 90, max: 110 };
    const vals = priceSeries.map((l) => l.price_per_litre);
    const min = Math.floor(Math.min(...vals) - 1);
    const max = Math.ceil(Math.max(...vals) + 1);
    return { min, max: Math.max(min + 1, max) };
  }, [priceSeries]);

  const stationStats = useMemo(
    () => computeStationStats(filteredLogs),
    [filteredLogs]
  );

  const monthlyRollup = useMemo(
    () => computeMonthlyGharKhataRollup(filteredLogs, rollupMode),
    [filteredLogs, rollupMode]
  );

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
      {/* Vehicle Filter Chips */}
      <View className="flex-row gap-2">
        {(
          [
            { id: 'all', label: 'All Vehicles' },
            { id: 'apache', label: 'Apache 160' },
            { id: 'jupiter', label: 'Jupiter' },
          ] as const
        ).map((chip) => {
          const active = vehicleFilter === chip.id;
          return (
            <TouchableOpacity
              key={chip.id}
              className={`flex-1 py-2 rounded-xl border items-center ${
                active
                  ? 'bg-vaultAmber border-vaultAmber'
                  : 'bg-vaultSurface border-vaultBorder'
              }`}
              onPress={() => setVehicleFilter(chip.id)}
            >
              <Text
                className={`text-xs font-extrabold ${
                  active ? 'text-vaultBg' : 'text-slate-300'
                }`}
              >
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <MobileDateRangePicker
        startDate={startDate}
        endDate={endDate}
        onChangeRange={(s, e) => {
          setStartDate(s);
          setEndDate(e);
        }}
        minLogDate={minDate}
        maxLogDate={maxDate}
        logDateSet={logDateSet}
      />

      {/* Mileage Trend */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2.5">
        <View className="flex-row justify-between items-center">
          <Text className="text-white text-[13px] font-extrabold">
            Mileage Trend (km/L)
          </Text>
          <Text className="text-emerald-400 text-[11px] font-bold">
            Last {kmplSeries.length} valid fills
          </Text>
        </View>

        {kmplSeries.length === 0 ? (
          <Text className="text-slate-500 text-xs py-3 text-center">
            No mileage data in this range.
          </Text>
        ) : (
          <View className="flex-row items-end justify-between h-28 pt-4 gap-1">
            {kmplSeries.map((item) => {
              const pct = Math.max(10, Math.round((item.mileage_kmpl / maxKmpl) * 100));
              return (
                <View key={item.id} className="flex-1 items-center gap-1 h-full justify-end">
                  <Text className="text-[9px] text-slate-400 font-bold" numberOfLines={1}>
                    {item.mileage_kmpl}
                  </Text>
                  <View
                    className="w-full rounded-t-md bg-emerald-400/85"
                    style={[styles.barHeight, { height: `${pct}%` }]}
                  />
                  <Text className="text-[8px] text-slate-500" numberOfLines={1}>
                    {item.isoDate.slice(5)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Fuel Rate Trend */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2.5">
        <View className="flex-row justify-between items-center">
          <Text className="text-white text-[13px] font-extrabold">
            Fuel Price / Litre (₹)
          </Text>
          <Text className="text-sky-300 text-[11px] font-bold">
            ₹{priceBounds.min}–₹{priceBounds.max}
          </Text>
        </View>

        {priceSeries.length === 0 ? (
          <Text className="text-slate-500 text-xs py-3 text-center">
            No fuel rate data in this range.
          </Text>
        ) : (
          <View className="flex-row items-end justify-between h-24 pt-4 gap-1">
            {priceSeries.map((item) => {
              const span = priceBounds.max - priceBounds.min;
              const ratio = (item.price_per_litre - priceBounds.min) / span;
              const pct = Math.max(14, Math.min(100, Math.round(ratio * 100)));
              return (
                <View key={item.id} className="flex-1 items-center gap-1 h-full justify-end">
                  <Text className="text-[9px] text-slate-400 font-bold" numberOfLines={1}>
                    {Math.round(item.price_per_litre)}
                  </Text>
                  <View
                    className="w-full rounded-t-md bg-sky-400/85"
                    style={[styles.barHeight, { height: `${pct}%` }]}
                  />
                  <Text className="text-[8px] text-slate-500" numberOfLines={1}>
                    {item.isoDate.slice(5)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Station Comparison */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2">
        <Text className="text-white text-[13px] font-extrabold">
          Station Breakdown
        </Text>
        {stationStats.length === 0 ? (
          <Text className="text-slate-500 text-xs py-2">No stations logged.</Text>
        ) : (
          stationStats.map((st) => (
            <View
              key={st.station}
              className="bg-vaultBg border border-vaultBorder rounded-xl p-2.5 flex-row justify-between items-center"
            >
              <View className="flex-1 pr-2">
                <Text className="text-white text-xs font-bold" numberOfLines={1}>
                  {st.station}
                </Text>
                <Text className="text-slate-400 text-[10px] mt-0.5">
                  {st.fills} fills • {st.totalLit} L • Avg ₹{st.avgPricePerLitre}/L
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-emerald-400 text-xs font-extrabold">
                  {st.avgKmpl > 0 ? `${st.avgKmpl} km/L` : '—'}
                </Text>
                <Text className="text-slate-400 text-[10px]">₹{st.totalCost}</Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Monthly GharKhata Rollup */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2.5">
        <View className="flex-row justify-between items-center">
          <Text className="text-white text-[13px] font-extrabold">
            Monthly GharKhata Rollup
          </Text>
          <View className="flex-row bg-vaultBg border border-vaultBorder rounded-lg p-0.5">
            {(['billing', 'calendar'] as const).map((m) => {
              const active = rollupMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  className={`px-2 py-1 rounded-md ${
                    active ? 'bg-vaultAmber' : ''
                  }`}
                  onPress={() => setRollupMode(m)}
                >
                  <Text
                    className={`text-[10px] font-extrabold ${
                      active ? 'text-vaultBg' : 'text-slate-400'
                    }`}
                  >
                    {m === 'billing' ? '23–22 Bill' : 'Calendar'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {monthlyRollup.length === 0 ? (
          <Text className="text-slate-500 text-xs py-2">No monthly totals.</Text>
        ) : (
          monthlyRollup.map((row) => (
            <View
              key={row.ym}
              className="bg-vaultBg border border-vaultBorder rounded-xl p-2.5 gap-1"
            >
              <View className="flex-row justify-between items-center">
                <Text className="text-white text-xs font-extrabold">
                  {row.label}
                </Text>
                <Text className="text-amber-400 text-xs font-black">
                  ₹{row.totalSpend}
                </Text>
              </View>
              <Text className="text-slate-400 text-[10px]">{row.subNote}</Text>
              <Text className="text-slate-500 text-[10px]">
                Apache ₹{row.apacheSpend} • Jupiter ₹{row.jupiterSpend} •{' '}
                {Math.round(row.totalFP)} FP (≈₹{row.fpValue})
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  barHeight: {
    minHeight: 8,
  },
});