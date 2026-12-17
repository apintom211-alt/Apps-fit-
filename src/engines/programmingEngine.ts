import { EXERCISE_LIBRARY } from '../data/exerciseLibrary';
import {
  CardioEquipment,
  CardioPrescription,
  CardioType,
  ExerciseDefinition,
  MobilityBlock,
  PeriodizationCycle,
  PlannedExercise,
  TrainingModality,
  TrainingPlan,
  UserProfile,
  WorkoutDayPlan,
  WorkoutSessionLog,
  NutritionRecoveryEntry,
} from '../types/athletic';

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function getBlockedJointTags(profile: UserProfile): Set<string> {
  const combined = [
    ...profile.injuries,
    ...profile.movementPain,
    ...profile.jointLimitations,
    ...profile.medicalConditions,
  ]
    .map(normalizeText)
    .join(' ');

  const blocked = new Set<string>();
  if (/(lumbar|espalda baja|hernia|ciatica|disco)/.test(combined)) blocked.add('lumbar');
  if (/(rodilla|menisco|ligamento|rotula|condromalacia)/.test(combined)) blocked.add('rodilla');
  if (/(hombro|manguito|supraespinoso|clavicula|bursitis)/.test(combined)) blocked.add('hombro');
  if (/(muneca|tunel carpiano|mano)/.test(combined)) blocked.add('muneca');
  if (/(codo|epicondilitis|tendinitis)/.test(combined)) blocked.add('codo');
  if (/(cadera|pinzamiento|pubalgia)/.test(combined)) blocked.add('cadera');
  if (/(tobillo|esguince|aquiles)/.test(combined)) blocked.add('tobillo');
  return blocked;
}

function isExerciseAllowed(ex: ExerciseDefinition, profile: UserProfile, blockedTags: Set<string>): boolean {
  const exNameNorm = normalizeText(ex.name);
  const blockedNames = [...profile.contraindicatedExercises, ...profile.dislikedExercises].map(normalizeText);

  if (blockedNames.some((b) => b && (exNameNorm.includes(b) || b.includes(exNameNorm)))) {
    return false;
  }

  if (ex.jointStressTags.some((tag) => blockedTags.has(tag))) {
    return false;
  }

  if (profile.equipment.length > 0 && !profile.equipment.includes(ex.equipment)) {
    // Allow bodyweight regardless if user didn't explicitly exclude it
    if (ex.equipment !== 'peso_corporal') {
      return false;
    }
  }

  return true;
}

function inferStartingWeight(ex: ExerciseDefinition, profile: UserProfile, workoutLogs: WorkoutSessionLog[]): number {
  for (let i = workoutLogs.length - 1; i >= 0; i--) {
    const found = workoutLogs[i].exercises.find(
      (item) => item.exerciseId === ex.id || normalizeText(item.exerciseName) === normalizeText(ex.name)
    );
    if (found && found.sets.length > 0) {
      const completedSets = found.sets.filter((s) => s.completed && s.weightKg > 0);
      const source = completedSets.length > 0 ? completedSets : found.sets;
      const maxWeight = Math.max(...source.map((s) => s.weightKg));
      if (maxWeight > 0) return maxWeight;
    }
  }

  const bw = profile.currentWeightKg || 70;
  const expFactor =
    profile.experienceLevel === 'principiante'
      ? 0.65
      : profile.experienceLevel === 'intermedio'
      ? 1.0
      : profile.experienceLevel === 'avanzado'
      ? 1.25
      : 1.45;
  const sexFactor = profile.sex === 'femenino' ? 0.72 : 1.0;

  const baseById: Record<string, number> = {
    back_squat: bw * 0.9,
    bench_press: bw * 0.7,
    romanian_deadlift: bw * 0.85,
    overhead_press: bw * 0.42,
    weighted_pullup: 0,
    hip_thrust_barbell: bw * 0.9,
    leg_press_45: bw * 1.35,
    bulgarian_split_squat: bw * 0.25,
    seated_leg_curl: bw * 0.48,
    leg_extension: bw * 0.5,
    incline_db_press: bw * 0.26,
    cable_fly: bw * 0.16,
    lat_pulldown: bw * 0.62,
    chest_supported_row: bw * 0.58,
    cable_row: bw * 0.6,
    lateral_raise_cable: bw * 0.09,
    face_pull: bw * 0.22,
    incline_db_curl: bw * 0.14,
    overhead_cable_tricep: bw * 0.24,
    standing_calf_raise: bw * 0.7,
    kb_goblet_carry_squat: bw * 0.28,
    farmers_walk: bw * 0.3,
    pallof_press: bw * 0.16,
    kb_swing: bw * 0.24,
    dead_bug_band: 0,
    db_push_press_unilateral: bw * 0.18,
  };

  const raw = (baseById[ex.id] ?? bw * 0.3) * expFactor * sexFactor;
  if (raw === 0) return 0;
  return Math.max(4, Math.round(raw / 2.5) * 2.5);
}

function buildCardioPrescription(
  profile: UserProfile,
  dayNumber: number,
  preferredType?: CardioType
): CardioPrescription {
  const maxHr = Math.round(208 - 0.7 * profile.age);
  const restingHr = profile.restingHrBpm || 62;
  const hrReserve = maxHr - restingHr;

  const isFatLossOrRecomp =
    profile.goals.includes('perdida_grasa') ||
    profile.goals.includes('recomposicion') ||
    profile.goals.includes('cardiovascular');

  const type: CardioType =
    preferredType ??
    (profile.goals.includes('cardiovascular') && dayNumber % 2 === 0
      ? 'HIIT'
      : isFatLossOrRecomp
      ? 'LISS'
      : 'MISS');

  let equipment: CardioEquipment = 'Caminata inclinada';
  if (type === 'HIIT') equipment = 'Bicicleta estática';
  else if (profile.injuries.some((i) => normalizeText(i).includes('rodilla'))) equipment = 'Elíptica';

  if (type === 'LISS') {
    const hrMin = Math.round(restingHr + hrReserve * 0.55);
    const hrMax = Math.round(restingHr + hrReserve * 0.68);
    return {
      id: `cardio_${dayNumber}`,
      type: 'LISS',
      equipment,
      durationMin: profile.sessionDurationMin >= 75 ? 30 : 20,
      intensityDescription: 'Zona 2 aeróbica constante (conversacional, 55–68% FC reserva)',
      targetHrMin: hrMin,
      targetHrMax: hrMax,
      rationale: 'Eleva el gasto energético semanal y la biogénesis mitocondrial sin interferir con la recuperación neuromuscular de fuerza.',
    };
  }

  if (type === 'MISS') {
    const hrMin = Math.round(restingHr + hrReserve * 0.68);
    const hrMax = Math.round(restingHr + hrReserve * 0.78);
    return {
      id: `cardio_${dayNumber}`,
      type: 'MISS',
      equipment,
      durationMin: 25,
      intensityDescription: 'Zona 3 moderada sostenida (68–78% FC reserva)',
      targetHrMin: hrMin,
      targetHrMax: hrMax,
      rationale: 'Mejora el umbral aeróbico y la capacidad de trabajo entre series pesadas.',
    };
  }

  const hrMin = Math.round(restingHr + hrReserve * 0.82);
  const hrMax = Math.round(restingHr + hrReserve * 0.92);
  return {
    id: `cardio_${dayNumber}`,
    type: 'HIIT',
    equipment,
    durationMin: 16,
    intensityDescription: '8 intervalos: 30s esfuerzo alto (82–92% FCR) × 90s recuperación activa',
    targetHrMin: hrMin,
    targetHrMax: hrMax,
    rationale: 'Estimula VO2max en poco tiempo minimizando el impacto articular mediante bicicleta o remo.',
  };
}

function buildMobilityBlock(dayNumber: number, focus: TrainingModality): MobilityBlock {
  if (focus === 'mobility') {
    return {
      id: `mob_${dayNumber}`,
      title: 'Sesión Completa de Movilidad, Descompresión y Recuperación Activa',
      durationMin: 35,
      drills: [
        {
          name: '90/90 Hip Switches controlados',
          prescription: '3 × 8 repeticiones lentas por lado',
          targetArea: 'Rotación interna/externa de cadera',
          rationale: 'Restaura rango de movimiento en cadera tras sesiones pesadas de sentadilla y bisagra.',
        },
        {
          name: 'Rotación torácica en cuadrupedia (Open Book)',
          prescription: '3 × 10 repeticiones por lado con pausa 2s',
          targetArea: 'Columna torácica y cintura escapular',
          rationale: 'Previene compensaciones lumbares en presses verticales y mejora postura.',
        },
        {
          name: 'Dorsiflexión de tobillo en carga (Knee-to-wall)',
          prescription: '3 × 12 repeticiones por tobillo',
          targetArea: 'Complejo tobillo-sóleo',
          rationale: 'Mejora profundidad de sentadilla sin valgo ni colapso plantar.',
        },
        {
          name: 'Respiración diafragmática parasimpática 4-7-8',
          prescription: '5 minutos en decúbito supino piernas elevadas',
          targetArea: 'Sistema nervioso autónomo',
          rationale: 'Reduce tono simpático post-entrenamiento y acelera recuperación sistémica.',
        },
      ],
    };
  }

  return {
    id: `mob_${dayNumber}`,
    title: 'Activación y Movilidad Específica Pre-Sesión',
    durationMin: 8,
    drills: [
      {
        name: 'Cat-Cow + Brace abdominal progresivo',
        prescription: '2 × 8 ciclos respiratorios',
        targetArea: 'Columna y control pélvico',
        rationale: 'Prepara la estabilidad lumbar antes de cargas axiales.',
      },
      {
        name: 'Dislocaciones escapulares con banda o pica',
        prescription: '2 × 12 repeticiones fluidas',
        targetArea: 'Hombros y escápulas',
        rationale: 'Optimiza el ritmo escapulohumeral previo al trabajo de tren superior.',
      },
    ],
  };
}

function selectExercisesForSlot(
  muscles: string[],
  preferredModalities: Array<Exclude<TrainingModality, 'cardio' | 'mobility'>>,
  profile: UserProfile,
  blockedTags: Set<string>,
  workoutLogs: WorkoutSessionLog[],
  maxExercises: number,
  volumeMultiplier: number,
  alreadyUsedIds: Set<string>
): PlannedExercise[] {
  const favorites = profile.favoriteExercises.map(normalizeText);
  const priorityNorm = profile.priorityMuscles.map(normalizeText);

  const candidates = EXERCISE_LIBRARY.filter((ex) => {
    if (!isExerciseAllowed(ex, profile, blockedTags)) return false;
    const muscleMatch = muscles.some((m) => normalizeText(ex.primaryMuscle).includes(normalizeText(m)));
    return muscleMatch;
  });

  // Score candidates: modality match + favorites + priority muscles + avoiding duplicates on same day
  const scored = candidates
    .map((ex) => {
      let score = 0;
      if (preferredModalities.includes(ex.modality)) score += 4;
      if (favorites.some((f) => f && normalizeText(ex.name).includes(f))) score += 5;
      if (priorityNorm.some((p) => p && normalizeText(ex.primaryMuscle).includes(p))) score += 3;
      if (!alreadyUsedIds.has(ex.id)) score += 2;
      return { ex, score };
    })
    .sort((a, b) => b.score - a.score);

  // Balanced selection across requested muscles (round-robin first) to prevent one muscle crowding out others
  const orderedScored: typeof scored = [];
  const usedIndices = new Set<number>();
  let round = 0;
  while (orderedScored.length < scored.length && round < 10) {
    let addedInRound = false;
    for (const targetMuscle of muscles) {
      const idx = scored.findIndex(
        (item, i) =>
          !usedIndices.has(i) &&
          normalizeText(item.ex.primaryMuscle).includes(normalizeText(targetMuscle))
      );
      if (idx !== -1) {
        usedIndices.add(idx);
        orderedScored.push(scored[idx]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  scored.forEach((item, i) => {
    if (!usedIndices.has(i)) orderedScored.push(item);
  });

  const chosen: PlannedExercise[] = [];
  for (const { ex } of orderedScored) {
    if (chosen.length >= maxExercises) break;
    if (chosen.some((c) => c.exerciseId === ex.id)) continue;

    alreadyUsedIds.add(ex.id);
    const isPriority = priorityNorm.some((p) => p && normalizeText(ex.primaryMuscle).includes(p));
    const baseSets = ex.defaultSets + (isPriority ? 1 : 0);
    const adjustedSets = Math.max(2, Math.min(5, Math.round(baseSets * volumeMultiplier)));

    // Adjust rep range & RIR if primary goal is pure strength, muscular endurance, or female rep-density tolerance
    let repMin = ex.repRangeMin;
    let repMax = ex.repRangeMax;
    let restSeconds = ex.restSeconds;
    let targetRir = ex.targetRir;
    let targetRpe = ex.targetRpe;

    if (profile.primaryGoal === 'fuerza' && ex.modality === 'strength') {
      repMin = Math.max(3, ex.repRangeMin - 1);
      repMax = Math.max(5, ex.repRangeMax - 1);
      restSeconds = Math.max(180, ex.restSeconds);
      targetRir = 2;
      targetRpe = 8;
    } else if (profile.primaryGoal === 'resistencia_muscular') {
      repMin = Math.min(15, ex.repRangeMin + 3);
      repMax = Math.min(20, ex.repRangeMax + 4);
      restSeconds = Math.min(75, ex.restSeconds);
    } else if (profile.sex === 'femenino' && ex.modality === 'hypertrophy') {
      // Women show higher fatigue resistance on moderate-high rep hypertrophy sets
      repMin = Math.min(14, ex.repRangeMin + 1);
      repMax = Math.min(18, ex.repRangeMax + 2);
      restSeconds = Math.max(60, ex.restSeconds - 15);
    }

    chosen.push({
      id: `${ex.id}_${chosen.length + 1}`,
      exerciseId: ex.id,
      name: ex.name,
      primaryMuscle: ex.primaryMuscle,
      secondaryMuscles: ex.secondaryMuscles,
      modality: ex.modality,
      sets: adjustedSets,
      repRangeMin: repMin,
      repRangeMax: repMax,
      recommendedWeightKg: inferStartingWeight(ex, profile, workoutLogs),
      restSeconds,
      tempo: ex.tempo,
      targetRir,
      targetRpe,
      technique: ex.technique,
      commonErrors: ex.commonErrors,
      alternatives: ex.alternatives,
      rationale: ex.physiologicalRationale,
    });
  }

  return chosen;
}

export function buildInitialPeriodization(
  profile: UserProfile,
  recoveryHistory: NutritionRecoveryEntry[]
): PeriodizationCycle {
  const recentRecovery = recoveryHistory.slice(-5);
  const avgFatigue =
    recentRecovery.length > 0
      ? recentRecovery.reduce((acc, r) => acc + r.muscleFatigue, 0) / recentRecovery.length
      : 2.5;
  const avgSleep =
    recentRecovery.length > 0
      ? recentRecovery.reduce((acc, r) => acc + r.sleepHours, 0) / recentRecovery.length
      : profile.sleepHoursAvg;

  const baseSetsPerMuscle =
    profile.experienceLevel === 'principiante'
      ? 10
      : profile.experienceLevel === 'intermedio'
      ? 14
      : 16;

  const needsEarlyDeload = avgFatigue >= 4.0 || avgSleep < 6.0;

  const microcycles = [
    {
      weekNumber: 1,
      phase: 'Acumulación' as const,
      objective: 'Establecer base técnica y volumen efectivo con RIR 2',
      targetWeeklySetsPerMuscle: baseSetsPerMuscle,
      targetRpeRange: '7.5 – 8.0',
      expectedProgression: '+1 repetición en series objetivo o consolidar técnica',
      isDeload: false,
    },
    {
      weekNumber: 2,
      phase: 'Acumulación' as const,
      objective: 'Incrementar densidad y proximidad al fallo (RIR 1-2)',
      targetWeeklySetsPerMuscle: baseSetsPerMuscle + 2,
      targetRpeRange: '8.0 – 8.5',
      expectedProgression: 'Alcanzar límite superior del rango de repeticiones',
      isDeload: false,
    },
    {
      weekNumber: 3,
      phase: needsEarlyDeload ? ('Descarga' as const) : ('Intensificación' as const),
      objective: needsEarlyDeload
        ? 'Descarga anticipada por fatiga acumulada o sueño insuficiente'
        : 'Sobrecarga mecánica progresiva (+2.5–5% carga en básicos)',
      targetWeeklySetsPerMuscle: needsEarlyDeload ? Math.round(baseSetsPerMuscle * 0.55) : baseSetsPerMuscle + 2,
      targetRpeRange: needsEarlyDeload ? '6.0 – 6.5' : '8.5 – 9.0',
      expectedProgression: needsEarlyDeload ? 'Disipar fatiga manteniendo tensión mecánica' : 'Récord técnico de carga o volumen',
      isDeload: needsEarlyDeload,
    },
    {
      weekNumber: 4,
      phase: needsEarlyDeload ? ('Realización' as const) : ('Descarga' as const),
      objective: needsEarlyDeload
        ? 'Retorno a cargas objetivo tras descarga efectiva'
        : 'Descarga planificada de fatiga del SNC y tejido conectivo',
      targetWeeklySetsPerMuscle: needsEarlyDeload ? baseSetsPerMuscle : Math.round(baseSetsPerMuscle * 0.55),
      targetRpeRange: needsEarlyDeload ? '8.0 – 8.5' : '6.0 – 6.5',
      expectedProgression: needsEarlyDeload ? 'Supercompensación de fuerza' : 'Reducción 40% volumen manteniendo intensidad',
      isDeload: !needsEarlyDeload,
    },
  ];

  const goalNames: Record<string, string> = {
    recomposicion: 'Recomposición Corporal y Fuerza Estructural',
    ganancia_muscular: 'Hipertrofia Miofibrilar y Sobrecarga Progresiva',
    perdida_grasa: 'Preservación Muscular y Gasto Metabólico Sostenible',
    fuerza: 'Desarrollo de Fuerza Máxima y Eficiencia Neural',
    hipertrofia_localizada: 'Especialización Muscular y Simetría',
    resistencia_muscular: 'Capacidad de Trabajo y Tolerancia Láctica',
    acondicionamiento: 'Acondicionamiento Híbrido Fuerza-Metabólico',
    cardiovascular: 'Capacidad Aeróbica VO2max y Fuerza Base',
    mantenimiento: 'Mantenimiento de Rendimiento y Longevidad',
  };

  return {
    macrocycleName: `Macrociclo 12 Semanas · ${goalNames[profile.primaryGoal] || 'Rendimiento Integral'}`,
    macrocycleDurationWeeks: 12,
    mesocycleName: 'Mesociclo 1 · Construcción y Sobrecarga Controlada',
    mesocycleDurationWeeks: 4,
    currentWeek: 2,
    microcycles,
  };
}

export function generateTrainingPlan(
  profile: UserProfile,
  workoutLogs: WorkoutSessionLog[] = [],
  recoveryHistory: NutritionRecoveryEntry[] = []
): TrainingPlan {
  const daysCount = Math.max(2, Math.min(7, Math.round(profile.weeklyDays || 4)));
  const blockedTags = getBlockedJointTags(profile);

  // Determine recovery & duration scaling
  const latestRec = recoveryHistory[recoveryHistory.length - 1];
  const recoveryPenalty =
    (profile.sleepHoursAvg < 6.2 || (latestRec && latestRec.sleepHours < 6.0) ? 0.85 : 1) *
    (latestRec && latestRec.muscleFatigue >= 4 ? 0.85 : 1);
  const timeCapacityFactor = profile.sessionDurationMin < 50 ? 0.78 : profile.sessionDurationMin >= 75 ? 1.1 : 1.0;
  const volumeMultiplier = recoveryPenalty * timeCapacityFactor;
  const maxExercisesPerSession = profile.sessionDurationMin < 50 ? 4 : profile.sessionDurationMin >= 75 ? 6 : 5;

  const includeCardio =
    profile.goals.includes('perdida_grasa') ||
    profile.goals.includes('recomposicion') ||
    profile.goals.includes('cardiovascular') ||
    profile.goals.includes('acondicionamiento');

  const includeFunctional =
    profile.goals.includes('acondicionamiento') ||
    profile.goals.includes('recomposicion') ||
    profile.goals.includes('resistencia_muscular');

  interface DayBlueprint {
    title: string;
    focus: TrainingModality;
    muscles: string[];
    modalities: Array<Exclude<TrainingModality, 'cardio' | 'mobility'>>;
    addCardio?: CardioType;
  }

  let splitName = '';
  let blueprints: DayBlueprint[] = [];

  if (daysCount === 2) {
    splitName = 'Full Body Eficiente (2 días)';
    blueprints = [
      {
        title: 'Día 1 · Full Body Fuerza & Empuje',
        focus: 'strength',
        muscles: ['Cuádriceps', 'Pecho', 'Espalda', 'Hombros', 'Core'],
        modalities: ['strength', 'hypertrophy'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
      {
        title: 'Día 2 · Full Body Cadena Posterior & Funcional',
        focus: includeFunctional ? 'functional' : 'hypertrophy',
        muscles: ['Glúteos', 'Isquiosurales', 'Espalda', 'Hombros', 'Core'],
        modalities: ['hypertrophy', 'functional', 'strength'],
        addCardio: includeCardio ? 'MISS' : undefined,
      },
    ];
  } else if (daysCount === 3) {
    splitName = 'Frecuencia Mixta Full Body / Torso / Pierna (3 días)';
    blueprints = [
      {
        title: 'Día 1 · Pierna & Glúteo Fuerza-Hipertrofia',
        focus: 'strength',
        muscles: ['Cuádriceps', 'Glúteos', 'Isquiosurales', 'Pantorrillas'],
        modalities: ['strength', 'hypertrophy'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
      {
        title: 'Día 2 · Torso Completo & Estabilidad',
        focus: 'hypertrophy',
        muscles: ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps'],
        modalities: ['strength', 'hypertrophy'],
        addCardio: includeCardio ? 'HIIT' : undefined,
      },
      {
        title: 'Día 3 · Full Body Funcional & Zonas Prioritarias',
        focus: includeFunctional ? 'functional' : 'hypertrophy',
        muscles: [...profile.priorityMuscles, 'Glúteos', 'Espalda', 'Core', 'Cuádriceps'],
        modalities: ['hypertrophy', 'functional'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
    ];
  } else if (daysCount === 4) {
    splitName = 'Torso / Pierna Periodizado (4 días)';
    blueprints = [
      {
        title: 'Día 1 · Torso Fuerza & Tracción',
        focus: 'strength',
        muscles: ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps'],
        modalities: ['strength', 'hypertrophy'],
      },
      {
        title: 'Día 2 · Pierna & Glúteo Enfoque Fuerza-Tensión',
        focus: 'strength',
        muscles: ['Cuádriceps', 'Glúteos', 'Isquiosurales', 'Pantorrillas'],
        modalities: ['strength', 'hypertrophy'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
      {
        title: 'Día 3 · Torso Hipertrofia & Acondicionamiento',
        focus: 'hypertrophy',
        muscles: ['Espalda', 'Hombros', 'Pecho', 'Bíceps', 'Tríceps'],
        modalities: ['hypertrophy', 'functional'],
        addCardio: includeCardio ? 'MISS' : undefined,
      },
      {
        title: 'Día 4 · Pierna, Glúteo & Core Funcional',
        focus: includeFunctional ? 'functional' : 'hypertrophy',
        muscles: ['Glúteos', 'Isquiosurales', 'Cuádriceps', 'Core'],
        modalities: ['hypertrophy', 'functional'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
    ];
  } else if (daysCount === 5) {
    splitName = 'Torso / Pierna + Push / Pull / Glúteo-Funcional (5 días)';
    blueprints = [
      {
        title: 'Día 1 · Pierna Dominante Rodilla & Glúteo',
        focus: 'strength',
        muscles: ['Cuádriceps', 'Glúteos', 'Isquiosurales', 'Pantorrillas'],
        modalities: ['strength', 'hypertrophy'],
      },
      {
        title: 'Día 2 · Empuje (Pecho, Hombro, Tríceps)',
        focus: 'hypertrophy',
        muscles: ['Pecho', 'Hombros', 'Tríceps'],
        modalities: ['strength', 'hypertrophy'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
      {
        title: 'Día 3 · Tirón (Espalda, Deltoides Posterior, Bíceps)',
        focus: 'hypertrophy',
        muscles: ['Espalda', 'Hombros', 'Bíceps'],
        modalities: ['hypertrophy', 'strength'],
      },
      {
        title: 'Día 4 · Cadena Posterior & Glúteo Especialización',
        focus: 'hypertrophy',
        muscles: ['Glúteos', 'Isquiosurales', 'Cuádriceps', 'Pantorrillas'],
        modalities: ['hypertrophy', 'strength'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
      {
        title: 'Día 5 · Funcional, Core, Cardio & Movilidad',
        focus: 'functional',
        muscles: ['Core', 'Hombros', 'Glúteos', 'Espalda'],
        modalities: ['functional', 'hypertrophy'],
        addCardio: profile.goals.includes('cardiovascular') ? 'HIIT' : 'MISS',
      },
    ];
  } else if (daysCount === 6) {
    splitName = 'Push / Pull / Legs Frecuencia 2 (6 días)';
    blueprints = [
      {
        title: 'Día 1 · Push Fuerza (Pecho, Hombros, Tríceps)',
        focus: 'strength',
        muscles: ['Pecho', 'Hombros', 'Tríceps'],
        modalities: ['strength', 'hypertrophy'],
      },
      {
        title: 'Día 2 · Pull Fuerza (Espalda, Posterior, Bíceps)',
        focus: 'strength',
        muscles: ['Espalda', 'Hombros', 'Bíceps'],
        modalities: ['strength', 'hypertrophy'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
      {
        title: 'Día 3 · Legs Fuerza-Hipertrofia (Cuádriceps, Glúteo)',
        focus: 'strength',
        muscles: ['Cuádriceps', 'Glúteos', 'Isquiosurales', 'Pantorrillas'],
        modalities: ['strength', 'hypertrophy'],
      },
      {
        title: 'Día 4 · Push Hipertrofia & Estabilidad',
        focus: 'hypertrophy',
        muscles: ['Pecho', 'Hombros', 'Tríceps'],
        modalities: ['hypertrophy', 'functional'],
        addCardio: includeCardio ? 'MISS' : undefined,
      },
      {
        title: 'Día 5 · Pull Hipertrofia & Core',
        focus: 'hypertrophy',
        muscles: ['Espalda', 'Hombros', 'Bíceps', 'Core'],
        modalities: ['hypertrophy', 'functional'],
      },
      {
        title: 'Día 6 · Legs Glúteo/Isquios & Acondicionamiento',
        focus: 'hypertrophy',
        muscles: ['Glúteos', 'Isquiosurales', 'Cuádriceps', 'Pantorrillas'],
        modalities: ['hypertrophy', 'functional'],
        addCardio: includeCardio ? 'LISS' : undefined,
      },
    ];
  } else {
    splitName = 'Modelo Híbrido 5+1+1 (5 Carga + 1 Cardio + 1 Movilidad)';
    blueprints = [
      {
        title: 'Día 1 · Pierna Fuerza & Glúteo',
        focus: 'strength',
        muscles: ['Cuádriceps', 'Glúteos', 'Isquiosurales'],
        modalities: ['strength', 'hypertrophy'],
      },
      {
        title: 'Día 2 · Empuje Hipertrofia',
        focus: 'hypertrophy',
        muscles: ['Pecho', 'Hombros', 'Tríceps'],
        modalities: ['strength', 'hypertrophy'],
      },
      {
        title: 'Día 3 · Tirón Hipertrofia',
        focus: 'hypertrophy',
        muscles: ['Espalda', 'Hombros', 'Bíceps'],
        modalities: ['hypertrophy', 'strength'],
      },
      {
        title: 'Día 4 · Cadena Posterior & Core Funcional',
        focus: 'functional',
        muscles: ['Glúteos', 'Isquiosurales', 'Core'],
        modalities: ['hypertrophy', 'functional'],
      },
      {
        title: 'Día 5 · Torso Completo & Zonas Prioritarias',
        focus: 'hypertrophy',
        muscles: [...profile.priorityMuscles, 'Pecho', 'Espalda', 'Hombros'],
        modalities: ['hypertrophy', 'functional'],
      },
      {
        title: 'Día 6 · Acondicionamiento Cardiovascular Dirigido',
        focus: 'cardio',
        muscles: [],
        modalities: ['functional'],
        addCardio: profile.goals.includes('cardiovascular') ? 'HIIT' : 'MISS',
      },
      {
        title: 'Día 7 · Movilidad Articular y Recuperación Activa',
        focus: 'mobility',
        muscles: [],
        modalities: ['functional'],
      },
    ];
  }

  const usedGlobal = new Set<string>();
  const days: WorkoutDayPlan[] = blueprints.map((bp, idx) => {
    const dayNumber = idx + 1;
    const exercises =
      bp.muscles.length > 0
        ? selectExercisesForSlot(
            bp.muscles,
            bp.modalities,
            profile,
            blockedTags,
            workoutLogs,
            maxExercisesPerSession,
            volumeMultiplier,
            usedGlobal
          )
        : [];

    const cardio = bp.addCardio ? buildCardioPrescription(profile, dayNumber, bp.addCardio) : undefined;
    const mobility = buildMobilityBlock(dayNumber, bp.focus);

    const strengthMinutes = exercises.reduce((acc, ex) => acc + ex.sets * (ex.restSeconds / 60 + 0.8), 0);
    const estimatedMinutes = Math.round(
      Math.max(30, strengthMinutes + (cardio?.durationMin || 0) + mobility.durationMin)
    );

    return {
      id: `day_${dayNumber}`,
      dayNumber,
      title: bp.title,
      primaryFocus: bp.focus,
      estimatedMinutes,
      exercises,
      cardio,
      mobility,
    };
  });

  const periodization = buildInitialPeriodization(profile, recoveryHistory);
  const blockedList = Array.from(blockedTags);
  const goalLabels: Record<string, string> = {
    recomposicion: 'recomposición corporal',
    ganancia_muscular: 'ganancia muscular',
    perdida_grasa: 'pérdida de grasa',
    fuerza: 'desarrollo de fuerza',
    hipertrofia_localizada: 'hipertrofia localizada',
    resistencia_muscular: 'resistencia muscular',
    acondicionamiento: 'acondicionamiento físico',
    cardiovascular: 'mejora cardiovascular',
    mantenimiento: 'mantenimiento',
  };
  const sexCalibrationNote =
    profile.sex === 'femenino'
      ? 'Calibrado para fisiología femenina (cargas iniciales, densidad de repeticiones y recuperación neuromuscular).'
      : profile.sex === 'masculino'
      ? 'Calibrado para fisiología masculina (progresión de cargas base y recuperación estructural).'
      : 'Calibrado de forma individualizada a tu perfil biométrico.';

  const rationaleParts = [
    `Distribución ${splitName} adaptada a ${profile.sessionDurationMin} min/sesión y objetivo principal de ${goalLabels[profile.primaryGoal] || profile.primaryGoal}.`,
    sexCalibrationNote,
    blockedList.length > 0
      ? `Protección biomecánica activa: excluidos movimientos con alta carga sobre ${blockedList.join(', ')}.`
      : 'Sin restricciones articulares críticas detectadas; prioridad a patrones compuestos multiarticulares.',
    profile.priorityMuscles.length > 0
      ? `Énfasis adicional (+1 serie efectiva) asignado a: ${profile.priorityMuscles.join(', ')}.`
      : 'Volumen distribuido de forma simétrica por patrón de movimiento.',
  ];

  return {
    id: `plan_${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    splitName,
    weeklyDays: daysCount,
    days,
    periodization,
    rationaleSummary: rationaleParts.join(' '),
  };
}
