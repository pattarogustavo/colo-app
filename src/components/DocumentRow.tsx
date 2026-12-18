import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { theme, formatDate } from '../theme';
import type { IconName } from './ui';
import type { DocumentCategory, VaultDocument } from '../types';

export const CATEGORY_ICON: Record<DocumentCategory, IconName> = {
  exam: 'flask',
  ultrasound: 'pulse',
  prescription: 'medical',
  report: 'document-text',
  vaccination: 'shield-checkmark',
  birth_certificate: 'ribbon',
  id_document: 'card',
  health_plan: 'wallet',
  other: 'document',
};

export function DocumentRow({
  doc, onPress, onLongPress, fromDoctor, babyName,
}: { doc: VaultDocument; onPress: () => void; onLongPress?: () => void; fromDoctor?: boolean; babyName?: string }) {
  const { t } = useTranslation();
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}>
      <View style={st.icon}>
        <Ionicons name={CATEGORY_ICON[doc.category] ?? 'document'} size={20} color={theme.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.title} numberOfLines={1}>{doc.title}</Text>
        <Text style={st.sub} numberOfLines={1}>
          {t(`categories.${doc.category}`)}
          {doc.exam_date ? ` · ${formatDate(doc.exam_date)}` : ''}
          {babyName ? ` · ${babyName}` : ''}
        </Text>
      </View>
      {fromDoctor ? <Text style={st.badge}>{t('vault.fromDoctor')}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={theme.textTer} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600', color: theme.text },
  sub: { fontSize: 13, color: theme.textSec, marginTop: 2 },
  badge: { fontSize: 10, fontWeight: '700', color: theme.white, backgroundColor: theme.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
});
