import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { EXERCISES } from '../data/calisthenicsPlan';
import { DayPlan, WorkoutSessionRecord } from '../types/calisthenics';
import {
  playCountdownTick,
  playRestCue,
  playWorkStartCue,
  playWorkoutCompleteCue,
  speakCoachPhrase,
} from '../utils/audioCoach';
import { ExerciseIllustration } from './ExerciseIllustration';

interface WorkoutPlayerProps {
  dayPlan: DayPlan;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onComplete: (record: WorkoutSessionRecord, updatedWeightKg?: number) => void;
  onClose: () => void;
  currentWeightKg: number;
}

type Phase = 'get-ready' | 'work' | 'rest' | 'complete';

export const WorkoutPlayer: React.FC<WorkoutPlayerProps> = ({
  dayPlan,
  soundEnabled,
  voiceEnabled,
  onToggleSound,
  onToggleVoice,
  onComplete,
  onClose,
  currentWeightKg,
}) => {
  const [round, setRound] = useState(1);
  const [slotIndex, setSlotIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('get-ready');
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [phaseTotalSeconds, setPhaseTotalSeconds] = useState(5);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [feeling, setFeeling] = useState<'Strong' | 'Steady' | 'Tough'>('Strong');
  const [weightInput, setWeightInput] = useState(String(currentWeightKg));

  const currentSlot = dayPlan.slots[slotIndex];
  const currentExercise = EXERCISES[currentSlot.exerciseId];

  const isLastSlotInRound = slotIndex === dayPlan.slots.length - 1;
  const isLastRound = round === dayPlan.rounds;

  const nextInfo = useMemo(() => {
    if (!isLastSlotInRound) {
      return {
        round,
        slotIndex: slotIndex + 1,
        slot: dayPlan.slots[slotIndex + 1],
        isNewRound: false,
      };
    }
    if (!isLastRound) {
      return {
        round: round + 1,
        slotIndex: 0,
        slot: dayPlan.slots[0],
        isNewRound: true,
      };
    }
    return null;
  }, [dayPlan.slots, isLastRound, isLastSlotInRound, round, slotIndex]);

  const soundRef = useRef(soundEnabled);
  const voiceRef = useRef(voiceEnabled);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    voiceRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    speakCoachPhrase(`Get ready for ${currentExercise.name}.`, voiceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isPaused || phase === 'complete') return;

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);

      setSecondsLeft((prev) => {
        if (prev > 1) {
          const next = prev - 1;
          if (next <= 3 && soundRef.current) {
            playCountdownTick();
          }
          return next;
        }

        if (phase === 'get-ready') {
          setPhase('work');
          setPhaseTotalSeconds(currentSlot.workSeconds);
          if (soundRef.current) playWorkStartCue();
          speakCoachPhrase(`Begin ${currentExercise.name}`, voiceRef.current);
          return currentSlot.workSeconds;
        }

        if (phase === 'work') {
          if (!nextInfo) {
            setPhase('complete');
            if (soundRef.current) playWorkoutCompleteCue();
            speakCoachPhrase('Workout complete. Great job!', voiceRef.current);
            return 0;
          }

          const restDur = nextInfo.isNewRound ? dayPlan.roundRestSeconds : currentSlot.restSeconds;
          const nextEx = EXERCISES[nextInfo.slot.exerciseId];
          setPhase('rest');
          setPhaseTotalSeconds(restDur);
          if (soundRef.current) playRestCue();
          speakCoachPhrase(`Rest. Next up: ${nextEx.name}`, voiceRef.current);
          return restDur;
        }

        if (phase === 'rest' && nextInfo) {
          const nextEx = EXERCISES[nextInfo.slot.exerciseId];
          setRound(nextInfo.round);
          setSlotIndex(nextInfo.slotIndex);
          setPhase('work');
          setPhaseTotalSeconds(nextInfo.slot.workSeconds);
          if (soundRef.current) playWorkStartCue();
          speakCoachPhrase(`Begin ${nextEx.name}`, voiceRef.current);
          return nextInfo.slot.workSeconds;
        }

        return 0;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    isPaused,
    phase,
    currentSlot,
    currentExercise.name,
    nextInfo,
    dayPlan.roundRestSeconds,
  ]);

  const handlePrevious = () => {
    if (slotIndex > 0) {
      const prevSlot = dayPlan.slots[slotIndex - 1];
      setSlotIndex(slotIndex - 1);
      setPhase('work');
      setPhaseTotalSeconds(prevSlot.workSeconds);
      setSecondsLeft(prevSlot.workSeconds);
    } else if (round > 1) {
      const lastIdx = dayPlan.slots.length - 1;
      const prevSlot = dayPlan.slots[lastIdx];
      setRound(round - 1);
      setSlotIndex(lastIdx);
      setPhase('work');
      setPhaseTotalSeconds(prevSlot.workSeconds);
      setSecondsLeft(prevSlot.workSeconds);
    } else {
      setPhase('get-ready');
      setPhaseTotalSeconds(5);
      setSecondsLeft(5);
    }
  };

  const handleSkip = () => {
    if (phase === 'get-ready') {
      setPhase('work');
      setPhaseTotalSeconds(currentSlot.workSeconds);
      setSecondsLeft(currentSlot.workSeconds);
      if (soundEnabled) playWorkStartCue();
      return;
    }

    if (phase === 'work') {
      if (!nextInfo) {
        setPhase('complete');
        if (soundEnabled) playWorkoutCompleteCue();
        return;
      }
      const nextEx = EXERCISES[nextInfo.slot.exerciseId];
      setRound(nextInfo.round);
      setSlotIndex(nextInfo.slotIndex);
      setPhase('work');
      setPhaseTotalSeconds(nextInfo.slot.workSeconds);
      setSecondsLeft(nextInfo.slot.workSeconds);
      if (soundEnabled) playWorkStartCue();
      speakCoachPhrase(nextEx.name, voiceEnabled);
      return;
    }

    if (phase === 'rest' && nextInfo) {
      const nextEx = EXERCISES[nextInfo.slot.exerciseId];
      setRound(nextInfo.round);
      setSlotIndex(nextInfo.slotIndex);
      setPhase('work');
      setPhaseTotalSeconds(nextInfo.slot.workSeconds);
      setSecondsLeft(nextInfo.slot.workSeconds);
      if (soundEnabled) playWorkStartCue();
      speakCoachPhrase(nextEx.name, voiceEnabled);
    }
  };

  const handleAddRest = () => {
    setSecondsLeft((s) => s + 15);
    setPhaseTotalSeconds((t) => t + 15);
  };

  const handleSaveCompletion = () => {
    const parsedWeight = parseFloat(weightInput);
    const validWeight =
      !Number.isNaN(parsedWeight) && parsedWeight >= 30 && parsedWeight <= 250
        ? parsedWeight
        : undefined;
    const totalMinutes = Math.max(1, Math.round(elapsedSeconds / 60) || dayPlan.estimatedMinutes);

    onComplete(
      {
        day: dayPlan.day,
        completedAt: new Date().toISOString(),
        durationMinutes: totalMinutes,
        exercisesCompleted: dayPlan.slots.length * dayPlan.rounds,
        feeling,
      },
      validWeight
    );
  };

  const displayedExercise =
    phase === 'rest' && nextInfo ? EXERCISES[nextInfo.slot.exerciseId] : currentExercise;

  const progressRatio = phaseTotalSeconds > 0 ? secondsLeft / phaseTotalSeconds : 0;
  const ringRadius = 48;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const totalSteps = dayPlan.slots.length * dayPlan.rounds;
  const completedSteps = (round - 1) * dayPlan.slots.length + slotIndex;
  const sessionPercent = Math.round(
    ((completedSteps + (phase === 'complete' ? 1 : 0)) / totalSteps) * 100
  );

  if (phase === 'complete') {
    return (
      <div className="fixed inset-0 z-50 bg-[#0B0D13] flex flex-col overflow-y-auto">
        <div className="max-w-lg w-full mx-auto my-auto p-6 sm:p-8">
          <div className="obsidian-card rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="gold-medallion w-12 h-12 rounded-full flex items-center justify-center mb-5">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF5A]">
              Day {dayPlan.day} of 28 complete
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#F2F3F5] leading-tight">
              {dayPlan.title} finished
            </h2>
            <p className="mt-2 text-sm text-[#B8BCC6]">
              Session logged. Every consistent day reinforces posture, strength, and conditioning.
            </p>

            <div className="mt-6 grid grid-cols-3 divide-x divide-white/10 py-4 border-y border-white/10">
              <div className="pr-3">
                <p className="text-xs text-[#8E95A5]">Time</p>
                <p className="mt-0.5 font-mono tabular-nums text-xl font-bold text-[#F2F3F5]">
                  {Math.max(1, Math.round(elapsedSeconds / 60) || dayPlan.estimatedMinutes)} min
                </p>
              </div>
              <div className="px-3">
                <p className="text-xs text-[#8E95A5]">Rounds</p>
                <p className="mt-0.5 font-mono tabular-nums text-xl font-bold text-[#F2F3F5]">
                  {dayPlan.rounds}/{dayPlan.rounds}
                </p>
              </div>
              <div className="pl-3">
                <p className="text-xs text-[#8E95A5]">Sets</p>
                <p className="mt-0.5 font-mono tabular-nums text-xl font-bold text-[#F2F3F5]">
                  {dayPlan.slots.length * dayPlan.rounds}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-xs font-semibold text-[#F2F3F5] mb-2">
                How did today&apos;s session feel?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['Strong', 'Steady', 'Tough'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFeeling(option)}
                    className={`min-h-[44px] rounded-full text-sm font-semibold transition cursor-pointer ${
                      feeling === option
                        ? 'btn-aluminum'
                        : 'btn-gunmetal'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <label htmlFor="complete-weight" className="block text-xs font-semibold text-[#F2F3F5] mb-1.5">
                Optional weight check-in (kg)
              </label>
              <input
                id="complete-weight"
                type="number"
                step="0.1"
                min="30"
                max="250"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-white/12 bg-[#0B0D13] font-mono tabular-nums text-sm text-[#F2F3F5] focus:outline-none focus:border-[#D4AF5A]"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveCompletion}
              className="btn-aluminum mt-6 w-full min-h-[48px] rounded-full font-semibold text-sm cursor-pointer"
            >
              Save Progress &amp; Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0D13] flex flex-col">
      {/* Midnight Obsidian Session Top Bar */}
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 h-14 bg-[#0B0D13]/95 border-b border-white/10 text-[#F2F3F5] shrink-0">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#8E95A5] truncate">
            Day {dayPlan.day} · Round {round} of {dayPlan.rounds} · Exercise {slotIndex + 1}/{dayPlan.slots.length}
          </p>
          <p className="text-sm font-semibold text-[#F2F3F5] truncate">{dayPlan.title}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
            title={soundEnabled ? 'Sound cues on' : 'Sound cues muted'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/10 transition cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-[#D4AF5A]" /> : <VolumeX className="w-5 h-5 text-[#6E7687]" />}
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            aria-label={voiceEnabled ? 'Disable voice coach' : 'Enable voice coach'}
            title={voiceEnabled ? 'Voice coach on' : 'Voice coach off'}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition cursor-pointer ${
              voiceEnabled ? 'gold-medallion text-white' : 'text-[#8E95A5] hover:bg-white/10'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit workout"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#F2F3F5] hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Thin Antique Gold Session Progress Bar */}
      <div className="h-1 w-full bg-white/10 shrink-0">
        <div
          className="h-full bg-[#D4AF5A] transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(4, sessionPercent))}%` }}
        />
      </div>

      {/* Main Coaching Viewport */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 obsidian-card rounded-3xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3 text-xs text-[#8E95A5]">
              <span className="font-semibold text-[#D4AF5A]">
                {phase === 'get-ready' && 'Get in starting position'}
                {phase === 'work' && 'Active set'}
                {phase === 'rest' && (nextInfo?.isNewRound ? 'Round recovery · Up next' : 'Rest · Up next')}
              </span>
              <span className="font-mono tabular-nums">{displayedExercise.tempoLabel}</span>
            </div>

            <div className="aspect-[16/11] w-full rounded-2xl overflow-hidden border border-white/10 bg-[#0B0D13] relative">
              <ExerciseIllustration
                exerciseId={displayedExercise.id}
                animated={true}
                paused={isPaused}
                tempoMs={phase === 'work' ? 2500 : 3200}
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="obsidian-card rounded-3xl p-5 sm:p-6">
              <div className="flex items-center gap-5">
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
                    <circle
                      cx="56"
                      cy="56"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={ringRadius}
                      fill="none"
                      stroke={phase === 'rest' ? '#9CA3AF' : '#D4AF5A'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-300"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono tabular-nums text-4xl font-bold text-[#F2F3F5]">
                      {secondsLeft}
                    </span>
                    <span className="text-[11px] font-medium text-[#8E95A5]">
                      {phase === 'rest' ? 'rest' : 'sec'}
                    </span>
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#D4AF5A]">
                    {phase === 'rest' ? 'Up next' : displayedExercise.muscleGroup}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#F2F3F5] leading-tight">
                    {displayedExercise.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#8E95A5]">
                    {phase === 'rest'
                      ? `Target: ${nextInfo?.slot.targetRepsHint}`
                      : `Target: ${currentSlot.targetRepsHint}`}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10">
                <p className="text-xs font-semibold text-[#F2F3F5] mb-2.5">Form cues</p>
                <ul className="space-y-2 text-sm text-[#B8BCC6]">
                  {displayedExercise.formCues.map((cue, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#D4AF5A] mt-0.5 shrink-0">
                        0{idx + 1}
                      </span>
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3.5 pt-3 border-t border-white/10 text-xs text-[#8E95A5]">
                  <span className="font-semibold text-[#F2F3F5]">Breathing: </span>
                  {displayedExercise.breathingCue}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Thumb-Zone Controls */}
      <footer className="bg-[#0B0D13]/95 border-t border-white/10 px-4 sm:px-6 py-3 pb-safe shrink-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrevious}
            className="btn-gunmetal min-h-[48px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-2.5">
            {phase === 'rest' && (
              <button
                type="button"
                onClick={handleAddRest}
                className="btn-gunmetal min-h-[48px] px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#D4AF5A]" />
                <span>15s</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="btn-aluminum min-h-[48px] min-w-[144px] px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Pause</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="btn-gunmetal min-h-[48px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Skip</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};
