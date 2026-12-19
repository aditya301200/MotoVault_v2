// src/components/tabs/FuelTab.tsx
import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import {
  Wallet,
  Users,
  Gauge,
  ShieldAlert,
  Pencil,
  Trash2,
  ChevronRight,
} from 'lucide-react-native';
import { ProcessedFuelLog, VehicleDocs } from '../../types/motovault';
import { ALLOW_WRITES } from '../../config/env';
import {
  FP_RATE,
  formatDisplayDate,
  isJupiterVehicle,
} from '../../utils/calculations';

interface FuelTabProps {
  logsNewestFirst: ProcessedFuelLog[];
  summary: {
    avgKmpl: number;
    totalGrossSpend: number;
    totalNetSpend: number;
    totalFpEarned: number;
    totalFpValue: number;
    totalLiters: number;
    totalDistance: number;
  };
  hdfcStats: ReturnType<
    typeof import('../../utils/calculations').computeHdfcFpStats
  >;
  walletStats: ReturnType<
    typeof import('../../utils/calculations').computeFpWalletStats
  >;
  tankRange: ReturnType<
    typeof import('../../utils/calculations').computeTankRangeStats
  >;
  abhijitStats: ReturnType<
    typeof import('../../utils/calculations').computeAbhijitSettlementStats
  >;
  docs: VehicleDocs;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenWallet: () => void;
  onOpenSettlement: () => void;
  onOpenDocs: () => void;
  onEditLog: (log: ProcessedFuelLog) => void;
  onDeleteLog: (log: ProcessedFuelLog) => void;
  onOpenHistory: () => void;
}

export default function FuelTab({
  logsNewestFirst,
  summary,
  hdfcStats,
  walletStats,
  tankRange,
  abhijitStats,
  docs,
  refreshing,
  onRefresh,
  onOpenWallet,
  onOpenSettlement,
  onOpenDocs,
  onEditLog,
  onDeleteLog,
  onOpenHistory,
}: FuelTabProps) {
  const recentFuelLogs = useMemo(
    () => logsNewestFirst.filter((l) => l.entry_type !== 'maintenance').slice(0, 6),
    [logsNewestFirst]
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
      {/* Top KPI Strip */}
      <View className="flex-row gap-2.5">
        <View className="flex-1 bg-vaultSurface border border-vaultBorder rounded-2xl p-3">
          <Text className="text-slate-400 text-[10px] font-bold uppercase">
            Avg Mileage
          </Text>
          <Text className="text-emerald-400 text-lg font-black mt-0.5">
            {summary.avgKmpl > 0 ? `${summary.avgKmpl}` : '—'}
          </Text>
          <Text className="text-slate-500 text-[10px]">km/L valid</Text>
        </View>
        <View className="flex-1 bg-vaultSurface border border-vaultBorder rounded-2xl p-3">
          <Text className="text-slate-400 text-[10px] font-bold uppercase">
            Gross Spend
          </Text>
          <Text className="text-white text-lg font-black mt-0.5">
            ₹{Math.round(summary.totalGrossSpend)}
          </Text>
          <Text className="text-slate-500 text-[10px]">
            Net ₹{Math.round(summary.totalNetSpend)}
          </Text>
        </View>
        <View className="flex-1 bg-vaultSurface border border-vaultBorder rounded-2xl p-3">
          <Text className="text-slate-400 text-[10px] font-bold uppercase">
            Total Fuel
          </Text>
          <Text className="text-sky-300 text-lg font-black mt-0.5">
            {summary.totalLiters}L
          </Text>
          <Text className="text-slate-500 text-[10px]">
            {Math.round(summary.totalDistance)} km
          </Text>
        </View>
      </View>

      {/* HDFC IndianOil Monthly FP Cap Card */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2.5">
        <View className="flex-row justify-between items-center">
          <View>
            <Text className="text-white text-[13px] font-extrabold">
              HDFC IndianOil FP Cap ({hdfcStats.currMonthName})
            </Text>
            <Text className="text-slate-400 text-[11px]">
              {hdfcStats.periodLabel} • Credits {hdfcStats.creditStatementLabel}
            </Text>
          </View>
          <View className="bg-amber-500/15 border border-amber-400/35 px-2 py-1 rounded-lg">
            <Text className="text-amber-300 text-[11px] font-extrabold">
              {hdfcStats.calendarMonthRoundedFP} / {hdfcStats.monthlyCap} FP
            </Text>
          </View>
        </View>

        <View className="h-2.5 rounded-full bg-vaultBg overflow-hidden">
          <View
            className={`h-2.5 rounded-full ${
              hdfcStats.isCapped ? 'bg-rose-400' : 'bg-vaultAmber'
            }`}
            style={[
              styles.barFill,
              { width: `${Math.min(100, Math.max(2, hdfcStats.pctUsed))}%` },
            ]}
          />
        </View>

        <View className="flex-row justify-between items-center">
          <Text className="text-slate-400 text-[11px]">
            {hdfcStats.isCapped
              ? `Cap reached (+${hdfcStats.overflowFP} overflow FP)`
              : `₹${hdfcStats.remainingEligibleSpend} eligible spend left @ 5%`}
          </Text>
          <Text className="text-emerald-400 text-[11px] font-bold">
            ≈ ₹{hdfcStats.calendarMonthRupeeValue} (@ ₹{FP_RATE})
          </Text>
        </View>
      </View>

      {/* Wallet & Abhijit Settlement Row */}
      <View className="flex-row gap-2.5">
        <TouchableOpacity
          className="flex-1 bg-vaultSurface border border-vaultBorder rounded-[18px] p-3.5 gap-1.5"
          onPress={onOpenWallet}
          activeOpacity={0.8}
        >
          <View className="flex-row items-center justify-between">
            <Wallet color="#fbbf24" size={18} />
            <ChevronRight color="#64748b" size={15} />
          </View>
          <Text className="text-slate-400 text-[10px] font-bold uppercase mt-0.5">
            FP Wallet
          </Text>
          <Text className="text-amber-400 text-base font-black">
            {walletStats.availableFP} FP
          </Text>
          <Text className="text-slate-400 text-[11px]">
            ₹{walletStats.availableRupees} available
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-1 bg-vaultSurface border border-vaultBorder rounded-[18px] p-3.5 gap-1.5"
          onPress={onOpenSettlement}
          activeOpacity={0.8}
        >
          <View className="flex-row items-center justify-between">
            <Users color="#38bdf8" size={18} />
            <ChevronRight color="#64748b" size={15} />
          </View>
          <Text className="text-slate-400 text-[10px] font-bold uppercase mt-0.5">
            Abhijit Due
          </Text>
          <Text className="text-sky-300 text-base font-black">
            ₹{abhijitStats.remainingNetDue}
          </Text>
          <Text className="text-slate-400 text-[11px]">
            {abhijitStats.count} unsettled fills
          </Text>
        </TouchableOpacity>
      </View>

      {/* Safe Tank Range Card */}
      <View className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 gap-2.5">
        <View className="flex-row items-center gap-2">
          <Gauge color="#34d399" size={17} />
          <Text className="text-white text-[13px] font-extrabold">
            Safe Tank Range Estimates
          </Text>
        </View>
        <View className="flex-row gap-2.5">
          <View className="flex-1 bg-vaultBg border border-vaultBorder rounded-xl p-2.5">
            <Text className="text-sky-300 text-[11px] font-bold">
              Apache RTR 160 4V
            </Text>
            <Text className="text-white text-sm font-black mt-0.5">
              {tankRange.apache.minSafeRangeKm}–{tankRange.apache.maxSafeRangeKm} km
            </Text>
            <Text className="text-slate-500 text-[10px]">
              {tankRange.apache.rollingKmpl} km/L • {tankRange.apache.reserveNote}
            </Text>
          </View>
          <View className="flex-1 bg-vaultBg border border-vaultBorder rounded-xl p-2.5">
            <Text className="text-purple-300 text-[11px] font-bold">
              TVS Jupiter
            </Text>
            <Text className="text-white text-sm font-black mt-0.5">
              ~{tankRange.jupiter.safeRangeKm} km
            </Text>
            <Text className="text-slate-500 text-[10px]">
              {tankRange.jupiter.rollingKmpl} km/L • {tankRange.jupiter.reserveNote}
            </Text>
          </View>
        </View>
      </View>

      {/* PUC & Insurance Card */}
      <TouchableOpacity
        className="bg-vaultSurface border border-vaultBorder rounded-[20px] p-3.5 flex-row items-center justify-between"
        onPress={onOpenDocs}
        activeOpacity={0.8}
      >
        <View className="flex-row items-center gap-2.5 flex-1">
          <ShieldAlert color="#fbbf24" size={20} />
          <View className="flex-1">
            <Text className="text-white text-[13px] font-extrabold">
              PUC & Insurance Expiry
            </Text>
            <Text className="text-slate-400 text-[11px] mt-0.5">
              Apache PUC: {formatDisplayDate(docs.apache_puc) || 'Set'} • Jupiter
              PUC: {formatDisplayDate(docs.jupiter_puc) || 'Set'}
            </Text>
          </View>
        </View>
        <ChevronRight color="#64748b" size={16} />
      </TouchableOpacity>

      {/* Recent Fuel Logs */}
      <View className="gap-2">
        <View className="flex-row justify-between items-center px-0.5">
          <Text className="text-white text-[13px] font-extrabold">
            Recent Fuel Logs
          </Text>
          <TouchableOpacity onPress={onOpenHistory}>
            <Text className="text-amber-400 text-xs font-bold">View All</Text>
          </TouchableOpacity>
        </View>

        {recentFuelLogs.length === 0 ? (
          <View className="bg-vaultSurface border border-vaultBorder rounded-2xl p-5 items-center">
            <Text className="text-slate-400 text-xs">
              No fuel entries yet. Tap + below to log a fill.
            </Text>
          </View>
        ) : (
          recentFuelLogs.map((log) => {
            const jup = isJupiterVehicle(log.vehicle);
            return (
              <View
                key={log.id}
                className="bg-vaultSurface border border-vaultBorder rounded-2xl p-3 flex-row items-center justify-between gap-2"
              >
                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5">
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
                    {log.roundedFP > 0 && (
                      <Text className="text-amber-300 text-[10px] font-bold">
                        +{log.roundedFP} FP
                      </Text>
                    )}
                  </View>
                  <Text className="text-slate-400 text-[11px] mt-0.5">
                    {log.litres} L • ₹{log.total_cost}
                    {log.mileage_kmpl > 0 ? ` • ${log.mileage_kmpl} km/L` : ''}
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

const styles = StyleSheet.create({
  barFill: {
    height: '100%',
  },
});