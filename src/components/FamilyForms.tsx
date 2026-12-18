import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Chips, DateField, Field, isoToBr, parseBrDate } from './ui';
import { dueDateFromLmp, toISODate } from '../content/prenatal';
import { theme } from '../theme';
import type { Sex } from '../types';

/** Cadastro da gestação: pela DUM ou direto pela DPP. */
export function PregnancyForm({
  initialDue, initialLmp, onSubmit, submitLabel,
}: {
  initialDue?: string | null;
  initialLmp?: string | null;
  onSubmit: (dueISO: string, lmpISO: string | null) => Promise<string | void>;
  submitLabel: string;
}) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'lmp' | 'due'>(initialLmp || !initialDue ? 'lmp' : 'due');
  const [lmp, setLmp] = useState(isoToBr(initialLmp));
  const [due, setDue] = useState(isoToBr(initialDue));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    let dueISO: string | null;
    let lmpISO: string | null = null;
    if (mode === 'lmp') {
      lmpISO = parseBrDate(lmp);
      if (!lmpISO) return setError(t('common.invalidDate'));
      const daysAgo = (Date.now() - new Date(lmpISO).getTime()) / 86400000;
      if (daysAgo < 0 || daysAgo > 300) return setError(t('pregnancy.lmpOutOfRange'));
      dueISO = dueDateFromLmp(lmpISO);
    } else {
      dueISO = parseBrDate(due);
      if (!dueISO) return setError(t('common.invalidDate'));
      const daysAhead = (new Date(dueISO).getTime() - Date.now()) / 86400000;
      if (daysAhead < -21 || daysAhead > 300) return setError(t('pregnancy.dueOutOfRange'));
    }
    setLoading(true);
    const err = await onSubmit(dueISO, lmpISO);
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <View>
      <Chips
        value={mode}
        onChange={setMode}
        options={[
          { value: 'lmp', label: t('pregnancy.byLmp') },
          { value: 'due', label: t('pregnancy.byDue') },
        ]}
      />
      {mode === 'lmp' ? (
        <DateField label={t('pregnancy.lmp')} value={lmp} onChange={setLmp} />
      ) : (
        <DateField label={t('pregnancy.due')} value={due} onChange={setDue} />
      )}
      {mode === 'lmp' && parseBrDate(lmp) ? (
        <Text style={{ color: theme.textSec, marginBottom: 12 }}>
          {t('pregnancy.estimatedDue', { date: isoToBr(dueDateFromLmp(parseBrDate(lmp)!)) })}
        </Text>
      ) : null}
      {error ? <Text style={{ color: theme.danger, marginBottom: 12 }}>{error}</Text> : null}
      <Button title={submitLabel} onPress={submit} loading={loading} />
    </View>
  );
}

/** Cadastro do bebê. */
export function BabyForm({
  initial, onSubmit, submitLabel,
}: {
  initial?: { name: string; birth_date: string; sex: Sex };
  onSubmit: (input: { name: string; birth_date: string; sex: Sex }) => Promise<string | void>;
  submitLabel: string;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? '');
  const [birth, setBirth] = useState(isoToBr(initial?.birth_date));
  const [sex, setSex] = useState<Sex>(initial?.sex ?? 'female');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    const birthISO = parseBrDate(birth);
    if (!name.trim()) return setError(t('baby.nameRequired'));
    if (!birthISO || birthISO > toISODate(new Date())) return setError(t('common.invalidDate'));
    setLoading(true);
    const err = await onSubmit({ name: name.trim(), birth_date: birthISO, sex });
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <View>
      <Field label={t('baby.name')} value={name} onChangeText={setName} />
      <DateField label={t('baby.birthDate')} value={birth} onChange={setBirth} />
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSec, marginBottom: 8 }}>{t('baby.sex')}</Text>
      <Chips
        value={sex}
        onChange={setSex}
        options={[
          { value: 'female', label: t('baby.female') },
          { value: 'male', label: t('baby.male') },
        ]}
      />
      <Text style={{ fontSize: 12, color: theme.textTer, marginBottom: 12 }}>{t('baby.sexWhy')}</Text>
      {error ? <Text style={{ color: theme.danger, marginBottom: 12 }}>{error}</Text> : null}
      <Button title={submitLabel} onPress={submit} loading={loading} />
    </View>
  );
}
