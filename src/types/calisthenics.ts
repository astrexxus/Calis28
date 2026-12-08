export type ExerciseId =
  | 'push-ups'
  | 'wide-push-ups'
  | 'diamond-push-ups'
  | 'pike-push-ups'
  | 'superman-back-extension'
  | 'reverse-snow-angels'
  | 'bodyweight-squats'
  | 'reverse-lunges'
  | 'glute-bridges'
  | 'calf-raises'
  | 'dead-bug'
  | 'plank-shoulder-taps'
  | 'forearm-plank'
  | 'high-knee-march'
  | 'mountain-climbers'
  | 'burpees-step-back';

export type MuscleGroup =
  | 'Chest & Arms'
  | 'Shoulders & Back'
  | 'Legs & Glutes'
  | 'Core & Stability'
  | 'Cardio & Conditioning';

export interface Exercise {
  id: ExerciseId;
  name: string;
  shortName: string;
  muscleGroup: MuscleGroup;
  primaryMuscles: string[];
  difficulty: 'Beginner' | 'Intermediate';
  tempoLabel: string;
  description: string;
  formCues: string[];
  breathingCue: string;
  modificationTip: string;
}

export interface WorkoutExerciseSlot {
  exerciseId: ExerciseId;
  workSeconds: number;
  restSeconds: number;
  targetRepsHint: string;
}

export interface DayPlan {
  day: number;
  week: 1 | 2 | 3 | 4;
  title: string;
  focus: string;
  muscleGroupsCovered: MuscleGroup[];
  estimatedMinutes: number;
  rounds: number;
  roundRestSeconds: number;
  slots: WorkoutExerciseSlot[];
  coachNote: string;
  isRecoveryDay?: boolean;
}

export type MainGoal = 'Keep fit' | 'Build strength' | 'Lose fat' | 'Improve mobility';

export interface WeightLogEntry {
  date: string;
  weightKg: number;
}

export interface WorkoutSessionRecord {
  day: number;
  completedAt: string;
  durationMinutes: number;
  exercisesCompleted: number;
  feeling?: 'Strong' | 'Steady' | 'Tough';
}

export interface ChallengeState {
  mainGoal: MainGoal;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  completedDays: number[];
  sessionHistory: WorkoutSessionRecord[];
  weightLogs: WeightLogEntry[];
  unlockAllDays: boolean;
  soundEnabled: boolean;
  voiceEnabled: boolean;
}
