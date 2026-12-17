import {
  BodyMeasurementEntry,
  NutritionRecoveryEntry,
  StagnationFinding,
  TrainingPlan,
  UserProfile,
  WorkoutSessionLog,
} from '../types/athletic';
import { EXERCISE_LIBRARY } from '../data/exerciseLibrary';

export function analyzePerformance(
  profile: UserProfile,
  plan: TrainingPlan,
  workoutLogs: WorkoutSessionLog[],
  measurements: BodyMeasurementEntry[],
  recoveryLogs: NutritionRecoveryEntry[]
): StagnationFinding[] {
  const findings: StagnationFinding[] = [];
  const completedLogs = [...workoutLogs]
    .filter((l) => l.completed)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Guard: Insufficient training history — NEVER invent causes!
  if (completedLogs.length < 3) {
    findings.push({
      id: 'insufficient_workout_data',
      severity: 'low',
      problemDetected: 'Base de datos de entrenamiento aún insuficiente para diagnóstico concluyente',
      evidenceFound: `Solo existen ${completedLogs.length} sesiones completadas registradas. Se requieren al menos 3–4 sesiones comparables para detectar estancamiento real frente a variabilidad diaria.`,
      possibleCauses: ['Historial reciente o inicio de nuevo mesociclo'],
      confidenceLevel: 'Datos insuficientes',
      recommendedSolution:
        'Completa y registra al menos 3 sesiones reales (peso, repeticiones y RIR por serie) antes de modificar la estructura del plan.',
      specificPlanChanges: 'Mantener programación actual y priorizar precisión en el registro de RIR y sueño.',
    });
    return findings;
  }

  // 1. Check Adherence over last 14 days
  const latestDateMs = new Date(completedLogs[completedLogs.length - 1].date).getTime();
  const fourteenDaysAgo = latestDateMs - 14 * 24 * 60 * 60 * 1000;
  const recentSessions14d = workoutLogs.filter((l) => new Date(l.date).getTime() >= fourteenDaysAgo);
  const completed14d = recentSessions14d.filter((l) => l.completed).length;
  const expected14d = profile.weeklyDays * 2;
  const adherencePct = expected14d > 0 ? Math.round((completed14d / expected14d) * 100) : 100;

  if (recentSessions14d.length >= 2 && adherencePct < 70) {
    findings.push({
      id: 'low_adherence',
      severity: 'high',
      problemDetected: 'Baja adherencia semanal respecto a la frecuencia programada',
      evidenceFound: `Completaste ${completed14d} de ${expected14d} sesiones esperadas en las últimas 2 semanas (${adherencePct}% de cumplimiento).`,
      possibleCauses: [
        'Frecuencia semanal (días/semana) superior a tu disponibilidad real actual',
        'Sesiones demasiado extensas que generan fricción de tiempo',
      ],
      confidenceLevel: 'Alta',
      recommendedSolution:
        'No fuerces una división de 5–6 días si solo puedes cumplir 3–4. La consistencia semanal supera al volumen teórico incumplido.',
      specificPlanChanges: `Reducir días semanales a ${Math.max(2, Math.min(profile.weeklyDays - 1, Math.round(completed14d / 2) || 3))} días para alcanzar >90% de adherencia.`,
    });
  }

  // 2. Check Exercise-level Plateau (same or lower e1RM / volume across >= 3 consecutive appearances)
  const exerciseHistory = new Map<
    string,
    Array<{ date: string; maxWeight: number; totalReps: number; avgRir: number; name: string }>
  >();

  for (const log of completedLogs) {
    for (const ex of log.exercises) {
      const doneSets = ex.sets.filter((s) => s.completed);
      if (doneSets.length === 0) continue;
      const maxWeight = Math.max(...doneSets.map((s) => s.weightKg));
      const totalReps = doneSets.reduce((acc, s) => acc + s.reps, 0);
      const avgRir = doneSets.reduce((acc, s) => acc + s.rir, 0) / doneSets.length;
      const arr = exerciseHistory.get(ex.exerciseId) || [];
      arr.push({ date: log.date, maxWeight, totalReps, avgRir, name: ex.exerciseName });
      exerciseHistory.set(ex.exerciseId, arr);
    }
  }

  for (const [exerciseId, entries] of exerciseHistory.entries()) {
    if (entries.length < 3) continue;
    const last3 = entries.slice(-3);
    const e1 = last3[0];
    const e2 = last3[1];
    const e3 = last3[2];

    const noWeightProgress = e3.maxWeight <= e1.maxWeight && e2.maxWeight <= e1.maxWeight;
    const noRepProgress = e3.totalReps <= e1.totalReps && e2.totalReps <= e1.totalReps;
    const highEffort = e3.avgRir <= 1.2;

    if (noWeightProgress && noRepProgress && highEffort) {
      const recentRec = recoveryLogs.slice(-5);
      const avgSleep =
        recentRec.length > 0 ? recentRec.reduce((a, b) => a + b.sleepHours, 0) / recentRec.length : null;
      const avgFatigue =
        recentRec.length > 0 ? recentRec.reduce((a, b) => a + b.muscleFatigue, 0) / recentRec.length : null;

      const causes: string[] = [
        'Exposición prolongada al mismo estímulo mecánico sin descarga ni variación de rango de repeticiones',
      ];
      if (avgFatigue !== null && avgFatigue >= 3.6) {
        causes.push(`Fatiga muscular acumulada elevada (${avgFatigue.toFixed(1)}/5 en registros recientes)`);
      }
      if (avgSleep !== null && avgSleep < 6.5) {
        causes.push(`Déficit de sueño (${avgSleep.toFixed(1)}h promedio) limitando la recuperación neural`);
      }
      if (causes.length === 1) {
        causes.push('Proximidad repetida al fallo (RIR ≤ 1) generando fatiga residual que enmascara adaptaciones');
      }

      findings.push({
        id: `plateau_${exerciseId}`,
        severity: 'high',
        problemDetected: `Estancamiento de carga y repeticiones en ${e3.name}`,
        evidenceFound: `Últimas 3 sesiones: ${e1.maxWeight}kg (${e1.totalReps} reps) → ${e2.maxWeight}kg (${e2.totalReps} reps) → ${e3.maxWeight}kg (${e3.totalReps} reps) con RIR medio ${e3.avgRir.toFixed(1)}.`,
        possibleCauses: causes,
        confidenceLevel: recentRec.length >= 3 ? 'Alta' : 'Media',
        recommendedSolution:
          'Aplicar una descarga de volumen (-40% series durante 1 semana) o rotar temporalmente hacia una variante biomecánica con distinto perfil de resistencia.',
        specificPlanChanges: `Rotar ${e3.name} por su alternativa biomecánica o activar semana de descarga en el mesociclo actual.`,
        patchAction: {
          type: 'swap_stagnant_variant',
          label: `Rotar ${e3.name} por variante`,
          targetExerciseId: exerciseId,
        },
      });
    }
  }

  // 3. Recovery, Sleep, Stress & Protein Audit (only if >= 3 recovery entries exist)
  const recentRecovery = recoveryLogs.slice(-7);
  if (recentRecovery.length >= 3) {
    const avgSleep = recentRecovery.reduce((a, b) => a + b.sleepHours, 0) / recentRecovery.length;
    const avgStress = recentRecovery.reduce((a, b) => a + b.stressLevel, 0) / recentRecovery.length;
    const avgFatigue = recentRecovery.reduce((a, b) => a + b.muscleFatigue, 0) / recentRecovery.length;
    const avgProtein = recentRecovery.reduce((a, b) => a + b.proteinG, 0) / recentRecovery.length;
    const proteinPerKg = profile.currentWeightKg > 0 ? avgProtein / profile.currentWeightKg : 0;

    if (avgSleep < 6.4 || (avgStress >= 3.8 && avgFatigue >= 3.6)) {
      findings.push({
        id: 'recovery_bottleneck',
        severity: 'high',
        problemDetected: 'Cuello de botella sistémico en recuperación (sueño / estrés / fatiga)',
        evidenceFound: `Promedio últimos ${recentRecovery.length} registros: Sueño ${avgSleep.toFixed(1)}h/noche, Estrés ${avgStress.toFixed(1)}/5, Fatiga muscular ${avgFatigue.toFixed(1)}/5.`,
        possibleCauses: [
          'Deuda crónica de sueño que suprime la síntesis proteica miofibrilar y la recuperación del SNC',
          'Carga total (entrenamiento + estrés externo) superior a la capacidad de recuperación actual',
        ],
        confidenceLevel: 'Alta',
        recommendedSolution:
          'Aumentar carga de trabajo con falta de sueño solo profundiza el estancamiento. Reduce 20–30% el volumen semanal y prioriza 7.5+ h de sueño durante 7–10 días.',
        specificPlanChanges: 'Reducir 1 serie por ejercicio accesorio y programar descarga inmediata.',
        patchAction: {
          type: 'trigger_deload',
          label: 'Activar semana de descarga',
        },
      });
    }

    if (proteinPerKg > 0 && proteinPerKg < 1.55 && (profile.goals.includes('ganancia_muscular') || profile.goals.includes('recomposicion'))) {
      const targetMin = Math.round(profile.currentWeightKg * 1.7);
      findings.push({
        id: 'protein_deficit',
        severity: 'medium',
        problemDetected: 'Ingesta proteica insuficiente para maximizar síntesis muscular',
        evidenceFound: `Consumo medio registrado: ${Math.round(avgProtein)} g/día (${proteinPerKg.toFixed(2)} g/kg para ${profile.currentWeightKg} kg).`,
        possibleCauses: [
          'Aporte proteico por debajo del umbral óptimo basado en evidencia (1.6–2.2 g/kg)',
          'Balance nitrogenado subóptimo para sostener sobrecarga progresiva y recomposición',
        ],
        confidenceLevel: 'Alta',
        recommendedSolution:
          'Eleva progresivamente la proteína diaria sin recurrir a dietas restrictivas extremas, distribuyéndola en 3–4 tomas de 30–40 g.',
        specificPlanChanges: `Objetivo nutricional sugerido: ${targetMin}–${Math.round(profile.currentWeightKg * 2.0)} g de proteína/día.`,
      });
    }
  }

  // 4. Weekly Muscle Volume Audit (check for excessive or insufficient sets or ignored priority muscles)
  const weeklyMuscleSets = new Map<string, number>();
  for (const day of plan.days) {
    for (const ex of day.exercises) {
      weeklyMuscleSets.set(ex.primaryMuscle, (weeklyMuscleSets.get(ex.primaryMuscle) || 0) + ex.sets);
    }
  }

  for (const [muscle, sets] of weeklyMuscleSets.entries()) {
    if (sets > 20) {
      findings.push({
        id: `excess_volume_${muscle}`,
        severity: 'medium',
        problemDetected: `Volumen semanal potencialmente excesivo en ${muscle} (${sets} series directas)`,
        evidenceFound: `Tu planificación actual acumula ${sets} series directas semanales para ${muscle}, superando el rango óptimo habitual (10–18 series) para la mayoría de atletas.`,
        possibleCauses: [
          'Volumen basura (junk volume) que eleva el daño muscular sin mejorar la hipertrofia neta',
        ],
        confidenceLevel: 'Media',
        recommendedSolution: 'Recortar series excedentes conservando solo las realizadas a RIR 1–2 de alta calidad.',
        specificPlanChanges: `Reducir el volumen semanal de ${muscle} hacia 14–16 series efectivas.`,
        patchAction: {
          type: 'reduce_volume',
          label: 'Optimizar volumen semanal (-15%)',
        },
      });
    }
  }

  // 5. Check anthropometric progress expectations vs reality
  if (measurements.length >= 2) {
    const sortedM = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
    const first = sortedM[0];
    const last = sortedM[sortedM.length - 1];
    const daysDiff = Math.max(
      1,
      Math.round((new Date(last.date).getTime() - new Date(first.date).getTime()) / (1000 * 60 * 60 * 24))
    );
    const weightDiff = last.weightKg - first.weightKg;
    const waistDiff = last.waistCm - first.waistCm;

    if (daysDiff <= 14 && weightDiff > 0.7 && waistDiff <= 0) {
      findings.push({
        id: 'glycogen_hydration_context',
        severity: 'low',
        problemDetected: 'Repunte de peso corporal sin incremento de perímetro de cintura',
        evidenceFound: `Peso +${weightDiff.toFixed(1)} kg en ${daysDiff} días mientras cintura varió ${waistDiff.toFixed(1)} cm.`,
        possibleCauses: [
          'Mayor retención de glucógeno muscular e hidratación intracelular',
          'Inflamación aguda post-entrenamiento o variabilidad digestiva',
        ],
        confidenceLevel: 'Alta',
        recommendedSolution:
          'No reduzcas calorías ni añadas cardio punitivo. El perímetro de cintura estable confirma que no se trata de ganancia neta de tejido adiposo.',
        specificPlanChanges: 'Mantener plan nutricional y observar tendencia móvil de 14–21 días.',
      });
    }
  }

  if (findings.length === 0) {
    findings.push({
      id: 'nominal_progress',
      severity: 'low',
      problemDetected: 'Sin señales críticas de estancamiento en los registros actuales',
      evidenceFound: `Evaluadas ${completedLogs.length} sesiones completadas y ${recentRecovery.length} registros recientes de recuperación: las cargas, adherencia y métricas fisiológicas muestran evolución consistente.`,
      possibleCauses: ['Equilibrio adecuado entre estímulo mecánico, volumen semanal y recuperación'],
      confidenceLevel: 'Alta',
      recommendedSolution:
        'Continúa aplicando doble progresión controlada (repeticiones dentro de rango antes de incrementar carga) y registra cualquier cambio en fatiga o sueño.',
      specificPlanChanges: 'Mantener mesociclo actual sin modificaciones estructurales.',
    });
  }

  return findings;
}

export function applyAnalyzerPatch(
  plan: TrainingPlan,
  patch: NonNullable<StagnationFinding['patchAction']>
): TrainingPlan {
  if (patch.type === 'trigger_deload') {
    return {
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((day) => ({
        ...day,
        exercises: day.exercises.map((ex) => ({
          ...ex,
          sets: Math.max(2, Math.round(ex.sets * 0.6)),
          targetRir: 3,
          targetRpe: 6.5,
        })),
      })),
      periodization: {
        ...plan.periodization,
        microcycles: plan.periodization.microcycles.map((m, idx) =>
          idx === plan.periodization.currentWeek - 1
            ? {
                ...m,
                phase: 'Descarga',
                objective: 'Descarga activada por Performance Analyzer para disipar fatiga acumulada',
                targetRpeRange: '6.0 – 6.5',
                isDeload: true,
              }
            : m
        ),
      },
      rationaleSummary: `${plan.rationaleSummary} [Ajuste aplicado: Descarga de volumen (-40% series, RIR 3) para restaurar rendimiento.]`,
    };
  }

  if (patch.type === 'reduce_volume') {
    return {
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((day) => ({
        ...day,
        exercises: day.exercises.map((ex, i) => ({
          ...ex,
          sets: i > 1 ? Math.max(2, ex.sets - 1) : ex.sets,
        })),
      })),
      rationaleSummary: `${plan.rationaleSummary} [Ajuste aplicado: Reducción selectiva de series accesorias para eliminar volumen innecesario.]`,
    };
  }

  if (patch.type === 'swap_stagnant_variant' && patch.targetExerciseId) {
    const currentDef = EXERCISE_LIBRARY.find((e) => e.id === patch.targetExerciseId);
    const replacementDef = currentDef
      ? EXERCISE_LIBRARY.find(
          (e) =>
            e.id !== currentDef.id &&
            e.primaryMuscle === currentDef.primaryMuscle &&
            currentDef.alternatives.some((alt) => alt.toLowerCase().includes(e.name.toLowerCase().split(' ')[0]))
        ) ||
        EXERCISE_LIBRARY.find((e) => e.id !== currentDef.id && e.primaryMuscle === currentDef.primaryMuscle)
      : undefined;

    if (!replacementDef) return plan;

    return {
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((day) => ({
        ...day,
        exercises: day.exercises.map((ex) =>
          ex.exerciseId === patch.targetExerciseId
            ? {
                ...ex,
                exerciseId: replacementDef.id,
                name: replacementDef.name,
                technique: replacementDef.technique,
                commonErrors: replacementDef.commonErrors,
                alternatives: replacementDef.alternatives,
                rationale: `Rotación biomecánica desde ${ex.name} para superar estancamiento mediante nuevo perfil de resistencia.`,
              }
            : ex
        ),
      })),
      rationaleSummary: `${plan.rationaleSummary} [Ajuste aplicado: Rotación de ejercicio estancado hacia ${replacementDef.name}.]`,
    };
  }

  return plan;
}
