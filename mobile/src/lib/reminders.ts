import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useMemo } from 'react';
import { Alert, Platform } from 'react-native';

import { useMyShifts } from '@/api/hooks';
import type { Shift } from '@/api/types';

import { addDays, formatTimeRange, toLocalDay } from './format';

/**
 * Local reminders 10 minutes before each upcoming shift starts and ends.
 * They are scheduled on the device from the shift list; real push would need backend support
 * (see BACKEND_REQUESTS.md).
 */

const LEAD_MS = 10 * 60_000;
const LOOKAHEAD_DAYS = 14;
const CHANNEL_ID = 'shift-reminders';
const ASKED_KEY = 'reminders-asked';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function askPolitely(): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(
      'Shift reminders',
      'Get a heads-up 10 minutes before each of your shifts starts and ends.',
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Turn on', onPress: () => resolve(true) },
      ],
      { cancelable: false },
    ),
  );
}

/** Explains the reminders once before showing the system prompt, and never nags after a "Not now". */
async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Shift reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain || (await SecureStore.getItemAsync(ASKED_KEY))) return false;

  await SecureStore.setItemAsync(ASKED_KEY, 'yes');
  if (!(await askPolitely())) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export const cancelShiftReminders = () => Notifications.cancelAllScheduledNotificationsAsync();

async function scheduleShiftReminders(shifts: Shift[]): Promise<void> {
  if (!(await ensurePermission())) return;
  await cancelShiftReminders();

  const now = Date.now();
  const reminders = shifts
    .filter((shift) => !shift.cancelledAt)
    .flatMap((shift) => {
      const details = [formatTimeRange(shift.plannedStart, shift.plannedEnd), shift.location]
        .filter(Boolean)
        .join(' · ');
      return [
        { at: Date.parse(shift.plannedStart) - LEAD_MS, title: 'Your shift starts in 10 minutes', body: details },
        { at: Date.parse(shift.plannedEnd) - LEAD_MS, title: 'Your shift ends in 10 minutes', body: 'Remember to clock out.' },
      ];
    })
    .filter((reminder) => reminder.at > now);

  await Promise.all(
    reminders.map(({ at, title, body }) =>
      Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
      }),
    ),
  );
}

/** Keeps reminders in sync with the next two weeks of shifts; reschedules whenever that list is refetched. */
export function useShiftReminders(): void {
  const range = useMemo(() => {
    const today = toLocalDay(new Date());
    return { from: today, to: addDays(today, LOOKAHEAD_DAYS - 1) };
  }, []);
  const { data: shifts, dataUpdatedAt } = useMyShifts(range);

  useEffect(() => {
    // Reminders are best-effort: a scheduling failure must never surface as an app error.
    if (shifts) scheduleShiftReminders(shifts).catch(() => undefined);
  }, [shifts, dataUpdatedAt]);
}
