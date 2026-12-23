// src/screens/DashboardScreen.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Alert,
  FlatList,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useBiometric } from '../context/BiometricGate';
import {
  VehicleLogRow,
  VehicleDocs,
  FpRedemption,
  PartialPayment,
  SettlementCycle,
  SettlementMode,
  ProcessedFuelLog,
} from '../types/motovault';
import {
  fetchAllLogs,

  createLog,
  updateLog,
  softDeleteLog,
  bulkSoftDeleteLogs,
  restoreLog,
  restoreAllLogs,
  permanentDeleteLog,
  permanentDeleteAllLogs,

} from '../services/logsService';
import {
  processFuelLogs,

  computeHdfcFpStats,
  computeFpWalletStats,
  computeTankRangeStats,
  computeAbhijitSettlementStats,
  isJupiterVehicle,
} from '../utils/calculations';
import {
  exportLogsToExcelFile,
  pickAndParseSpreadsheet,
  importFuelRowsWithDedupe,
} from '../services/excelService';
import { exportFullJsonBackup } from '../services/backupService';
import { fetchSettingsSnapshot, saveVehicleDocs } from '../services/settingsService';
import { syncDocumentExpiryReminders } from '../services/notificationService';

import { ALLOW_WRITES, IS_PROD } from '../config/env';

import TopHeader from '../components/TopHeader';
import CurvedBottomNav, { MotoVaultTabId } from '../components/CurvedBottomNav';
import QuickActionMenu from '../components/QuickActionMenu';
import UndoToast from '../components/UndoToast';
import FuelTab from '../components/tabs/FuelTab';
import TrendsTab from '../components/tabs/TrendsTab';
import ServiceTab from '../components/tabs/ServiceTab';
import HistoryTab from '../components/tabs/HistoryTab';
import AddEditLogModal from '../components/modals/AddEditLogModal';
import VehicleDocsModal from '../components/modals/VehicleDocsModal';
import RecycleBinModal from '../components/modals/RecycleBinModal';
import ProfileModal from '../components/modals/ProfileModal';
import FpWalletModal from '../components/modals/FpWalletModal';
import AbhijitSettlementModal from '../components/modals/AbhijitSettlementModal';
import CustomConfirmModal, {
  ConfirmVariant,
} from '../components/modals/CustomConfirmModal';

const TAB_ORDER: MotoVaultTabId[] = ['fuel', 'trends', 'service', 'history'];

const DEFAULT_DOCS: VehicleDocs = {
  apache_puc: '',
  apache_insurance: '',
  jupiter_puc: '',
  jupiter_insurance: '',
};

const TEST_SEED_LOGS: VehicleLogRow[] = [
  {
    id: 'test-seed-1',
    entry_type: 'fuel',
    log_date: '2026-11-05',
    fill_time: '09:15',
    vehicle: "Aditya's Bike (Apache RTR 160 4V)",
    rider: 'Aditya Das',
    entry_mode: 'Trip B Reset (Direct KMs Driven)',
    odo_before: 0,
    odo_after: 0,
    distance_km: 295,
    litres: 7.2,
    total_cost: 760,
    price_per_litre: 105.56,
    mileage_kmpl: 40.97,
    fuel_cost_per_km: 2.58,
    station: 'Dwaraka Service Station (IndianOil)',
    payment_method: 'HDFC IndianOil Credit Card (5% Fuel Points)',
    fuel_points: 25,

    is_deleted: false,
    deleted_at: null,
    notes: 'Sandbox Apache fill',
  },
  {
    id: 'test-seed-2',
    entry_type: 'fuel',
    log_date: '2026-11-12',
    fill_time: '17:40',
    vehicle: "Abhijit's Scooty (Jupiter)",
    rider: 'Abhijit Das',
    entry_mode: 'Odometer Reading (Auto from Last Odo)',
    odo_before: 12400,
    odo_after: 12640,
    distance_km: 240,
    litres: 5.1,
    total_cost: 538,
    price_per_litre: 105.49,
    mileage_kmpl: 47.06,
    fuel_cost_per_km: 2.24,
    station: 'Dwaraka Service Station (IndianOil)',
    payment_method: 'HDFC IndianOil Credit Card (5% Fuel Points)',
    fuel_points: 17,

    is_deleted: false,
    deleted_at: null,
    notes: 'Sandbox Jupiter fill',
  },
];

interface UndoState {
  label: string;
  ids: string[];
}

interface ConfirmState {
  visible: boolean;
  variant: ConfirmVariant;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
}

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const { lockNow } = useBiometric();

  const pagerRef = useRef<FlatList<MotoVaultTabId>>(null);
  const screenWidth = Dimensions.get('window').width;

  const [activeTab, setActiveTab] = useState<MotoVaultTabId>('fuel');
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);

  const [activeLogs, setActiveLogs] = useState<VehicleLogRow[]>([]);
  const [deletedLogs, setDeletedLogs] = useState<VehicleLogRow[]>([]);
  const [docs, setDocs] = useState<VehicleDocs>(DEFAULT_DOCS);
  const [redemptions, setRedemptions] = useState<FpRedemption[]>([]);
  const [partialPayments, setPartialPayments] = useState<PartialPayment[]>([]);
  const [settlementHistory, setSettlementHistory] = useState<SettlementCycle[]>([]);

  const [refreshing, setRefreshing] = useState(false);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [addEditVisible, setAddEditVisible] = useState(false);
  const [addEditMode, setAddEditMode] = useState<'fuel' | 'maintenance'>('fuel');
  const [editingLog, setEditingLog] = useState<VehicleLogRow | null>(null);

  const [docsModalVisible, setDocsModalVisible] = useState(false);
  const [recycleBinVisible, setRecycleBinVisible] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [walletModalVisible, setWalletModalVisible] = useState(false);
  const [settlementModalVisible, setSettlementModalVisible] = useState(false);

  const [confirmState, setConfirmState] = useState<ConfirmState>({
    visible: false,
    variant: 'soft-delete',
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    onConfirm: () => { },
  });

  const userId = user?.id ?? '';

  const showUndo = useCallback((label: string, ids: string[]) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoState({ label, ids });
    undoTimerRef.current = setTimeout(() => {
      setUndoState(null);
    }, 6500);
  }, []);

  const loadAllData = useCallback(async () => {
    if (!userId) return;

    if (!IS_PROD) {
      setActiveLogs((prev) => (prev.length > 0 ? prev : TEST_SEED_LOGS));
      setDeletedLogs([]);
      setDocs({
        apache_puc: '2027-04-15',
        apache_insurance: '2027-09-30',
        jupiter_puc: '2027-03-20',
        jupiter_insurance: '2027-08-10',
      });
      setRedemptions([]);
      setPartialPayments([]);
      setSettlementHistory([]);
      return;
    }


    const [logs, settings] = await Promise.all([
      fetchAllLogs(),
      fetchSettingsSnapshot(),
    ]);

    setActiveLogs(logs.filter((l) => !l.is_deleted));
    setDeletedLogs(logs.filter((l) => Boolean(l.is_deleted)));
    setDocs(settings.docs);
    setRedemptions(settings.redemptions);
    setPartialPayments(settings.partialPayments);
    setSettlementHistory(settings.settlementHistory);
  }, [userId]);

  useEffect(() => {
    loadAllData().catch((err) => {
      Alert.alert('Sync Error', err?.message || 'Failed to load MotoVault data.');
    });
  }, [loadAllData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadAllData();
    } finally {
      setRefreshing(false);
    }
  }, [loadAllData]);

  const handleSelectTab = useCallback(
    (tab: MotoVaultTabId) => {
      setQuickMenuOpen(false);
      setActiveTab(tab);
      const index = TAB_ORDER.indexOf(tab);
      if (index >= 0) {
        pagerRef.current?.scrollToIndex({ index, animated: true });
      }
    },
    []
  );

  const handlePagerMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
      const nextTab = TAB_ORDER[idx];
      if (nextTab && nextTab !== activeTab) {
        setActiveTab(nextTab);
      }
    },
    [activeTab, screenWidth]
  );

  const { logsChronological, logsNewestFirst, summary } = useMemo(
    () => processFuelLogs(activeLogs),
    [activeLogs]
  );
  const logDateSet = useMemo(
    () =>
      new Set<string>(
        logsChronological.map((l) => l.isoDate).filter((d): d is string => Boolean(d))
      ),
    [logsChronological]
  );
  const hdfcStats = useMemo(
    () => computeHdfcFpStats(logsChronological),
    [logsChronological]
  );
  const walletStats = useMemo(
    () => computeFpWalletStats(logsChronological, redemptions),
    [logsChronological, redemptions]
  );
  const tankRange = useMemo(
    () => computeTankRangeStats(logsChronological),
    [logsChronological]
  );
  const abhijitStats = useMemo(
    () =>
      computeAbhijitSettlementStats(
        logsChronological,
        partialPayments,
        settlementHistory
      ),
    [logsChronological, partialPayments, settlementHistory]
  );

  const guardWrite = useCallback(() => {
    if (!ALLOW_WRITES) {
      Alert.alert(
        'Read-Only Mode',
        'Writes are disabled in this build configuration.'
      );
      return false;
    }
    return true;
  }, []);

  const handleSaveLog = useCallback(
    async (payload: Partial<VehicleLogRow>, existingId?: string) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        if (existingId) {
          setActiveLogs((prev) =>
            prev.map((l) => (l.id === existingId ? { ...l, ...payload } : l))
          );
        } else {
          const seeded: VehicleLogRow = {
            ...(payload as VehicleLogRow),
            id: `sandbox-${Date.now()}`,

            is_deleted: false,
            deleted_at: null,
          };
          setActiveLogs((prev) => [...prev, seeded]);
        }
        return;
      }

      if (existingId) {
        await updateLog(existingId, payload);
      } else {
        await createLog(payload, user?.email);
      }
      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const requestSoftDelete = useCallback(
    (log: ProcessedFuelLog) => {
      if (!guardWrite()) return;
      setConfirmState({
        visible: true,
        variant: 'soft-delete',
        title: 'Move to Recycle Bin?',
        message: `Remove ${log.displayDate} • ${isJupiterVehicle(log.vehicle) ? 'Jupiter' : 'Apache'
          } (₹${log.total_cost})? You can undo or restore within 72 hours.`,
        confirmLabel: 'Move to Bin',
        onConfirm: async () => {
          setConfirmState((prev) => ({ ...prev, visible: false }));
          if (!IS_PROD) {
            const target = activeLogs.find((l) => l.id === log.id);
            setActiveLogs((prev) => prev.filter((l) => l.id !== log.id));
            if (target) {
              setDeletedLogs((prev) => [
                { ...target, is_deleted: true, deleted_at: Date.now() },
                ...prev,
              ]);
            }
            showUndo('Moved 1 entry to Recycle Bin', [log.id]);
            return;
          }
          await softDeleteLog(log.id);
          await loadAllData();
          showUndo('Moved 1 entry to Recycle Bin', [log.id]);
        },
      });
    },
    [guardWrite, activeLogs, loadAllData, showUndo]
  );

  const requestBulkDelete = useCallback(
    (ids: string[]) => {
      if (!guardWrite() || !ids.length) return;
      setConfirmState({
        visible: true,
        variant: 'soft-delete',
        title: `Move ${ids.length} Entries to Bin?`,
        message: 'Selected entries will stay recoverable for 3 days.',
        confirmLabel: 'Move Selected',
        onConfirm: async () => {
          setConfirmState((prev) => ({ ...prev, visible: false }));
          if (!IS_PROD) {
            const idSet = new Set(ids);
            const moving = activeLogs.filter((l) => idSet.has(l.id));
            setActiveLogs((prev) => prev.filter((l) => !idSet.has(l.id)));
            setDeletedLogs((prev) => [
              ...moving.map((m) => ({
                ...m,
                is_deleted: true,
                deleted_at: Date.now(),
              })),
              ...prev,
            ]);
            showUndo(`Moved ${ids.length} entries to Recycle Bin`, ids);
            return;
          }
          await bulkSoftDeleteLogs(ids);
          await loadAllData();
          showUndo(`Moved ${ids.length} entries to Recycle Bin`, ids);
        },
      });
    },
    [guardWrite, activeLogs, loadAllData, showUndo]
  );

  const handleUndo = useCallback(async () => {
    if (!undoState) return;
    const ids = undoState.ids;
    setUndoState(null);
    if (!IS_PROD) {
      const idSet = new Set(ids);
      const restoring = deletedLogs.filter((l) => idSet.has(l.id));
      setDeletedLogs((prev) => prev.filter((l) => !idSet.has(l.id)));
      setActiveLogs((prev) => [
        ...prev,
        ...restoring.map((r) => ({ ...r, is_deleted: false, deleted_at: null })),
      ]);
      return;
    }
    for (const id of ids) {
      await restoreLog(id);
    }
    await loadAllData();
  }, [undoState, deletedLogs, loadAllData]);

  const handleSaveDocs = useCallback(
    async (updated: Partial<VehicleDocs>) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        setDocs((prev) => ({ ...prev, ...updated }));
        return;
      }
      await saveVehicleDocs(updated, user?.email);
      await loadAllData();
    },
    [guardWrite, user?.email, loadAllData]
  );

  const handleImportExcel = useCallback(async () => {
    if (!guardWrite()) return;

    try {
      const rows = await pickAndParseSpreadsheet();
      if (!rows.length) return;

      const existingFuelLogs = activeLogs.filter(
        (l) => l.entry_type !== 'maintenance'
      );

      const { addedCount, skippedCount, insertedRows } =
        await importFuelRowsWithDedupe(rows, existingFuelLogs, user?.email);

      if (!IS_PROD) {
        if (insertedRows.length > 0) {
          setActiveLogs((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const uniqueNew = insertedRows.filter(
              (item) => !existingIds.has(item.id)
            );
            return [...prev, ...uniqueNew];
          });
        }
      } else if (addedCount > 0) {
        await loadAllData();
      }

      Alert.alert(
        'Excel Import Complete',
        `Added ${addedCount} row(s), skipped ${skippedCount} duplicate(s).`
      );
    } catch (err: any) {
      Alert.alert('Import Failed', err?.message || 'Could not import Excel file.');
    }
  }, [guardWrite, activeLogs, user?.email, loadAllData]);

  const handleExportExcel = useCallback(async () => {
    try {
      await exportLogsToExcelFile(logsChronological);
    } catch (err: any) {
      Alert.alert('Export Failed', err?.message || 'Could not export .xlsx file.');
    }
  }, [logsChronological]);

  const handleExportJsonBackup = useCallback(async () => {
    try {
      await exportFullJsonBackup({
        logs: activeLogs,
        deletedLogs,
        docs,
        fpRedemptions: redemptions,
        partialPayments,
        settlementHistory,
      });
    } catch (err: any) {
      Alert.alert('Backup Failed', err?.message || 'Could not export JSON backup.');
    }
  }, [
    activeLogs,
    deletedLogs,
    docs,
    redemptions,
    partialPayments,
    settlementHistory,
  ]);

  const handleSyncReminders = useCallback(async () => {
    try {
      const scheduled = await syncDocumentExpiryReminders(docs);
      Alert.alert(
        'Reminders Synced',
        `Scheduled ${scheduled} expiry notification(s).`
      );
    } catch (err: any) {
      Alert.alert('Reminder Error', err?.message || 'Could not sync reminders.');
    }
  }, [docs]);

  const handleAddRedemption = useCallback(
    async (fp: number, note: string, isoDate: string) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        setRedemptions((prev) => [
          {
            id: `fp-${Date.now()}`,
            fp,
            rupee_value: +(fp * 0.9).toFixed(2),
            note,
            iso_date: isoDate,
          },
          ...prev,
        ]);
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleUpdateRedemption = useCallback(
    async (id: string, fp: number, note: string, isoDate: string) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        setRedemptions((prev) =>
          prev.map((r) =>
            r.id === id
              ? { ...r, fp, rupee_value: +(fp * 0.9).toFixed(2), note, iso_date: isoDate }
              : r
          )
        );
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleDeleteRedemption = useCallback(
    async (id: string) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        setRedemptions((prev) => prev.filter((r) => r.id !== id));
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleAddPartial = useCallback(
    async (amount: number, note: string, isoDate: string) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        setPartialPayments((prev) => [
          { id: `pp-${Date.now()}`, amount, note, iso_date: isoDate, settled: false },
          ...prev,
        ]);
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleUpdatePartial = useCallback(
    async (id: string, amount: number, note: string, isoDate: string) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        setPartialPayments((prev) =>
          prev.map((p) =>
            p.id === id ? { ...p, amount, note, iso_date: isoDate } : p
          )
        );
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleDeletePartial = useCallback(
    async (id: string) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        setPartialPayments((prev) => prev.filter((p) => p.id !== id));
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleSettleCycle = useCallback(
    async (
      logIds: string[],
      amount: number,
      mode: SettlementMode,
      dateRangeLabel: string,
      activeBits: PartialPayment[],
      paidDate?: string
    ) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        const cycleId = `cycle-${Date.now()}`;
        const idSet = new Set(logIds);
        setActiveLogs((prev) =>
          prev.map((l) =>
            idSet.has(l.id) ? { ...l, settled_cycle_id: cycleId } : l
          )
        );
        const bitIds = new Set(activeBits.map((b) => b.id));
        setPartialPayments((prev) => prev.filter((p) => !bitIds.has(p.id)));
        setSettlementHistory((prev) => [
          {
            id: cycleId,
            settled_date: paidDate || new Date().toISOString().slice(0, 10),
            amount,
            mode,
            log_count: logIds.length,
            date_range: dateRangeLabel,
            log_ids: logIds,
            bits_included: activeBits,
          },
          ...prev,
        ]);
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleRevertCycle = useCallback(
    async (cycle: SettlementCycle) => {
      if (!guardWrite()) return;
      if (!IS_PROD) {
        const idSet = new Set(cycle.log_ids || []);
        setActiveLogs((prev) =>
          prev.map((l) =>
            idSet.has(l.id) ? { ...l, settled_cycle_id: null } : l
          )
        );
        setSettlementHistory((prev) => prev.filter((c) => c.id !== cycle.id));
        return;
      }

      await loadAllData();
    },
    [guardWrite, loadAllData]
  );

  const handleLogout = useCallback(() => {
    setConfirmState({
      visible: true,
      variant: 'logout',
      title: 'Sign Out of MotoVault?',
      message: 'Your cloud records remain safe in Supabase.',
      confirmLabel: 'Sign Out',
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, visible: false }));
        await logout();
      },
    });
  }, [logout]);

  const renderPage = useCallback(
    ({ item }: { item: MotoVaultTabId }) => {
      switch (item) {
        case 'fuel':
          return (
            <View style={{ width: screenWidth }} className="flex-1">
              <FuelTab
                logsNewestFirst={logsNewestFirst}
                summary={summary}
                hdfcStats={hdfcStats}
                walletStats={walletStats}
                tankRange={tankRange}
                abhijitStats={abhijitStats}
                docs={docs}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onOpenWallet={() => setWalletModalVisible(true)}
                onOpenSettlement={() => setSettlementModalVisible(true)}
                onOpenDocs={() => setDocsModalVisible(true)}
                onEditLog={(l) => {
                  setEditingLog(l);
                  setAddEditMode(l.entry_type === 'maintenance' ? 'maintenance' : 'fuel');
                  setAddEditVisible(true);
                }}
                onDeleteLog={requestSoftDelete}
                onOpenHistory={() => handleSelectTab('history')}
              />
            </View>
          );
        case 'trends':
          return (
            <View style={{ width: screenWidth }} className="flex-1">
              <TrendsTab
                logsChronological={logsChronological}
                refreshing={refreshing}
                onRefresh={handleRefresh}
              />
            </View>
          );
        case 'service':
          return (
            <View style={{ width: screenWidth }} className="flex-1">
              <ServiceTab
                logsNewestFirst={logsNewestFirst}
                docs={docs}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onOpenDocs={() => setDocsModalVisible(true)}
                onSyncReminders={handleSyncReminders}
                onEditLog={(l) => {
                  setEditingLog(l);
                  setAddEditMode(l.entry_type === 'maintenance' ? 'maintenance' : 'fuel');
                  setAddEditVisible(true);
                }}
                onDeleteLog={requestSoftDelete}
              />
            </View>
          );
        case 'history':
          return (
            <View style={{ width: screenWidth }} className="flex-1">
              <HistoryTab
                logsNewestFirst={logsNewestFirst}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onEditLog={(l) => {
                  setEditingLog(l);
                  setAddEditMode(l.entry_type === 'maintenance' ? 'maintenance' : 'fuel');
                  setAddEditVisible(true);
                }}
                onDeleteLog={requestSoftDelete}
                onBulkDelete={requestBulkDelete}
                onExportExcel={handleExportExcel}
                onExportJsonBackup={handleExportJsonBackup}
              />
            </View>
          );
      }
    },
    [
      screenWidth,
      logsNewestFirst,
      logsChronological,
      summary,
      hdfcStats,
      walletStats,
      tankRange,
      abhijitStats,
      docs,
      refreshing,
      handleRefresh,
      requestSoftDelete,
      requestBulkDelete,
      handleSelectTab,
      handleSyncReminders,
      handleExportExcel,
      handleExportJsonBackup,
    ]
  );

  return (
    <View className="flex-1 bg-vaultBg">
      <TopHeader onOpenProfile={() => setProfileModalVisible(true)} />

      <FlatList
        ref={pagerRef}
        data={TAB_ORDER}
        keyExtractor={(item) => item}
        renderItem={renderPage}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handlePagerMomentumEnd}
        getItemLayout={(_, index) => ({
          length: screenWidth,
          offset: screenWidth * index,
          index,
        })}
      />

      <QuickActionMenu
        visible={quickMenuOpen}
        onClose={() => setQuickMenuOpen(false)}
        onAddFuel={() => {
          setEditingLog(null);
          setAddEditMode('fuel');
          setAddEditVisible(true);
        }}
        onAddMaintenance={() => {
          setEditingLog(null);
          setAddEditMode('maintenance');
          setAddEditVisible(true);
        }}
        onImportExcel={handleImportExcel}
        onExportExcel={handleExportExcel}
        onExportJsonBackup={handleExportJsonBackup}
        onSyncReminders={handleSyncReminders}
      />

      <CurvedBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onPressCenterAction={() => {
          if (!ALLOW_WRITES) {
            lockNow();
            return;
          }
          setQuickMenuOpen((prev) => !prev);
        }}
        isMenuOpen={quickMenuOpen}
      />

      <UndoToast label={undoState?.label ?? null} onUndo={handleUndo} />

      <AddEditLogModal
        visible={addEditVisible}
        onClose={() => {
          setAddEditVisible(false);
          setEditingLog(null);
        }}
        mode={addEditMode}
        editingLog={editingLog}
        logsChronological={logsChronological}
        logDateSet={logDateSet}
        onSave={handleSaveLog}
      />

      <VehicleDocsModal
        visible={docsModalVisible}
        onClose={() => setDocsModalVisible(false)}
        docs={docs}
        onSave={handleSaveDocs}
      />

      <RecycleBinModal
        visible={recycleBinVisible}
        onClose={() => setRecycleBinVisible(false)}
        deletedLogs={deletedLogs}
        onRestore={async (id) => {
          if (!IS_PROD) {
            const target = deletedLogs.find((l) => l.id === id);
            setDeletedLogs((prev) => prev.filter((l) => l.id !== id));
            if (target) {
              setActiveLogs((prev) => [
                ...prev,
                { ...target, is_deleted: false, deleted_at: null },
              ]);
            }
            return;
          }
          await restoreLog(id);
          await loadAllData();
        }}
        onRestoreAll={async () => {
          if (!IS_PROD) {
            setActiveLogs((prev) => [
              ...prev,
              ...deletedLogs.map((l) => ({ ...l, is_deleted: false, deleted_at: null })),
            ]);
            setDeletedLogs([]);
            return;
          }
          await restoreAllLogs(deletedLogs.map((l) => l.id));
          await loadAllData();
        }}
        onPermanentDelete={async (id) => {
          if (!IS_PROD) {
            setDeletedLogs((prev) => prev.filter((l) => l.id !== id));
            return;
          }
          await permanentDeleteLog(id);
          await loadAllData();
        }}
        onPermanentDeleteAll={async () => {
          if (!IS_PROD) {
            setDeletedLogs([]);
            return;
          }
          await permanentDeleteAllLogs(deletedLogs.map((l) => l.id));
          await loadAllData();
        }}
      />

      <ProfileModal
        visible={profileModalVisible}
        onClose={() => setProfileModalVisible(false)}
        userEmail={user?.email || 'Unknown'}
        deletedCount={deletedLogs.length}
        onOpenRecycleBin={() => setRecycleBinVisible(true)}
        onResetSandbox={
          !IS_PROD
            ? () => {
              setActiveLogs(TEST_SEED_LOGS);
              setDeletedLogs([]);
              setRedemptions([]);
              setPartialPayments([]);
              setSettlementHistory([]);
            }
            : undefined
        }
        onLogout={handleLogout}
      />

      <FpWalletModal
        visible={walletModalVisible}
        onClose={() => setWalletModalVisible(false)}
        walletStats={walletStats}
        onAddRedemption={handleAddRedemption}
        onUpdateRedemption={handleUpdateRedemption}
        onDeleteRedemption={handleDeleteRedemption}
      />

      <AbhijitSettlementModal
        visible={settlementModalVisible}
        onClose={() => setSettlementModalVisible(false)}
        stats={abhijitStats}
        onAddPartial={handleAddPartial}
        onUpdatePartial={handleUpdatePartial}
        onDeletePartial={handleDeletePartial}
        onSettleCycle={handleSettleCycle}
        onRevertCycle={handleRevertCycle}
      />

      <CustomConfirmModal
        visible={confirmState.visible}
        variant={confirmState.variant}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}