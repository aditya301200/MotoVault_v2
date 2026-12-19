import { Paths, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function exportFullJsonBackup(payload: unknown): Promise<void> {
  const file = new File(Paths.cache, `motovault-backup-${Date.now()}.json`);
  file.write(JSON.stringify(payload, null, 2));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export MotoVault JSON Backup',
    });
  }
}