import { Card } from '@/components/Card';
import { Skeleton, SkeletonGroup } from '@/components/Skeleton';
import { radius } from '@/theme/tokens';

/** The identity card's shape while the profile loads. */
export function ProfileSkeleton() {
  return (
    <SkeletonGroup>
      <Card style={{ alignItems: 'center', gap: 16, paddingVertical: 24 }}>
        <Skeleton width={96} height={96} radius={radius.pill} />
        <Skeleton width={160} height={22} />
        <Skeleton width={190} height={14} />
        <Skeleton height={40} radius={radius.md} />
      </Card>
    </SkeletonGroup>
  );
}
