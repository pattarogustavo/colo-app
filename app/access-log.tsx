import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../src/context/AuthContext';
import * as AccessRepo from '../src/repositories/access.repository';
import { useLoad } from '../src/hooks/useLoad';
import { ModalScreen } from '../src/components/ModalScreen';
import { Card, EmptyState } from '../src/components/ui';
import { theme } from '../src/theme';
import { currentLocaleTag } from '../src/i18n';

export default function AccessLogScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data } = useLoad<AccessRepo.AccessLogEntry[]>(() => (user ? AccessRepo.listAccessLogs(user.id) : null), [], [user?.id]);

  return (
    <ModalScreen title={t('log.title')}>
      <Text style={{ color: theme.textSec, marginBottom: 16 }}>{t('log.subtitle')}</Text>
      {data.length === 0 ? <EmptyState icon="eye-off-outline" title={t('log.empty')} /> : (
        <Card>
          {data.map((l) => (
            <View key={l.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border }}>
              <Text style={{ fontSize: 15, color: theme.text }}>
                <Text style={{ fontWeight: '600' }}>{l.actor?.full_name ?? t('share.doctor')}</Text>{' '}
                {t(`log.action.${l.action}`)}
                {l.document?.title ? <Text style={{ fontWeight: '600' }}> {l.document.title}</Text> : null}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textTer, marginTop: 2 }}>
                {new Date(l.created_at).toLocaleString(currentLocaleTag())}
              </Text>
            </View>
          ))}
        </Card>
      )}
    </ModalScreen>
  );
}
