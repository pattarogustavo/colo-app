import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { useFamily } from '../../../src/context/FamilyContext';
import * as FamilyRepo from '../../../src/repositories/family.repository';
import { BABY_VACCINES, NEWBORN_SCREENINGS, ageInDays, ageInMonths, growthBand, type GrowthMetric } from '../../../src/content/baby';
import { GrowthChart } from '../../../src/components/GrowthChart';
import { Button, Card, CheckRow, Chips, EmptyState, Notice, Screen, SectionTitle } from '../../../src/components/ui';
import { theme, formatDate, formatNumber } from '../../../src/theme';
import { babyAgeLabel } from '../../../src/lib/format';
import type { GrowthMeasurement } from '../../../src/types';

export default function BabyTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const { babies, selectedBaby: baby, selectBaby } = useFamily();
  const [metric, setMetric] = useState<GrowthMetric>('weight');
  const [measurements, setMeasurements] = useState<GrowthMeasurement[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!baby) return;
    const [m, c] = await Promise.all([FamilyRepo.listMeasurements(baby.id), FamilyRepo.listBabyChecks(baby.id)]);
    if (m.ok) setMeasurements(m.data);
    if (c.ok) setDone(new Set(c.data.map((x) => x.item_key)));
  }, [baby]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!baby || !user) {
    return (
      <Screen title={t('baby.title')}>
        <EmptyState
          icon="happy-outline"
          title={t('baby.noBaby')}
          text={t('baby.noBabyText')}
          action={<Button title={t('home.addBaby')} onPress={() => router.push('/(app)/add-baby')} />}
        />
      </Screen>
    );
  }

  const toggle = async (key: string) => {
    const next = new Set(done);
    const willBeDone = !next.has(key);
    if (willBeDone) next.add(key); else next.delete(key);
    setDone(next);
    const r = await FamilyRepo.setBabyItemDone(user.id, baby.id, key, willBeDone);
    if (!r.ok) load();
  };

  const points = measurements
    .map((m) => ({ ageMonths: ageInMonths(baby.birth_date, new Date(m.measured_at + 'T12:00:00')), value: metric === 'weight' ? m.weight_kg : m.length_cm }))
    .filter((p): p is { ageMonths: number; value: number } => p.value !== null && p.ageMonths <= 12);

  const lastWithValue = [...measurements].reverse().find((m) => (metric === 'weight' ? m.weight_kg : m.length_cm) !== null);
  const band = lastWithValue
    ? growthBand(metric, baby.sex, ageInMonths(baby.birth_date, new Date(lastWithValue.measured_at + 'T12:00:00')), (metric === 'weight' ? lastWithValue.weight_kg : lastWithValue.length_cm)!)
    : null;

  const age = ageInDays(baby.birth_date);
  const deleteMeasurement = (m: GrowthMeasurement) => {
    Alert.alert(t('baby.deleteMeasurement'), formatDate(m.measured_at), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => { await FamilyRepo.deleteMeasurement(m.id); load(); } },
    ]);
  };

  return (
    <Screen
      title={baby.name}
      subtitle={babyAgeLabel(t, baby.birth_date)}
      right={
        <Pressable onPress={() => router.push('/(app)/add-baby')} hitSlop={12}>
          <Ionicons name="person-add-outline" size={24} color={theme.text} />
        </Pressable>
      }
    >
      {babies.length > 1 && (
        <Chips scroll value={baby.id} onChange={selectBaby} options={babies.map((b) => ({ value: b.id, label: b.name }))} />
      )}

      <SectionTitle right={<Text style={st.link} onPress={() => router.push({ pathname: '/(app)/add-measurement', params: { babyId: baby.id } })}>+ {t('baby.addMeasurement')}</Text>}>
        {t('baby.growth')}
      </SectionTitle>
      <Card>
        <Chips
          value={metric}
          onChange={setMetric}
          options={[{ value: 'weight', label: t('baby.weight') }, { value: 'length', label: t('baby.length') }]}
        />
        <GrowthChart metric={metric} sex={baby.sex} points={points} unit={metric === 'weight' ? 'kg' : 'cm'} />
        <Text style={st.legend}>{t('baby.chartLegend')}</Text>
        {band && (
          <Text style={[st.band, { color: band === 'normal' ? theme.good : theme.warn }]}>
            {t(`baby.band.${band}`)}
          </Text>
        )}
        {age > 366 ? <Text style={st.legend}>{t('baby.chartOnlyFirstYear')}</Text> : null}
      </Card>

      {measurements.length > 0 && (
        <Card>
          {[...measurements].reverse().map((m) => (
            <Pressable key={m.id} onLongPress={() => deleteMeasurement(m)} style={st.mRow}>
              <Text style={st.mDate}>{formatDate(m.measured_at)}</Text>
              <Text style={st.mVal}>{m.weight_kg ? `${formatNumber(m.weight_kg, 2)} kg` : '—'}</Text>
              <Text style={st.mVal}>{m.length_cm ? `${formatNumber(m.length_cm, 1)} cm` : '—'}</Text>
              <Text style={st.mVal}>{m.head_cm ? `PC ${formatNumber(m.head_cm, 1)}` : ''}</Text>
            </Pressable>
          ))}
        </Card>
      )}

      <Notice text={t('baby.disclaimer')} />

      <SectionTitle>{t('baby.screenings')}</SectionTitle>
      <Card>
        {NEWBORN_SCREENINGS.map((i) => (
          <CheckRow key={i.key} checked={done.has(i.key)} onToggle={() => toggle(i.key)} title={i.name} subtitle={i.why}
            badge={!done.has(i.key) && age >= i.atDays ? t('baby.due') : undefined} />
        ))}
      </Card>

      <SectionTitle>{t('baby.vaccines')}</SectionTitle>
      <Card>
        {BABY_VACCINES.map((i) => (
          <CheckRow key={i.key} checked={done.has(i.key)} onToggle={() => toggle(i.key)} title={i.name} subtitle={i.why}
            badge={!done.has(i.key) && age >= i.atDays ? t('baby.due') : undefined} />
        ))}
      </Card>

      <View style={{ gap: 10 }}>
        <Button title={t('baby.attachDocument')} icon="cloud-upload" variant="secondary"
          onPress={() => router.push({ pathname: '/add-document', params: { subject: 'baby', babyId: baby.id } })} />
        <Button title={t('home.alertSigns')} icon="warning" variant="ghost" onPress={() => router.push('/(app)/alerts')} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  link: { color: theme.primaryDark, fontWeight: '600', fontSize: 14 },
  legend: { fontSize: 12, color: theme.textTer, marginTop: 8 },
  band: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  mRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.border },
  mDate: { flex: 1.3, color: theme.text, fontSize: 14 },
  mVal: { flex: 1, color: theme.textSec, fontSize: 14, textAlign: 'right' },
});
