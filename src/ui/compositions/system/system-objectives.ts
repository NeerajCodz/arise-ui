/** Objective states use explicit labels; color and icons are decorative evidence only. */
export type SystemObjectiveState = 'complete' | 'active' | 'pending';

export interface SystemObjectiveItem {
  /** A nonblank stable ID unique within this objective list. */
  readonly id: string;
  /** Nonblank visible title. */
  readonly title: string;
  readonly state: SystemObjectiveState;
}

const objectiveLabels = Object.freeze({
  complete: 'Complete',
  active: 'In progress',
  pending: 'Pending',
} satisfies Record<SystemObjectiveState, string>);

export function getSystemObjectiveLabel(state: SystemObjectiveState): string {
  if (typeof state !== 'string' || !Object.hasOwn(objectiveLabels, state)) throw new RangeError('Unknown objective state');
  return objectiveLabels[state];
}

/** Reject ambiguous list keys and empty visible objective titles. */
export function validateSystemObjectiveItems(items: readonly SystemObjectiveItem[]): void {
  const ids = new Set<string>();
  for (const { id, title, state } of items) {
    if (typeof id !== 'string' || !id.trim()) throw new RangeError('Objective items require a nonblank string ID');
    if (ids.has(id)) throw new RangeError('Objective IDs must be unique');
    if (typeof title !== 'string' || !title.trim()) throw new RangeError('Objective items require a nonblank string title');
    getSystemObjectiveLabel(state);
    ids.add(id);
  }
}

/** Count exactly the supplied entries. An empty list reports zero, not completion. */
export function summarizeSystemObjectives(items: readonly Pick<SystemObjectiveItem, 'state'>[]) {
  let completed = 0;
  for (const item of items) {
    // Avoid silently treating untyped or misspelled states as incomplete.
    getSystemObjectiveLabel(item.state);
    if (item.state === 'complete') completed++;
  }
  const total = items.length;
  return { total, completed, remaining: total - completed, percent: total ? completed / total * 100 : 0 };
}

export type SystemQuestState = 'empty' | 'pending' | 'active' | 'complete';

/** Derive the overall state without treating an empty quest as finished. */
export function summarizeSystemQuest(items: readonly SystemObjectiveItem[]) {
  validateSystemObjectiveItems(items);
  const summary = summarizeSystemObjectives(items);
  const state: SystemQuestState = summary.total === 0 ? 'empty'
    : summary.completed === summary.total ? 'complete'
    : summary.completed > 0 || items.some(item => item.state === 'active') ? 'active'
    : 'pending';
  return { ...summary, state };
}
