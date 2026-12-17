import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  ArrowLeftRight,
} from 'lucide-react';
import {
  AthleticAppState,
  ExerciseSessionLog,
  PlannedExercise,
  WorkoutSessionLog,
  WorkoutSetLog,
} from '../types/athletic';
import { evaluateExerciseProgression } from '../engines/progressionEngine';
import { EXERCISE_LIBRARY } from '../data/exerciseLibrary';
import { GlossaryHint } from './GlossaryHint';

interface LiveWorkoutViewProps {
  state: AthleticAppState;
  initialDayId?: string;
  onSaveSession: (session: WorkoutSessionLog) => void;
  onSwapExerciseInPlan: (dayId: string, exerciseId: string, newExerciseName: string) => void;
}

export const LiveWorkoutView: React.FC<LiveWorkoutViewProps> = ({
  state,
  initialDayId,
  onSaveSession,
  onSwapExerciseInPlan,
}) => {
  const [selectedDayId, setSelectedDayId] = useState<string>(
    initialDayId && state.plan.days.some((d) => d.id === initialDayId)
      ? initialDayId
      : state.plan.days[0]?.id || ''
  );

  const selectedDay = useMemo(
    () => state.plan.days.find((d) => d.id === selectedDayId) || state.plan.days[0],
    [state.plan.days, selectedDayId]
  );

  // Build initial editable sets from selected day + progression recommendations
  const buildDraftExercises = (dayId: string): ExerciseSessionLog[] => {
    const day = state.plan.days.find((d) => d.id === dayId) || state.plan.days[0];
    if (!day) return [];
    return day.exercises.map((ex) => {
      const rec = evaluateExerciseProgression(ex, state.workoutLogs, state.nutritionRecovery);
      const defaultReps = ex.repRangeMin;
      const sets: WorkoutSetLog[] = Array.from({ length: ex.sets }, (_, i) => ({
        setNumber: i + 1,
        weightKg: rec.recommendedWeightKg,
        reps: defaultReps,
        rir: ex.targetRir,
        completed: false,
      }));
      return {
        exerciseId: ex.exerciseId,
        exerciseName: ex.name,
        primaryMuscle: ex.primaryMuscle,
        modality: ex.modality,
        sets,
        techniqueScore: 4,
      };
    });
  };

  const [draftExercises, setDraftExercises] = useState<ExerciseSessionLog[]>(() =>
    buildDraftExercises(selectedDayId)
  );
  const [expandedInfo, setExpandedInfo] = useState<Record<string, boolean>>({});
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(true);
  const [sessionRpe, setSessionRpe] = useState<number>(8);
  const [observations, setObservations] = useState<string>('');
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(
    selectedDay?.estimatedMinutes || 60
  );
  const [cardioDone, setCardioDone] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Rest timer state
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [restTimerRunning, setRestTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!restTimerRunning || restSecondsLeft <= 0) {
      if (restSecondsLeft <= 0 && restTimerRunning) setRestTimerRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setRestSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restTimerRunning, restSecondsLeft]);

  const handleSelectDay = (dayId: string) => {
    setSelectedDayId(dayId);
    setDraftExercises(buildDraftExercises(dayId));
    const day = state.plan.days.find((d) => d.id === dayId);
    setElapsedMinutes(day?.estimatedMinutes || 60);
    setSavedNotice(null);
  };

  const getPreviousSessionForExercise = (exId: string, exName: string) => {
    const sorted = [...state.workoutLogs]
      .filter((l) => l.completed)
      .sort((a, b) => b.date.localeCompare(a.date));
    for (const log of sorted) {
      const found = log.exercises.find(
        (e) => e.exerciseId === exId || e.exerciseName.toLowerCase() === exName.toLowerCase()
      );
      if (found) {
        return { date: log.date, sets: found.sets };
      }
    }
    return null;
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: keyof WorkoutSetLog,
    value: number | boolean
  ) => {
    setDraftExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, j) => (j === setIdx ? { ...s, [field]: value } : s)),
        };
      })
    );

    if (field === 'completed' && value === true && selectedDay) {
      const planned = selectedDay.exercises[exIdx];
      if (planned) {
        setRestSecondsLeft(planned.restSeconds);
        setRestTimerRunning(true);
      }
    }
  };

  const addSet = (exIdx: number) => {
    setDraftExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1] || {
          setNumber: 0,
          weightKg: 20,
          reps: 10,
          rir: 2,
          completed: false,
        };
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              ...last,
              setNumber: ex.sets.length + 1,
              completed: false,
            },
          ],
        };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setDraftExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length <= 1) return ex;
        const nextSets = ex.sets
          .filter((_, j) => j !== setIdx)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        return { ...ex, sets: nextSets };
      })
    );
  };

  const updateTechniqueScore = (exIdx: number, score: 1 | 2 | 3 | 4 | 5) => {
    setDraftExercises((prev) =>
      prev.map((ex, i) => (i === exIdx ? { ...ex, techniqueScore: score } : ex))
    );
  };

  const handleSwapAlternative = (planned: PlannedExercise, altName: string) => {
    if (!selectedDay) return;
    onSwapExerciseInPlan(selectedDay.id, planned.exerciseId, altName);
    const matchedDef = EXERCISE_LIBRARY.find(
      (e) => e.name.toLowerCase() === altName.toLowerCase()
    );
    setDraftExercises((prev) =>
      prev.map((ex) =>
        ex.exerciseId === planned.exerciseId
          ? {
              ...ex,
              exerciseId: matchedDef?.id || `alt_${Date.now()}`,
              exerciseName: altName,
            }
          : ex
      )
    );
  };

  const handleSaveWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay) return;

    const todayStr = new Date().toISOString().slice(0, 10);
    const newSession: WorkoutSessionLog = {
      id: `w_${Date.now()}`,
      date: todayStr,
      dayId: selectedDay.id,
      dayTitle: selectedDay.title,
      completed: sessionCompleted,
      durationMinutes: elapsedMinutes,
      exercises: draftExercises,
      cardioLog: selectedDay.cardio
        ? {
            type: selectedDay.cardio.type,
            equipment: selectedDay.cardio.equipment,
            durationMin: selectedDay.cardio.durationMin,
            completed: cardioDone,
          }
        : undefined,
      sessionRpe,
      observations: observations.trim() || 'Sesión registrada en tiempo real.',
    };

    onSaveSession(newSession);
    setSavedNotice(
      `Sesión "${selectedDay.title}" guardada correctamente. El motor de sobrecarga progresiva ya actualizó tus cargas recomendadas para la próxima semana.`
    );
    setObservations('');
  };

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!selectedDay) {
    return (
      <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-8 text-center text-slate-400">
        No hay días configurados en el plan actual.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Day Switcher + Rest Timer */}
      <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <label htmlFor="day-selector" className="block text-xs text-slate-400 font-medium">
            Sesión Activa
          </label>
          <select
            id="day-selector"
            value={selectedDay.id}
            onChange={(e) => handleSelectDay(e.target.value)}
            className="bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-sm text-white font-medium focus:outline-none focus:border-[var(--t-accent)] min-h-[40px]"
          >
            {state.plan.days.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </div>

        {/* Rest Timer */}
        <div className="flex flex-wrap items-center gap-3 bg-[var(--t-inner)] border border-white/10 rounded-lg px-4 py-2.5">
          <Clock className="w-4 h-4 text-[var(--t-accent)]" />
          <div>
            <div className="text-[11px] text-slate-400">Cronómetro de descanso</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-white">
              {formatClock(restSecondsLeft)}
            </div>
          </div>
          <div className="flex items-center gap-1.5 ml-2">
            <button
              type="button"
              onClick={() => {
                if (restSecondsLeft === 0) setRestSecondsLeft(90);
                setRestTimerRunning((r) => !r);
              }}
              aria-label={restTimerRunning ? 'Pausar descanso' : 'Iniciar descanso'}
              className="px-2.5 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs text-white min-h-[36px] flex items-center gap-1 cursor-pointer"
            >
              {restTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {restTimerRunning ? 'Pausa' : 'Iniciar'}
            </button>
            <button
              type="button"
              onClick={() => setRestSecondsLeft((s) => s + 30)}
              className="px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs font-mono text-slate-300 min-h-[36px] cursor-pointer"
            >
              +30s
            </button>
            <button
              type="button"
              onClick={() => {
                setRestTimerRunning(false);
                setRestSecondsLeft(0);
              }}
              aria-label="Reiniciar cronómetro"
              className="p-2 rounded bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white min-h-[36px] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live session completion progress + Plain-language Glossary */}
      <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-300">
          Progreso de la sesión:{' '}
          <span className="font-mono font-semibold text-[var(--t-accent)]">
            {draftExercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.completed).length, 0)}
            {' / '}
            {draftExercises.reduce((acc, ex) => acc + ex.sets.length, 0)} series completadas
          </span>
        </div>
        <div className="text-[11px] text-slate-400">
          Al marcar cada serie completada se inicia automáticamente tu cronómetro de descanso.
        </div>
      </div>

      <GlossaryHint variant="training" label="¿Dudas con RIR o Tempo antes de empezar? Ver explicación rápida" />

      {savedNotice && (
        <div
          role="status"
          className="bg-[var(--t-card)] border border-[var(--t-accent)]/40 rounded-xl p-4 text-sm text-[var(--t-accent)]"
        >
          {savedNotice}
        </div>
      )}

      {/* Mobility Warmup Block if present */}
      {selectedDay.mobility && (
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-white">{selectedDay.mobility.title}</h2>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {selectedDay.mobility.durationMin} min
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {selectedDay.mobility.drills.map((drill) => (
              <div key={drill.name} className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3">
                <div className="text-xs font-semibold text-slate-200">{drill.name}</div>
                <div className="text-xs font-mono text-[var(--t-secondary)] mt-0.5">{drill.prescription}</div>
                <div className="text-xs text-slate-400 mt-1">{drill.rationale}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exercise Logging Form */}
      <form onSubmit={handleSaveWorkout} className="space-y-5">
        {draftExercises.map((exLog, exIdx) => {
          const planned = selectedDay.exercises[exIdx];
          const prev = getPreviousSessionForExercise(exLog.exerciseId, exLog.exerciseName);
          const rec = planned
            ? evaluateExerciseProgression(planned, state.workoutLogs, state.nutritionRecovery)
            : null;
          const isExpanded = Boolean(expandedInfo[exLog.exerciseId]);

          return (
            <div
              key={`${exLog.exerciseId}-${exIdx}`}
              className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4"
            >
              {/* Exercise Header */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    {exLog.primaryMuscle} ·{' '}
                    {exLog.modality === 'strength'
                      ? 'Fuerza'
                      : exLog.modality === 'hypertrophy'
                      ? 'Hipertrofia'
                      : 'Funcional'}
                    {planned && (
                      <>
                        {' '}
                        · Objetivo {planned.repRangeMin}–{planned.repRangeMax} reps · RIR{' '}
                        {planned.targetRir} · Tempo {planned.tempo}
                      </>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-white">{exLog.exerciseName}</h3>
                  {prev && (
                    <div className="text-xs font-mono tabular-nums text-slate-400">
                      Última vez ({prev.date}):{' '}
                      {prev.sets
                        .filter((s) => s.completed)
                        .map((s) => `${s.weightKg}kg×${s.reps}`)
                        .join(' · ')}
                    </div>
                  )}
                </div>

                {planned && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedInfo((prevMap) => ({
                        ...prevMap,
                        [exLog.exerciseId]: !prevMap[exLog.exerciseId],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
                  >
                    Técnica y Alternativas
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {/* Progression Engine Guidance */}
              {rec && (
                <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg px-4 py-3 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--t-accent)]">
                      Sugerencia de carga: {rec.recommendedWeightKg} kg ({rec.recommendedRepRange} reps)
                    </span>
                    <span className="font-mono text-slate-400">
                      Acción:{' '}
                      {rec.action === 'increase'
                        ? 'Subir carga'
                        : rec.action === 'deload'
                        ? 'Descarga'
                        : rec.action === 'adjust_reps'
                        ? 'Progresar reps'
                        : 'Mantener carga'}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{rec.justification}</p>
                </div>
              )}

              {/* Biomechanics Drawer */}
              {isExpanded && planned && (
                <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 space-y-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200">Técnica correcta: </span>
                    <span className="text-slate-300">{planned.technique}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-200">Errores frecuentes: </span>
                    <span className="text-slate-400">{planned.commonErrors.join(' · ')}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-200">Justificación fisiológica: </span>
                    <span className="text-slate-300">{planned.rationale}</span>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <span className="text-slate-400">Cambiar por alternativa biomecánica:</span>
                    {planned.alternatives.map((alt) => (
                      <button
                        key={alt}
                        type="button"
                        onClick={() => handleSwapAlternative(planned, alt)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/15 text-slate-200 border border-white/10 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        {alt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sets Table: Ejercicio | Serie | Peso | Repeticiones | RIR */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] text-slate-400">
                      <th className="py-2 pr-3 font-medium">Serie</th>
                      <th className="py-2 px-2 font-medium">Peso (kg)</th>
                      <th className="py-2 px-2 font-medium">Repeticiones</th>
                      <th className="py-2 px-2 font-medium">RIR</th>
                      <th className="py-2 pl-2 text-right font-medium">Completada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono tabular-nums text-sm">
                    {exLog.sets.map((setItem, setIdx) => (
                      <tr
                        key={setItem.setNumber}
                        className={setItem.completed ? 'bg-[var(--t-accent)]/5' : ''}
                      >
                        <td className="py-2.5 pr-3 text-slate-300">#{setItem.setNumber}</td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            aria-label={`${exLog.exerciseName} Serie ${setItem.setNumber} Peso kg`}
                            value={setItem.weightKg}
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'weightKg', Number(e.target.value))
                            }
                            className="w-20 bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-[var(--t-accent)]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            aria-label={`${exLog.exerciseName} Serie ${setItem.setNumber} Repeticiones`}
                            value={setItem.reps}
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'reps', Number(e.target.value))
                            }
                            className="w-20 bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-[var(--t-accent)]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            max="6"
                            aria-label={`${exLog.exerciseName} Serie ${setItem.setNumber} RIR`}
                            value={setItem.rir}
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'rir', Number(e.target.value))
                            }
                            className="w-16 bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-[var(--t-accent)]"
                          />
                        </td>
                        <td className="py-2 pl-2 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSetField(exIdx, setIdx, 'completed', !setItem.completed)
                              }
                              aria-label={`Marcar ${exLog.exerciseName} serie ${setItem.setNumber} como ${
                                setItem.completed ? 'pendiente' : 'completada'
                              }`}
                              className={`min-w-[40px] min-h-[38px] px-3 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                                setItem.completed
                                  ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)]'
                                  : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            {exLog.sets.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeSet(exIdx, setIdx)}
                                aria-label={`Eliminar serie ${setItem.setNumber} de ${exLog.exerciseName}`}
                                className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-white/5 min-h-[38px] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => addSet(exIdx)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 min-h-[36px] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Añadir Serie
                </button>

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>Calidad técnica:</span>
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      type="button"
                      onClick={() => updateTechniqueScore(exIdx, score as 1 | 2 | 3 | 4 | 5)}
                      className={`w-7 h-7 rounded font-mono text-xs cursor-pointer ${
                        exLog.techniqueScore === score
                          ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold'
                          : 'bg-[var(--t-inner)] text-slate-400 border border-white/10'
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* Cardio Prescription Card */}
        {selectedDay.cardio && (
          <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[var(--t-secondary)] font-medium">
                Bloque Cardiovascular · {selectedDay.cardio.type} · {selectedDay.cardio.equipment}
              </div>
              <div className="text-sm font-semibold text-white">
                {selectedDay.cardio.durationMin} min · {selectedDay.cardio.intensityDescription}
              </div>
              {selectedDay.cardio.targetHrMin && (
                <div className="text-xs font-mono text-slate-400">
                  Frecuencia cardíaca objetivo: {selectedDay.cardio.targetHrMin}–
                  {selectedDay.cardio.targetHrMax} lpm
                </div>
              )}
              <p className="text-xs text-slate-400">{selectedDay.cardio.rationale}</p>
            </div>
            <button
              type="button"
              onClick={() => setCardioDone((v) => !v)}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                cardioDone
                  ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)]'
                  : 'bg-white/5 text-slate-200 border border-white/15 hover:bg-white/10'
              }`}
            >
              {cardioDone ? 'Cardio Completado' : 'Marcar Cardio'}
            </button>
          </div>
        )}

        {/* Session Summary & Save */}
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
          <h3 className="text-base font-semibold text-white">Cierre de Sesión y Observaciones</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="session-duration" className="block text-xs text-slate-400 mb-1">
                Duración real (min)
              </label>
              <input
                id="session-duration"
                type="number"
                min="10"
                max="180"
                value={elapsedMinutes}
                onChange={(e) => setElapsedMinutes(Number(e.target.value))}
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label htmlFor="session-rpe" className="block text-xs text-slate-400 mb-1">
                RPE global de la sesión (1–10)
              </label>
              <input
                id="session-rpe"
                type="number"
                min="1"
                max="10"
                step="0.5"
                value={sessionRpe}
                onChange={(e) => setSessionRpe(Number(e.target.value))}
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono text-white"
              />
            </div>
            <div>
              <span className="block text-xs text-slate-400 mb-1">Estado del entrenamiento</span>
              <div className="flex items-center gap-1 p-1 bg-[var(--t-inner)] border border-white/10 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSessionCompleted(true)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded cursor-pointer ${
                    sessionCompleted ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)]' : 'text-slate-400'
                  }`}
                >
                  Completado
                </button>
                <button
                  type="button"
                  onClick={() => setSessionCompleted(false)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded cursor-pointer ${
                    !sessionCompleted ? 'bg-amber-400 text-[var(--t-accent-ink)]' : 'text-slate-400'
                  }`}
                >
                  Incompleto
                </button>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="session-obs" className="block text-xs text-slate-400 mb-1">
              Observaciones biomecánicas, sensaciones o fatiga
            </label>
            <textarea
              id="session-obs"
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Ej: Hip thrust 12,12,12 limpio en 60 kg; ligera molestia en hombro derecho en última serie..."
              className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[var(--t-accent)]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-sm hover:bg-[var(--t-accent-hover)] transition-colors min-h-[44px] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Finalizar y Guardar Entreno
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
