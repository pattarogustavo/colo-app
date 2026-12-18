import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import * as Sub from '../src/services/subscription.service';
import { ModalScreen } from '../src/components/ModalScreen';
import { Button, Card } from '../src/components/ui';
import { FREE_DOCUMENT_LIMIT } from '../src/config/brand';
import { theme } from '../src/theme';

export default function Premium() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isPremium, refreshSubscription } = useAuth();
  const [plans, setPlans] = useState<Sub.Plan[]>([]);
  const [selected, setSelected] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Sub.getPlans().then((p) => { setPlans(p); setSelected(p[0]?.id); });
  }, []);

  const buy = async () => {
    setBusy(true);
    const r = await Sub.startPurchase(selected);
    setBusy(false);
    if (!r.ok) { if (r.error) Alert.alert(t('common.error'), r.error); return; }
    // o webhook atualiza o Supabase em alguns segundos
    setTimeout(refreshSubscription, 3000);
    router.back();
  };

  const restore = async () => {
    setBusy(true);
    const r = await Sub.restorePurchases();
    setBusy(false);
    if (!r.ok) Alert.alert(t('common.error'), r.error);
    else { setTimeout(refreshSubscription, 3000); router.back(); }
  };

  const features = [
    t('premium.f1'),
    t('premium.f2', { limit: FREE_DOCUMENT_LIMIT }),
    t('premium.f3'),
    t('premium.f4'),
  ];

  return (
    <ModalScreen title={t('premium.title')}>
      {isPremium ? <Card><Text style={{ color: theme.good, fontWeight: '600' }}>{t('settings.premiumActive')}</Text></Card> : null}
      <Card>
        {features.map((f) => (
          <View key={f} style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
            <Ionicons name="checkmark-circle" size={20} color={theme.good} />
            <Text style={{ flex: 1, fontSize: 15, color: theme.text }}>{f}</Text>
          </View>
        ))}
      </Card>
      {plans.map((p) => (
        <Pressable key={p.id} onPress={() => setSelected(p.id)} style={[st.plan, selected === p.id && st.planActive]}>
          <Text style={st.planTitle}>{p.title}</Text>
          <Text style={st.planPrice}>{p.price}</Text>
        </Pressable>
      ))}
      {plans.length === 0 ? <Text style={{ color: theme.textSec, marginBottom: 12 }}>{t('premium.noPlans')}</Text> : null}
      {!isPremium ? <Button title={t('premium.subscribe')} onPress={buy} loading={busy} disabled={plans.length === 0} /> : null}
      <Button title={t('premium.restore')} variant="ghost" onPress={restore} disabled={busy} style={{ marginTop: 8 }} />
      <Text style={st.legal}>{t('premium.legal')}</Text>
    </ModalScreen>
  );
}

const st = StyleSheet.create({
  plan: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderRadius: 14, borderWidth: 2, borderColor: theme.border, backgroundColor: theme.surface, marginBottom: 10 },
  planActive: { borderColor: theme.primary },
  planTitle: { fontSize: 16, fontWeight: '600', color: theme.text },
  planPrice: { fontSize: 16, fontWeight: '700', color: theme.primaryDark },
  legal: { fontSize: 11, color: theme.textTer, marginTop: 16, lineHeight: 16 },
});
