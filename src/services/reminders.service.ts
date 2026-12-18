import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import i18n from '../i18n';

/**
 * Lembrete mensal local (sem servidor): todo dia X do mês às 9h, avisa
 * para conferir os exames do mês. Só depende da permissão de notificação.
 */
const REMINDER_ID = 'monthly-exams';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function enableMonthlyReminder(dayOfMonth: number): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'default', importance: Notifications.AndroidImportance.DEFAULT });
  }
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: { title: i18n.t('reminders.title'), body: i18n.t('reminders.body') },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
      day: Math.min(28, Math.max(1, dayOfMonth)),
      hour: 9,
      minute: 0,
    },
  });
  return true;
}

export async function disableMonthlyReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
}

export async function isMonthlyReminderOn(): Promise<boolean> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.some((n) => n.identifier === REMINDER_ID);
}
