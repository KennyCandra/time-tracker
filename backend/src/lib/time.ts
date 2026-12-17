/**
 * Break-rule evaluation. Pure, no I/O. Worked/break minutes come from the
 * `time_entry_metrics` view — the only place entry metrics are calculated.
 */

export interface BreakRuleLike {
  minWorkMinutes: number;
  requiredBreakMinutes: number;
}

export interface BreakCheck {
  /** The strictest rule that applies to the worked time, or null if none applies. */
  rule: BreakRuleLike | null;
  met: boolean;
  missingMinutes: number;
  message: string | null;
}

export function checkBreakRules(workedMinutes: number, breakMinutes: number, rules: BreakRuleLike[]): BreakCheck {
  const rule =
    [...rules]
      .filter((r) => workedMinutes >= r.minWorkMinutes)
      .sort((a, b) => b.minWorkMinutes - a.minWorkMinutes)[0] ?? null;

  if (!rule) return { rule: null, met: true, missingMinutes: 0, message: null };

  const missingMinutes = Math.max(0, rule.requiredBreakMinutes - breakMinutes);
  const met = missingMinutes === 0;
  const message = met
    ? null
    : `${rule.requiredBreakMinutes} min break required after ${formatHours(rule.minWorkMinutes)} of work — ${missingMinutes} min missing.`;

  return { rule, met, missingMinutes, message };
}

export function formatHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
