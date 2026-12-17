import type { BreakCheck, BreakRule } from '@/api/types';
import { Notice, type NoticeTone } from '@/components/Notice';
import { formatDuration, formatHours } from '@/lib/format';

const describeRule = (rule: BreakRule) =>
  `${rule.requiredBreakMinutes} min break required after ${formatHours(rule.minWorkMinutes)} of work`;

type BreakRuleNoticeProps =
  /** Clocked in: the server's live check for the open entry. */
  | { phase: 'live'; check: BreakCheck; rules: BreakRule[]; breakMinutes: number }
  /** Just clocked out: the check returned by the clock-out call. */
  | { phase: 'done'; check: BreakCheck; workedMinutes: number; breakMinutes: number }
  /** Not clocked in: explain the rules. */
  | { phase: 'idle'; rules: BreakRule[] };

interface NoticeContent {
  tone: NoticeTone;
  title: string;
  message: string;
}

function content(props: BreakRuleNoticeProps): NoticeContent | null {
  if (props.phase === 'idle') {
    if (props.rules.length === 0) return null;
    return { tone: 'neutral', title: 'Break rules', message: props.rules.map(describeRule).join(' · ') };
  }

  const { check, breakMinutes } = props;
  const taken = `${breakMinutes} min taken`;

  if (check.message) {
    return {
      tone: 'warning',
      title: props.phase === 'live' ? 'Break still needed' : 'Break rule not met',
      message: check.message,
    };
  }
  if (check.rule) {
    return { tone: 'success', title: 'Break rule met', message: `${describeRule(check.rule)} · ${taken}` };
  }
  if (props.phase === 'done') {
    return {
      tone: 'success',
      title: 'Shift complete',
      message: `Worked ${formatDuration(props.workedMinutes)} · no break was required`,
    };
  }
  const nextRule = props.rules[0];
  return nextRule ? { tone: 'neutral', title: 'Breaks', message: `${describeRule(nextRule)} · ${taken}` } : null;
}

/** Break-rule feedback, always driven by the server's `breakCheck`. */
export function BreakRuleNotice(props: BreakRuleNoticeProps) {
  const notice = content(props);
  return notice && <Notice {...notice} />;
}
