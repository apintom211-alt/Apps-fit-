export type ExperienceLevel = 'principiante' | 'intermedio' | 'avanzado' | 'elite';

export type BiologicalSex = 'masculino' | 'femenino' | 'otro';

export type DailyActivityLevel = 'sedentario' | 'ligero' | 'moderado' | 'alto' | 'muy_alto';

export type PhysicalGoal =
  | 'recomposicion'
  | 'ganancia_muscular'
  | 'perdida_grasa'
  | 'fuerza'
  | 'hipertrofia_localizada'
  | 'resistencia_muscular'
  | 'acondicionamiento'
  | 'cardiovascular'
  | 'mantenimiento';

export type EquipmentOption =
  | 'barra'
  | 'mancuernas'
  | 'maquinas'
  | 'poleas'
  | 'peso_corporal'
  | 'kettlebells'
  | 'bandas'
  | 'cardio_maquinas';

export type TrainingModality = 'strength' | 'hypertrophy' | 'functional' | 'cardio' | 'mobility';

export type CardioType = 'LISS' | 'MISS' | 'HIIT';

export type CardioEquipment =
  | 'Caminata inclinada'
  | 'Bicicleta estática'
  | 'Elíptica'
  | 'Carrera / Cinta'
  | 'Remo ergómetro'
  | 'Otro';

export interface UserProfile {
  name: string;
  age: number;
  sex: BiologicalSex;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg?: number;
  restingHrBpm?: number;
  experienceLevel: ExperienceLevel;
  yearsTraining: number;
  dailyActivity: DailyActivityLevel;
  sleepHoursAvg: number;
  weeklyDays: number; // 2 to 7
  sessionDurationMin: number; // 30 to 120
  equipment: EquipmentOption[];
  goals: PhysicalGoal[];
  primaryGoal: PhysicalGoal;
  targetPhysiqueDescription: string;
  priorityMuscles: string[];
  injuries: string[];
  movementPain: string[];
  jointLimitations: string[];
  medicalConditions: string[];
  contraindicatedExercises: string[];
  favoriteExercises: string[];
  dislikedExercises: string[];
}

export interface BodyMeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm: number;
  abdomenCm: number;
  hipCm: number;
  glutesCm: number;
  rightThighCm: number;
  leftThighCm: number;
  calfCm: number;
  rightArmCm: number;
  leftArmCm: number;
  chestCm: number;
  contextFactor?: 'normal' | 'alta_hidratacion_glucogeno' | 'ciclo_menstrual' | 'estres_digestivo' | 'post_entreno_intenso';
  photoDataUrl?: string;
  notes?: string;
}

export interface NutritionRecoveryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  caloriesKcal: number;
  proteinG: number;
  carbsG?: number;
  fatsG?: number;
  hydrationLiters: number;
  sleepHours: number;
  energyLevel: 1 | 2 | 3 | 4 | 5;
  stressLevel: 1 | 2 | 3 | 4 | 5;
  muscleFatigue: 1 | 2 | 3 | 4 | 5;
  muscleSoreness: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  modality: Exclude<TrainingModality, 'cardio' | 'mobility'>;
  equipment: EquipmentOption;
  jointStressTags: string[]; // e.g., 'lumbar', 'rodilla', 'hombro', 'muneca', 'cadera'
  defaultSets: number;
  repRangeMin: number;
  repRangeMax: number;
  restSeconds: number;
  tempo: string;
  targetRir: number;
  targetRpe: number;
  technique: string;
  commonErrors: string[];
  alternatives: string[];
  physiologicalRationale: string;
}

export interface PlannedExercise {
  id: string;
  exerciseId: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  modality: Exclude<TrainingModality, 'cardio' | 'mobility'>;
  sets: number;
  repRangeMin: number;
  repRangeMax: number;
  recommendedWeightKg: number;
  restSeconds: number;
  tempo: string;
  targetRir: number;
  targetRpe: number;
  technique: string;
  commonErrors: string[];
  alternatives: string[];
  rationale: string;
}

export interface CardioPrescription {
  id: string;
  type: CardioType;
  equipment: CardioEquipment;
  durationMin: number;
  intensityDescription: string;
  targetHrMin?: number;
  targetHrMax?: number;
  rationale: string;
}

export interface MobilityBlock {
  id: string;
  title: string;
  durationMin: number;
  drills: {
    name: string;
    prescription: string;
    targetArea: string;
    rationale: string;
  }[];
}

export interface WorkoutDayPlan {
  id: string;
  dayNumber: number;
  title: string;
  primaryFocus: TrainingModality;
  estimatedMinutes: number;
  exercises: PlannedExercise[];
  cardio?: CardioPrescription;
  mobility?: MobilityBlock;
}

export type MesocyclePhase = 'Acumulación' | 'Intensificación' | 'Realización' | 'Descarga';

export interface MicrocycleWeek {
  weekNumber: number;
  phase: MesocyclePhase;
  objective: string;
  targetWeeklySetsPerMuscle: number;
  targetRpeRange: string;
  expectedProgression: string;
  isDeload: boolean;
}

export interface PeriodizationCycle {
  macrocycleName: string;
  macrocycleDurationWeeks: number;
  mesocycleName: string;
  mesocycleDurationWeeks: number;
  currentWeek: number;
  microcycles: MicrocycleWeek[];
}

export interface TrainingPlan {
  id: string;
  createdAt: string;
  updatedAt: string;
  splitName: string;
  weeklyDays: number;
  days: WorkoutDayPlan[];
  periodization: PeriodizationCycle;
  rationaleSummary: string;
}

export interface WorkoutSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  rir: number;
  completed: boolean;
}

export interface ExerciseSessionLog {
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: string;
  modality: Exclude<TrainingModality, 'cardio' | 'mobility'>;
  sets: WorkoutSetLog[];
  techniqueScore?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface CardioSessionLog {
  type: CardioType;
  equipment: CardioEquipment;
  durationMin: number;
  avgHrBpm?: number;
  completed: boolean;
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  dayId: string;
  dayTitle: string;
  completed: boolean;
  durationMinutes: number;
  exercises: ExerciseSessionLog[];
  cardioLog?: CardioSessionLog;
  sessionRpe: number;
  observations: string;
}

export interface ProgressionRecommendation {
  exerciseId: string;
  exerciseName: string;
  action: 'increase' | 'maintain' | 'adjust_reps' | 'deload';
  currentWeightKg: number;
  recommendedWeightKg: number;
  recentHistorySummary: string;
  recommendedRepRange: string;
  confidence: 'Alta' | 'Media' | 'Baja';
  justification: string;
}

export type StagnationSeverity = 'high' | 'medium' | 'low';

export interface StagnationFinding {
  id: string;
  severity: StagnationSeverity;
  problemDetected: string;
  evidenceFound: string;
  possibleCauses: string[];
  confidenceLevel: 'Alta' | 'Media' | 'Baja' | 'Datos insuficientes';
  recommendedSolution: string;
  specificPlanChanges: string;
  patchAction?: {
    type: 'trigger_deload' | 'reduce_volume' | 'adjust_cardio_recovery' | 'swap_stagnant_variant' | 'none';
    label: string;
    targetExerciseId?: string;
  };
}

export interface MeasurementComparison {
  periodLabel: 'Semanal' | 'Mensual' | 'Trimestral';
  startDate: string;
  endDate: string;
  weightDeltaKg: number;
  waistDeltaCm: number;
  abdomenDeltaCm: number;
  glutesDeltaCm: number;
  thighAvgDeltaCm: number;
  armAvgDeltaCm: number;
  chestDeltaCm: number;
  physiologicalInterpretation: string;
}

export interface NutritionTargets {
  estimatedTdeeKcal: number;
  targetCaloriesKcal: number;
  proteinGramsMin: number;
  proteinGramsMax: number;
  hydrationLiters: number;
  sleepHoursTarget: string;
  guidanceNote: string;
}

export interface AthleticAppState {
  onboardingCompleted?: boolean;
  profile: UserProfile;
  plan: TrainingPlan;
  workoutLogs: WorkoutSessionLog[];
  measurements: BodyMeasurementEntry[];
  nutritionRecovery: NutritionRecoveryEntry[];
}
