import { Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import i18n from '../i18n';
import * as DocumentsRepo from '../repositories/documents.repository';
import * as AccessRepo from '../repositories/access.repository';
import type { VaultDocument } from '../types';

/** Abre o arquivo por uma URL assinada de 5 minutos. Médicos registram a visualização. */
export async function openDocument(doc: VaultDocument, opts: { asDoctor?: boolean } = {}): Promise<void> {
  if (opts.asDoctor) await AccessRepo.logDocumentView(doc.id);
  const r = await DocumentsRepo.getSignedUrl(doc.file_path);
  if (!r.ok) {
    Alert.alert(i18n.t('common.error'), i18n.t('vault.openError'));
    return;
  }
  await WebBrowser.openBrowserAsync(r.data);
}
