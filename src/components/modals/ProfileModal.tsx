// src/components/modals/ProfileModal.tsx
import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {
  X,
  LogOut,
  Trash2,
  RotateCcw,
  RefreshCw,
  Download,
  CheckCircle2,
} from 'lucide-react-native';
import { APP_ENV, APP_VERSION, IS_PROD } from '../../config/env';
import {
  checkForAppUpdate,
  downloadAndInstallApk,
  AppUpdateInfo,
  DownloadProgressState,
} from '../../services/updateService';

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
  userEmail: string;
  deletedCount: number;
  onOpenRecycleBin: () => void;
  onResetSandbox?: () => void;
  onLogout: () => void;
}

export default function ProfileModal({
  visible,
  onClose,
  userEmail,
  deletedCount,
  onOpenRecycleBin,
  onResetSandbox,
  onLogout,
}: ProfileModalProps) {
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [progress, setProgress] = useState<DownloadProgressState | null>(null);
  const [updateError, setUpdateError] = useState('');

  if (!visible) return null;

  const handleCheckUpdate = async () => {
    setUpdateError('');
    setChecking(true);
    try {
      const info = await checkForAppUpdate();
      setUpdateInfo(info);
    } catch (err: any) {
      setUpdateError(err?.message || 'Failed to check updates.');
    } finally {
      setChecking(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!updateInfo?.apkUrl) return;
    setUpdateError('');
    setDownloading(true);
    setProgress({ percent: 0, downloadedMB: '0.0', totalMB: updateInfo.sizeMB });
    try {
      await downloadAndInstallApk(
        updateInfo.apkUrl,
        updateInfo.sizeBytes,
        (p) => setProgress(p)
      );
    } catch (err: any) {
      setUpdateError(err?.message || 'APK download failed.');
    } finally {
      setDownloading(false);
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
        <View className="bg-vaultSurface border-t border-vaultBorder rounded-t-[24px] max-h-[88%] p-4 gap-3">
          <View className="flex-row justify-between items-center">
            <Text className="text-white text-base font-extrabold">
              Account & App Info
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="p-1.5 rounded-[10px] bg-vaultBg"
            >
              <X color="#94a3b8" size={18} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerClassName="gap-3 pb-6">
            <View className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3">
              <Text className="text-slate-400 text-[11px]">Signed in as</Text>
              <Text className="text-white text-[13px] font-bold mt-0.5">
                {userEmail}
              </Text>
              <Text className="text-slate-500 text-[11px] mt-1">
                Environment: {APP_ENV.toUpperCase()} • v{APP_VERSION}
              </Text>
            </View>

            {/* Custom GitHub APK OTA Updater */}
            <View className="bg-vaultBg border border-vaultBorder rounded-[14px] p-3 gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-white text-[13px] font-bold">
                  App Update ({IS_PROD ? 'Production' : 'Test'})
                </Text>
                <TouchableOpacity
                  className="flex-row items-center gap-1.5 bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-[10px]"
                  onPress={handleCheckUpdate}
                  disabled={checking || downloading}
                >
                  {checking ? (
                    <ActivityIndicator size="small" color="#fbbf24" />
                  ) : (
                    <RefreshCw color="#fbbf24" size={13} />
                  )}
                  <Text className="text-amber-400 text-xs font-bold">
                    {checking ? 'Checking...' : 'Check Update'}
                  </Text>
                </TouchableOpacity>
              </View>

              {updateInfo && (
                <View className="gap-1.5 pt-1">
                  {updateInfo.hasUpdate ? (
                    <>
                      <Text className="text-emerald-400 text-xs font-bold">
                        v{updateInfo.latestVersion} available ({updateInfo.sizeMB} MB)
                      </Text>
                      <Text className="text-slate-400 text-[11px]">
                        {updateInfo.releaseNotes}
                      </Text>
                      <TouchableOpacity
                        className="flex-row items-center justify-center gap-1.5 bg-vaultAmber py-2.5 rounded-xl mt-1"
                        onPress={handleInstallUpdate}
                        disabled={downloading}
                      >
                        <Download color="#020617" size={15} />
                        <Text className="text-vaultBg text-xs font-black">
                          {downloading
                            ? `Downloading ${progress?.percent ?? 0}%`
                            : `Download & Install (${updateInfo.sizeMB} MB)`}
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <View className="flex-row items-center gap-1.5">
                      <CheckCircle2 color="#34d399" size={14} />
                      <Text className="text-slate-300 text-xs">
                        You are on the latest v{APP_VERSION}.
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {downloading && progress && (
                <View className="gap-1 pt-1">
                  <View className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <View
                      className="h-2 rounded-full bg-vaultAmber"
                      style={[
                        styles.progressFill,
                        { width: `${Math.min(100, Math.max(2, progress.percent))}%` },
                      ]}
                    />
                  </View>
                  <Text className="text-slate-400 text-[11px]">
                    {progress.downloadedMB} / {progress.totalMB} MB ({progress.percent}%)
                  </Text>
                </View>
              )}

              {updateError ? (
                <Text className="text-rose-400 text-[11px]">{updateError}</Text>
              ) : null}
            </View>

            <TouchableOpacity
              className="flex-row items-center justify-center gap-2 bg-slate-800 border border-slate-700 py-3 rounded-[14px]"
              onPress={() => {
                onClose();
                onOpenRecycleBin();
              }}
            >
              <Trash2 color="#fbbf24" size={16} />
              <Text className="text-amber-400 text-[13px] font-bold">
                Open 3-Day Recycle Bin ({deletedCount})
              </Text>
            </TouchableOpacity>

            {!IS_PROD && onResetSandbox && (
              <TouchableOpacity
                className="flex-row items-center justify-center gap-2 bg-amber-500/15 border border-amber-500/40 py-3 rounded-[14px]"
                onPress={() => {
                  onClose();
                  onResetSandbox();
                }}
              >
                <RotateCcw color="#fbbf24" size={16} />
                <Text className="text-amber-300 text-[13px] font-bold">
                  Reset Test Sandbox Data
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              className="flex-row items-center justify-center gap-2 bg-rose-500/15 border border-rose-500/40 py-3 rounded-[14px]"
              onPress={() => {
                onClose();
                onLogout();
              }}
            >
              <LogOut color="#fb7185" size={16} />
              <Text className="text-rose-400 text-[13px] font-bold">
                Sign Out
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  progressFill: {
    height: '100%',
  },
});