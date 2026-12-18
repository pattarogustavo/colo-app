import React, { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useAuth } from '../src/context/AuthContext';
import * as ProfileRepo from '../src/repositories/profile.repository';
import { ModalScreen } from '../src/components/ModalScreen';
import { Button, Card, Chips, Field, SectionTitle, type IconName } from '../src/components/ui';
import { setLanguage, SUPPORTED_LANGUAGES, type SupportedLanguage } from '../src/i18n';
import { BRAND } from '../src/config/brand';
import { theme } from '../src/theme';
import i18n from '../src/i18n';

export default function Settings() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, profile, isPremium, signOut, deleteAccount, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [lang, setLang] = useState<SupportedLanguage>((i18n.language?.split('-')[0] as SupportedLanguage) ?? 'pt');
  const [saving, setSaving] = useState(false);

  const saveName = async () => {
    if (!user) return;
    setSaving(true);
    await ProfileRepo.updateProfile(user.id, { full_name: name.trim() });
    await refreshProfile();
    setSaving(false);
  };

  const confirmDelete = () => {
    Alert.alert(t('settings.deleteTitle'), t('settings.deleteText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.deleteConfirm'), style: 'destructive',
        onPress: async () => {
          const r = await deleteAccount();
          if (r.error) Alert.alert(t('common.error'), t(r.error));
        },
      },
    ]);
  };

  return (
    <ModalScreen title={t('settings.title')}>
      <SectionTitle>{t('settings.profile')}</SectionTitle>
      <Card>
        <Field label={t('auth.fullName')} value={name} onChangeText={setName} />
        <Text style={st.meta}>{user?.email}</Text>
        {profile?.role === 'doctor' ? (
          <Text style={st.meta}>
            CRM {profile.crm}/{profile.crm_uf} · {profile.doctor_verified ? t('settings.verified') : t('settings.notVerified')}
          </Text>
        ) : null}
        <Button title={t('common.save')} variant="secondary" onPress={saveName} loading={saving} style={{ marginTop: 12 }} />
      </Card>

      <SectionTitle>{t('settings.language')}</SectionTitle>
      <Chips
        value={lang}
        onChange={(l) => { setLang(l); setLanguage(l); }}
        options={SUPPORTED_LANGUAGES.map((l) => ({ value: l, label: t(`settings.languages.${l}`) }))}
      />

      {profile?.role === 'mother' && (
        <>
          <SectionTitle>{t('settings.plan')}</SectionTitle>
          <Card onPress={() => router.push('/premium')} style={st.row}>
            <Ionicons name="star" size={20} color={theme.warn} />
            <Text style={st.rowText}>{isPremium ? t('settings.premiumActive') : t('settings.getPremium')}</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.textTer} />
          </Card>
        </>
      )}

      <SectionTitle>{t('settings.privacy')}</SectionTitle>
      <Card>
        {profile?.role === 'mother' ? <Row icon="eye" label={t('share.seeLog')} onPress={() => router.push('/access-log')} /> : null}
        <Row icon="document-text" label={t('auth.privacyPolicy')} onPress={() => Linking.openURL(BRAND.privacyUrl)} />
        <Row icon="reader" label={t('auth.terms')} onPress={() => Linking.openURL(BRAND.termsUrl)} />
        <Row icon="mail" label={t('settings.contact')} onPress={() => Linking.openURL(`mailto:${BRAND.supportEmail}`)} />
      </Card>

      <Button title={t('settings.signOut')} variant="secondary" onPress={signOut} style={{ marginTop: 8 }} />
      <Button title={t('settings.deleteAccount')} variant="danger" onPress={confirmDelete} style={{ marginTop: 12 }} />
      <Text style={st.version}>{BRAND.name} {Constants.expoConfig?.version}</Text>
    </ModalScreen>
  );
}

function Row({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.row}>
      <Ionicons name={icon} size={20} color={theme.primary} />
      <Text style={st.rowText}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={theme.textTer} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  meta: { color: theme.textSec, fontSize: 14, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowText: { flex: 1, fontSize: 15, color: theme.text },
  version: { textAlign: 'center', color: theme.textTer, fontSize: 12, marginTop: 24 },
});
