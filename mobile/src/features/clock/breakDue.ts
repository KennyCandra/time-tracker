import type { BreakRule, CurrentStatus } from '@/api/types';

import { liveWorkedSeconds } from './liveTimer';

export interface BreakDue {
  rule: BreakRule;
  /** Phone time (ms) at which the worked time reaches the rule. */
  at: number;
}

/**
 * When each break rule will apply if the employee keeps working. Empty while clocked out or on a break:
 * the work timer is paused then, so the moments are only known again once the break ends.
 * Whether a rule is met still comes from the server's `breakCheck`; this only decides when to remind.
 */
export function upcomingBreaksDue(status: CurrentStatus, fetchedAt: number): BreakDue[] {
  const { entry, runningBreak, breakRules, serverTime } = status;
  if (!entry || runningBreak) return [];

  const workedSeconds = liveWorkedSeconds(entry, Date.parse(serverTime));
  return breakRules
    .filter((rule) => entry.metrics.breakMinutes < rule.requiredBreakMinutes)
    .map((rule) => ({ rule, at: fetchedAt + (rule.minWorkMinutes * 60 - workedSeconds) * 1000 }))
    .filter(({ at }) => at > fetchedAt);
}
