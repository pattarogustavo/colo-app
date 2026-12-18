import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { useFamily } from '../src/context/FamilyContext';
import * as ProfileRepo from '../src/repositories/profile.repository';
import * as FamilyRepo from '../src/repositories/family.repository';
import { BabyForm, PregnancyForm } from '../src/components/FamilyForms';
import { Button, Card, Screen } from '../src/components/ui';
import { BRAND } from '../src/config/brand';
import { theme } from '../src/theme';

export default function Onboarding() {
  const { t } = useTranslation();
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { refresh } = useFamily();
  const [stage, setStage] = useState<'choose' | 'pregnant' | 'baby'>('choose');
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!user || !profile) return null;

  // Passo 1: consentimento LGPD (quem entrou com a Apple ainda não deu).
  if (!profile.health_consent_at) {
    return (
      <Screen title={t('onboarding.consentTitle')} subtitle={t('onboarding.consentSubtitle', { app: BRAND.name })}>
        <Card>
          {(['consentItem1', 'consentItem2', 'consentItem3', 'consentItem4'] as const).map((k) => (
            <View key={k} style={st.bullet}>
              <Ionicons name="shield-checkmark" size={18} color={theme.accent} />
              <Text style={st.bulletText}>{t(`onboarding.${k}`)}</Text>
            </View>
          ))}
        </Card>
        <Pressable style={st.consent} onPress={() => setConsent(!consent)}>
          <Ionicons name={consent ? 'checkbox' : 'square-outline'} size={24} color={consent ? theme.primary : theme.textTer} />
          <Text style={st.consentText}>
            {t('auth.consentMother')}{' '}
            <Text style={st.link} onPress={() => Linking.openURL(BRAND.privacyUrl)}>{t('auth.privacyPolicy')}</Text>
          </Text>
        </Pressable>
        <Button
          title={t('common.continue')}
          disabled={!consent}
          loading={saving}
          onPress={async () => {
            setSaving(true);
            await ProfileRepo.updateProfile(user.id, { health_consent_at: new Date().toISOString() });
            await refreshProfile();
            setSaving(false);
          }}
        />
        <Button title={t('settings.signOut')} variant="ghost" onPress={signOut} style={{ marginTop: 8 }} />
      </Screen>
    );
  }

  // Passo 2: gestação ou bebê.
  if (stage === 'pregnant') {
    return (
      <Screen title={t('onboarding.pregnantTitle')} subtitle={t('onboarding.pregnantSubtitle')}>
        <PregnancyForm
          submitLabel={t('common.continue')}
          onSubmit={async (due, lmp) => {
            const r = await FamilyRepo.createPregnancy(user.id, due, lmp);
            if (!r.ok) return t('common.saveError');
            await refresh();
          }}
        />
        <Button title={t('common.back')} variant="ghost" onPress={() => setStage('choose')} style={{ marginTop: 8 }} />
      </Screen>
    );
  }

  if (stage === 'baby') {
    return (
      <Screen title={t('onboarding.babyTitle')}>
        <BabyForm
          submitLabel={t('common.continue')}
          onSubmit={async (input) => {
            const r = await FamilyRepo.createBaby(user.id, input);
            if (!r.ok) return t('common.saveError');
            await refresh();
          }}
        />
        <Button title={t('common.back')} variant="ghost" onPress={() => setStage('choose')} style={{ marginTop: 8 }} />
      </Screen>
    );
  }

  const firstName = profile.full_name?.split(' ')[0] ?? '';
  return (
    <Screen title={t('onboarding.welcome', { name: firstName })} subtitle={t('onboarding.chooseSubtitle')}>
      <Card onPress={() => setStage('pregnant')} style={st.option}>
        <Ionicons name="heart-circle" size={36} color={theme.primary} />
        <View style={{ flex: 1 }}>
          <Text style={st.optionTitle}>{t('onboarding.imPregnant')}</Text>
          <Text style={st.optionText}>{t('onboarding.imPregnantText')}</Text>
        </View>
      </Card>
      <Card onPress={() => setStage('baby')} style={st.option}>
        <Ionicons name="happy" size={36} color={theme.accent} />
        <View style={{ flex: 1 }}>
          <Text style={st.optionTitle}>{t('onboarding.babyBorn')}</Text>
          <Text style={st.optionText}>{t('onboarding.babyBornText')}</Text>
        </View>
      </Card>
      <Button title={t('settings.signOut')} variant="ghost" onPress={signOut} style={{ marginTop: 16 }} />
    </Screen>
  );
}

const st = StyleSheet.create({
  bullet: { flexDirection: 'row', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  bulletText: { flex: 1, fontSize: 14, color: theme.text, lineHeight: 20 },
  consent: { flexDirection: 'row', gap: 10, marginVertical: 16, alignItems: 'flex-start' },
  consentText: { flex: 1, fontSize: 13, color: theme.textSec, lineHeight: 19 },
  link: { color: theme.primaryDark, fontWeight: '600' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 20 },
  optionTitle: { fontSize: 17, fontWeight: '600', color: theme.text },
  optionText: { fontSize: 14, color: theme.textSec, marginTop: 4 },
});
