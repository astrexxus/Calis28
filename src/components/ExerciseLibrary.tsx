import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { EXERCISE_ORDER, EXERCISES } from '../data/calisthenicsPlan';
import { ExerciseId, MuscleGroup } from '../types/calisthenics';
import { ExerciseIllustration } from './ExerciseIllustration';

const FILTERS: Array<'All' | MuscleGroup> = [
  'All',
  'Chest & Arms',
  'Shoulders & Back',
  'Legs & Glutes',
  'Core & Stability',
  'Cardio & Conditioning',
];

export const ExerciseLibrary: React.FC = () => {
  const [filter, setFilter] = useState<'All' | MuscleGroup>('All');
  const [query, setQuery] = useState('');
  const [pausedMap, setPausedMap] = useState<Partial<Record<ExerciseId, boolean>>>({});

  const visibleExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISE_ORDER.map((id) => EXERCISES[id]).filter((ex) => {
      const matchesGroup = filter === 'All' || ex.muscleGroup === filter;
      const matchesQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => m.toLowerCase().includes(q)) ||
        ex.muscleGroup.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [filter, query]);

  const togglePause = (id: ExerciseId) => {
    setPausedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section aria-labelledby="library-heading" className="space-y-6">
      <div className="obsidian-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF5A]">
              16 zero-equipment movements · 5 muscle groups
            </p>
            <h2
              id="library-heading"
              className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F2F3F5] tracking-tight"
            >
              Bodyweight Exercise Library
            </h2>
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-4 h-4 text-[#8E95A5] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exercise or muscle..."
              aria-label="Search exercises"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-full border border-white/12 bg-[#0B0D13] text-sm text-[#F2F3F5] placeholder:text-[#6E7687] focus:outline-none focus:border-[#D4AF5A] transition"
            />
          </div>
        </div>

        {/* Muscle Group Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Filter exercises by muscle group"
          className="flex items-center gap-1.5 p-1.5 bg-[#0B0D13] border border-white/10 rounded-full overflow-x-auto"
        >
          {FILTERS.map((item) => {
            const count =
              item === 'All'
                ? EXERCISE_ORDER.length
                : EXERCISE_ORDER.filter((id) => EXERCISES[id].muscleGroup === item).length;

            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={filter === item}
                onClick={() => setFilter(item)}
                className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-full transition whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === item
                    ? 'btn-aluminum'
                    : 'text-[#9BA1AE] hover:text-white'
                }`}
              >
                {item} <span className="font-mono opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleExercises.length === 0 ? (
        <div className="obsidian-card rounded-3xl p-10 text-center">
          <p className="font-display text-xl font-semibold text-[#F2F3F5]">No matching movements found</p>
          <p className="mt-1 text-sm text-[#8E95A5]">
            Try clearing your search or switching back to all muscle groups.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('All');
              setQuery('');
            }}
            className="btn-aluminum mt-5 min-h-[44px] px-6 rounded-full text-sm font-semibold cursor-pointer"
          >
            Show All 16 Exercises
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleExercises.map((ex) => {
            const isDemoPaused = !!pausedMap[ex.id];
            return (
              <article
                key={ex.id}
                className="obsidian-card rounded-3xl overflow-hidden flex flex-col hover:border-white/20 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => togglePause(ex.id)}
                  className="relative aspect-[16/11] w-full bg-[#0B0D13] border-b border-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF5A]"
                  aria-label={`${isDemoPaused ? 'Resume' : 'Pause'} animation for ${ex.name}`}
                >
                  <ExerciseIllustration
                    exerciseId={ex.id}
                    animated={!isDemoPaused}
                    paused={isDemoPaused}
                  />
                  <span className="absolute bottom-2.5 right-3 text-[11px] font-medium text-[#D8DCE3] bg-[#0B0D13]/85 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/15">
                    {isDemoPaused ? 'Paused · Tap to play' : 'Tap to pause'}
                  </span>
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-[#8E95A5]">
                    <span className="font-semibold text-[#D4AF5A]">{ex.muscleGroup}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ex.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{ex.tempoLabel}</span>
                  </div>

                  <h3 className="mt-1.5 font-display text-xl font-semibold text-[#F2F3F5] tracking-tight">
                    {ex.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#B8BCC6] leading-relaxed">
                    {ex.description}
                  </p>

                  <div className="mt-4 pt-4 border-t border-white/8 space-y-2 text-xs text-[#B8BCC6]">
                    <p className="font-semibold text-[#F2F3F5]">Form cues</p>
                    {ex.formCues.map((cue, idx) => (
                      <p key={idx} className="flex items-start gap-2">
                        <span className="font-mono font-bold text-[#D4AF5A] shrink-0">0{idx + 1}</span>
                        <span>{cue}</span>
                      </p>
                    ))}
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/8 space-y-1.5 text-xs text-[#8E95A5]">
                    <p>
                      <span className="font-semibold text-[#F2F3F5]">Easier option: </span>
                      {ex.modificationTip}
                    </p>
                    <p>
                      <span className="font-semibold text-[#F2F3F5]">Targets: </span>
                      {ex.primaryMuscles.join(' · ')}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
