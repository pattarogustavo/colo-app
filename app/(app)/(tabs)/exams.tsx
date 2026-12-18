import React, { useCallback, useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../src/context/AuthContext';
import { useFamily } from '../../../src/context/FamilyContext';
import * as FamilyRepo from '../../../src/repositories/family.repository';
import * as Reminders from '../../../src/services/reminders.service';
import { PRENATAL_EXAMS, PRENATAL_ONGOING, TRIMESTERS, examTiming, gestationalAge, pregnancyMonth } from '../../../src/content/prenatal';
import { Button, Card, CheckRow, EmptyState, Notice, Screen, SectionTitle } from '../../../src/components/ui';
import { theme } from '../../../src/theme';

export default function Exams() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const { pregnancy } = useFamily();
  const [done, setDone] = useState<Set<string>>(new Set());
  const [reminderOn, setReminderOn] = useState(false);

  const load = useCallback(async () => {
    if (!pregnancy) return;
    const r = await FamilyRepo.listExamChecks(pregnancy.id);
    if (r.ok) setDone(new Set(r.data.map((c) => c.exam_key)));
  }, [pregnancy]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { Reminders.isMonthlyReminderOn().then(setReminderOn).catch(() => {}); }, []);

  if (!pregnancy || !user) {
    return (
      <Screen title={t('exams.title')}>
        <EmptyState
          icon="clipboard-outline"
          title={t('exams.noPregnancy')}
          text={t('exams.noPregnancyText')}
          action={<Button title={t('home.newPregnancy')} onPress={() => router.push('/(app)/pregnancy')} />}
        />
      </Screen>
    );
  }

  const ga = gestationalAge(pregnancy.due_date);

  const toggle = async (key: string) => {
    const next = new Set(done);
    const willBeDone = !next.has(key);
    if (willBeDone) next.add(key); else next.delete(key);
    setDone(next);
    const r = await FamilyRepo.setExamDone(user.id, pregnancy.id, key, willBeDone);
    if (!r.ok) load();
  };

  const toggleReminder = async (on: boolean) => {
    if (on) {
      const ok = await Reminders.enableMonthlyReminder(new Date().getDate());
      setReminderOn(ok);
    } else {
      await Reminders.disableMonthlyReminder();
      setReminderOn(false);
    }
  };

  const nowList = PRENATAL_EXAMS.filter((e) => examTiming(e, ga.weeks) === 'now');

  return (
    <Screen title={t('exams.title')} subtitle={t('exams.subtitle', { month: pregnancyMonth(ga.weeks), weeks: ga.weeks })}>
      <Notice text={t('exams.disclaimer')} />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text }}>{t('exams.reminder')}</Text>
          <Text style={{ fontSize: 13, color: theme.textSec, marginTop: 2 }}>{t('exams.reminderText')}</Text>
        </View>
        <Switch value={reminderOn} onValueChange={toggleReminder} trackColor={{ true: theme.primary }} />
      </Card>

      <SectionTitle>{t('exams.now')}</SectionTitle>
      <Card>
        {nowList.length === 0 ? <Text style={{ color: theme.textSec }}>{t('home.noExamsNow')}</Text> : null}
        {nowList.map((e) => (
          <CheckRow key={e.key} checked={done.has(e.key)} onToggle={() => toggle(e.key)} title={e.name} subtitle={e.conditional ? `${e.why} (${e.conditional})` : e.why} />
        ))}
      </Card>

      {TRIMESTERS.map((tr) => {
        const list = PRENATAL_EXAMS.filter((e) => e.fromWeek >= tr.fromWeek && e.fromWeek <= tr.toWeek);
        if (list.length === 0) return null;
        return (
          <View key={tr.key}>
            <SectionTitle>{tr.label}</SectionTitle>
            <Card>
              {list.map((e) => {
                const timing = examTiming(e, ga.weeks);
                const badge = timing === 'now' ? t('exams.badgeNow') : timing === 'upcoming' ? t('exams.badgeWeeks', { from: e.fromWeek, to: e.toWeek }) : undefined;
                return (
                  <CheckRow
                    key={e.key}
                    checked={done.has(e.key)}
                    onToggle={() => toggle(e.key)}
                    title={e.name}
                    subtitle={e.conditional ? `${e.why} (${e.conditional})` : e.why}
                    badge={badge}
                  />
                );
              })}
            </Card>
          </View>
        );
      })}

      <SectionTitle>{t('exams.ongoing')}</SectionTitle>
      <Card>
        {PRENATAL_ONGOING.map((item) => (
          <Text key={item} style={{ color: theme.text, fontSize: 15, marginBottom: 8 }}>• {item}</Text>
        ))}
      </Card>

      <Button title={t('exams.attachResult')} icon="cloud-upload" variant="secondary" onPress={() => router.push({ pathname: '/add-document', params: { subject: 'pregnancy', category: 'exam' } })} />
    </Screen>
  );
}
