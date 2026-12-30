import type { SystemObjectiveItem } from '@arise-ui/ui';

export type FieldExerciseStep = 0 | 1 | 2 | 3 | 4;

const nextSteps = [1, 2, 3, 4, 0] as const;
const totalReadings = 3;

export function advanceFieldExercise(step: FieldExerciseStep): FieldExerciseStep {
  return nextSteps[step];
}

/** The exercise is local to the gallery. No report or reward is sent. */
export function getFieldExercise(step: FieldExerciseStep) {
  const readings = Math.min(step, totalReadings);
  const readingsComplete = readings === totalReadings;
  const submitted = step === 4;
  const tasks: readonly SystemObjectiveItem[] = [
    { id: 'route', title: 'Review route notes', state: 'complete' },
    { id: 'equipment', title: 'Verify equipment manifest', state: 'complete' },
    { id: 'readings', title: 'Collect three sample readings', state: readingsComplete ? 'complete' : 'active' },
    { id: 'report', title: 'Submit the field report', state: submitted ? 'complete' : readingsComplete ? 'active' : 'pending' },
  ];

  const action = submitted ? 'Reset exercise'
    : readingsComplete ? 'Submit sample report'
    : `Record sample ${readings + 1}`;
  const status = submitted ? 'Sample report complete. Nothing was sent or issued.'
    : `${readings} of ${totalReadings} readings recorded.${readingsComplete ? ' The sample report is ready.' : ''}`;

  return { tasks, readings, submitted, status, action };
}
