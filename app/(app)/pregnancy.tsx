import React from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../src/context/AuthContext';
import { useFamily } from '../../src/context/FamilyContext';
import * as FamilyRepo from '../../src/repositories/family.repository';
import { PregnancyForm } from '../../src/components/FamilyForms';
import { ModalScreen } from '../../src/components/ModalScreen';
import { Button } from '../../src/components/ui';

export default function PregnancyModal() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const { pregnancy, refresh } = useFamily();
  if (!user) return null;

  const endPregnancy = () => {
    if (!pregnancy) return;
    Alert.alert(t('pregnancy.endTitle'), t('pregnancy.endText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('pregnancy.endConfirm'),
        onPress: async () => {
          await FamilyRepo.updatePregnancy(pregnancy.id, { status: 'ended' });
          await refresh();
          router.replace('/(app)/add-baby');
        },
      },
    ]);
  };

  return (
    <ModalScreen title={pregnancy ? t('pregnancy.editTitle') : t('pregnancy.newTitle')}>
      <PregnancyForm
        initialDue={pregnancy?.due_date}
        initialLmp={pregnancy?.lmp_date}
        submitLabel={t('common.save')}
        onSubmit={async (due, lmp) => {
          const r = pregnancy
            ? await FamilyRepo.updatePregnancy(pregnancy.id, { due_date: due, lmp_date: lmp })
            : await FamilyRepo.createPregnancy(user.id, due, lmp);
          if (!r.ok) return t('common.saveError');
          await refresh();
          router.back();
        }}
      />
      {pregnancy ? <Button title={t('pregnancy.babyArrived')} variant="secondary" icon="happy" onPress={endPregnancy} style={{ marginTop: 16 }} /> : null}
    </ModalScreen>
  );
}
