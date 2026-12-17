import {
  NutritionRecoveryEntry,
  PlannedExercise,
  ProgressionRecommendation,
  WorkoutSessionLog,
} from '../types/athletic';

function roundTo25(value: number): number {
  return Math.max(2.5, Math.round(value / 2.5) * 2.5);
}

export function evaluateExerciseProgression(
  exercise: PlannedExercise,
  workoutLogs: WorkoutSessionLog[],
  recoveryLogs: NutritionRecoveryEntry[]
): ProgressionRecommendation {
  // Collect chronological appearances of this exercise (completed sessions)
  const appearances: Array<{
    date: string;
    weights: number[];
    reps: number[];
    rirs: number[];
    techniqueScore?: number;
  }> = [];

  const sortedLogs = [...workoutLogs]
    .filter((l) => l.completed)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const session of sortedLogs) {
    const exLog = session.exercises.find(
      (e) =>
        e.exerciseId === exercise.exerciseId ||
        e.exerciseName.toLowerCase() === exercise.name.toLowerCase()
    );
    if (!exLog) continue;
    const completedSets = exLog.sets.filter((s) => s.completed);
    if (completedSets.length === 0) continue;

    appearances.push({
      date: session.date,
      weights: completedSets.map((s) => s.weightKg),
      reps: completedSets.map((s) => s.reps),
      rirs: completedSets.map((s) => s.rir),
      techniqueScore: exLog.techniqueScore,
    });
  }

  if (appearances.length === 0) {
    return {
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.name,
      action: 'maintain',
      currentWeightKg: exercise.recommendedWeightKg,
      recommendedWeightKg: exercise.recommendedWeightKg,
      recentHistorySummary: 'Sin sesiones previas registradas',
      recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMax}`,
      confidence: 'Baja',
      justification:
        'Carga inicial estimada según perfil y nivel de experiencia. Prioriza ejecución técnica limpia dejando 1–2 repeticiones en reserva (RIR) para calibrar tu línea base.',
    };
  }

  const latest = appearances[appearances.length - 1];
  const latestMaxWeight = Math.max(...latest.weights);
  const latestRepsStr = latest.reps.join(', ');
  const avgRir = latest.rirs.reduce((a, b) => a + b, 0) / latest.rirs.length;
  const allSetsAtTopOfRange = latest.reps.every((r) => r >= exercise.repRangeMax);
  const allSetsAtBottomOfRange = latest.reps.every((r) => r >= exercise.repRangeMin);

  // Check recovery context (last 3 entries)
  const recentRec = recoveryLogs.slice(-3);
  const avgSleep =
    recentRec.length > 0
      ? recentRec.reduce((a, b) => a + b.sleepHours, 0) / recentRec.length
      : 7.5;
  const avgFatigue =
    recentRec.length > 0
      ? recentRec.reduce((a, b) => a + b.muscleFatigue, 0) / recentRec.length
      : 2.5;

  const poorTechnique = latest.techniqueScore !== undefined && latest.techniqueScore <= 2;
  const recoveryCompromised = avgSleep < 6.0 || avgFatigue >= 4.2;

  // Format concise recent trend (up to 3 sessions)
  const historySummary = appearances
    .slice(-3)
    .map((a) => `${Math.max(...a.weights)} kg (${a.reps.join(',')})`)
    .join(' → ');

  // Check for regression over last 2-3 sessions
  if (appearances.length >= 2) {
    const prev = appearances[appearances.length - 2];
    const prevTotalReps = prev.reps.reduce((a, b) => a + b, 0);
    const latestTotalReps = latest.reps.reduce((a, b) => a + b, 0);
    const prevWeight = Math.max(...prev.weights);

    if (latestMaxWeight <= prevWeight && latestTotalReps <= prevTotalReps - 4 && avgRir <= 0.5) {
      const deloadWeight = roundTo25(latestMaxWeight * 0.9);
      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.name,
        action: 'deload',
        currentWeightKg: latestMaxWeight,
        recommendedWeightKg: deloadWeight,
        recentHistorySummary: historySummary,
        recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMax}`,
        confidence: 'Alta',
        justification: `Caída significativa de rendimiento (${prevTotalReps} → ${latestTotalReps} reps totales con RIR ${avgRir.toFixed(1)}). Se recomienda descarga táctica (-10%) para disipar fatiga acumulada antes de volver a progresar.`,
      };
    }
  }

  // Case 1: Top of rep range achieved across all sets!
  if (allSetsAtTopOfRange) {
    if (poorTechnique) {
      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.name,
        action: 'maintain',
        currentWeightKg: latestMaxWeight,
        recommendedWeightKg: latestMaxWeight,
        recentHistorySummary: historySummary,
        recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMax}`,
        confidence: 'Alta',
        justification: `Alcanzaste ${latestRepsStr} reps con ${latestMaxWeight} kg, pero la puntuación técnica fue baja (${latest.techniqueScore}/5). NO se incrementa la carga hasta consolidar control excéntrico y rango completo.`,
      };
    }

    if (recoveryCompromised) {
      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.name,
        action: 'maintain',
        currentWeightKg: latestMaxWeight,
        recommendedWeightKg: latestMaxWeight,
        recentHistorySummary: historySummary,
        recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMax}`,
        confidence: 'Alta',
        justification: `Superaste el límite superior (${latestRepsStr} reps), pero tu recuperación actual está comprometida (sueño medio ${avgSleep.toFixed(1)}h, fatiga ${avgFatigue.toFixed(1)}/5). Mantén ${latestMaxWeight} kg esta sesión para consolidar sin sobreentrenar.`,
      };
    }

    if (avgRir < 0.5) {
      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.name,
        action: 'maintain',
        currentWeightKg: latestMaxWeight,
        recommendedWeightKg: latestMaxWeight,
        recentHistorySummary: historySummary,
        recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMax}`,
        confidence: 'Media',
        justification: `Completaste ${latestRepsStr} reps al límite del fallo absoluto (RIR ~0). Repite ${latestMaxWeight} kg buscando terminar con 1–2 RIR de margen técnico antes de subir peso.`,
      };
    }

    // Genuine readiness to progress!
    const increment = latestMaxWeight >= 80 ? 5 : 2.5;
    const nextWeight = latestMaxWeight === 0 ? 5 : roundTo25(latestMaxWeight + increment);
    return {
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.name,
      action: 'increase',
      currentWeightKg: latestMaxWeight,
      recommendedWeightKg: nextWeight,
      recentHistorySummary: historySummary,
      recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMin + 2}`,
      confidence: 'Alta',
      justification: `Progresión sólida (${historySummary}) alcanzando el techo de ${exercise.repRangeMax} reps en todas las series con RIR medio ${avgRir.toFixed(1)} y recuperación adecuada. Incremento recomendado de +${increment} kg reiniciando en ${exercise.repRangeMin}–${exercise.repRangeMin + 2} reps.`,
    };
  }

  // Case 2: Within range — push double progression reps before weight
  if (allSetsAtBottomOfRange) {
    return {
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.name,
      action: 'adjust_reps',
      currentWeightKg: latestMaxWeight,
      recommendedWeightKg: latestMaxWeight,
      recentHistorySummary: historySummary,
      recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMax}`,
      confidence: 'Alta',
      justification: `Última sesión: ${latestRepsStr} reps con ${latestMaxWeight} kg. Mantén la carga actual e intenta sumar +1 repetición en las series más cortas hasta completar ${exercise.repRangeMax} reps en todas antes de subir peso.`,
    };
  }

  // Case 3: Below min rep range -> load slightly too heavy
  const reducedWeight = latestMaxWeight > 5 ? roundTo25(latestMaxWeight * 0.925) : latestMaxWeight;
  return {
    exerciseId: exercise.exerciseId,
    exerciseName: exercise.name,
    action: 'adjust_reps',
    currentWeightKg: latestMaxWeight,
    recommendedWeightKg: reducedWeight,
    recentHistorySummary: historySummary,
    recommendedRepRange: `${exercise.repRangeMin}–${exercise.repRangeMax}`,
    confidence: 'Media',
    justification: `Las repeticiones (${latestRepsStr}) quedaron por debajo del rango objetivo (${exercise.repRangeMin}–${exercise.repRangeMax}). Ajusta ligeramente a ${reducedWeight} kg para acumular volumen efectivo con técnica sólida.`,
  };
}
