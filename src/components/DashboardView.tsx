import React, { useMemo, useState } from 'react';
import {
  Play,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  HeartPulse,
  Dumbbell,
  Scale,
} from 'lucide-react';
import {
  AthleticAppState,
  NutritionRecoveryEntry,
  StagnationFinding,
  WorkoutSessionLog,
} from '../types/athletic';
import { TrendLineChart, VolumeBarChart } from './Charts';
import { calculateNutritionTargets, computePeriodComparisons } from '../engines/anthropometryEngine';
import { analyzePerformance } from '../engines/performanceAnalyzer';
import { GlossaryHint } from './GlossaryHint';
import { getChartThemeColors } from '../utils/theme';

interface DashboardViewProps {
  state: AthleticAppState;
  onStartWorkout: (dayId: string) => void;
  onNavigate: (tab: 'dashboard' | 'live' | 'plan' | 'analyzer' | 'body' | 'profile') => void;
  onQuickRecoverySave?: (entry: NutritionRecoveryEntry) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onStartWorkout,
  onNavigate,
  onQuickRecoverySave,
}) => {
  const [chartRange, setChartRange] = useState<'4w' | 'all'>('all');
  const latestNR = state.nutritionRecovery[state.nutritionRecovery.length - 1];
  const [quickSleep, setQuickSleep] = useState<number>(latestNR?.sleepHours ?? state.profile.sleepHoursAvg);
  const [quickEnergy, setQuickEnergy] = useState<1 | 2 | 3 | 4 | 5>(latestNR?.energyLevel ?? 4);
  const [quickFatigue, setQuickFatigue] = useState<1 | 2 | 3 | 4 | 5>(latestNR?.muscleFatigue ?? 2);
  const [checkInSaved, setCheckInSaved] = useState<boolean>(false);

  const completedLogs = useMemo(
    () =>
      [...state.workoutLogs]
        .filter((l) => l.completed)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [state.workoutLogs]
  );

  const latestMeasurement = useMemo(() => {
    if (state.measurements.length === 0) return null;
    return [...state.measurements].sort((a, b) => a.date.localeCompare(b.date)).slice(-1)[0];
  }, [state.measurements]);

  const comparisons = useMemo(
    () => computePeriodComparisons(state.measurements, state.profile.sex),
    [state.measurements, state.profile.sex]
  );
  const weeklyComp = comparisons.find((c) => c.periodLabel === 'Semanal');

  const findings: StagnationFinding[] = useMemo(
    () =>
      analyzePerformance(
        state.profile,
        state.plan,
        state.workoutLogs,
        state.measurements,
        state.nutritionRecovery
      ),
    [state]
  );

  const nutritionTargets = useMemo(() => calculateNutritionTargets(state.profile), [state.profile]);

  const handleSaveQuickCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onQuickRecoverySave) return;
    onQuickRecoverySave({
      id: `nr_quick_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      caloriesKcal: latestNR?.caloriesKcal ?? nutritionTargets.targetCaloriesKcal,
      proteinG: latestNR?.proteinG ?? Math.round((nutritionTargets.proteinGramsMin + nutritionTargets.proteinGramsMax) / 2),
      hydrationLiters: latestNR?.hydrationLiters ?? nutritionTargets.hydrationLiters,
      sleepHours: quickSleep,
      energyLevel: quickEnergy,
      stressLevel: latestNR?.stressLevel ?? 2,
      muscleFatigue: quickFatigue,
      muscleSoreness: latestNR?.muscleSoreness ?? 2,
      notes: 'Check-in rápido desde Inicio.',
    });
    setCheckInSaved(true);
  };

  // Weekly adherence over last 7 days from latest log or current date
  const weeklyAdherencePct = useMemo(() => {
    const refDate =
      completedLogs.length > 0
        ? new Date(completedLogs[completedLogs.length - 1].date)
        : new Date();
    const sevenDaysAgo = refDate.getTime() - 7 * 24 * 60 * 60 * 1000;
    const doneLast7 = completedLogs.filter((l) => new Date(l.date).getTime() >= sevenDaysAgo).length;
    return Math.min(100, Math.round((doneLast7 / Math.max(1, state.profile.weeklyDays)) * 100));
  }, [completedLogs, state.profile.weeklyDays]);

  // Planned weekly total tonnage / sets
  const muscleVolume = useMemo(() => {
    const map = new Map<string, number>();
    for (const day of state.plan.days) {
      for (const ex of day.exercises) {
        map.set(ex.primaryMuscle, (map.get(ex.primaryMuscle) || 0) + ex.sets);
      }
    }
    return Array.from(map.entries())
      .map(([muscle, sets]) => ({ muscle, sets }))
      .sort((a, b) => b.sets - a.sets);
  }, [state.plan]);

  const totalWeeklySets = muscleVolume.reduce((acc, m) => acc + m.sets, 0);

  // Strength progression (estimated 1RM via Epley of top compound lift per session)
  const strengthSeries = useMemo(() => {
    const logsSlice = chartRange === '4w' ? completedLogs.slice(-8) : completedLogs;
    return logsSlice.map((session) => {
      let bestE1RM = 0;
      let totalTonnage = 0;
      for (const ex of session.exercises) {
        for (const s of ex.sets) {
          if (!s.completed) continue;
          totalTonnage += s.weightKg * s.reps;
          const e1rm = s.weightKg * (1 + s.reps / 30);
          if (e1rm > bestE1RM) bestE1RM = e1rm;
        }
      }
      return {
        label: session.date.slice(5),
        value: Number(bestE1RM.toFixed(1)),
        secondaryValue: Math.round(totalTonnage),
      };
    });
  }, [completedLogs, chartRange]);

  const bodySeries = useMemo(() => {
    const sorted = [...state.measurements].sort((a, b) => a.date.localeCompare(b.date));
    const slice = chartRange === '4w' ? sorted.slice(-4) : sorted;
    return slice.map((m) => ({
      label: m.date.slice(5),
      value: m.weightKg,
      secondaryValue: m.waistCm,
    }));
  }, [state.measurements, chartRange]);

  const nextWorkoutDay = useMemo(() => {
    if (state.plan.days.length === 0) return null;
    if (completedLogs.length === 0) return state.plan.days[0];
    const lastDayId = completedLogs[completedLogs.length - 1].dayId;
    const idx = state.plan.days.findIndex((d) => d.id === lastDayId);
    return state.plan.days[(idx + 1) % state.plan.days.length];
  }, [state.plan.days, completedLogs]);

  const currentMicrocycle =
    state.plan.periodization.microcycles[state.plan.periodization.currentWeek - 1] ||
    state.plan.periodization.microcycles[0];

  const avgSleepRecent = useMemo(() => {
    const rec = state.nutritionRecovery.slice(-5);
    if (rec.length === 0) return state.profile.sleepHoursAvg;
    return Number((rec.reduce((a, b) => a + b.sleepHours, 0) / rec.length).toFixed(1));
  }, [state.nutritionRecovery, state.profile.sleepHoursAvg]);

  const topAlert = findings[0];
  const chartColors = getChartThemeColors(state.profile.sex);
  const sexLabel =
    state.profile.sex === 'femenino'
      ? 'Mujer'
      : state.profile.sex === 'masculino'
      ? 'Hombre'
      : 'Personalizado';

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-xl border border-white/10 bg-[var(--t-card)]">
        <img
          src="/src/assets/images/athletic_studio_barbell_1797477733157.jpg"
          alt="Entrenamiento de fuerza de alto rendimiento"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[var(--t-bg)] via-[var(--t-bg)]/85 to-[var(--t-bg)]/40"
        />
        <div className="relative z-10 p-6 lg:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs text-slate-400 font-medium">
              Hola, {state.profile.name} ({sexLabel}) · {state.plan.splitName} · Semana{' '}
              {state.plan.periodization.currentWeek} de{' '}
              {state.plan.periodization.mesocycleDurationWeeks} ({currentMicrocycle?.phase})
            </div>
            <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-white text-balance">
              {nextWorkoutDay ? nextWorkoutDay.title : 'Planificación Personalizada'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              {currentMicrocycle?.objective}. Enfoque prioritario:{' '}
              {state.profile.priorityMuscles.length > 0
                ? state.profile.priorityMuscles.join(', ')
                : 'equilibrio corporal completo'}
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {nextWorkoutDay && (
              <button
                type="button"
                onClick={() => onStartWorkout(nextWorkoutDay.id)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-sm hover:bg-[var(--t-accent-hover)] transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Iniciar Entreno Hoy
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('plan')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/15 bg-[var(--t-card)]/90 text-slate-200 text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
            >
              Ver Mesociclo
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
          <div className="text-xs text-slate-400">Peso Actual / Cintura</div>
          <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-white whitespace-nowrap">
              {latestMeasurement?.weightKg ?? state.profile.currentWeightKg} kg
            </span>
            {latestMeasurement && latestMeasurement.waistCm > 0 && (
              <span className="text-xs text-slate-400 whitespace-nowrap">
                · {latestMeasurement.waistCm} cm
              </span>
            )}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {weeklyComp
              ? `Semanal: ${weeklyComp.weightDeltaKg >= 0 ? '+' : ''}${weeklyComp.weightDeltaKg} kg / ${weeklyComp.waistDeltaCm >= 0 ? '+' : ''}${weeklyComp.waistDeltaCm} cm`
              : state.measurements.length === 0
              ? 'Sin perímetros aún · Registra en Medidas'
              : 'Registra 2 medidas para tendencia'}
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
          <div className="text-xs text-slate-400">Cumplimiento Semanal</div>
          <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-[var(--t-accent)] whitespace-nowrap">
              {weeklyAdherencePct}%
            </span>
            <span className="text-xs text-slate-400 whitespace-nowrap">
              · {state.profile.weeklyDays} días/sem
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {completedLogs.length} sesiones completadas en total
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
          <div className="text-xs text-slate-400">Volumen Programado</div>
          <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-white whitespace-nowrap">
              {totalWeeklySets} series
            </span>
            <span className="text-xs text-slate-400 whitespace-nowrap">
              · RPE {currentMicrocycle?.targetRpeRange}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Distribuidas en {state.plan.days.length} sesiones semanales
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
          <div className="text-xs text-slate-400">Recuperación Media</div>
          <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-[var(--t-secondary)] whitespace-nowrap">
              {avgSleepRecent} h
            </span>
            <span className="text-xs text-slate-400 whitespace-nowrap">sueño/noche</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Meta diaria: {nutritionTargets.targetCaloriesKcal} kcal · {nutritionTargets.proteinGramsMin}–{nutritionTargets.proteinGramsMax}g prot
          </div>
        </div>
      </section>

      {/* Integrated Guided Daily Flow: Check-in -> Train -> Track */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Step 1: Quick Recovery Check-in */}
        <form
          onSubmit={handleSaveQuickCheckIn}
          className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--t-secondary)] inline-flex items-center gap-1.5">
              <HeartPulse className="w-3.5 h-3.5" />
              1. Check-in de Hoy (15 seg)
            </span>
            {checkInSaved && <span className="text-[11px] text-[var(--t-accent)]">Guardado</span>}
          </div>
          <p className="text-xs text-slate-400">
            Cuéntale al sistema cómo dormiste y cuánta fatiga sientes para ajustar tus subidas de peso.
          </p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label htmlFor="dash-sleep" className="block text-slate-400 mb-1">
                Sueño (h)
              </label>
              <input
                id="dash-sleep"
                type="number"
                step="0.5"
                min="3"
                max="12"
                value={quickSleep}
                onChange={(e) => {
                  setCheckInSaved(false);
                  setQuickSleep(Number(e.target.value));
                }}
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1.5 text-white font-mono"
              />
            </div>
            <div>
              <label htmlFor="dash-energy" className="block text-slate-400 mb-1">
                Energía (1–5)
              </label>
              <select
                id="dash-energy"
                value={quickEnergy}
                onChange={(e) => {
                  setCheckInSaved(false);
                  setQuickEnergy(Number(e.target.value) as 1 | 2 | 3 | 4 | 5);
                }}
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1.5 text-white font-mono"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}/5
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dash-fatigue" className="block text-slate-400 mb-1">
                Fatiga (1–5)
              </label>
              <select
                id="dash-fatigue"
                value={quickFatigue}
                onChange={(e) => {
                  setCheckInSaved(false);
                  setQuickFatigue(Number(e.target.value) as 1 | 2 | 3 | 4 | 5);
                }}
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1.5 text-white font-mono"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}/5
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            Guardar Check-in de Hoy
          </button>
        </form>

        {/* Step 2: Today's Workout Preview */}
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--t-accent)] inline-flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5" />
              2. Tu Entreno Sugerido Hoy
            </div>
            <div className="text-sm font-semibold text-white">
              {nextWorkoutDay ? nextWorkoutDay.title : 'Rutina Personalizada'}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {nextWorkoutDay
                ? `${nextWorkoutDay.exercises.length} ejercicios principales · ~${nextWorkoutDay.estimatedMinutes} min${
                    nextWorkoutDay.cardio ? ` + ${nextWorkoutDay.cardio.durationMin} min de ${nextWorkoutDay.cardio.type}` : ''
                  }`
                : 'Configura tus días en Planificación.'}
            </p>
          </div>
          {nextWorkoutDay && (
            <button
              type="button"
              onClick={() => onStartWorkout(nextWorkoutDay.id)}
              className="w-full py-2.5 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] text-xs font-semibold hover:bg-[var(--t-accent-hover)] cursor-pointer"
            >
              Ir a Registrar Series en Vivo
            </button>
          )}
        </div>

        {/* Step 3: Body & Coach Quick Action */}
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-[var(--t-secondary)]" />
              3. Seguimiento Corporal y Diagnóstico
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Registra tus medidas corporales semanalmente o revisa si hay alguna meseta detectada en tus cargas.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('body')}
              className="py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Medidas y Dieta
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Analizar Progreso
            </button>
          </div>
        </div>
      </section>

      {/* Plain-language Glossary Helper */}
      <GlossaryHint variant="all" />

      {/* Coach Critical Finding Banner */}
      {topAlert && (
        <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              {topAlert.severity === 'high' ? (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
              )}
              <span>Performance Analyzer · Confianza: {topAlert.confidenceLevel}</span>
            </div>
            <h2 className="text-base font-semibold text-white">{topAlert.problemDetected}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{topAlert.evidenceFound}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analyzer')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            Abrir Diagnóstico Completo
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* Charts Header Filter */}
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-semibold text-white">Tendencias y Evolución</h2>
        <div className="flex items-center gap-1 p-1 bg-[var(--t-card)] border border-white/10 rounded-lg">
          <button
            type="button"
            onClick={() => setChartRange('4w')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartRange === '4w'
                ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Reciente
          </button>
          <button
            type="button"
            onClick={() => setChartRange('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartRange === 'all'
                ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Histórico completo
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TrendLineChart
          title="Evolución de Fuerza (1RM Estimado) y Tonelaje"
          subtitle="Progresión sesión a sesión de tu mejor marca técnica"
          data={strengthSeries}
          primaryLabel="1RM Est."
          primaryUnit="kg"
          secondaryLabel="Tonelaje"
          secondaryUnit="kg"
          accentColor={chartColors.accentColor}
          secondaryColor={chartColors.secondaryColor}
        />
        <TrendLineChart
          title="Peso Corporal vs Cintura (Recomposición)"
          subtitle="Evaluación cruzada para distinguir masa/glucógeno de tejido adiposo"
          data={bodySeries}
          primaryLabel="Peso"
          primaryUnit="kg"
          secondaryLabel="Cintura"
          secondaryUnit="cm"
          accentColor={chartColors.accentColor}
          secondaryColor={chartColors.secondaryColor}
        />
      </section>

      {/* Volume Distribution + Recent Sessions Calendar */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VolumeBarChart
          data={muscleVolume}
          accentColor={chartColors.accentColor}
          secondaryColor={chartColors.secondaryColor}
        />

        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-100">Calendario de Entrenamientos</h3>
              <p className="text-xs text-slate-400 mt-0.5">Últimas sesiones registradas en tu historial</p>
            </div>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>

          {completedLogs.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Aún no hay sesiones registradas. Inicia tu primer entreno hoy.
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {[...state.workoutLogs]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 6)
                .map((log: WorkoutSessionLog) => {
                  const setsDone = log.exercises.reduce(
                    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
                    0
                  );
                  return (
                    <div key={log.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-100 truncate">{log.dayTitle}</div>
                        <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                          {log.date} · {log.durationMinutes} min · {setsDone} series · RPE {log.sessionRpe}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                          log.completed ? 'text-[var(--t-accent)]' : 'text-amber-400'
                        }`}
                      >
                        {log.completed ? 'Completado' : 'Parcial'}
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
