import React, { useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../src/context/AuthContext';
import * as FamilyRepo from '../../src/repositories/family.repository';
import { ModalScreen } from '../../src/components/ModalScreen';
import { Button, DateField, Field, isoToBr, parseBrDate } from '../../src/components/ui';
import { toISODate } from '../../src/content/prenatal';
import { theme } from '../../src/theme';

function toNumber(text: string): number | null {
  const v = text.replace(',', '.').trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : NaN;
}

export default function AddMeasurement() {
  const { t } = useTranslation();
  const router = useRouter();
  const { babyId } = useLocalSearchParams<{ babyId: string }>();
  const { user } = useAuth();
  const [date, setDate] = useState(isoToBr(toISODate(new Date())));
  const [weight, setWeight] = useState('');
  const [length, setLength] = useState('');
  const [head, setHead] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    if (!user || !babyId) return;
    const dateISO = parseBrDate(date);
    if (!dateISO) return setError(t('common.invalidDate'));
    // aceita gramas (ex.: 3450) e converte para kg
    let w = toNumber(weight);
    if (w !== null && !Number.isNaN(w) && w > 100) w = w / 1000;
    const l = toNumber(length);
    const h = toNumber(head);
    if ([w, l, h].some((v) => Number.isNaN(v))) return setError(t('baby.invalidNumber'));
    if (w === null && l === null && h === null) return setError(t('baby.fillOne'));
    setSaving(true);
    const r = await FamilyRepo.addMeasurement(user.id, { baby_id: babyId, measured_at: dateISO, weight_kg: w, length_cm: l, head_cm: h });
    setSaving(false);
    if (!r.ok) return setError(t('common.saveError'));
    router.back();
  };

  return (
    <ModalScreen title={t('baby.addMeasurement')}>
      <DateField label={t('baby.measuredAt')} value={date} onChange={setDate} />
      <Field label={t('baby.weightKg')} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="3,45" />
      <Field label={t('baby.lengthCm')} value={length} onChangeText={setLength} keyboardType="decimal-pad" placeholder="50,5" />
      <Field label={t('baby.headCm')} value={head} onChangeText={setHead} keyboardType="decimal-pad" placeholder="35" />
      {error ? <Text style={{ color: theme.danger, marginBottom: 12 }}>{error}</Text> : null}
      <Button title={t('common.save')} onPress={save} loading={saving} />
    </ModalScreen>
  );
}
