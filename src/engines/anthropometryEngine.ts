import {
  BiologicalSex,
  BodyMeasurementEntry,
  MeasurementComparison,
  NutritionTargets,
  UserProfile,
} from '../types/athletic';

export function calculateNutritionTargets(profile: UserProfile): NutritionTargets {
  const weight = profile.currentWeightKg || 70;
  const height = profile.heightCm || 172;
  const age = profile.age || 28;

  // Mifflin-St Jeor BMR adapted by biological sex
  const sexOffset = profile.sex === 'masculino' ? 5 : profile.sex === 'femenino' ? -161 : -78;
  const bmr = 10 * weight + 6.25 * height - 5 * age + sexOffset;

  const activityMap: Record<UserProfile['dailyActivity'], number> = {
    sedentario: 1.25,
    ligero: 1.38,
    moderado: 1.52,
    alto: 1.66,
    muy_alto: 1.8,
  };

  const trainingBonus = Math.min(0.18, (profile.weeklyDays || 4) * 0.025);
  const tdee = Math.round(bmr * (activityMap[profile.dailyActivity] + trainingBonus));

  const isFemale = profile.sex === 'femenino';
  let targetCalories = tdee;
  let guidanceNote = isFemale
    ? 'Calorías de mantenimiento calibradas para fisiología femenina: sostienen fuerza, salud hormonal y recomposición progresiva.'
    : 'Calorías de mantenimiento para sostener rendimiento de fuerza y recomposición corporal progresiva.';

  if (profile.primaryGoal === 'perdida_grasa') {
    const deficit = isFemale ? 300 : 380;
    targetCalories = Math.max(Math.round(bmr * 1.15), tdee - deficit);
    guidanceNote = isFemale
      ? 'Déficit moderado (~300 kcal) que protege masa magra, energía diaria y equilibrio hormonal sin dietas extremas.'
      : 'Déficit moderado (~380 kcal) diseñado para preservar masa magra, fuerza y adherencia sin dietas restrictivas.';
  } else if (profile.primaryGoal === 'ganancia_muscular') {
    const surplus = isFemale ? 180 : 240;
    targetCalories = tdee + surplus;
    guidanceNote = isFemale
      ? 'Superávit controlado (+180 kcal) adaptado para maximizar hipertrofia limpia minimizando acumulación adiposa.'
      : 'Superávit controlado (+240 kcal) para sostener hipertrofia minimizando acumulación innecesaria de grasa.';
  } else if (profile.primaryGoal === 'recomposicion') {
    targetCalories = tdee - (isFemale ? 75 : 100);
    guidanceNote =
      'Ligero ajuste normocalórico priorizando alta densidad proteica y sobrecarga progresiva.';
  }

  const proteinMin = Math.round(weight * (isFemale ? 1.6 : 1.7));
  const proteinMax = Math.round(weight * (isFemale ? 2.1 : 2.2));
  const hydrationLiters = Number(((weight * 35) / 1000 + 0.5).toFixed(1));

  return {
    estimatedTdeeKcal: tdee,
    targetCaloriesKcal: targetCalories,
    proteinGramsMin: proteinMin,
    proteinGramsMax: proteinMax,
    hydrationLiters,
    sleepHoursTarget: '7.5 – 8.5 h',
    guidanceNote,
  };
}

export function evaluateWaistToHipRatio(
  waistCm: number,
  hipCm: number,
  sex: BiologicalSex
): { ratio: number; label: string; detail: string; healthyLimit: number } {
  const safeHip = Math.max(40, hipCm || 95);
  const ratio = Number((waistCm / safeHip).toFixed(2));
  const healthyLimit = sex === 'femenino' ? 0.85 : 0.95;
  const athleticThreshold = sex === 'femenino' ? 0.78 : 0.88;

  if (ratio <= athleticThreshold) {
    return {
      ratio,
      label: 'Proporción atlética óptima',
      detail:
        sex === 'femenino'
          ? 'Referencia saludable en mujer ≤ 0.85 (óptimo ≤ 0.78).'
          : 'Referencia saludable en hombre ≤ 0.95 (óptimo ≤ 0.88).',
      healthyLimit,
    };
  }
  if (ratio <= healthyLimit) {
    return {
      ratio,
      label: 'Rango saludable',
      detail:
        sex === 'femenino'
          ? 'Dentro del rango saludable femenino (≤ 0.85).'
          : 'Dentro del rango saludable masculino (≤ 0.95).',
      healthyLimit,
    };
  }
  return {
    ratio,
    label: 'Margen de mejora en cintura',
    detail:
      sex === 'femenino'
        ? 'Por encima de 0.85 en mujer; prioriza recomposición gradual y control de cintura.'
        : 'Por encima de 0.95 en hombre; prioriza recomposición gradual y pasos diarios.',
    healthyLimit,
  };
}

function findClosestEntryDaysAgo(
  sorted: BodyMeasurementEntry[],
  latestDate: Date,
  targetDaysAgo: number
): BodyMeasurementEntry | null {
  if (sorted.length < 2) return null;
  const targetMs = latestDate.getTime() - targetDaysAgo * 24 * 60 * 60 * 1000;

  let best: BodyMeasurementEntry | null = null;
  let bestDiff = Infinity;

  // Never pick the very last entry as baseline
  for (let i = 0; i < sorted.length - 1; i++) {
    const entryMs = new Date(sorted[i].date).getTime();
    const diff = Math.abs(entryMs - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = sorted[i];
    }
  }
  return best;
}

export function interpretWeightAndMeasurements(
  baseline: BodyMeasurementEntry,
  latest: BodyMeasurementEntry,
  sex: BiologicalSex = 'masculino'
): string {
  const wDelta = Number((latest.weightKg - baseline.weightKg).toFixed(1));
  const waistDelta = Number((latest.waistCm - baseline.waistCm).toFixed(1));
  const abdomenDelta = Number((latest.abdomenCm - baseline.abdomenCm).toFixed(1));
  const gluteDelta = Number((latest.glutesCm - baseline.glutesCm).toFixed(1));
  const thighDelta = Number(
    (((latest.rightThighCm + latest.leftThighCm) / 2) - ((baseline.rightThighCm + baseline.leftThighCm) / 2)).toFixed(1)
  );

  if (wDelta > 0.2 && waistDelta <= 0 && abdomenDelta <= 0.2) {
    const contextHint =
      latest.contextFactor === 'ciclo_menstrual' && sex !== 'masculino'
        ? ' (contexto hormonal/ciclo menstrual registrado)'
        : latest.contextFactor === 'alta_hidratacion_glucogeno'
        ? ' (mayor carga de glucógeno e hidratación)'
        : '';
    return `Peso +${wDelta} kg con cintura (${waistDelta >= 0 ? '+' : ''}${waistDelta} cm) estable o a la baja${contextHint}. Fisiológicamente compatible con ganancia de masa muscular, reposición de glucógeno e hidratación intracelular — NO indica aumento de grasa.`;
  }

  if (wDelta >= -0.3 && wDelta <= 0.3 && waistDelta < -0.5 && (gluteDelta >= 0 || thighDelta >= 0)) {
    return `Recomposición corporal activa: el peso total apenas varió (${wDelta >= 0 ? '+' : ''}${wDelta} kg) mientras cintura bajó ${Math.abs(waistDelta)} cm y glúteos/muslos mantuvieron o ganaron volumen.`;
  }

  if (wDelta < -0.3 && waistDelta < -0.4) {
    return `Tendencia favorable de pérdida de grasa: descenso de ${Math.abs(wDelta)} kg acompañado de reducción de ${Math.abs(waistDelta)} cm en cintura.`;
  }

  if (wDelta > 0.6 && waistDelta > 0.8 && abdomenDelta > 0.8) {
    const hormonalClause =
      sex === 'femenino' ? 'retención digestiva puntual o fase lútea del ciclo' : 'retención digestiva o exceso puntual de sodio';
    return `Incremento paralelo de peso (+${wDelta} kg) y perímetro abdominal (+${abdomenDelta} cm). Si no corresponde a ${hormonalClause}, conviene moderar ligeramente el superávit calórico.`;
  }

  return `Evolución estable (Peso ${wDelta >= 0 ? '+' : ''}${wDelta} kg · Cintura ${waistDelta >= 0 ? '+' : ''}${waistDelta} cm). Evalúa la tendencia junto al rendimiento de cargas antes de ajustar la ingesta.`;
}

export function computePeriodComparisons(
  measurements: BodyMeasurementEntry[],
  sex: BiologicalSex = 'masculino'
): MeasurementComparison[] {
  if (measurements.length < 2) return [];
  const sorted = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  const latestDate = new Date(latest.date);

  const periods: Array<{ label: MeasurementComparison['periodLabel']; days: number }> = [
    { label: 'Semanal', days: 7 },
    { label: 'Mensual', days: 30 },
    { label: 'Trimestral', days: 90 },
  ];

  const results: MeasurementComparison[] = [];

  for (const p of periods) {
    const baseline = findClosestEntryDaysAgo(sorted, latestDate, p.days);
    if (!baseline) continue;

    const thighBaseline = (baseline.rightThighCm + baseline.leftThighCm) / 2;
    const thighLatest = (latest.rightThighCm + latest.leftThighCm) / 2;
    const armBaseline = (baseline.rightArmCm + baseline.leftArmCm) / 2;
    const armLatest = (latest.rightArmCm + latest.leftArmCm) / 2;

    results.push({
      periodLabel: p.label,
      startDate: baseline.date,
      endDate: latest.date,
      weightDeltaKg: Number((latest.weightKg - baseline.weightKg).toFixed(1)),
      waistDeltaCm: Number((latest.waistCm - baseline.waistCm).toFixed(1)),
      abdomenDeltaCm: Number((latest.abdomenCm - baseline.abdomenCm).toFixed(1)),
      glutesDeltaCm: Number((latest.glutesCm - baseline.glutesCm).toFixed(1)),
      thighAvgDeltaCm: Number((thighLatest - thighBaseline).toFixed(1)),
      armAvgDeltaCm: Number((armLatest - armBaseline).toFixed(1)),
      chestDeltaCm: Number((latest.chestCm - baseline.chestCm).toFixed(1)),
      physiologicalInterpretation: interpretWeightAndMeasurements(baseline, latest, sex),
    });
  }

  return results;
}
