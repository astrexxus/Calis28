import { DayPlan, Exercise, ExerciseId, MuscleGroup, WorkoutExerciseSlot } from '../types/calisthenics';

export const EXERCISES: Record<ExerciseId, Exercise> = {
  // 1. CHEST & ARMS
  'push-ups': {
    id: 'push-ups',
    name: 'Classic Push-Ups',
    shortName: 'Push-Ups',
    muscleGroup: 'Chest & Arms',
    primaryMuscles: ['Pectorals', 'Anterior Deltoids', 'Triceps', 'Core'],
    difficulty: 'Beginner',
    tempoLabel: '2s down · 1s up',
    description:
      'Foundational upper-body horizontal press. Builds chest thickness, shoulder stability, and rigid core tension from head to heel.',
    formCues: [
      'Stack wrists directly beneath shoulders; spread fingers wide for floor grip.',
      'Tuck elbows at a 45° angle from your ribs—never flared straight out.',
      'Squeeze glutes and quads so your hips stay level with your shoulders.',
    ],
    breathingCue: 'Inhale as you lower your chest; exhale sharply as you press up.',
    modificationTip: 'Drop knees to the floor or elevate hands on a sturdy step if needed.',
  },
  'wide-push-ups': {
    id: 'wide-push-ups',
    name: 'Wide & Deep Push-Ups',
    shortName: 'Wide Push-Ups',
    muscleGroup: 'Chest & Arms',
    primaryMuscles: ['Outer Pectorals', 'Front Shoulders', 'Serratus Anterior'],
    difficulty: 'Intermediate',
    tempoLabel: '3s slow lower · 1s press',
    description:
      'Wider hand placement shifts mechanical tension onto the outer pectoral fibers and builds shoulder control at the bottom of the rep.',
    formCues: [
      'Set hands roughly 1.5× shoulder width apart with fingers angled slightly outward.',
      'Lower slowly for a full 3 seconds until your chest hovers an inch above the floor.',
      'Drive palms inward into the floor without letting your lower back sag.',
    ],
    breathingCue: 'Steady inhale on the 3-second lower; forceful exhale through the press.',
    modificationTip: 'Narrow hands slightly or perform from knees while keeping the 3-second lower.',
  },
  'diamond-push-ups': {
    id: 'diamond-push-ups',
    name: 'Diamond Tricep Push-Ups',
    shortName: 'Diamond Push-Ups',
    muscleGroup: 'Chest & Arms',
    primaryMuscles: ['Triceps Brachii', 'Inner Pectorals', 'Anterior Deltoids'],
    difficulty: 'Intermediate',
    tempoLabel: '2s down · 1s lockout',
    description:
      'Close-grip bodyweight press with thumbs and index fingers forming a triangle under your chest to isolate triceps and inner chest.',
    formCues: [
      'Bring hands beneath your sternum with thumbs and index fingers nearly touching.',
      'Keep elbows tracking close along your ribcage as you lower your chest.',
      'Press through the heel of your palms to full elbow extension.',
    ],
    breathingCue: 'Inhale slowly on descent; exhale through full triceps lockout.',
    modificationTip: 'Place hands slightly wider (shoulder-width) or drop knees to reduce load.',
  },

  // 2. SHOULDERS & BACK (100% Zero-Equipment Posterior Chain & Delts)
  'pike-push-ups': {
    id: 'pike-push-ups',
    name: 'Pike Push-Ups',
    shortName: 'Pike Push-Ups',
    muscleGroup: 'Shoulders & Back',
    primaryMuscles: ['Anterior Deltoids', 'Medial Deltoids', 'Upper Chest', 'Triceps'],
    difficulty: 'Intermediate',
    tempoLabel: '2s lower · 1s press',
    description:
      'Inverted V bodyweight overhead press that shifts load directly onto your shoulders without dumbbells or machines.',
    formCues: [
      'Start in a downward-dog V shape with hips lifted high and heels pressing back.',
      'Bend elbows back and lower the crown of your head forward ahead of your hands.',
      'Press hard through the floor to push your head back between your arms.',
    ],
    breathingCue: 'Inhale as your head nears the floor; exhale strongly as you press overhead.',
    modificationTip: 'Bend knees slightly to ease hamstring tension while keeping torso steep.',
  },
  'superman-back-extension': {
    id: 'superman-back-extension',
    name: 'Prone Superman Pulls',
    shortName: 'Superman Pulls',
    muscleGroup: 'Shoulders & Back',
    primaryMuscles: ['Latissimus Dorsi', 'Rhomboids', 'Spinal Erectors', 'Glutes'],
    difficulty: 'Beginner',
    tempoLabel: '2s squeeze · 1s lower',
    description:
      'Zero-equipment floor pulling drill that strengthens your mid-back, lats, and lower spine to balance out push-up volume.',
    formCues: [
      'Lie face down with arms extended overhead and toes gently pointed behind you.',
      'Lift your chest slightly off the mat and pull elbows down toward your ribs into a W.',
      'Squeeze shoulder blades firmly together for 2 seconds before reaching forward.',
    ],
    breathingCue: 'Exhale as you pull elbows back and lift chest; inhale as you lengthen.',
    modificationTip: 'Keep feet resting on the floor and lift only your upper chest and arms.',
  },
  'reverse-snow-angels': {
    id: 'reverse-snow-angels',
    name: 'Prone Reverse Snow Angels',
    shortName: 'Reverse Angels',
    muscleGroup: 'Shoulders & Back',
    primaryMuscles: ['Rear Deltoids', 'Lower Traps', 'Upper Back', 'Posture Stabilizers'],
    difficulty: 'Beginner',
    tempoLabel: 'Slow continuous sweep',
    description:
      'Floor posture builder that sweeps straight arms in wide arcs behind your back to sculpt rear delts and open tight shoulders.',
    formCues: [
      'Lie face down with forehead hovering an inch above the floor and palms facing down.',
      'Lift arms slightly off the mat and sweep them in wide arcs from overhead down to hips.',
      'Rotate thumbs upward as arms pass your sides, keeping shoulder blades pinched.',
    ],
    breathingCue: 'Breathe smoothly and evenly throughout each full overhead-to-hip sweep.',
    modificationTip: 'Rest forehead on a folded towel to keep your neck completely relaxed.',
  },

  // 3. LEGS & GLUTES
  'bodyweight-squats': {
    id: 'bodyweight-squats',
    name: 'Bodyweight Squats',
    shortName: 'Squats',
    muscleGroup: 'Legs & Glutes',
    primaryMuscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Core'],
    difficulty: 'Beginner',
    tempoLabel: '2s down · 1s drive',
    description:
      'Lower-body strength cornerstone with hands clasped at chest height to keep your torso upright and engaged.',
    formCues: [
      'Set feet shoulder-width apart with toes turned out 10–15°.',
      'Clasp hands in front of your chest and drive knees smoothly over your toes.',
      'Sit hips back until thighs reach parallel, keeping heels flat on the ground.',
    ],
    breathingCue: 'Inhale on the descent; exhale as you drive through your midfoot to stand.',
    modificationTip: 'Use a controlled half-squat depth if ankle or hip mobility feels tight.',
  },
  'reverse-lunges': {
    id: 'reverse-lunges',
    name: 'Alternating Reverse Lunges',
    shortName: 'Reverse Lunges',
    muscleGroup: 'Legs & Glutes',
    primaryMuscles: ['Glutes', 'Quadriceps', 'Hamstrings', 'Hip Stabilizers'],
    difficulty: 'Beginner',
    tempoLabel: 'Controlled alternating steps',
    description:
      'Single-leg strength movement that targets glutes and quads with knee-friendly backward stepping mechanics.',
    formCues: [
      'Stand tall with hands on hips or clasped at chest; step one foot straight back.',
      'Lower until both front and back knees form crisp 90° angles without slamming the knee.',
      'Drive forcefully through your front heel to return to standing and switch legs.',
    ],
    breathingCue: 'Inhale as you step back and lower; exhale as you drive back up.',
    modificationTip: 'Shorten your step length for higher balance stability.',
  },
  'glute-bridges': {
    id: 'glute-bridges',
    name: 'Floor Glute Bridges',
    shortName: 'Glute Bridges',
    muscleGroup: 'Legs & Glutes',
    primaryMuscles: ['Gluteus Maximus', 'Hamstrings', 'Lower Back'],
    difficulty: 'Beginner',
    tempoLabel: '1s drive · 2s top squeeze',
    description:
      'Posterior-chain floor drive that isolates your glutes and hamstrings while decompressing tight hip flexors.',
    formCues: [
      'Lie on your back with knees bent, feet flat hip-width apart, heels near glutes.',
      'Press through your heels to lift hips until knees, hips, and shoulders align.',
      'Hold the peak glute squeeze for 2 full seconds without overarching your lower back.',
    ],
    breathingCue: 'Exhale as you drive hips upward; inhale as you lower with control.',
    modificationTip: 'Place feet slightly farther forward to emphasize hamstrings, closer for glutes.',
  },
  'calf-raises': {
    id: 'calf-raises',
    name: 'Tempo Standing Calf Raises',
    shortName: 'Calf Raises',
    muscleGroup: 'Legs & Glutes',
    primaryMuscles: ['Gastrocnemius', 'Soleus', 'Ankle Stabilizers'],
    difficulty: 'Beginner',
    tempoLabel: '1s up · 2s hold · 2s down',
    description:
      'Strict bodyweight ankle-extension drill building lower-leg power, balance, and springiness.',
    formCues: [
      'Stand tall with feet hip-width apart and weight centered over the balls of both feet.',
      'Rise as high onto your tiptoes as possible and pause cleanly for 2 seconds at the top.',
      'Lower slowly without letting your heels bounce off the floor.',
    ],
    breathingCue: 'Exhale as you press up onto tiptoes; inhale during the slow 2-second lower.',
    modificationTip: 'Lightly touch a wall with one fingertip for balance if needed.',
  },

  // 4. CORE & STABILITY
  'dead-bug': {
    id: 'dead-bug',
    name: 'Dead Bug',
    shortName: 'Dead Bug',
    muscleGroup: 'Core & Stability',
    primaryMuscles: ['Transverse Abdominis', 'Rectus Abdominis', 'Hip Flexors'],
    difficulty: 'Beginner',
    tempoLabel: 'Slow alternating control',
    description:
      'Anti-extension floor drill that teaches your deep core to brace while your arms and legs move independently.',
    formCues: [
      'Lie flat on your back with knees bent 90° over hips and arms reaching straight up.',
      'Press your lower back firmly into the floor—leave zero gap under your lumbar.',
      'Slowly extend opposite arm and leg just above the floor, then return cleanly.',
    ],
    breathingCue: 'Exhale slowly as you extend arm and leg; inhale as you bring them back.',
    modificationTip: 'Keep one foot lightly resting on the mat or shorten leg extension range.',
  },
  'plank-shoulder-taps': {
    id: 'plank-shoulder-taps',
    name: 'Plank Shoulder Taps',
    shortName: 'Shoulder Taps',
    muscleGroup: 'Core & Stability',
    primaryMuscles: ['Obliques', 'Core', 'Serratus', 'Shoulders'],
    difficulty: 'Intermediate',
    tempoLabel: '1s hold per tap',
    description:
      'Dynamic high-plank stability exercise that forces your obliques and shoulders to resist twisting when lifting one hand.',
    formCues: [
      'Start in a strong high plank with feet set wider than hip-width for a solid base.',
      'Shift weight slightly and tap your opposite shoulder without letting hips sway.',
      'Pause briefly on each tap, place hand quietly back down, and alternate.',
    ],
    breathingCue: 'Breathe evenly behind a braced core—never hold your breath.',
    modificationTip: 'Widen your stance further or perform on knees to keep hips completely square.',
  },
  'forearm-plank': {
    id: 'forearm-plank',
    name: 'Forearm Plank Hold',
    shortName: 'Forearm Plank',
    muscleGroup: 'Core & Stability',
    primaryMuscles: ['Deep Core', 'Obliques', 'Shoulders', 'Glutes'],
    difficulty: 'Beginner',
    tempoLabel: 'Isometric full-body brace',
    description:
      'Full-body isometric tension hold linking shoulders, abdominals, and glutes into one rigid line.',
    formCues: [
      'Stack elbows directly beneath shoulders with forearms parallel on the mat.',
      'Tuck your tailbone slightly and pull your belly button toward your spine.',
      'Drive heels backward and squeeze thighs tightly to eliminate lower-back sag.',
    ],
    breathingCue: 'Take slow nasal inhales and steady pursed-lip exhales while holding tension.',
    modificationTip: 'Drop to knees while keeping torso straight if lower back begins to dip.',
  },

  // 5. CARDIO & CONDITIONING
  'high-knee-march': {
    id: 'high-knee-march',
    name: 'High Knee March',
    shortName: 'High Knees',
    muscleGroup: 'Cardio & Conditioning',
    primaryMuscles: ['Hip Flexors', 'Lower Abs', 'Calves', 'Cardiovascular'],
    difficulty: 'Beginner',
    tempoLabel: 'Crisp rhythmic pace',
    description:
      'Low-impact standing conditioning drill with hands behind your head to open the chest and engage the obliques on every drive.',
    formCues: [
      'Place fingertips lightly behind your head with elbows wide and chest tall.',
      'Drive one knee above hip height while bracing your standing leg glute.',
      'Land softly on the ball of your foot and switch sides with controlled rhythm.',
    ],
    breathingCue: 'Exhale briskly on each knee drive to engage the lower abdominals.',
    modificationTip: 'Slow down to a deliberate marching cadence if balance or stamina dips.',
  },
  'mountain-climbers': {
    id: 'mountain-climbers',
    name: 'Mountain Climbers',
    shortName: 'Mountain Climbers',
    muscleGroup: 'Cardio & Conditioning',
    primaryMuscles: ['Cardiovascular', 'Lower Abs', 'Shoulders', 'Hip Flexors'],
    difficulty: 'Intermediate',
    tempoLabel: 'Fast crisp knee drives',
    description:
      'High-output plank runner that elevates heart rate rapidly while demanding steady shoulder and core stability.',
    formCues: [
      'Lock into a strong high plank with shoulders stacked directly over wrists.',
      'Drive one knee swiftly toward your chest without letting your hips bounce upward.',
      'Alternate legs smoothly like running horizontally against the floor.',
    ],
    breathingCue: 'Keep short, rhythmic breaths in sync with every alternating knee drive.',
    modificationTip: 'Step one foot forward at a time slowly to keep form crisp.',
  },
  'burpees-step-back': {
    id: 'burpees-step-back',
    name: 'Step-Back Athletic Sprawls',
    shortName: 'Athletic Sprawls',
    muscleGroup: 'Cardio & Conditioning',
    primaryMuscles: ['Full Body', 'Legs', 'Core', 'Shoulders'],
    difficulty: 'Intermediate',
    tempoLabel: 'Fluid 4-beat cadence',
    description:
      'Joint-friendly full-body burpee variation combining a deep squat, crisp plank step-back, and overhead reach.',
    formCues: [
      'Squat down and place palms flat on the floor shoulder-width apart.',
      'Step or lightly hop both feet back into a rigid high plank—never let hips sag.',
      'Step feet back outside your hands and stand tall with an overhead reach.',
    ],
    breathingCue: 'Exhale as you stand and reach overhead; inhale as you drop into the squat.',
    modificationTip: 'Step one leg back at a time for zero-impact cardiovascular conditioning.',
  },
};

export const EXERCISE_ORDER: ExerciseId[] = [
  'push-ups',
  'wide-push-ups',
  'diamond-push-ups',
  'pike-push-ups',
  'superman-back-extension',
  'reverse-snow-angels',
  'bodyweight-squats',
  'reverse-lunges',
  'glute-bridges',
  'calf-raises',
  'dead-bug',
  'plank-shoulder-taps',
  'forearm-plank',
  'high-knee-march',
  'mountain-climbers',
  'burpees-step-back',
];

export const WEEK_THEMES: Record<1 | 2 | 3 | 4, { title: string; subtitle: string }> = {
  1: {
    title: 'Week 1 · Foundation & Form',
    subtitle: 'In the first days, your body starts feeling more solid across every movement pattern.',
  },
  2: {
    title: 'Week 2 · Volume & Posture',
    subtitle: 'After a couple of weeks, your shape, posture, and work capacity begin to shift.',
  },
  3: {
    title: 'Week 3 · Density & Control',
    subtitle: 'Shorter rests and stricter tempo lock in lean strength without equipment.',
  },
  4: {
    title: 'Week 4 · Peak Conditioning',
    subtitle: 'By the end of the month, full-body consistency shows in every single rep.',
  },
};

function buildSlots(
  ids: ExerciseId[],
  workSeconds: number,
  restSeconds: number,
  repsLabel: string
): WorkoutExerciseSlot[] {
  return ids.map((exerciseId) => ({
    exerciseId,
    workSeconds,
    restSeconds,
    targetRepsHint: repsLabel,
  }));
}

const DAY_TEMPLATES: Array<{
  title: string;
  focus: string;
  ids: ExerciseId[];
  coachNote: string;
  isRecoveryDay?: boolean;
}> = [
  {
    title: 'Full Body Conditioning',
    focus: 'Total Body Basics',
    ids: ['bodyweight-squats', 'push-ups', 'dead-bug', 'high-knee-march', 'plank-shoulder-taps'],
    coachNote: 'The signature 5-move baseline circuit. Move smoothly with crisp form for 15 minutes.',
  },
  {
    title: 'Upper Push & Posture Back',
    focus: 'Chest, Shoulders & Back',
    ids: ['wide-push-ups', 'superman-back-extension', 'pike-push-ups', 'reverse-snow-angels', 'diamond-push-ups'],
    coachNote: 'Pair pressing strength with prone back pulls so your shoulders stay balanced and tall.',
  },
  {
    title: 'Lower Power & Glutes',
    focus: 'Legs, Glutes & Calves',
    ids: ['bodyweight-squats', 'reverse-lunges', 'glute-bridges', 'calf-raises', 'high-knee-march'],
    coachNote: 'Drive through your midfoot on squats and lunges; squeeze glutes hard at the top of bridges.',
  },
  {
    title: 'Core Engine & Cardio',
    focus: 'Core & Conditioning',
    ids: ['mountain-climbers', 'dead-bug', 'plank-shoulder-taps', 'forearm-plank', 'burpees-step-back'],
    coachNote: 'Keep your ribs tucked and hips quiet during climbers and shoulder taps.',
  },
  {
    title: 'Upper Strength & Stability',
    focus: 'Chest, Arms, Back & Core',
    ids: ['push-ups', 'pike-push-ups', 'superman-back-extension', 'diamond-push-ups', 'plank-shoulder-taps'],
    coachNote: 'Control the lowering phase on every press and squeeze shoulder blades on every Superman pull.',
  },
  {
    title: 'Athletic Full-Body Circuit',
    focus: 'All 5 Muscle Groups',
    ids: ['burpees-step-back', 'reverse-lunges', 'wide-push-ups', 'glute-bridges', 'mountain-climbers', 'forearm-plank'],
    coachNote: 'Hit legs, chest, glutes, core, and lungs in one cohesive zero-equipment circuit.',
  },
  {
    title: 'Posture, Mobility & Core Flow',
    focus: 'Active Recovery & Balance',
    ids: ['reverse-snow-angels', 'glute-bridges', 'dead-bug', 'bodyweight-squats', 'calf-raises'],
    coachNote: 'Unhurried, deliberate tempo to restore shoulder mobility and reinforce clean joint alignment.',
    isRecoveryDay: true,
  },
];

export const CHALLENGE_DAYS: DayPlan[] = Array.from({ length: 28 }, (_, idx) => {
  const day = idx + 1;
  const week = (Math.floor(idx / 7) + 1) as 1 | 2 | 3 | 4;
  const template = DAY_TEMPLATES[idx % DAY_TEMPLATES.length];

  const workByWeek: Record<1 | 2 | 3 | 4, number> = {
    1: 30,
    2: template.isRecoveryDay ? 30 : 35,
    3: template.isRecoveryDay ? 35 : 40,
    4: template.isRecoveryDay ? 35 : 45,
  };
  const restByWeek: Record<1 | 2 | 3 | 4, number> = {
    1: 15,
    2: 15,
    3: 12,
    4: 10,
  };
  const roundsByWeek: Record<1 | 2 | 3 | 4, number> = {
    1: template.isRecoveryDay ? 2 : 3,
    2: template.isRecoveryDay ? 2 : 3,
    3: template.isRecoveryDay ? 3 : 3,
    4: template.isRecoveryDay ? 3 : 4,
  };

  const workSeconds = workByWeek[week];
  const restSeconds = restByWeek[week];
  const rounds = roundsByWeek[week];
  const roundRestSeconds = week <= 2 ? 35 : 30;

  const repsMap: Record<1 | 2 | 3 | 4, string> = {
    1: '8–12 controlled reps',
    2: '10–14 steady reps',
    3: '12–16 crisp reps',
    4: 'Max quality reps',
  };

  const slots = buildSlots(template.ids, workSeconds, restSeconds, repsMap[week]);
  const totalSeconds =
    rounds * slots.reduce((sum, s) => sum + s.workSeconds + s.restSeconds, 0) +
    (rounds - 1) * roundRestSeconds;

  const estimatedMinutes = Math.max(11, Math.round(totalSeconds / 60));

  const muscleGroupsCovered: MuscleGroup[] = Array.from(
    new Set(template.ids.map((id) => EXERCISES[id].muscleGroup))
  );

  return {
    day,
    week,
    title: day === 1 ? 'Full Body Conditioning' : template.title,
    focus: template.focus,
    muscleGroupsCovered,
    estimatedMinutes,
    rounds,
    roundRestSeconds,
    slots,
    coachNote: template.coachNote,
    isRecoveryDay: template.isRecoveryDay,
  };
});
