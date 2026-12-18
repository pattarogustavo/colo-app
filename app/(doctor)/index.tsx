import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import * as AccessRepo from '../../src/repositories/access.repository';
import { useLoad } from '../../src/hooks/useLoad';
import { Button, Card, EmptyState, Field, Notice, Screen, SectionTitle } from '../../src/components/ui';
import { theme, formatDate } from '../../src/theme';
import type { AccessGrant } from '../../src/types';

const ERROR_KEYS: Record<string, string> = {
  code_not_found: 'doctor.errors.codeNotFound',
  doctor_not_verified: 'doctor.errors.notVerified',
  only_doctors: 'doctor.errors.onlyDoctors',
};

export default function DoctorHome() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, profile } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const { data: grants, reload } = useLoad<AccessGrant[]>(() => (user ? AccessRepo.listGrantsForDoctor(user.id) : null), [], [user?.id]);

  const now = new Date();
  const active = grants.filter((g) => g.status === 'approved' && (!g.expires_at || new Date(g.expires_at) > now));
  const pending = grants.filter((g) => g.status === 'pending');

  const request = async () => {
    setMessage(null);
    if (code.trim().length < 6) return;
    setBusy(true);
    const r = await AccessRepo.requestAccess(code);
    setBusy(false);
    if (!r.ok) {
      const key = Object.keys(ERROR_KEYS).find((k) => r.error.includes(k));
      setMessage({ text: t(key ? ERROR_KEYS[key] : 'common.saveError'), ok: false });
      return;
    }
    setCode('');
    setMessage({ text: t('doctor.requestSent'), ok: true });
    reload();
  };

  return (
    <Screen
      title={t('doctor.title')}
      subtitle={profile?.full_name ?? ''}
      onRefresh={reload}
      right={
        <Pressable onPress={() => router.push('/settings')} hitSlop={12}>
          <Ionicons name="settings-outline" size={24} color={theme.text} />
        </Pressable>
      }
    >
      {!profile?.doctor_verified && <Notice tone="warn" text={t('doctor.pendingVerification')} />}

      <Card>
        <Text style={st.cardTitle}>{t('doctor.addPatient')}</Text>
        <Text style={st.muted}>{t('doctor.addPatientHelp')}</Text>
        <View style={{ height: 12 }} />
        <Field label={t('doctor.code')} value={code} onChangeText={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} autoCapitalize="characters" placeholder="ABC234" />
        {message ? <Text style={{ color: message.ok ? theme.good : theme.danger, marginBottom: 12 }}>{message.text}</Text> : null}
        <Button title={t('doctor.requestAccess')} onPress={request} loading={busy} disabled={!profile?.doctor_verified || code.length < 6} />
      </Card>

      <SectionTitle>{t('doctor.patients')}</SectionTitle>
      {active.length === 0 ? (
        <EmptyState icon="people-outline" title={t('doctor.noPatients')} />
      ) : (
        active.map((g) => (
          <Card key={g.id} onPress={() => router.push({ pathname: '/(doctor)/patient/[id]', params: { id: g.mother_id } })} style={st.row}>
            <Ionicons name="person-circle" size={36} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text style={st.cardTitle}>{g.other?.full_name ?? t('doctor.patient')}</Text>
              <Text style={st.muted}>
                {t(`share.scope.${g.scope}`)} · {g.expires_at ? t('share.until', { date: formatDate(g.expires_at.slice(0, 10)) }) : t('share.noExpiry')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.textTer} />
          </Card>
        ))
      )}

      {pending.length > 0 && (
        <>
          <SectionTitle>{t('doctor.waiting')}</SectionTitle>
          <Card>
            {pending.map((g) => (
              <Text key={g.id} style={[st.muted, { paddingVertical: 6 }]}>
                {t('doctor.waitingItem', { date: formatDate(g.requested_at.slice(0, 10)) })}
              </Text>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  cardTitle: { fontSize: 16, fontWeight: '600', color: theme.text },
  muted: { fontSize: 14, color: theme.textSec, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
