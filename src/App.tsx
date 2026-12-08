import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Check,
  Dumbbell,
  Lock,
  Pencil,
  Play,
  Unlock,
} from 'lucide-react';
import { ExerciseIllustration } from './components/ExerciseIllustration';
import { ExerciseLibrary } from './components/ExerciseLibrary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProgressView } from './components/ProgressView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { WorkoutPlayer } from './components/WorkoutPlayer';
import { CHALLENGE_DAYS, EXERCISES, WEEK_THEMES } from './data/calisthenicsPlan';
import {
  ChallengeState,
  ExerciseId,
  MainGoal,
  WorkoutSessionRecord,
} from './types/calisthenics';

type ActiveTab = 'plan' | 'library' | 'progress';

const STORAGE_KEY = 'calis28_challenge_state_v1';

const DEFAULT_STATE: ChallengeState = {
  mainGoal: 'Keep fit',
  startWeightKg: 71,
  currentWeightKg: 71,
  targetWeightKg: 68,
  completedDays: [],
  sessionHistory: [],
  weightLogs: [{ date: new Date().toISOString().slice(0, 10), weightKg: 71 }],
  unlockAllDays: false,
  soundEnabled: true,
  voiceEnabled: false,
};

function loadState(): ChallengeState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ChallengeState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
      sessionHistory: Array.isArray(parsed.sessionHistory) ? parsed.sessionHistory : [],
      weightLogs:
        Array.isArray(parsed.weightLogs) && parsed.weightLogs.length > 0
          ? parsed.weightLogs
          : DEFAULT_STATE.weightLogs,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<ChallengeState>(loadState);
  const [activeTab, setActiveTab] = useState<ActiveTab>('plan');
  const [selectedDayNum, setSelectedDayNum] = useState<number>(() => {
    const initial = loadState();
    const nextUnfinished = CHALLENGE_DAYS.find((d) => !initial.completedDays.includes(d.day));
    return nextUnfinished ? nextUnfinished.day : 28;
  });
  const [previewExerciseId, setPreviewExerciseId] = useState<ExerciseId>('bodyweight-squats');
  const [activeWorkoutDay, setActiveWorkoutDay] = useState<number | null>(null);
  const [editingWeight, setEditingWeight] = useState(false);
  const [quickWeightValue, setQuickWeightValue] = useState(String(state.currentWeightKg));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const highestUnlockedDay = useMemo(() => {
    if (state.unlockAllDays) return 28;
    const maxDone = state.completedDays.length > 0 ? Math.max(...state.completedDays) : 0;
    return Math.min(28, maxDone + 1);
  }, [state.completedDays, state.unlockAllDays]);

  const selectedDay = useMemo(
    () => CHALLENGE_DAYS.find((d) => d.day === selectedDayNum) ?? CHALLENGE_DAYS[0],
    [selectedDayNum]
  );

  useEffect(() => {
    if (selectedDay.slots.length > 0) {
      setPreviewExerciseId(selectedDay.slots[0].exerciseId);
    }
  }, [selectedDay]);

  const nextActionDay = useMemo(() => {
    const next = CHALLENGE_DAYS.find((d) => !state.completedDays.includes(d.day));
    return next ? next.day : 28;
  }, [state.completedDays]);

  const handleCompleteWorkout = (record: WorkoutSessionRecord, updatedWeightKg?: number) => {
    setState((prev) => {
      const completedSet = new Set(prev.completedDays);
      completedSet.add(record.day);
      const completedDays = Array.from(completedSet).sort((a, b) => a - b);

      const todayStr = new Date().toISOString().slice(0, 10);
      const nextWeight = updatedWeightKg ?? prev.currentWeightKg;
      const weightLogs =
        updatedWeightKg !== undefined
          ? [
              ...prev.weightLogs.filter((w) => w.date !== todayStr),
              { date: todayStr, weightKg: updatedWeightKg },
            ]
          : prev.weightLogs;

      return {
        ...prev,
        completedDays,
        sessionHistory: [...prev.sessionHistory, record],
        currentWeightKg: nextWeight,
        weightLogs,
      };
    });

    setActiveWorkoutDay(null);
    if (record.day < 28) {
      setSelectedDayNum(record.day + 1);
    }
  };

  const handleQuickWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(quickWeightValue);
    if (!Number.isNaN(parsed) && parsed >= 30 && parsed <= 250) {
      const todayStr = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        currentWeightKg: parsed,
        weightLogs: [
          ...prev.weightLogs.filter((w) => w.date !== todayStr),
          { date: todayStr, weightKg: parsed },
        ],
      }));
    }
    setEditingWeight(false);
  };

  const handleLogWeight = (weightKg: number, targetWeightKg?: number) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      currentWeightKg: weightKg,
      targetWeightKg: targetWeightKg ?? prev.targetWeightKg,
      weightLogs: [
        ...prev.weightLogs.filter((w) => w.date !== todayStr),
        { date: todayStr, weightKg },
      ],
    }));
    setQuickWeightValue(String(weightKg));
  };

  const progressPercentage = Math.round((state.completedDays.length / 28) * 100);
  const isSelectedDayUnlocked = state.unlockAllDays || selectedDay.day <= highestUnlockedDay;
  const isSelectedDayCompleted = state.completedDays.includes(selectedDay.day);

  const workoutDayPlan =
    activeWorkoutDay !== null
      ? CHALLENGE_DAYS.find((d) => d.day === activeWorkoutDay) ?? null
      : null;

  return (
    <div className="min-h-screen bg-[#0B0D13] text-[#F2F3F5] flex flex-col">
      {/* Midnight Obsidian Top Navigation Bar */}
      <header className="bg-[#0B0D13]/90 backdrop-blur-md border-b border-white/10 md:sticky md:top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('plan')}
            className="font-display text-2xl font-semibold tracking-tight text-[#F2F3F5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Calis<span className="text-[#D4AF5A]">28</span>
          </button>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#8E95A5]"
            aria-label="Primary"
          >
            <button
              type="button"
              onClick={() => setActiveTab('plan')}
              className={`min-h-[44px] px-1 border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'plan'
                  ? 'border-[#D4AF5A] text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              28-Day Plan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`min-h-[44px] px-1 border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'library'
                  ? 'border-[#D4AF5A] text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Exercises
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('progress')}
              className={`min-h-[44px] px-1 border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'progress'
                  ? 'border-[#D4AF5A] text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Progress
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveWorkoutDay(nextActionDay)}
              className="btn-aluminum min-h-[42px] px-5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Day {nextActionDay}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'plan' && (
          <div className="space-y-8">
            {/* Challenge Masthead & Metric Summary Strip */}
            <section className="obsidian-card rounded-3xl overflow-hidden">
              <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF5A]">
                    15 minutes a day · 16 zero-equipment movements · All 5 muscle groups
                  </p>
                  <h1 className="mt-1 font-display text-2xl sm:text-4xl font-semibold text-[#F2F3F5] tracking-tight text-balance">
                    Calisthenics Workout Challenge
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <PWAInstallButton />
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({ ...prev, unlockAllDays: !prev.unlockAllDays }))
                    }
                    className="btn-gunmetal min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {state.unlockAllDays ? (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-[#D4AF5A]" />
                        <span>All Days Open</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-[#9BA1AE]" />
                        <span>Unlock All Days</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 4-Cell Challenge Status Strip */}
              <div className="border-t border-white/10 bg-[#0E1119] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
                <div className="px-5 sm:px-7 py-4">
                  <p className="text-xs text-[#8E95A5]">Main goal</p>
                  <div className="mt-1">
                    <select
                      aria-label="Main goal"
                      value={state.mainGoal}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, mainGoal: e.target.value as MainGoal }))
                      }
                      className="text-base font-bold text-[#F2F3F5] bg-[#0E1119] border-b border-transparent hover:border-white/25 focus:outline-none focus:border-[#D4AF5A] cursor-pointer pr-2"
                    >
                      <option value="Keep fit">Keep fit</option>
                      <option value="Build strength">Build strength</option>
                      <option value="Lose fat">Lose fat</option>
                      <option value="Improve mobility">Improve mobility</option>
                    </select>
                  </div>
                </div>

                <div className="px-5 sm:px-7 py-4">
                  <p className="text-xs text-[#8E95A5]">Current weight</p>
                  {!editingWeight ? (
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-mono tabular-nums text-lg font-bold text-[#F2F3F5]">
                        {state.currentWeightKg} kg
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setQuickWeightValue(String(state.currentWeightKg));
                          setEditingWeight(true);
                        }}
                        aria-label="Edit current weight"
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full text-[#8E95A5] hover:text-white hover:bg-white/10 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleQuickWeightSubmit} className="mt-1 flex items-center gap-2">
                      <input
                        type="number"
                        step="0.1"
                        min="30"
                        max="250"
                        value={quickWeightValue}
                        onChange={(e) => setQuickWeightValue(e.target.value)}
                        className="w-20 px-2.5 py-1 rounded-lg border border-[#D4AF5A] bg-[#0B0D13] font-mono tabular-nums text-sm font-bold text-[#F2F3F5]"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="btn-aluminum px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </form>
                  )}
                </div>

                <div className="px-5 sm:px-7 py-4">
                  <p className="text-xs text-[#8E95A5]">Equipment &amp; cadence</p>
                  <p className="mt-1 text-base font-bold text-[#F2F3F5]">
                    Zero gear · 15m/day
                  </p>
                </div>

                <div className="px-5 sm:px-7 py-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8E95A5]">Your progress</span>
                    <span className="font-mono tabular-nums font-semibold text-[#F2F3F5]">
                      {state.completedDays.length} of 28
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#D4AF5A] transition-all duration-300"
                      style={{ width: `${Math.max(4, progressPercentage)}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 2-Column Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Selected Day Coaching Card */}
              <section
                aria-labelledby="selected-day-title"
                className="lg:col-span-5 obsidian-card rounded-3xl p-5 sm:p-6 lg:sticky lg:top-20"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#8E95A5]">
                      Day {selectedDay.day} · Week {selectedDay.week} · {selectedDay.estimatedMinutes} min
                    </p>
                    <h2
                      id="selected-day-title"
                      className="mt-1 font-display text-2xl font-semibold text-[#F2F3F5] tracking-tight"
                    >
                      {selectedDay.title}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-[#D4AF5A]">
                      {selectedDay.muscleGroupsCovered.join(' · ')}
                    </p>
                  </div>

                  {isSelectedDayCompleted && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF5A] bg-[#D4AF5A]/15 border border-[#D4AF5A]/30 px-2.5 py-1 rounded-full shrink-0 mt-1">
                      <Check className="w-3.5 h-3.5" />
                      Done
                    </span>
                  )}
                </div>

                {/* Live Animated Illustration Preview */}
                <div className="mt-4 aspect-[16/11] w-full rounded-2xl overflow-hidden border border-white/10 bg-[#0B0D13] relative">
                  <ExerciseIllustration
                    exerciseId={previewExerciseId}
                    animated={true}
                    tempoMs={2600}
                  />
                  <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs bg-[#0B0D13]/90 backdrop-blur-sm px-3.5 py-1.5 rounded-full border border-white/15">
                    <span className="font-semibold text-[#F2F3F5] truncate">
                      {EXERCISES[previewExerciseId].name}
                    </span>
                    <span className="font-mono tabular-nums text-[#D4AF5A] font-semibold shrink-0">
                      {EXERCISES[previewExerciseId].muscleGroup}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-xs text-[#B8BCC6] leading-relaxed">
                  {selectedDay.coachNote}
                </p>

                {/* Circuit Exercise Breakdown */}
                <div className="mt-4 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs text-[#8E95A5] mb-2">
                    <span className="font-semibold text-[#F2F3F5]">
                      Circuit ({selectedDay.rounds} rounds)
                    </span>
                    <span className="font-mono tabular-nums">
                      {selectedDay.slots[0].workSeconds}s work / {selectedDay.slots[0].restSeconds}s rest
                    </span>
                  </div>

                  <div className="divide-y divide-white/8">
                    {selectedDay.slots.map((slot, idx) => {
                      const ex = EXERCISES[slot.exerciseId];
                      const isPreviewing = previewExerciseId === slot.exerciseId;
                      return (
                        <button
                          key={`${slot.exerciseId}-${idx}`}
                          type="button"
                          onClick={() => setPreviewExerciseId(slot.exerciseId)}
                          className={`w-full min-h-[48px] py-2.5 px-3 -mx-1 rounded-xl flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                            isPreviewing ? 'bg-white/8' : 'hover:bg-white/4'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono tabular-nums text-xs font-bold text-[#D4AF5A] w-5 shrink-0">
                              0{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#F2F3F5] truncate">
                                {ex.name}
                              </p>
                              <p className="text-xs text-[#8E95A5] truncate">
                                {ex.muscleGroup} · {slot.targetRepsHint}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-medium text-[#8E95A5] shrink-0">
                            {slot.workSeconds}s
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary CTA */}
                <div className="mt-5">
                  {isSelectedDayUnlocked ? (
                    <button
                      type="button"
                      onClick={() => setActiveWorkoutDay(selectedDay.day)}
                      className="btn-aluminum w-full min-h-[48px] rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {isSelectedDayCompleted
                          ? `Repeat Day ${selectedDay.day} Workout`
                          : `Start Day ${selectedDay.day} Workout`}
                      </span>
                    </button>
                  ) : (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, unlockAllDays: true }))
                        }
                        className="btn-gunmetal w-full min-h-[48px] rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Unlock className="w-4 h-4 text-[#D4AF5A]" />
                        <span>Unlock Day {selectedDay.day} Now</span>
                      </button>
                      <p className="text-center text-xs text-[#8E95A5]">
                        Complete Day {highestUnlockedDay} first, or unlock all days to jump ahead.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Right Column: 28-Day Balanced Training Split */}
              <section aria-label="28-day workout schedule" className="lg:col-span-7 space-y-6">
                {([1, 2, 3, 4] as const).map((weekNum) => {
                  const weekDays = CHALLENGE_DAYS.filter((d) => d.week === weekNum);
                  const weekCompletedCount = weekDays.filter((d) =>
                    state.completedDays.includes(d.day)
                  ).length;

                  return (
                    <div key={weekNum} className="obsidian-card rounded-3xl p-5 sm:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-4 border-b border-white/10">
                        <div>
                          <h3 className="font-display text-xl font-semibold text-[#F2F3F5]">
                            {WEEK_THEMES[weekNum].title}
                          </h3>
                          <p className="text-xs text-[#8E95A5] mt-0.5">
                            {WEEK_THEMES[weekNum].subtitle}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#D4AF5A] shrink-0">
                          {weekCompletedCount}/7 days
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-4 sm:grid-cols-7 gap-2.5">
                        {weekDays.map((dayPlan) => {
                          const isDone = state.completedDays.includes(dayPlan.day);
                          const isUnlocked = state.unlockAllDays || dayPlan.day <= highestUnlockedDay;
                          const isSelected = selectedDayNum === dayPlan.day;
                          const isNextUp = dayPlan.day === nextActionDay;

                          return (
                            <button
                              key={dayPlan.day}
                              type="button"
                              onClick={() => setSelectedDayNum(dayPlan.day)}
                              aria-label={`Day ${dayPlan.day}: ${dayPlan.title}${
                                isDone ? ', completed' : isUnlocked ? ', ready' : ', locked'
                              }`}
                              className={`min-h-[72px] p-2.5 rounded-2xl border flex flex-col items-center justify-between transition cursor-pointer ${
                                isSelected
                                  ? 'btn-aluminum border-white'
                                  : isDone
                                    ? 'bg-[#D4AF5A]/12 border-[#D4AF5A]/45 text-[#F2F3F5] hover:border-[#D4AF5A]'
                                    : isNextUp
                                      ? 'bg-white/10 border-white/30 text-[#F2F3F5] hover:border-white/50'
                                      : isUnlocked
                                        ? 'bg-[#171B26] border-white/10 text-[#F2F3F5] hover:border-white/25'
                                        : 'bg-[#0E1119] border-white/5 text-[#5D6475] hover:border-white/15'
                              }`}
                            >
                              <span className="text-[11px] font-semibold whitespace-nowrap">
                                Day {dayPlan.day}
                              </span>

                              {isDone ? (
                                <span
                                  className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                    isSelected
                                      ? 'bg-[#0B0D13] text-[#D4AF5A]'
                                      : 'gold-medallion text-white'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </span>
                              ) : isUnlocked ? (
                                <span
                                  className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                    isSelected
                                      ? 'bg-[#0B0D13]/15 text-[#0B0D13]'
                                      : isNextUp
                                        ? 'gold-medallion text-white'
                                        : 'bg-white/10 text-[#F2F3F5]'
                                  }`}
                                >
                                  <Play className="w-3 h-3 fill-current ml-0.5" />
                                </span>
                              ) : (
                                <Lock className="w-4 h-4 opacity-60" />
                              )}

                              <span className="font-mono tabular-nums text-[10px] opacity-80">
                                {dayPlan.estimatedMinutes}m
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'library' && <ExerciseLibrary />}

        {activeTab === 'progress' && (
          <ProgressView
            state={state}
            onUpdateGoal={(mainGoal) => setState((prev) => ({ ...prev, mainGoal }))}
            onLogWeight={handleLogWeight}
            onToggleUnlockAll={() =>
              setState((prev) => ({ ...prev, unlockAllDays: !prev.unlockAllDays }))
            }
            onToggleSound={() =>
              setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onToggleVoice={() =>
              setState((prev) => ({ ...prev, voiceEnabled: !prev.voiceEnabled }))
            }
            onResetChallenge={() => {
              setState(DEFAULT_STATE);
              setSelectedDayNum(1);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B0D13]/95 backdrop-blur-md border-t border-white/10 pb-safe"
      >
        <div className="grid grid-cols-3 h-16 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('plan')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTab === 'plan' ? 'text-white' : 'text-[#8E95A5]'
            }`}
          >
            <CalendarDays className={`w-5 h-5 ${activeTab === 'plan' ? 'text-[#D4AF5A]' : ''}`} />
            <span>Plan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTab === 'library' ? 'text-white' : 'text-[#8E95A5]'
            }`}
          >
            <Dumbbell className={`w-5 h-5 ${activeTab === 'library' ? 'text-[#D4AF5A]' : ''}`} />
            <span>Exercises</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('progress')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTab === 'progress' ? 'text-white' : 'text-[#8E95A5]'
            }`}
          >
            <BarChart3 className={`w-5 h-5 ${activeTab === 'progress' ? 'text-[#D4AF5A]' : ''}`} />
            <span>Progress</span>
          </button>
        </div>
      </nav>

      {/* Guided Workout Session Overlay */}
      {workoutDayPlan && (
        <WorkoutPlayer
          dayPlan={workoutDayPlan}
          soundEnabled={state.soundEnabled}
          voiceEnabled={state.voiceEnabled}
          onToggleSound={() =>
            setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onToggleVoice={() =>
            setState((prev) => ({ ...prev, voiceEnabled: !prev.voiceEnabled }))
          }
          onComplete={handleCompleteWorkout}
          onClose={() => setActiveWorkoutDay(null)}
          currentWeightKg={state.currentWeightKg}
        />
      )}

      <OfflineIndicator />

      <footer className="hidden md:block border-t border-white/10 bg-[#0B0D13] py-5 mt-auto">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-[#8E95A5]">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-[#D4AF5A]" />
            <span>Calis28 · 28-Day Guided Bodyweight Challenge</span>
          </div>
          <span>16 zero-equipment exercises · Works offline</span>
        </div>
      </footer>
    </div>
  );
}
