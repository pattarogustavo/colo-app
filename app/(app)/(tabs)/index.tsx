import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { useFamily } from '../../../src/context/FamilyContext';
import * as FamilyRepo from '../../../src/repositories/family.repository';
import * as AccessRepo from '../../../src/repositories/access.repository';
import { PRENATAL_EXAMS, examTiming, gestationalAge, TRIMESTERS } from '../../../src/content/prenatal';
import { babyAgeLabel } from '../../../src/lib/format';
import { Card, CheckRow, Screen, SectionTitle, type IconName } from '../../../src/components/ui';
import { theme, formatDate, formatNumber } from '../../../src/theme';
import type { AccessGrant, GrowthMeasurement } from '../../../src/types';

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, profile } = useAuth();
  const { pregnancy, babies, refresh } = useFamily();
  const [doneKeys, setDoneKeys] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<AccessGrant[]>([]);
  const [lastByBaby, setLastByBaby] = useState<Record<string, GrowthMeasurement | undefined>>({});
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const tasks: Promise<unknown>[] = [];
    if (pregnancy) {
      tasks.push(FamilyRepo.listExamChecks(pregnancy.id).then((r) => r.ok && setDoneKeys(new Set(r.data.map((c) => c.exam_key)))));
    }
    tasks.push(AccessRepo.listGrantsForMother(user.id).then((r) => r.ok && setPending(r.data.filter((g) => g.status === 'pending'))));
    tasks.push(
      Promise.all(babies.map((b) => FamilyRepo.listMeasurements(b.id).then((r) => [b.id, r.ok ? r.data[r.data.length - 1] : undefined] as const)))
        .then((entries) => setLastByBaby(Object.fromEntries(entries)))
    );
    await Promise.all(tasks);
  }, [user, pregnancy, babies]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    await load();
    setRefreshing(false);
  };

  const ga = pregnancy ? gestationalAge(pregnancy.due_date) : null;
  const nowExams = ga ? PRENATAL_EXAMS.filter((e) => examTiming(e, ga.weeks) === 'now' && !doneKeys.has(e.key)) : [];
  const trimester = ga ? TRIMESTERS.find((tr) => ga.weeks >= tr.fromWeek && ga.weeks <= tr.toWeek) : null;
  const daysLeft = pregnancy ? Math.ceil((new Date(pregnancy.due_date).getTime() - Date.now()) / 86400000) : 0;
  const firstName = profile?.full_name?.split(' ')[0] ?? '';

  return (
    <Screen
      title={t('home.hello', { name: firstName })}
      subtitle={t('home.subtitle')}
      onRefresh={onRefresh}
      refreshing={refreshing}
      right={
        <Pressable onPress={() => router.push('/settings')} hitSlop={12}>
          <Ionicons name="settings-outline" size={24} color={theme.text} />
        </Pressable>
      }
    >
      {pending.length > 0 && (
        <Card onPress={() => router.push('/(app)/share')} style={st.alertCard}>
          <Ionicons name="person-add" size={22} color={theme.primaryDark} />
          <Text style={st.alertText}>{t('home.pendingRequests', { count: pending.length })}</Text>
          <Ionicons name="chevron-forward" size={20} color={theme.primaryDark} />
        </Card>
      )}

      {pregnancy && ga && (
        <Card onPress={() => router.push('/(app)/pregnancy')}>
          <Text style={st.kicker}>{trimester?.label}</Text>
          <Text style={st.big}>{t('home.weeks', { weeks: ga.weeks, days: ga.days })}</Text>
          <View style={st.progressTrack}>
            <View style={[st.progressFill, { width: `${Math.min(100, (ga.totalDays / 280) * 100)}%` }]} />
          </View>
          <Text style={st.muted}>
            {daysLeft > 0 ? t('home.daysLeft', { count: daysLeft }) : t('home.dueReached')} · {t('home.dueOn', { date: formatDate(pregnancy.due_date) })}
          </Text>
        </Card>
      )}

      {pregnancy && (
        <>
          <SectionTitle right={<Text style={st.link} onPress={() => router.push('/(app)/(tabs)/exams')}>{t('common.seeAll')}</Text>}>
            {t('home.examsNow')}
          </SectionTitle>
          <Card>
            {nowExams.length === 0 ? (
              <Text style={st.muted}>{t('home.noExamsNow')}</Text>
            ) : (
              nowExams.slice(0, 4).map((e) => (
                <CheckRow key={e.key} checked={false} title={e.name} subtitle={e.conditional} onToggle={() => router.push('/(app)/(tabs)/exams')} />
              ))
            )}
          </Card>
        </>
      )}

      {babies.length > 0 && <SectionTitle>{t('home.yourBabies')}</SectionTitle>}
      {babies.map((b) => {
        const last = lastByBaby[b.id];
        return (
          <Card key={b.id} onPress={() => router.push('/(app)/(tabs)/baby')} style={st.row}>
            <Ionicons name="happy" size={32} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text style={st.rowTitle}>{b.name}</Text>
              <Text style={st.muted}>{babyAgeLabel(t, b.birth_date)}</Text>
            </View>
            {last ? (
              <View style={{ alignItems: 'flex-end' }}>
                {last.weight_kg ? <Text style={st.rowTitle}>{formatNumber(last.weight_kg, 2)} kg</Text> : null}
                {last.length_cm ? <Text style={st.muted}>{formatNumber(last.length_cm, 1)} cm</Text> : null}
              </View>
            ) : null}
          </Card>
        );
      })}

      <SectionTitle>{t('home.shortcuts')}</SectionTitle>
      <View style={st.grid}>
        <Shortcut icon="cloud-upload" label={t('home.addDocument')} onPress={() => router.push('/add-document')} />
        <Shortcut icon="share-social" label={t('home.shareWithDoctor')} onPress={() => router.push('/(app)/share')} />
        <Shortcut icon="warning" label={t('home.alertSigns')} onPress={() => router.push('/(app)/alerts')} />
        {!pregnancy ? (
          <Shortcut icon="heart" label={t('home.newPregnancy')} onPress={() => router.push('/(app)/pregnancy')} />
        ) : (
          <Shortcut icon="add-circle" label={t('home.addBaby')} onPress={() => router.push('/(app)/add-baby')} />
        )}
      </View>
    </Screen>
  );
}

function Shortcut({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.shortcut, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icon} size={24} color={theme.primary} />
      <Text style={st.shortcutText}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  alertCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.primarySoft, borderColor: 'transparent' },
  alertText: { flex: 1, color: theme.primaryDark, fontWeight: '600' },
  kicker: { fontSize: 13, fontWeight: '700', color: theme.primary, textTransform: 'uppercase' },
  big: { fontSize: 26, fontWeight: '700', color: theme.text, marginTop: 4 },
  progressTrack: { height: 8, backgroundColor: theme.surfaceAlt, borderRadius: 4, marginVertical: 12, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: theme.primary, borderRadius: 4 },
  muted: { color: theme.textSec, fontSize: 14 },
  link: { color: theme.primaryDark, fontWeight: '600', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { fontSize: 16, fontWeight: '600', color: theme.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  shortcut: {
    width: '47%', flexGrow: 1, backgroundColor: theme.surface, borderRadius: theme.radius, padding: 16,
    borderWidth: 1, borderColor: theme.border, gap: 8,
  },
  shortcutText: { fontSize: 14, fontWeight: '600', color: theme.text },
});
