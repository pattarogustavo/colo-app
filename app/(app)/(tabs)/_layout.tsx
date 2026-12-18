import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../../src/theme';
import type { IconName } from '../../../src/components/ui';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'tabs.home', icon: 'home' },
  { name: 'exams', title: 'tabs.exams', icon: 'clipboard' },
  { name: 'vault', title: 'tabs.vault', icon: 'folder' },
  { name: 'baby', title: 'tabs.baby', icon: 'happy' },
  { name: 'doctors', title: 'tabs.doctors', icon: 'medkit' },
];

export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textTer,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={(focused ? tab.icon : `${tab.icon}-outline`) as IconName} size={22} color={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
