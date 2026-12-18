import React, { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../src/lib/supabase';
import * as AccessRepo from '../../../src/repositories/access.repository';
import * as FamilyRepo from '../../../src/repositories/family.repository';
import { openDocument } from '../../../src/services/documents.service';
import { gestationalAge } from '../../../src/content/prenatal';
import { DocumentRow } from '../../../src/components/DocumentRow';
import { Button, Card, EmptyState, Screen, SectionTitle } from '../../../src/components/ui';
import { babyAgeLabel } from '../../../src/lib/format';
import { theme, formatDate, formatNumber } from '../../../src/theme';
import type { Baby, GrowthMeasurement, Pregnancy, Profile, VaultDocument } from '../../../src/types';

export default function PatientScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [mother, setMother] = useState<Pick<Profile, 'full_name'> | null>(null);
  const [pregnancy, setPregnancy] = useState<Pregnancy | null>(null);
  const [babies, setBabies] = useState<(Baby & { last?: GrowthMeasurement })[]>([]);
  const [docs, setDocs] = useState<VaultDocument[]>([]);

  const load = useCallback(async () => {
    if (!id) return;
    // A RLS só devolve o que a mãe liberou (escopo e validade).
    const [m, p, b, d] = await Promise.all([
      supabase.from('profiles').select('full_name').eq('id', id).maybeSingle(),
      FamilyRepo.getActivePregnancy(id),
      FamilyRepo.listBabies(id),
      AccessRepo.listPatientDocuments(id),
    ]);
    setMother((m.data as any) ?? null);
    setPregnancy(p.ok ? p.data : null);
    setDocs(d.ok ? d.data : []);
    if (b.ok) {
      const withLast = await Promise.all(b.data.map(async (baby) => {
        const ms = await FamilyRepo.listMeasurements(baby.id);
        return { ...baby, last: ms.ok ? ms.data[ms.data.length - 1] : undefined };
      }));
      setBabies(withLast);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const ga = pregnancy ? gestationalAge(pregnancy.due_date) : null;

  return (
    <Screen
      title={mother?.full_name ?? t('doctor.patient')}
      onRefresh={load}
      right={
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={26} color={theme.text} />
        </Pressable>
      }
    >
      {pregnancy && ga && (
        <Card>
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.primary }}>{t('vault.pregnancy').toUpperCase()}</Text>
          <Text style={{ fontSize: 20, fontWeight: '700', color: theme.text, marginTop: 4 }}>{t('home.weeks', { weeks: ga.weeks, days: ga.days })}</Text>
          <Text style={{ color: theme.textSec, marginTop: 4 }}>{t('home.dueOn', { date: formatDate(pregnancy.due_date) })}</Text>
        </Card>
      )}
      {babies.map((b) => (
        <Card key={b.id}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text }}>{b.name}</Text>
          <Text style={{ color: theme.textSec, marginTop: 2 }}>{babyAgeLabel(t, b.birth_date)}</Text>
          {b.last ? (
            <Text style={{ color: theme.text, marginTop: 6 }}>
              {t('doctor.lastMeasurement', { date: formatDate(b.last.measured_at) })}: {b.last.weight_kg ? `${formatNumber(b.last.weight_kg, 2)} kg` : ''} {b.last.length_cm ? `· ${formatNumber(b.last.length_cm, 1)} cm` : ''}
            </Text>
          ) : null}
        </Card>
      ))}

      <Button title={t('doctor.sendDocument')} icon="cloud-upload" onPress={() => router.push({ pathname: '/add-document', params: { motherId: id } })} style={{ marginVertical: 8 }} />

      <SectionTitle>{t('doctor.documents')}</SectionTitle>
      {docs.length === 0 ? <EmptyState icon="folder-open-outline" title={t('vault.empty')} /> : (
        <Card>
          {docs.map((d) => (
            <DocumentRow key={d.id} doc={d} onPress={() => openDocument(d, { asDoctor: true })} babyName={babies.find((b) => b.id === d.baby_id)?.name} />
          ))}
        </Card>
      )}
      <View style={{ height: 8 }} />
      <Text style={{ fontSize: 12, color: theme.textTer, textAlign: 'center' }}>{t('doctor.loggedNotice')}</Text>
    </Screen>
  );
}
