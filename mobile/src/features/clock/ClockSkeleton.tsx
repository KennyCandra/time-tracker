import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { Skeleton, SkeletonGroup } from '@/components/Skeleton';
import { radius } from '@/theme/tokens';

/** The Clock screen's shape (greeting, ring, planned / actual tiles, button) while the status loads. */
export function ClockSkeleton() {
  return (
    <SkeletonGroup style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Skeleton width={130} height={14} />
          <Skeleton width={190} height={22} />
        </View>
        <Skeleton width={44} height={44} radius={radius.pill} />
      </View>
      <Card style={styles.card}>
        <Skeleton width={120} height={30} radius={radius.pill} />
        <Skeleton width={236} height={236} radius={radius.pill} />
        <View style={styles.tiles}>
          <View style={styles.tile}>
            <Skeleton height={84} radius={radius.md} />
          </View>
          <View style={styles.tile}>
            <Skeleton height={84} radius={radius.md} />
          </View>
        </View>
      </Card>
      <View style={styles.action}>
        <Skeleton height={56} radius={radius.lg} />
      </View>
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    gap: 8,
  },
  card: {
    borderRadius: radius.xxl,
    paddingHorizontal: 20,
    paddingVertical: 22,
    alignItems: 'center',
    gap: 14,
  },
  tiles: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
  },
  action: {
    marginTop: 'auto',
  },
});
