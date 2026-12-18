import { Tabs } from 'expo-router/js-tabs';

import { Icon, type IconName } from '@/components/Icon';
import { useLiveUpdates } from '@/lib/realtime';
import { useBreakReminders, useShiftReminders } from '@/lib/reminders';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Clock', icon: 'clock' },
  { name: 'shifts', title: 'Shifts', icon: 'calendar' },
  { name: 'history', title: 'History', icon: 'list' },
  { name: 'profile', title: 'Profile', icon: 'user' },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  useLiveUpdates();
  useShiftReminders();
  useBreakReminders();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.ground },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={color} /> }}
        />
      ))}
    </Tabs>
  );
}
