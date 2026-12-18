import React, { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as DoctorsRepo from '../../../src/repositories/doctors.repository';
import { useLoad } from '../../../src/hooks/useLoad';
import { Card, Chips, EmptyState, Field, Loading, Screen } from '../../../src/components/ui';
import { theme } from '../../../src/theme';
import { DOCTOR_SPECIALTIES, type RecommendedDoctor } from '../../../src/types';

function normalize(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default function Doctors() {
  const { t } = useTranslation();
  const router = useRouter();
  const [specialty, setSpecialty] = useState<string>('all');
  const [query, setQuery] = useState('');
  const { data, loading, reload } = useLoad<RecommendedDoctor[]>(() => DoctorsRepo.listRecommendedDoctors(), []);

  const list = useMemo(() => {
    const q = normalize(query.trim());
    return data.filter((d) =>
      (specialty === 'all' || d.specialty === specialty) &&
      (!q || normalize(`${d.name} ${d.city} ${d.state} ${d.insurances.join(' ')}`).includes(q))
    );
  }, [data, specialty, query]);

  return (
    <Screen
      title={t('doctors.title')}
      subtitle={t('doctors.subtitle')}
      onRefresh={reload}
      right={
        <Pressable onPress={() => router.push('/(app)/share')} hitSlop={12} style={{ alignItems: 'center' }}>
          <Ionicons name="key-outline" size={24} color={theme.text} />
          <Text style={{ fontSize: 10, color: theme.textSec }}>{t('doctors.myDoctors')}</Text>
        </Pressable>
      }
    >
      <Field label={t('doctors.search')} value={query} onChangeText={setQuery} placeholder={t('doctors.searchPlaceholder')} />
      <Chips
        scroll
        value={specialty}
        onChange={setSpecialty}
        options={[{ value: 'all', label: t('vault.all') }, ...DOCTOR_SPECIALTIES.map((s) => ({ value: s, label: t(`specialties.${s}`) }))]}
      />
      {loading ? <Loading /> : list.length === 0 ? (
        <EmptyState icon="medkit-outline" title={t('doctors.empty')} text={t('doctors.emptyText')} />
      ) : (
        list.map((d) => <DoctorCard key={d.id} doctor={d} />)
      )}
    </Screen>
  );
}

function DoctorCard({ doctor: d }: { doctor: RecommendedDoctor }) {
  const { t } = useTranslation();
  const wa = d.whatsapp?.replace(/\D/g, '');
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={st.name}>{d.name}</Text>
        {d.sponsored ? <Text style={st.sponsored}>{t('doctors.sponsored')}</Text> : null}
      </View>
      <Text style={st.spec}>
        {t(`specialties.${d.specialty}`)}{d.crm ? ` · CRM ${d.crm}` : ''}
      </Text>
      <Text style={st.meta}>
        <Ionicons name="location-outline" size={13} /> {d.city}/{d.state}{d.address ? ` · ${d.address}` : ''}
      </Text>
      {d.insurances.length > 0 ? <Text style={st.meta}>{t('doctors.insurances')}: {d.insurances.join(', ')}</Text> : null}
      {d.bio ? <Text style={st.bio}>{d.bio}</Text> : null}
      <View style={st.actions}>
        {d.phone ? <Action icon="call" label={t('doctors.call')} onPress={() => Linking.openURL(`tel:${d.phone}`)} /> : null}
        {wa ? <Action icon="logo-whatsapp" label="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${wa.startsWith('55') ? wa : '55' + wa}`)} /> : null}
        {d.instagram ? <Action icon="logo-instagram" label="Instagram" onPress={() => Linking.openURL(`https://instagram.com/${d.instagram!.replace('@', '')}`)} /> : null}
      </View>
    </Card>
  );
}

function Action({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.action}>
      <Ionicons name={icon} size={16} color={theme.primaryDark} />
      <Text style={st.actionText}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  name: { fontSize: 17, fontWeight: '600', color: theme.text, flexShrink: 1 },
  sponsored: { fontSize: 10, fontWeight: '700', color: theme.textSec, borderWidth: 1, borderColor: theme.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  spec: { fontSize: 14, color: theme.primaryDark, marginTop: 2, fontWeight: '500' },
  meta: { fontSize: 13, color: theme.textSec, marginTop: 4 },
  bio: { fontSize: 14, color: theme.text, marginTop: 8, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.primarySoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  actionText: { color: theme.primaryDark, fontWeight: '600', fontSize: 13 },
});
