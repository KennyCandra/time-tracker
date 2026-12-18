import { useEffect, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius as radii } from '@/theme/tokens';

import { Card } from './Card';

const PULSE_MS = 700;
const PULSE_LOW = 0.45;

interface SkeletonProps {
  width?: DimensionValue;
  height: number;
  radius?: number;
}

/** A grey block standing in for content that is still loading. */
export function Skeleton({ width = '100%', height, radius = 6 }: SkeletonProps) {
  const { colors } = useTheme();
  return <View style={{ width, height, borderRadius: radius, backgroundColor: colors.border }} />;
}

/** Pulses its skeletons together and announces them once to screen readers. */
export function SkeletonGroup({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence(
        [PULSE_LOW, 1].map((toValue) =>
          Animated.timing(opacity, { toValue, duration: PULSE_MS, useNativeDriver: true }),
        ),
      ),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View accessible accessibilityLabel="Loading" style={[style, { opacity }]}>
      {children}
    </Animated.View>
  );
}

/** Placeholder rows for the shift and history lists. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <SkeletonGroup style={styles.list}>
      {Array.from({ length: rows }, (_, index) => (
        <Card key={index} style={styles.row}>
          <Skeleton width={48} height={52} radius={radii.sm} />
          <View style={styles.lines}>
            <Skeleton width="65%" height={16} />
            <Skeleton width="40%" height={12} />
          </View>
          <Skeleton width={36} height={14} />
        </Card>
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  lines: {
    flex: 1,
    gap: 8,
  },
});
