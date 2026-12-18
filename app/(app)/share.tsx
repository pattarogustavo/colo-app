import React, { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import * as AccessRepo from '../../src/repositories/access.repository';
import { useLoad } from '../../src/hooks/useLoad';
import { ModalScreen } from '../../src/components/ModalScreen';
import { Button, Card, Chips, Notice, SectionTitle } from '../../src/components/ui';
import { theme, formatDate } from '../../src/theme';
import { BRAND } from '../../src/config/brand';
import type { AccessGrant, GrantScope } from '../../src/types';

const DURATIONS = [
  { value: '1', days: 1 },
  { value: '7', days: 7 },
  { value: '30', days: 30 },
  { value: '365', days: 365 },
  { value: 'none', days: null },
] as const;

function doctorLabel(g: AccessGrant, fallback: string) {
  const o = g.other;
  if (!o) return fallback;
  return `${o.full_name ?? fallback}${o.crm ? ` · CRM ${o.crm}/${o.crm_uf ?? ''}` : ''}`;
}

export default function ShareScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, profile } = useAuth();
  const { data: grants, reload } = useLoad<AccessGrant[]>(() => (user ? AccessRepo.listGrantsForMother(user.id) : null), [], [user?.id]);

  const pending = grants.filter((g) => g.status === 'pending');
  const active = grants.filter((g) => g.status === 'approved' && (!g.expires_at || new Date(g.expires_at) > new Date()));

  const shareCode = () => {
    if (!profile?.share_code) return;
    Share.share({ message: t('share.shareMessage', { app: BRAND.name, code: profile.share_code }) });
  };

  const revoke = (g: AccessGrant) => {
    Alert.alert(t('share.revokeTitle'), t('share.revokeText', { name: doctorLabel(g, t('share.doctor')) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('share.revoke'), style: 'destructive', onPress: async () => { await AccessRepo.decideAccess(g.id, 'revoked'); reload(); } },
    ]);
  };

  return (
    <ModalScreen title={t('share.title')}>
      <Card style={{ alignItems: 'center' }}>
        <Text style={st.codeLabel}>{t('share.yourCode')}</Text>
        <Text style={st.code}>{profile?.share_code ?? '------'}</Text>
        <Text style={st.codeHelp}>{t('share.codeHelp')}</Text>
        <Button title={t('share.sendCode')} icon="share-outline" variant="secondary" onPress={shareCode} style={{ marginTop: 12, alignSelf: 'stretch' }} />
      </Card>
      <Notice text={t('share.howItWorks')} />

      {pending.length > 0 && <SectionTitle>{t('share.pending')}</SectionTitle>}
      {pending.map((g) => <PendingCard key={g.id} grant={g} onDone={reload} />)}

      <SectionTitle>{t('share.active')}</SectionTitle>
      <Card>
        {active.length === 0 ? <Text style={{ color: theme.textSec }}>{t('share.noActive')}</Text> : null}
        {active.map((g) => (
          <View key={g.id} style={st.row}>
            <View style={{ flex: 1 }}>
              <Text style={st.rowTitle}>{doctorLabel(g, t('share.doctor'))}</Text>
              <Text style={st.rowSub}>
                {t(`share.scope.${g.scope}`)} · {g.expires_at ? t('share.until', { date: formatDate(g.expires_at.slice(0, 10)) }) : t('share.noExpiry')}
              </Text>
            </View>
            <Pressable onPress={() => revoke(g)} hitSlop={8}>
              <Text style={{ color: theme.danger, fontWeight: '600' }}>{t('share.revoke')}</Text>
            </Pressable>
          </View>
        ))}
      </Card>

      <Button title={t('share.seeLog')} icon="list" variant="ghost" onPress={() => router.push('/access-log')} />
    </ModalScreen>
  );
}

function PendingCard({ grant, onDone }: { grant: AccessGrant; onDone: () => void }) {
  const { t } = useTranslation();
  const [scope, setScope] = useState<GrantScope>('all');
  const [duration, setDuration] = useState<string>('30');
  const [busy, setBusy] = useState(false);

  const decide = async (status: 'approved' | 'denied') => {
    setBusy(true);
    const days = DURATIONS.find((d) => d.value === duration)?.days ?? null;
    await AccessRepo.decideAccess(grant.id, status, scope, days);
    setBusy(false);
    onDone();
  };

  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 12 }}>
        <Ionicons name="person-circle" size={36} color={theme.accent} />
        <View style={{ flex: 1 }}>
          <Text style={st.rowTitle}>{doctorLabel(grant, t('share.doctor'))}</Text>
          <Text style={st.rowSub}>{t('share.requestedOn', { date: formatDate(grant.requested_at.slice(0, 10)) })}</Text>
        </View>
      </View>
      <Text style={st.label}>{t('share.whatCanSee')}</Text>
      <Chips value={scope} onChange={setScope} options={(['all', 'pregnancy', 'baby'] as const).map((s) => ({ value: s, label: t(`share.scope.${s}`) }))} />
      <Text style={st.label}>{t('share.forHowLong')}</Text>
      <Chips value={duration} onChange={setDuration} options={DURATIONS.map((d) => ({ value: d.value, label: t(`share.duration.${d.value}`) }))} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title={t('share.deny')} variant="ghost" onPress={() => decide('denied')} disabled={busy} style={{ flex: 1 }} />
        <Button title={t('share.approve')} onPress={() => decide('approved')} loading={busy} style={{ flex: 2 }} />
      </View>
    </Card>
  );
}

const st = StyleSheet.create({
  codeLabel: { fontSize: 13, color: theme.textSec, fontWeight: '600' },
  code: { fontSize: 40, fontWeight: '800', letterSpacing: 6, color: theme.primary, marginVertical: 8 },
  codeHelp: { fontSize: 13, color: theme.textSec, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: theme.text },
  rowSub: { fontSize: 13, color: theme.textSec, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '600', color: theme.textSec, marginBottom: 8 },
});
