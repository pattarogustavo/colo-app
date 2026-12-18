import React from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../src/context/AuthContext';
import { useFamily } from '../../src/context/FamilyContext';
import * as FamilyRepo from '../../src/repositories/family.repository';
import { BabyForm } from '../../src/components/FamilyForms';
import { ModalScreen } from '../../src/components/ModalScreen';

export default function AddBaby() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const { refresh, selectBaby } = useFamily();
  if (!user) return null;
  return (
    <ModalScreen title={t('baby.addTitle')}>
      <BabyForm
        submitLabel={t('common.save')}
        onSubmit={async (input) => {
          const r = await FamilyRepo.createBaby(user.id, input);
          if (!r.ok) return t('common.saveError');
          await refresh();
          selectBaby(r.data.id);
          router.back();
        }}
      />
    </ModalScreen>
  );
}
