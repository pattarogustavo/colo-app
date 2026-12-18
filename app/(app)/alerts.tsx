import React from 'react';
import { Linking, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { BABY_ALERT_SIGNS, PREGNANCY_ALERT_SIGNS } from '../../src/content/prenatal';
import { ModalScreen } from '../../src/components/ModalScreen';
import { Button, Card, Notice, SectionTitle } from '../../src/components/ui';
import { theme } from '../../src/theme';

export default function Alerts() {
  const { t } = useTranslation();
  const Item = ({ text }: { text: string }) => (
    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
      <Ionicons name="alert-circle" size={18} color={theme.danger} />
      <Text style={{ flex: 1, fontSize: 15, color: theme.text }}>{text}</Text>
    </View>
  );
  return (
    <ModalScreen title={t('alerts.title')}>
      <Notice tone="warn" text={t('alerts.intro')} />
      <Button title={t('alerts.call192')} icon="call" variant="danger" onPress={() => Linking.openURL('tel:192')} style={{ marginBottom: 12 }} />
      <SectionTitle>{t('alerts.pregnancy')}</SectionTitle>
      <Card>{PREGNANCY_ALERT_SIGNS.map((s) => <Item key={s} text={s} />)}</Card>
      <SectionTitle>{t('alerts.baby')}</SectionTitle>
      <Card>{BABY_ALERT_SIGNS.map((s) => <Item key={s} text={s} />)}</Card>
      <Text style={{ fontSize: 12, color: theme.textTer, marginTop: 8 }}>{t('alerts.disclaimer')}</Text>
    </ModalScreen>
  );
}
