import React, { useState } from 'react';
import { Check, ChevronRight, Lock, MessageSquare, RotateCcw, Unlock, Volume2 } from 'lucide-react';
import { CHALLENGE_DAYS } from '../data/calisthenicsPlan';
import { ChallengeState, MainGoal } from '../types/calisthenics';
import { PWAInstallButton } from './PWAInstallButton';

interface ProgressViewProps {
  state: ChallengeState;
  onUpdateGoal: (goal: MainGoal) => void;
  onLogWeight: (weightKg: number, targetWeightKg?: number) => void;
  onToggleUnlockAll: () => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onResetChallenge: () => void;
}

const GOALS: MainGoal[] = ['Keep fit', 'Build strength', 'Lose fat', 'Improve mobility'];

export const ProgressView: React.FC<ProgressViewProps> = ({
  state,
  onUpdateGoal,
  onLogWeight,
  onToggleUnlockAll,
  onToggleSound,
  onToggleVoice,
  onResetChallenge,
}) => {
  const [weightInput, setWeightInput] = useState(String(state.currentWeightKg));
  const [targetInput, setTargetInput] = useState(String(state.targetWeightKg));
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalMinutes = state.sessionHistory.reduce((sum, s) => sum + s.durationMinutes, 0);
  const completionPct = Math.round((state.completedDays.length / 28) * 100);

  const handleWeightSave = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    const t = parseFloat(targetInput);
    if (Number.isNaN(w) || w < 30 || w > 250) return;
    const validTarget = !Number.isNaN(t) && t >= 30 && t <= 250 ? t : undefined;
    onLogWeight(w, validTarget);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const weightPoints = state.weightLogs.slice(-10);
  const minW = Math.min(...weightPoints.map((p) => p.weightKg), state.targetWeightKg) - 1;
  const maxW = Math.max(...weightPoints.map((p) => p.weightKg), state.targetWeightKg) + 1;

  return (
    <section aria-labelledby="progress-heading" className="space-y-6">
      <div className="obsidian-card rounded-3xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF5A]">
            28-day challenge progress · Saved offline on device
          </p>
          <h2
            id="progress-heading"
            className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F2F3F5] tracking-tight"
          >
            Progress &amp; Preferences
          </h2>
        </div>
        <PWAInstallButton />
      </div>

      {/* Unified Architectural KPI Strip */}
      <div className="obsidian-card rounded-3xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#8E95A5]">Workouts completed</p>
          <p className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-[#F2F3F5]">
            {state.completedDays.length} <span className="text-base font-normal text-[#8E95A5]">/ 28</span>
          </p>
          <p className="mt-1 text-xs text-[#8E95A5]">{completionPct}% of challenge</p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#8E95A5]">Active training time</p>
          <p className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-[#F2F3F5]">
            {totalMinutes} <span className="text-base font-normal text-[#8E95A5]">min</span>
          </p>
          <p className="mt-1 text-xs text-[#8E95A5]">15 min daily target</p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#8E95A5]">Current weight</p>
          <p className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-[#F2F3F5]">
            {state.currentWeightKg} <span className="text-base font-normal text-[#8E95A5]">kg</span>
          </p>
          <p className="mt-1 text-xs text-[#8E95A5]">Target: {state.targetWeightKg} kg</p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#8E95A5]">Main goal</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#F2F3F5] leading-tight">
            {state.mainGoal}
          </p>
          <p className="mt-1 text-xs text-[#8E95A5]">Zero-equipment plan</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weight & Goal Calibration */}
        <div className="lg:col-span-6 obsidian-card rounded-3xl p-6 space-y-6">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#F2F3F5]">
              Goal &amp; Weight Tracker
            </h3>
            <p className="mt-1 text-xs text-[#8E95A5]">
              Adjust your training focus or log a new weight check-in anytime.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#F2F3F5] mb-2.5">Main goal</p>
            <div className="grid grid-cols-2 gap-2.5">
              {GOALS.map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => onUpdateGoal(goal)}
                  className={`min-h-[44px] px-4 rounded-full text-sm font-semibold text-left flex items-center justify-between transition cursor-pointer ${
                    state.mainGoal === goal
                      ? 'btn-aluminum'
                      : 'btn-gunmetal'
                  }`}
                >
                  <span>{goal}</span>
                  {state.mainGoal === goal && <Check className="w-4 h-4 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleWeightSave} className="space-y-4 pt-4 border-t border-white/10">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="progress-weight" className="block text-xs font-semibold text-[#F2F3F5] mb-1.5">
                  Current weight (kg)
                </label>
                <input
                  id="progress-weight"
                  type="number"
                  step="0.1"
                  min="30"
                  max="250"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-white/12 bg-[#0B0D13] font-mono tabular-nums text-sm text-[#F2F3F5] focus:outline-none focus:border-[#D4AF5A]"
                />
              </div>
              <div>
                <label htmlFor="target-weight" className="block text-xs font-semibold text-[#F2F3F5] mb-1.5">
                  Target weight (kg)
                </label>
                <input
                  id="target-weight"
                  type="number"
                  step="0.1"
                  min="30"
                  max="250"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-white/12 bg-[#0B0D13] font-mono tabular-nums text-sm text-[#F2F3F5] focus:outline-none focus:border-[#D4AF5A]"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="btn-aluminum min-h-[44px] px-6 rounded-full text-sm font-semibold cursor-pointer"
              >
                Update Weight
              </button>
              {savedNotice && (
                <span className="text-xs font-medium text-[#D4AF5A]">Saved to local log</span>
              )}
            </div>
          </form>

          {weightPoints.length >= 1 && (
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center justify-between text-xs text-[#8E95A5] mb-2">
                <span>Recent weight trend</span>
                <span className="font-mono tabular-nums">Target: {state.targetWeightKg} kg</span>
              </div>
              <svg viewBox="0 0 320 72" className="w-full h-16 bg-[#0B0D13] rounded-xl border border-white/10">
                {(() => {
                  const targetY = 58 - ((state.targetWeightKg - minW) / (maxW - minW || 1)) * 44;
                  return (
                    <line
                      x1="12"
                      y1={targetY}
                      x2="308"
                      y2={targetY}
                      stroke="#D4AF5A"
                      strokeOpacity="0.5"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />
                  );
                })()}
                {weightPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#F2F3F5"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={weightPoints
                      .map((pt, idx) => {
                        const x = 16 + (idx / (weightPoints.length - 1)) * 288;
                        const y = 58 - ((pt.weightKg - minW) / (maxW - minW || 1)) * 44;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}
                {weightPoints.map((pt, idx) => {
                  const x = weightPoints.length === 1 ? 160 : 16 + (idx / (weightPoints.length - 1)) * 288;
                  const y = 58 - ((pt.weightKg - minW) / (maxW - minW || 1)) * 44;
                  return <circle key={idx} cx={x} cy={y} r="3.5" fill="#D4AF5A" />;
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Settings Card */}
        <div className="lg:col-span-6 space-y-6">
          <div className="obsidian-card rounded-3xl p-6">
            <h3 className="font-display text-xl font-semibold text-[#F2F3F5] mb-3">
              Coach &amp; Plan Settings
            </h3>

            <div className="divide-y divide-white/10">
              <button
                type="button"
                onClick={onToggleSound}
                className="w-full min-h-[60px] py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-90 transition cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <span className="gold-medallion w-9 h-9 rounded-full flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4 text-white" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F2F3F5]">Timer sound cues</p>
                    <p className="text-xs text-[#8E95A5]">Countdown ticks and interval chimes</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold font-mono text-[#D4AF5A] shrink-0">
                  <span>{state.soundEnabled ? 'ON' : 'OFF'}</span>
                  <ChevronRight className="w-4 h-4 text-[#8E95A5]" />
                </div>
              </button>

              <button
                type="button"
                onClick={onToggleVoice}
                className="w-full min-h-[60px] py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-90 transition cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <span className="gold-medallion w-9 h-9 rounded-full flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4 text-white" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F2F3F5]">Spoken announcements</p>
                    <p className="text-xs text-[#8E95A5]">Calls out the next movement during rest</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold font-mono text-[#D4AF5A] shrink-0">
                  <span>{state.voiceEnabled ? 'ON' : 'OFF'}</span>
                  <ChevronRight className="w-4 h-4 text-[#8E95A5]" />
                </div>
              </button>

              <button
                type="button"
                onClick={onToggleUnlockAll}
                className="w-full min-h-[60px] py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-90 transition cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <span className="gold-medallion w-9 h-9 rounded-full flex items-center justify-center shrink-0">
                    {state.unlockAllDays ? <Unlock className="w-4 h-4 text-white" /> : <Lock className="w-4 h-4 text-white" />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F2F3F5]">Free-browse all 28 days</p>
                    <p className="text-xs text-[#8E95A5]">
                      {state.unlockAllDays
                        ? 'All 28 days unlocked for training'
                        : 'Sequential daily progression active'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold font-mono text-[#D4AF5A] shrink-0">
                  <span>{state.unlockAllDays ? 'OPEN' : 'LOCKED'}</span>
                  <ChevronRight className="w-4 h-4 text-[#8E95A5]" />
                </div>
              </button>
            </div>

            <div className="pt-4 mt-2 border-t border-white/10">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-[#8E95A5] hover:text-[#F2F3F5] transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset 28-day progress</span>
                </button>
              ) : (
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-xs text-[#B8BCC6]">Clear completed workouts?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetChallenge();
                      setConfirmReset(false);
                    }}
                    className="min-h-[40px] px-4 rounded-full bg-[#DC2626] text-white hover:bg-[#B91C1C] text-xs font-semibold transition cursor-pointer"
                  >
                    Yes, reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="btn-gunmetal min-h-[40px] px-4 rounded-full text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="obsidian-card rounded-3xl p-6">
            <h3 className="font-display text-xl font-semibold text-[#F2F3F5]">Completed Sessions</h3>
            {state.sessionHistory.length === 0 ? (
              <p className="mt-3 text-sm text-[#8E95A5]">
                Complete Day 1 to start recording your workout log. All history stays saved offline on this device.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-white/10">
                {state.sessionHistory
                  .slice()
                  .reverse()
                  .slice(0, 8)
                  .map((entry, idx) => {
                    const dayInfo = CHALLENGE_DAYS.find((d) => d.day === entry.day);
                    return (
                      <li key={idx} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F2F3F5] truncate">
                            Day {entry.day} · {dayInfo?.title ?? 'Calisthenics Session'}
                          </p>
                          <p className="text-xs text-[#8E95A5]">
                            {new Date(entry.completedAt).toLocaleDateString()} · {entry.feeling ?? 'Steady'}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#D4AF5A] shrink-0">
                          {entry.durationMinutes} min
                        </span>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
