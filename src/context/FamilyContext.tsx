import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import * as FamilyRepo from '../repositories/family.repository';
import { BRAND } from '../config/brand';
import type { Baby, Pregnancy } from '../types';

/** Gestação ativa e bebês da mãe logada, compartilhados entre as abas. */
interface FamilyContextValue {
  pregnancy: Pregnancy | null;
  babies: Baby[];
  selectedBaby: Baby | null;
  selectBaby: (id: string) => void;
  loading: boolean;
  refresh: () => Promise<void>;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);
const SELECTED_KEY = `${BRAND.storageKeyPrefix}:selectedBaby`;

export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const [pregnancy, setPregnancy] = useState<Pregnancy | null>(null);
  const [babies, setBabies] = useState<Baby[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user || profile?.role !== 'mother') {
      setPregnancy(null);
      setBabies([]);
      setLoading(false);
      return;
    }
    const [p, b] = await Promise.all([FamilyRepo.getActivePregnancy(user.id), FamilyRepo.listBabies(user.id)]);
    setPregnancy(p.ok ? p.data : null);
    setBabies(b.ok ? b.data : []);
    setLoading(false);
  }, [user, profile?.role]);

  useEffect(() => {
    setLoading(true);
    refresh();
    AsyncStorage.getItem(SELECTED_KEY).then((v) => v && setSelectedId(v));
  }, [refresh]);

  const selectBaby = useCallback((id: string) => {
    setSelectedId(id);
    AsyncStorage.setItem(SELECTED_KEY, id).catch(() => {});
  }, []);

  const selectedBaby = babies.find((b) => b.id === selectedId) ?? babies[0] ?? null;

  return (
    <FamilyContext.Provider value={{ pregnancy, babies, selectedBaby, selectBaby, loading, refresh }}>
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamily(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used inside FamilyProvider');
  return ctx;
}
