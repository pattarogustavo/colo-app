import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../src/context/AuthContext';
import { useFamily } from '../src/context/FamilyContext';
import * as DocumentsRepo from '../src/repositories/documents.repository';
import { Button, Chips, DateField, Field, ModalHeader, Notice, parseBrDate } from '../src/components/ui';
import { theme } from '../src/theme';
import { DOCUMENT_CATEGORIES, type DocumentCategory, type DocumentSubject } from '../src/types';

interface PickedFile { uri: string; mimeType: string; name: string; size?: number | null }

/**
 * Envio de documento para o cofre. Usado pela mãe (no próprio cofre) e pelo
 * médico (com ?motherId=..., enviando para o cofre da paciente).
 */
export default function AddDocument() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ subject?: string; category?: string; babyId?: string; motherId?: string }>();
  const { user } = useAuth();
  const { babies } = useFamily();

  const asDoctor = !!params.motherId;
  const motherId = params.motherId ?? user?.id ?? '';

  const [file, setFile] = useState<PickedFile | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>((params.category as DocumentCategory) ?? 'exam');
  const initialTarget = params.babyId ?? (params.subject === 'baby' ? (babies[0]?.id ?? 'baby') : 'pregnancy');
  const [target, setTarget] = useState<string>(initialTarget);
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickPhoto = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(t('common.error'), t('addDocument.permissionDenied'));
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    setFile({ uri: a.uri, mimeType: a.mimeType ?? 'image/jpeg', name: a.fileName ?? 'foto.jpg', size: a.fileSize });
  };

  const pickPdf = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    setFile({ uri: a.uri, mimeType: a.mimeType ?? 'application/pdf', name: a.name, size: a.size });
    if (!title) setTitle(a.name.replace(/\.[a-z0-9]+$/i, ''));
  };

  const save = async () => {
    setError(null);
    if (!user || !motherId) return;
    if (!file) return setError(t('addDocument.pickFile'));
    if (!title.trim()) return setError(t('addDocument.titleRequired'));
    const dateISO = date ? parseBrDate(date) : null;
    if (date && !dateISO) return setError(t('common.invalidDate'));
    if (file.size && file.size > 20 * 1024 * 1024) return setError(t('addDocument.tooBig'));

    const subject: DocumentSubject = target === 'pregnancy' ? 'pregnancy' : 'baby';
    const babyId = subject === 'baby' && target !== 'baby' ? target : null;

    setSaving(true);
    const r = await DocumentsRepo.uploadDocument({
      motherId,
      uploadedBy: user.id,
      fileUri: file.uri,
      mimeType: file.mimeType,
      sizeBytes: file.size ?? null,
      subject,
      babyId,
      category,
      title: title.trim(),
      examDate: dateISO,
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (!r.ok) return setError(t('addDocument.uploadError'));
    router.back();
  };

  const targetOptions = asDoctor
    ? [{ value: 'pregnancy', label: t('vault.pregnancy') }, { value: 'baby', label: t('tabs.baby') }]
    : [{ value: 'pregnancy', label: t('vault.pregnancy') }, ...babies.map((b) => ({ value: b.id, label: b.name }))];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          <ModalHeader title={asDoctor ? t('addDocument.titleDoctor') : t('addDocument.title')} onClose={() => router.back()} />
          {asDoctor ? <Notice text={t('addDocument.doctorNotice')} /> : null}

          {file ? (
            <View style={st.file}>
              <Ionicons name={file.mimeType === 'application/pdf' ? 'document' : 'image'} size={22} color={theme.primary} />
              <Text style={st.fileName} numberOfLines={1}>{file.name}</Text>
              <Ionicons name="close-circle" size={22} color={theme.textTer} onPress={() => setFile(null)} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              <Button title={t('addDocument.camera')} icon="camera" variant="secondary" onPress={() => pickPhoto(true)} style={{ flex: 1, paddingHorizontal: 8 }} />
              <Button title={t('addDocument.gallery')} icon="images" variant="secondary" onPress={() => pickPhoto(false)} style={{ flex: 1, paddingHorizontal: 8 }} />
              <Button title={t('addDocument.file')} icon="document-attach" variant="secondary" onPress={pickPdf} style={{ flex: 1, paddingHorizontal: 8 }} />
            </View>
          )}

          <Field label={t('addDocument.name')} value={title} onChangeText={setTitle} placeholder={t('addDocument.namePlaceholder')} />

          <Text style={st.label}>{t('addDocument.belongsTo')}</Text>
          <Chips scroll value={target} onChange={setTarget} options={targetOptions} />

          <Text style={st.label}>{t('addDocument.category')}</Text>
          <Chips scroll value={category} onChange={setCategory} options={DOCUMENT_CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) }))} />

          <DateField label={t('addDocument.date')} value={date} onChange={setDate} />
          <Field label={t('addDocument.notes')} value={notes} onChangeText={setNotes} multiline style={{ minHeight: 70 }} />

          {error ? <Text style={{ color: theme.danger, marginBottom: 12 }}>{error}</Text> : null}
          <Button title={t('common.save')} onPress={save} loading={saving} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: theme.textSec, marginBottom: 8 },
  file: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12,
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, marginBottom: 16,
  },
  fileName: { flex: 1, fontSize: 15, color: theme.text },
});
