import React, { useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../src/context/AuthContext';
import { Button, Field, Screen } from '../../src/components/ui';
import { theme } from '../../src/theme';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email) return;
    setLoading(true);
    const r = await sendPasswordReset(email);
    setLoading(false);
    if (r.error) setError(t(r.error));
    else setSent(true);
  };

  return (
    <Screen title={t('auth.forgotTitle')} subtitle={sent ? t('auth.forgotSent') : t('auth.forgotText')}>
      {!sent && (
        <>
          <Field label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          {error ? <Text style={{ color: theme.danger, marginBottom: 12 }}>{error}</Text> : null}
          <Button title={t('auth.sendLink')} onPress={submit} loading={loading} />
        </>
      )}
      <Button title={t('auth.backToLogin')} variant="ghost" onPress={() => router.back()} style={{ marginTop: 12 }} />
    </Screen>
  );
}
