import { generateTrainingPlan } from '../engines/programmingEngine';
import {
  AthleticAppState,
  BiologicalSex,
  BodyMeasurementEntry,
  NutritionRecoveryEntry,
  UserProfile,
  WorkoutSessionLog,
} from '../types/athletic';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Alex Rivera',
  age: 28,
  sex: 'masculino',
  heightCm: 176,
  currentWeightKg: 76.4,
  targetWeightKg: 75.0,
  restingHrBpm: 58,
  experienceLevel: 'intermedio',
  yearsTraining: 3,
  dailyActivity: 'moderado',
  sleepHoursAvg: 7.3,
  weeklyDays: 4,
  sessionDurationMin: 65,
  equipment: ['barra', 'mancuernas', 'maquinas', 'poleas', 'peso_corporal', 'kettlebells', 'cardio_maquinas'],
  goals: ['recomposicion', 'fuerza', 'hipertrofia_localizada', 'acondicionamiento'],
  primaryGoal: 'recomposicion',
  targetPhysiqueDescription:
    'Físico atlético y denso, cintura estrecha, desarrollo equilibrado de tren superior (espalda en V y deltoides lateral) y cadena posterior fuerte.',
  priorityMuscles: ['Glúteos', 'Espalda', 'Hombros'],
  injuries: [],
  movementPain: [],
  jointLimitations: [],
  medicalConditions: [],
  contraindicatedExercises: [],
  favoriteExercises: ['Hip thrust con barra', 'Remo con apoyo en pecho'],
  dislikedExercises: [],
};

export const SEED_MEASUREMENTS: BodyMeasurementEntry[] = [
  {
    id: 'm_1',
    date: '2026-09-20',
    weightKg: 77.8,
    waistCm: 83.2,
    abdomenCm: 86.0,
    hipCm: 97.5,
    glutesCm: 98.0,
    rightThighCm: 57.2,
    leftThighCm: 57.0,
    calfCm: 37.5,
    rightArmCm: 35.4,
    leftArmCm: 35.1,
    chestCm: 101.0,
    contextFactor: 'normal',
    notes: 'Evaluación base inicio de macrociclo.',
  },
  {
    id: 'm_2',
    date: '2026-11-15',
    weightKg: 76.9,
    waistCm: 81.4,
    abdomenCm: 84.1,
    hipCm: 97.4,
    glutesCm: 98.6,
    rightThighCm: 57.6,
    leftThighCm: 57.5,
    calfCm: 37.7,
    rightArmCm: 35.7,
    leftArmCm: 35.5,
    chestCm: 101.8,
    contextFactor: 'normal',
    notes: 'Cintura bajando con ligera ganancia en muslos y glúteo.',
  },
  {
    id: 'm_3',
    date: '2026-12-08',
    weightKg: 76.1,
    waistCm: 80.5,
    abdomenCm: 83.2,
    hipCm: 97.2,
    glutesCm: 99.1,
    rightThighCm: 57.9,
    leftThighCm: 57.8,
    calfCm: 37.8,
    rightArmCm: 35.9,
    leftArmCm: 35.7,
    chestCm: 102.2,
    contextFactor: 'normal',
  },
  {
    id: 'm_4',
    date: '2026-12-15',
    weightKg: 76.4,
    waistCm: 80.3,
    abdomenCm: 83.0,
    hipCm: 97.3,
    glutesCm: 99.3,
    rightThighCm: 58.0,
    leftThighCm: 57.9,
    calfCm: 37.8,
    rightArmCm: 36.0,
    leftArmCm: 35.8,
    chestCm: 102.4,
    contextFactor: 'alta_hidratacion_glucogeno',
    notes: 'Repunte de +0.3 kg post carga de carbohidratos y sesión pesada de pierna; cintura -0.2 cm.',
  },
];

export const SEED_NUTRITION_RECOVERY: NutritionRecoveryEntry[] = [
  {
    id: 'nr_1',
    date: '2026-12-09',
    caloriesKcal: 2480,
    proteinG: 158,
    hydrationLiters: 3.1,
    sleepHours: 7.4,
    energyLevel: 4,
    stressLevel: 2,
    muscleFatigue: 2,
    muscleSoreness: 2,
  },
  {
    id: 'nr_2',
    date: '2026-12-11',
    caloriesKcal: 2510,
    proteinG: 164,
    hydrationLiters: 3.3,
    sleepHours: 7.6,
    energyLevel: 4,
    stressLevel: 2,
    muscleFatigue: 3,
    muscleSoreness: 2,
  },
  {
    id: 'nr_3',
    date: '2026-12-13',
    caloriesKcal: 2450,
    proteinG: 155,
    hydrationLiters: 3.0,
    sleepHours: 7.2,
    energyLevel: 4,
    stressLevel: 3,
    muscleFatigue: 3,
    muscleSoreness: 3,
  },
  {
    id: 'nr_4',
    date: '2026-12-15',
    caloriesKcal: 2540,
    proteinG: 168,
    hydrationLiters: 3.4,
    sleepHours: 7.5,
    energyLevel: 5,
    stressLevel: 2,
    muscleFatigue: 2,
    muscleSoreness: 2,
    notes: 'Buena recuperación previa a bloque de pierna.',
  },
];

export const SEED_WORKOUT_LOGS: WorkoutSessionLog[] = [
  {
    id: 'w_1',
    date: '2026-11-26',
    dayId: 'day_2',
    dayTitle: 'Día 2 · Pierna & Glúteo Enfoque Fuerza-Tensión',
    completed: true,
    durationMinutes: 64,
    sessionRpe: 8,
    observations: 'Semana 1: técnica sólida en hip thrust y sentadilla.',
    exercises: [
      {
        exerciseId: 'hip_thrust_barbell',
        exerciseName: 'Hip thrust con barra',
        primaryMuscle: 'Glúteos',
        modality: 'hypertrophy',
        techniqueScore: 5,
        sets: [
          { setNumber: 1, weightKg: 60, reps: 10, rir: 2, completed: true },
          { setNumber: 2, weightKg: 60, reps: 10, rir: 2, completed: true },
          { setNumber: 3, weightKg: 60, reps: 9, rir: 1, completed: true },
        ],
      },
      {
        exerciseId: 'back_squat',
        exerciseName: 'Sentadilla trasera con barra',
        primaryMuscle: 'Cuádriceps',
        modality: 'strength',
        techniqueScore: 4,
        sets: [
          { setNumber: 1, weightKg: 80, reps: 5, rir: 2, completed: true },
          { setNumber: 2, weightKg: 80, reps: 5, rir: 2, completed: true },
          { setNumber: 3, weightKg: 80, reps: 5, rir: 2, completed: true },
        ],
      },
    ],
  },
  {
    id: 'w_2',
    date: '2026-11-29',
    dayId: 'day_1',
    dayTitle: 'Día 1 · Torso Fuerza & Tracción',
    completed: true,
    durationMinutes: 62,
    sessionRpe: 8.5,
    observations: 'Press banca estable pero pesado en la última serie.',
    exercises: [
      {
        exerciseId: 'bench_press',
        exerciseName: 'Press banca plano con barra',
        primaryMuscle: 'Pecho',
        modality: 'strength',
        techniqueScore: 4,
        sets: [
          { setNumber: 1, weightKg: 70, reps: 5, rir: 1, completed: true },
          { setNumber: 2, weightKg: 70, reps: 5, rir: 1, completed: true },
          { setNumber: 3, weightKg: 70, reps: 4, rir: 1, completed: true },
        ],
      },
      {
        exerciseId: 'chest_supported_row',
        exerciseName: 'Remo con apoyo en pecho (máquina o banco)',
        primaryMuscle: 'Espalda',
        modality: 'hypertrophy',
        techniqueScore: 5,
        sets: [
          { setNumber: 1, weightKg: 45, reps: 10, rir: 2, completed: true },
          { setNumber: 2, weightKg: 45, reps: 10, rir: 2, completed: true },
          { setNumber: 3, weightKg: 45, reps: 10, rir: 1, completed: true },
        ],
      },
    ],
  },
  {
    id: 'w_3',
    date: '2026-12-03',
    dayId: 'day_2',
    dayTitle: 'Día 2 · Pierna & Glúteo Enfoque Fuerza-Tensión',
    completed: true,
    durationMinutes: 66,
    sessionRpe: 8,
    observations: 'Semana 2: completadas las 3x10 en hip thrust con 60 kg.',
    exercises: [
      {
        exerciseId: 'hip_thrust_barbell',
        exerciseName: 'Hip thrust con barra',
        primaryMuscle: 'Glúteos',
        modality: 'hypertrophy',
        techniqueScore: 5,
        sets: [
          { setNumber: 1, weightKg: 60, reps: 10, rir: 2, completed: true },
          { setNumber: 2, weightKg: 60, reps: 10, rir: 2, completed: true },
          { setNumber: 3, weightKg: 60, reps: 10, rir: 1, completed: true },
        ],
      },
      {
        exerciseId: 'back_squat',
        exerciseName: 'Sentadilla trasera con barra',
        primaryMuscle: 'Cuádriceps',
        modality: 'strength',
        techniqueScore: 4,
        sets: [
          { setNumber: 1, weightKg: 82.5, reps: 5, rir: 2, completed: true },
          { setNumber: 2, weightKg: 82.5, reps: 5, rir: 2, completed: true },
          { setNumber: 3, weightKg: 82.5, reps: 5, rir: 1, completed: true },
        ],
      },
    ],
  },
  {
    id: 'w_4',
    date: '2026-12-06',
    dayId: 'day_1',
    dayTitle: 'Día 1 · Torso Fuerza & Tracción',
    completed: true,
    durationMinutes: 60,
    sessionRpe: 8.5,
    observations: 'Banca sigue igual en 70 kg, sensación de hombro algo cargado.',
    exercises: [
      {
        exerciseId: 'bench_press',
        exerciseName: 'Press banca plano con barra',
        primaryMuscle: 'Pecho',
        modality: 'strength',
        techniqueScore: 4,
        sets: [
          { setNumber: 1, weightKg: 70, reps: 5, rir: 1, completed: true },
          { setNumber: 2, weightKg: 70, reps: 5, rir: 1, completed: true },
          { setNumber: 3, weightKg: 70, reps: 4, rir: 0, completed: true },
        ],
      },
      {
        exerciseId: 'chest_supported_row',
        exerciseName: 'Remo con apoyo en pecho (máquina o banco)',
        primaryMuscle: 'Espalda',
        modality: 'hypertrophy',
        techniqueScore: 5,
        sets: [
          { setNumber: 1, weightKg: 47.5, reps: 10, rir: 2, completed: true },
          { setNumber: 2, weightKg: 47.5, reps: 10, rir: 2, completed: true },
          { setNumber: 3, weightKg: 47.5, reps: 10, rir: 2, completed: true },
        ],
      },
    ],
  },
  {
    id: 'w_5',
    date: '2026-12-11',
    dayId: 'day_2',
    dayTitle: 'Día 2 · Pierna & Glúteo Enfoque Fuerza-Tensión',
    completed: true,
    durationMinutes: 65,
    sessionRpe: 8.5,
    observations: 'Semana 3: 12, 12, 12 con 60 kg en hip thrust con buena pausa pico.',
    exercises: [
      {
        exerciseId: 'hip_thrust_barbell',
        exerciseName: 'Hip thrust con barra',
        primaryMuscle: 'Glúteos',
        modality: 'hypertrophy',
        techniqueScore: 5,
        sets: [
          { setNumber: 1, weightKg: 60, reps: 12, rir: 2, completed: true },
          { setNumber: 2, weightKg: 60, reps: 12, rir: 1, completed: true },
          { setNumber: 3, weightKg: 60, reps: 12, rir: 1, completed: true },
        ],
      },
      {
        exerciseId: 'back_squat',
        exerciseName: 'Sentadilla trasera con barra',
        primaryMuscle: 'Cuádriceps',
        modality: 'strength',
        techniqueScore: 5,
        sets: [
          { setNumber: 1, weightKg: 85, reps: 5, rir: 2, completed: true },
          { setNumber: 2, weightKg: 85, reps: 5, rir: 2, completed: true },
          { setNumber: 3, weightKg: 85, reps: 5, rir: 2, completed: true },
        ],
      },
    ],
  },
  {
    id: 'w_6',
    date: '2026-12-14',
    dayId: 'day_1',
    dayTitle: 'Día 1 · Torso Fuerza & Tracción',
    completed: true,
    durationMinutes: 63,
    sessionRpe: 9,
    observations: 'Tercer intento en 70 kg press banca sin lograr superar 5-5-4.',
    exercises: [
      {
        exerciseId: 'bench_press',
        exerciseName: 'Press banca plano con barra',
        primaryMuscle: 'Pecho',
        modality: 'strength',
        techniqueScore: 4,
        sets: [
          { setNumber: 1, weightKg: 70, reps: 5, rir: 1, completed: true },
          { setNumber: 2, weightKg: 70, reps: 5, rir: 0, completed: true },
          { setNumber: 3, weightKg: 70, reps: 4, rir: 0, completed: true },
        ],
      },
      {
        exerciseId: 'chest_supported_row',
        exerciseName: 'Remo con apoyo en pecho (máquina o banco)',
        primaryMuscle: 'Espalda',
        modality: 'hypertrophy',
        techniqueScore: 5,
        sets: [
          { setNumber: 1, weightKg: 47.5, reps: 11, rir: 2, completed: true },
          { setNumber: 2, weightKg: 47.5, reps: 11, rir: 1, completed: true },
          { setNumber: 3, weightKg: 47.5, reps: 10, rir: 1, completed: true },
        ],
      },
    ],
  },
];

export function getProfileDefaultsForSex(sex: BiologicalSex): {
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  priorityMuscles: string[];
  targetPhysiqueDescription: string;
  favoriteExercises: string[];
  waistCm: number;
  abdomenCm: number;
  hipCm: number;
  glutesCm: number;
  chestCm: number;
  thighCm: number;
  armCm: number;
} {
  if (sex === 'femenino') {
    return {
      heightCm: 164,
      currentWeightKg: 61.0,
      targetWeightKg: 59.0,
      priorityMuscles: ['Glúteos', 'Isquiosurales', 'Espalda'],
      targetPhysiqueDescription:
        'Físico estilizado, fuerte y tonificado: desarrollo sólido de glúteos y piernas, espalda definida y cintura firme.',
      favoriteExercises: ['Hip thrust con barra', 'Sentadilla búlgara con mancuernas'],
      waistCm: 69,
      abdomenCm: 74,
      hipCm: 96,
      glutesCm: 98,
      chestCm: 88,
      thighCm: 56,
      armCm: 29,
    };
  }
  if (sex === 'masculino') {
    return {
      heightCm: 176,
      currentWeightKg: 76.0,
      targetWeightKg: 75.0,
      priorityMuscles: ['Espalda', 'Pecho', 'Hombros'],
      targetPhysiqueDescription:
        'Físico atlético y denso: torso en V, hombros sólidos, fuerza estructural y cintura definida.',
      favoriteExercises: ['Press banca plano con barra', 'Remo con apoyo en pecho'],
      waistCm: 81,
      abdomenCm: 84,
      hipCm: 97,
      glutesCm: 98,
      chestCm: 102,
      thighCm: 58,
      armCm: 36,
    };
  }
  return {
    heightCm: 170,
    currentWeightKg: 68.0,
    targetWeightKg: 67.0,
    priorityMuscles: ['Glúteos', 'Espalda', 'Core'],
    targetPhysiqueDescription:
      'Físico equilibrado, ágil y fuerte con buena composición corporal y resistencia.',
    favoriteExercises: ['Remo con apoyo en pecho'],
    waistCm: 76,
    abdomenCm: 79,
    hipCm: 96,
    glutesCm: 97,
    chestCm: 95,
    thighCm: 56,
    armCm: 32,
  };
}

export function createFreshUserAppState(profile: UserProfile): AthleticAppState {
  const plan = generateTrainingPlan(profile, [], []);

  return {
    onboardingCompleted: true,
    profile,
    plan,
    workoutLogs: [],
    measurements: [],
    nutritionRecovery: [],
  };
}

export function createSeedAppState(): AthleticAppState {
  const plan = generateTrainingPlan(DEFAULT_PROFILE, SEED_WORKOUT_LOGS, SEED_NUTRITION_RECOVERY);
  return {
    onboardingCompleted: true,
    profile: DEFAULT_PROFILE,
    plan,
    workoutLogs: SEED_WORKOUT_LOGS,
    measurements: SEED_MEASUREMENTS,
    nutritionRecovery: SEED_NUTRITION_RECOVERY,
  };
}
