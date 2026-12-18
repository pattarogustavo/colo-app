import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { Button, Chips, Field, Notice, Screen } from '../../src/components/ui';
import { BRAND } from '../../src/config/brand';
import { theme } from '../../src/theme';
import type { UserRole } from '../../src/types';

export default function Register() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signUp } = useAuth();
  const [role, setRole] = useState<UserRole>('mother');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [crm, setCrm] = useState('');
  const [crmUf, setCrmUf] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    if (!name || !email || !password) return setError(t('auth.errors.fillAll'));
    if (password.length < 8) return setError(t('auth.errors.weakPassword'));
    if (role === 'doctor' && (!crm || crmUf.length !== 2)) return setError(t('auth.errors.crmRequired'));
    if (!consent) return setError(t('auth.errors.consentRequired'));
    setLoading(true);
    const r = await signUp({ email, password, fullName: name, role, healthConsent: consent, crm, crmUf });
    setLoading(false);
    if (r.error) return setError(t(r.error));
    if (r.needsConfirmation) setDone(true);
  };

  if (done) {
    return (
      <Screen title={t('auth.checkEmailTitle')} subtitle={t('auth.checkEmailText', { email })}>
        <Button title={t('auth.backToLogin')} onPress={() => router.replace('/(auth)/login')} />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title={t('auth.createAccount')} subtitle={t('auth.registerSubtitle', { app: BRAND.name })}>
        <Text style={st.label}>{t('auth.iAm')}</Text>
        <Chips
          value={role}
          onChange={setRole}
          options={[
            { value: 'mother', label: t('auth.roleMother') },
            { value: 'doctor', label: t('auth.roleDoctor') },
          ]}
        />
        <Field label={t('auth.fullName')} value={name} onChangeText={setName} autoComplete="name" />
        <Field label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label={t('auth.passwordMin')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
        {role === 'doctor' && (
          <>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 2 }}>
                <Field label={t('auth.crm')} value={crm} onChangeText={setCrm} keyboardType="number-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label={t('auth.uf')} value={crmUf} onChangeText={(v) => setCrmUf(v.toUpperCase().slice(0, 2))} autoCapitalize="characters" />
              </View>
            </View>
            <Notice text={t('auth.doctorVerificationNotice')} />
          </>
        )}
        <Pressable style={st.consent} onPress={() => setConsent(!consent)}>
          <Ionicons name={consent ? 'checkbox' : 'square-outline'} size={24} color={consent ? theme.primary : theme.textTer} />
          <Text style={st.consentText}>
            {t(role === 'mother' ? 'auth.consentMother' : 'auth.consentDoctor')}{' '}
            <Text style={st.link} onPress={() => Linking.openURL(BRAND.privacyUrl)}>{t('auth.privacyPolicy')}</Text>
            {' · '}
            <Text style={st.link} onPress={() => Linking.openURL(BRAND.termsUrl)}>{t('auth.terms')}</Text>
          </Text>
        </Pressable>
        {error ? <Text style={st.error}>{error}</Text> : null}
        <Button title={t('auth.createAccount')} onPress={submit} loading={loading} />
        <Pressable onPress={() => router.back()} style={{ marginTop: 20, alignItems: 'center' }}>
          <Text style={st.link}>{t('auth.haveAccount')}</Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: theme.textSec, marginBottom: 8 },
  consent: { flexDirection: 'row', gap: 10, marginVertical: 12, alignItems: 'flex-start' },
  consentText: { flex: 1, fontSize: 13, color: theme.textSec, lineHeight: 19 },
  link: { color: theme.primaryDark, fontWeight: '600' },
  error: { color: theme.danger, marginBottom: 12, textAlign: 'center' },
});
