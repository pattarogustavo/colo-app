import React, { useEffect, useState } from 'react';
import { Platform, Text, View, StyleSheet, Pressable, KeyboardAvoidingView } from 'react-native';
import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '../../src/context/AuthContext';
import { Button, Field, Screen } from '../../src/components/ui';
import { BRAND } from '../../src/config/brand';
import { theme } from '../../src/theme';

export default function Login() {
  const { t } = useTranslation();
  const { signIn, signInWithApple } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => {});
  }, []);

  const submit = async () => {
    setError(null);
    if (!email || !password) return setError(t('auth.errors.fillAll'));
    setLoading(true);
    const r = await signIn(email, password);
    setLoading(false);
    if (r.error) setError(t(r.error));
  };

  const apple = async () => {
    setError(null);
    const r = await signInWithApple();
    if (r.error) setError(t(r.error));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={st.hero}>
          <Text style={st.logo}>{BRAND.name}</Text>
          <Text style={st.tagline}>{t('auth.tagline')}</Text>
        </View>
        <Field label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
        {error ? <Text style={st.error}>{error}</Text> : null}
        <Button title={t('auth.signIn')} onPress={submit} loading={loading} />
        {appleAvailable && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={14}
            style={{ height: 50, marginTop: 12 }}
            onPress={apple}
          />
        )}
        <Link href="/(auth)/forgot-password" asChild>
          <Pressable style={{ marginTop: 18, alignItems: 'center' }}>
            <Text style={st.link}>{t('auth.forgot')}</Text>
          </Pressable>
        </Link>
        <Link href="/(auth)/register" asChild>
          <Pressable style={{ marginTop: 24, alignItems: 'center' }}>
            <Text style={st.muted}>
              {t('auth.noAccount')} <Text style={st.link}>{t('auth.createAccount')}</Text>
            </Text>
          </Pressable>
        </Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 48, marginBottom: 36 },
  logo: { fontSize: 44, fontWeight: '800', color: theme.primary, letterSpacing: -1 },
  tagline: { fontSize: 16, color: theme.textSec, marginTop: 8, textAlign: 'center' },
  error: { color: theme.danger, marginBottom: 12, textAlign: 'center' },
  link: { color: theme.primaryDark, fontWeight: '600', fontSize: 15 },
  muted: { color: theme.textSec, fontSize: 15 },
});
