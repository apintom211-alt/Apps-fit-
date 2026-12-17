import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTrainingPlan } from './programmingEngine';
import { evaluateExerciseProgression } from './progressionEngine';
import { analyzePerformance, applyAnalyzerPatch } from './performanceAnalyzer';
import {
  computePeriodComparisons,
  calculateNutritionTargets,
  evaluateWaistToHipRatio,
} from './anthropometryEngine';
import { createFreshUserAppState, createSeedAppState, DEFAULT_PROFILE, getProfileDefaultsForSex } from '../data/seedData';
import { getThemeModeForSex } from '../utils/theme';
import { BodyMeasurementEntry, NutritionRecoveryEntry, WorkoutSessionLog } from '../types/athletic';

test('programmingEngine generates requested 2 to 7 day splits and filters injuries/contraindications', () => {
  const profileWithLumbarInjury = {
    ...DEFAULT_PROFILE,
    weeklyDays: 3,
    injuries: ['Dolor lumbar crónico'],
    dislikedExercises: ['Extensión de cuádriceps en máquina'],
  };

  const plan3 = generateTrainingPlan(profileWithLumbarInjury, [], []);
  assert.equal(plan3.days.length, 3);
  assert.equal(plan3.weeklyDays, 3);

  const allExercises = plan3.days.flatMap((d) => d.exercises);
  assert.equal(
    allExercises.some((e) => e.exerciseId === 'back_squat' || e.exerciseId === 'romanian_deadlift'),
    false,
    'Lumbar-stressing exercises must be excluded when lumbar injury is present'
  );
  assert.equal(
    allExercises.some((e) => e.name === 'Extensión de cuádriceps en máquina'),
    false,
    'Disliked exercise must be excluded'
  );

  const plan7 = generateTrainingPlan({ ...DEFAULT_PROFILE, weeklyDays: 7 }, [], []);
  assert.equal(plan7.days.length, 7);
  assert.equal(plan7.days[5].primaryFocus, 'cardio');
  assert.equal(plan7.days[6].primaryFocus, 'mobility');
});

test('progressionEngine recommends load increase after 10,10,9 -> 10,10,10 -> 12,12,12 at 60kg when recovery is solid', () => {
  const seed = createSeedAppState();
  const hipThrustPlan = seed.plan.days.flatMap((d) => d.exercises).find((e) => e.exerciseId === 'hip_thrust_barbell');
  assert.ok(hipThrustPlan, 'Hip thrust should be in seeded plan');

  const rec = evaluateExerciseProgression(hipThrustPlan, seed.workoutLogs, seed.nutritionRecovery);
  assert.equal(rec.action, 'increase');
  assert.ok(rec.recommendedWeightKg > 60, `Expected weight > 60, got ${rec.recommendedWeightKg}`);
});

test('progressionEngine blocks weight increase when sleep/fatigue recovery is poor', () => {
  const seed = createSeedAppState();
  const hipThrustPlan = seed.plan.days.flatMap((d) => d.exercises).find((e) => e.exerciseId === 'hip_thrust_barbell');
  assert.ok(hipThrustPlan);

  const fatiguedRecovery: NutritionRecoveryEntry[] = [
    {
      id: 'bad_1',
      date: '2026-12-14',
      caloriesKcal: 2100,
      proteinG: 140,
      hydrationLiters: 2.0,
      sleepHours: 5.2,
      energyLevel: 2,
      stressLevel: 4,
      muscleFatigue: 5,
      muscleSoreness: 4,
    },
  ];

  const rec = evaluateExerciseProgression(hipThrustPlan, seed.workoutLogs, fatiguedRecovery);
  assert.equal(rec.action, 'maintain');
  assert.equal(rec.recommendedWeightKg, 60);
});

test('performanceAnalyzer detects plateau on bench press and refuses to invent causes with insufficient data', () => {
  const seed = createSeedAppState();
  const findings = analyzePerformance(
    seed.profile,
    seed.plan,
    seed.workoutLogs,
    seed.measurements,
    seed.nutritionRecovery
  );

  assert.ok(
    findings.some((f) => f.id === 'plateau_bench_press' && f.confidenceLevel === 'Alta'),
    'Should detect bench press plateau across 3 sessions'
  );

  const patchedPlan = applyAnalyzerPatch(seed.plan, {
    type: 'swap_stagnant_variant',
    label: 'Swap',
    targetExerciseId: 'bench_press',
  });
  const stillHasBench = patchedPlan.days.some((d) => d.exercises.some((e) => e.exerciseId === 'bench_press'));
  assert.equal(stillHasBench, false, 'Stagnant exercise should be swapped for biomechanical alternative');

  // Sparse data test
  const sparseLogs: WorkoutSessionLog[] = seed.workoutLogs.slice(0, 1);
  const sparseFindings = analyzePerformance(seed.profile, seed.plan, sparseLogs, [], []);
  assert.equal(sparseFindings.length, 1);
  assert.equal(sparseFindings[0].confidenceLevel, 'Datos insuficientes');
});

test('anthropometryEngine does not classify glycogen/hydration weight bump with stable waist as fat gain', () => {
  const m1: BodyMeasurementEntry = {
    id: 'a',
    date: '2026-12-08',
    weightKg: 76.0,
    waistCm: 80.5,
    abdomenCm: 83.0,
    hipCm: 97.0,
    glutesCm: 99.0,
    rightThighCm: 58,
    leftThighCm: 58,
    calfCm: 38,
    rightArmCm: 36,
    leftArmCm: 36,
    chestCm: 102,
  };
  const m2: BodyMeasurementEntry = {
    ...m1,
    id: 'b',
    date: '2026-12-15',
    weightKg: 76.5,
    waistCm: 80.3,
    abdomenCm: 82.9,
    contextFactor: 'alta_hidratacion_glucogeno',
  };

  const comparisons = computePeriodComparisons([m1, m2], 'masculino');
  assert.ok(comparisons.length > 0);
  assert.match(comparisons[0].physiologicalInterpretation, /NO indica aumento de grasa/i);

  const nutrition = calculateNutritionTargets(DEFAULT_PROFILE);
  assert.ok(nutrition.proteinGramsMin >= 110);
  assert.ok(nutrition.hydrationLiters >= 2.5);
});

test('sex-specific adaptation adjusts calories, ICC thresholds, initial loads, and fresh onboarding state', () => {
  const femaleDefaults = getProfileDefaultsForSex('femenino');
  const maleDefaults = getProfileDefaultsForSex('masculino');

  const femaleProfile = {
    ...DEFAULT_PROFILE,
    name: 'Sofía',
    sex: 'femenino' as const,
    heightCm: femaleDefaults.heightCm,
    currentWeightKg: femaleDefaults.currentWeightKg,
    priorityMuscles: femaleDefaults.priorityMuscles,
  };
  const maleProfile = {
    ...DEFAULT_PROFILE,
    name: 'Carlos',
    sex: 'masculino' as const,
    heightCm: maleDefaults.heightCm,
    currentWeightKg: maleDefaults.currentWeightKg,
    priorityMuscles: maleDefaults.priorityMuscles,
  };

  const femalePlan = generateTrainingPlan(femaleProfile, [], []);
  const malePlan = generateTrainingPlan(maleProfile, [], []);

  assert.match(femalePlan.rationaleSummary, /fisiología femenina/i);
  assert.match(malePlan.rationaleSummary, /fisiología masculina/i);

  const femaleCal = calculateNutritionTargets(femaleProfile);
  const maleCal = calculateNutritionTargets(maleProfile);
  assert.ok(femaleCal.targetCaloriesKcal < maleCal.targetCaloriesKcal);

  const femaleWhr = evaluateWaistToHipRatio(70, 96, 'femenino');
  const maleWhr = evaluateWaistToHipRatio(85, 96, 'masculino');
  assert.equal(femaleWhr.healthyLimit, 0.85);
  assert.equal(maleWhr.healthyLimit, 0.95);

  const fresh = createFreshUserAppState(femaleProfile);
  assert.equal(fresh.onboardingCompleted, true);
  assert.equal(fresh.workoutLogs.length, 0);
  assert.equal(fresh.measurements.length, 0);
  assert.equal(fresh.nutritionRecovery.length, 0);
  assert.equal(getThemeModeForSex('femenino'), 'female');
  assert.equal(getThemeModeForSex('masculino'), 'male');
});
