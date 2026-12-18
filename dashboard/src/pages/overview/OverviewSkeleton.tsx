import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { Skeleton } from '../../components/Skeleton'

/** The overview's shape (tiles, two lists, chart) while the KPIs load. */
export function OverviewSkeleton() {
  return (
    <>
      <PageHeader title="Overview" subtitle="Loading…" />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
        {[0, 1, 2, 3].map((tile) => (
          <div key={tile} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-5 py-[18px]">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <PeopleSkeleton title="Who's clocked in" />
        <PeopleSkeleton title="Late arrivals today" />
      </div>
      <Card title="Hours worked per day">
        <ChartSkeleton />
      </Card>
    </>
  )
}

function PeopleSkeleton({ title }: { title: string }) {
  return (
    <Card title={title}>
      {[0, 1, 2].map((person) => (
        <div key={person} className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-full!" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </Card>
  )
}

const BAR_HEIGHTS = ['h-3/5', 'h-4/5', 'h-2/3', 'h-3/4', 'h-3/5', 'h-1/4', 'h-1/5']

export function ChartSkeleton() {
  return (
    <div className="grid h-[244px] grid-cols-7 items-end gap-3.5">
      {BAR_HEIGHTS.map((height, day) => (
        <Skeleton key={day} className={height} />
      ))}
    </div>
  )
}
