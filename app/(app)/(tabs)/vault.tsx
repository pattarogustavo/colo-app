import React, { useMemo, useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { useFamily } from '../../../src/context/FamilyContext';
import * as DocumentsRepo from '../../../src/repositories/documents.repository';
import { openDocument } from '../../../src/services/documents.service';
import { useLoad } from '../../../src/hooks/useLoad';
import { DocumentRow } from '../../../src/components/DocumentRow';
import { Button, Card, Chips, EmptyState, Loading, Screen } from '../../../src/components/ui';
import { FREE_DOCUMENT_LIMIT } from '../../../src/config/brand';
import { theme } from '../../../src/theme';
import type { VaultDocument } from '../../../src/types';

export default function Vault() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isPremium } = useAuth();
  const { babies } = useFamily();
  const [filter, setFilter] = useState<string>('all');
  const { data: docs, setData, loading, reload } = useLoad<VaultDocument[]>(
    () => (user ? DocumentsRepo.listDocuments(user.id) : null), [], [user?.id]
  );

  const filtered = useMemo(() => docs.filter((d) => {
    if (filter === 'all') return true;
    if (filter === 'pregnancy') return d.subject === 'pregnancy';
    return d.baby_id === filter;
  }), [docs, filter]);

  const babyName = (id: string | null) => babies.find((b) => b.id === id)?.name;

  const confirmDelete = (doc: VaultDocument) => {
    Alert.alert(t('vault.deleteTitle'), t('vault.deleteText', { title: doc.title }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'), style: 'destructive',
        onPress: async () => {
          const r = await DocumentsRepo.deleteDocument(doc);
          if (r.ok) setData(docs.filter((d) => d.id !== doc.id));
          else Alert.alert(t('common.error'), r.error);
        },
      },
    ]);
  };

  const add = () => {
    if (!isPremium && docs.length >= FREE_DOCUMENT_LIMIT) router.push('/premium');
    else router.push('/add-document');
  };

  return (
    <Screen
      title={t('vault.title')}
      subtitle={t('vault.subtitle')}
      onRefresh={reload}
      right={
        <Pressable onPress={add} hitSlop={12}>
          <Ionicons name="add-circle" size={32} color={theme.primary} />
        </Pressable>
      }
    >
      <Chips
        scroll
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('vault.all') },
          { value: 'pregnancy', label: t('vault.pregnancy') },
          ...babies.map((b) => ({ value: b.id, label: b.name })),
        ]}
      />
      {loading ? <Loading /> : filtered.length === 0 ? (
        <EmptyState
          icon="folder-open-outline"
          title={t('vault.empty')}
          text={t('vault.emptyText')}
          action={<Button title={t('home.addDocument')} icon="cloud-upload" onPress={add} />}
        />
      ) : (
        <Card>
          {filtered.map((d) => (
            <DocumentRow
              key={d.id}
              doc={d}
              babyName={babyName(d.baby_id)}
              fromDoctor={d.uploaded_by !== user?.id}
              onPress={() => openDocument(d)}
              onLongPress={() => confirmDelete(d)}
            />
          ))}
        </Card>
      )}
      {!isPremium && docs.length > 0 ? (
        <Text style={{ color: theme.textTer, fontSize: 12, textAlign: 'center', marginTop: 8 }}>
          {t('vault.freeUsage', { used: docs.length, limit: FREE_DOCUMENT_LIMIT })}
        </Text>
      ) : null}
      {docs.length > 0 ? <Text style={{ color: theme.textTer, fontSize: 12, textAlign: 'center', marginTop: 4 }}>{t('vault.longPressHint')}</Text> : null}
    </Screen>
  );
}
