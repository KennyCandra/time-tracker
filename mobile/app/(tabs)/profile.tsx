import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { useMe } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Text } from '@/components/Text';
import { AvatarPicker } from '@/features/profile/AvatarPicker';
import { usePullToRefresh } from '@/lib/usePullToRefresh';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';

const THEME_OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const satisfies readonly { value: ThemePreference; label: string }[];

const ROLE_LABELS = { employee: 'Employee', manager: 'Manager', admin: 'Admin' } as const;

export default function ProfileScreen() {
  const me = useMe();
  const { signOut } = useAuth();
  const { preference, setPreference } = useTheme();
  const pull = usePullToRefresh(() => me.refetch());

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need to sign in again to clock in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);

  return (
    <Screen {...pull}>
      <Text variant="title" accessibilityRole="header">
        Profile
      </Text>

      {me.isPending ? (
        <ActivityIndicator style={styles.loading} />
      ) : me.isError ? (
        <EmptyState
          icon="alert"
          title="Could not load your profile"
          message={me.error.message}
          action={{ label: 'Try again', onPress: () => me.refetch() }}
        />
      ) : (
        <Card style={styles.identity}>
          <AvatarPicker name={me.data.name} url={me.data.avatarUrl} />
          <View style={styles.names}>
            <Text variant="heading">{me.data.name}</Text>
            {me.data.email && <Text tone="secondary">{me.data.email}</Text>}
          </View>
          <View style={styles.facts}>
            <Fact label="Role" value={ROLE_LABELS[me.data.role]} />
            <Fact label="Weekly target" value={`${me.data.weeklyTargetHours} h`} />
          </View>
        </Card>
      )}

      <Card style={styles.section}>
        <Text variant="label">Appearance</Text>
        <SegmentedControl label="Theme" options={THEME_OPTIONS} value={preference} onChange={setPreference} />
      </Card>

      <Button label="Sign out" variant="outline" onPress={confirmSignOut} style={styles.signOut} />
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="small" tone="secondary">
        {label}
      </Text>
      <Text variant="numMedium">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    marginTop: 40,
  },
  identity: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 24,
  },
  names: {
    alignItems: 'center',
    gap: 2,
  },
  facts: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
  },
  fact: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  section: {
    gap: 12,
  },
  signOut: {
    marginTop: 'auto',
  },
});
