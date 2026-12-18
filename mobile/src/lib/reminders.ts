import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useMemo } from 'react';
import { Alert, Platform } from 'react-native';

import { useCurrentStatus, useMyShifts } from '@/api/hooks';
import type { Shift } from '@/api/types';
import { upcomingBreaksDue } from '@/features/clock/breakDue';

import { addDays, formatHours, formatTimeRange, toLocalDay } from './format';

/**
 * Local reminders 10 minutes before each upcoming shift starts and ends, and when a break is due.
 * They are scheduled on the device from API data; real push would need backend support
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
      'Get a heads-up 10 minutes before each of your shifts starts and ends, and when a break is due.',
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
      name: 'Shift and break reminders',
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

type ReminderKind = 'shift' | 'break';

interface Reminder {
  id: string;
  at: number;
  title: string;
  body: string;
}

let queue: Promise<void> = Promise.resolve();

/**
 * Runs scheduling work one step at a time, so two updates can't interleave their cancel and schedule calls.
 * Reminders are best-effort: a failure must never surface as an app error.
 */
function enqueue(task: () => Promise<void>): Promise<void> {
  queue = queue.then(task).catch(() => undefined);
  return queue;
}

export const cancelReminders = () => enqueue(() => Notifications.cancelAllScheduledNotificationsAsync());

/** Replaces every scheduled reminder of one kind, leaving the other kind alone. */
function replaceReminders(kind: ReminderKind, reminders: Reminder[]): Promise<void> {
  return enqueue(async () => {
    const prefix = `${kind}:`;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter(({ identifier }) => identifier.startsWith(prefix))
        .map(({ identifier }) => Notifications.cancelScheduledNotificationAsync(identifier)),
    );

    if (reminders.length === 0 || !(await ensurePermission())) return;
    await Promise.all(
      reminders
        .filter(({ at }) => at > Date.now())
        .map(({ id, at, title, body }) =>
          Notifications.scheduleNotificationAsync({
            identifier: prefix + id,
            content: { title, body },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
          }),
        ),
    );
  });
}

function shiftReminders(shifts: Shift[]): Reminder[] {
  return shifts
    .filter((shift) => !shift.cancelledAt)
    .flatMap((shift) => {
      const details = [formatTimeRange(shift.plannedStart, shift.plannedEnd), shift.location]
        .filter(Boolean)
        .join(' · ');
      return [
        {
          id: `${shift.id}:start`,
          at: Date.parse(shift.plannedStart) - LEAD_MS,
          title: 'Your shift starts in 10 minutes',
          body: details,
        },
        {
          id: `${shift.id}:end`,
          at: Date.parse(shift.plannedEnd) - LEAD_MS,
          title: 'Your shift ends in 10 minutes',
          body: 'Remember to clock out.',
        },
      ];
    });
}

/** Keeps reminders in sync with the next two weeks of shifts; reschedules whenever that list is refetched. */
export function useShiftReminders(): void {
  const range = useMemo(() => {
    const today = toLocalDay(new Date());
    return { from: today, to: addDays(today, LOOKAHEAD_DAYS - 1) };
  }, []);
  const { data: shifts, dataUpdatedAt } = useMyShifts(range);

  useEffect(() => {
    if (shifts) void replaceReminders('shift', shiftReminders(shifts));
  }, [shifts, dataUpdatedAt]);
}

/** Reminds a clocked-in employee when a break is due. Follows the live status, so a break or clock-out updates it. */
export function useBreakReminders(): void {
  const { data: status, dataUpdatedAt } = useCurrentStatus();

  useEffect(() => {
    if (!status) return;
    const reminders = upcomingBreaksDue(status, dataUpdatedAt).map(({ rule, at }) => ({
      id: String(rule.minWorkMinutes),
      at,
      title: 'Time for a break',
      body: `You have worked ${formatHours(rule.minWorkMinutes)}. A ${rule.requiredBreakMinutes} min break is required.`,
    }));
    void replaceReminders('break', reminders);
  }, [status, dataUpdatedAt]);
}
