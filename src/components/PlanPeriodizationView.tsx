import React, { useState } from 'react';
import { RefreshCw, Plus, Trash2, Play } from 'lucide-react';
import {
  AthleticAppState,
  CardioEquipment,
  CardioType,
  PlannedExercise,
} from '../types/athletic';
import { EXERCISE_LIBRARY } from '../data/exerciseLibrary';

interface PlanPeriodizationViewProps {
  state: AthleticAppState;
  onUpdateWeeklyDaysAndReorganize: (days: number, durationMin: number) => void;
  onUpdatePlan: (updater: (plan: AthleticAppState['plan']) => AthleticAppState['plan']) => void;
  onStartDay: (dayId: string) => void;
}

export const PlanPeriodizationView: React.FC<PlanPeriodizationViewProps> = ({
  state,
  onUpdateWeeklyDaysAndReorganize,
  onUpdatePlan,
  onStartDay,
}) => {
  const [daysInput, setDaysInput] = useState<number>(state.profile.weeklyDays);
  const [durationInput, setDurationInput] = useState<number>(state.profile.sessionDurationMin);
  const [addingToDayId, setAddingToDayId] = useState<string | null>(null);
  const [newExerciseChoice, setNewExerciseChoice] = useState<string>(EXERCISE_LIBRARY[0].id);

  const handleApplyScheduleChange = () => {
    onUpdateWeeklyDaysAndReorganize(daysInput, durationInput);
  };

  const handleChangeWeek = (weekNum: number) => {
    onUpdatePlan((plan) => ({
      ...plan,
      updatedAt: new Date().toISOString(),
      periodization: {
        ...plan.periodization,
        currentWeek: weekNum,
      },
    }));
  };

  const handleUpdateExerciseField = (
    dayId: string,
    exId: string,
    field: 'sets' | 'repRangeMin' | 'repRangeMax' | 'recommendedWeightKg',
    val: number
  ) => {
    onUpdatePlan((plan) => ({
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((d) =>
        d.id !== dayId
          ? d
          : {
              ...d,
              exercises: d.exercises.map((ex) =>
                ex.id === exId ? { ...ex, [field]: val } : ex
              ),
            }
      ),
    }));
  };

  const handleRemoveExercise = (dayId: string, exId: string) => {
    onUpdatePlan((plan) => ({
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((d) =>
        d.id !== dayId
          ? d
          : {
              ...d,
              exercises: d.exercises.filter((ex) => ex.id !== exId),
            }
      ),
    }));
  };

  const handleAddExerciseToDay = (dayId: string) => {
    const def = EXERCISE_LIBRARY.find((e) => e.id === newExerciseChoice);
    if (!def) return;
    const newPlanned: PlannedExercise = {
      id: `${def.id}_${Date.now()}`,
      exerciseId: def.id,
      name: def.name,
      primaryMuscle: def.primaryMuscle,
      secondaryMuscles: def.secondaryMuscles,
      modality: def.modality,
      sets: def.defaultSets,
      repRangeMin: def.repRangeMin,
      repRangeMax: def.repRangeMax,
      recommendedWeightKg: 20,
      restSeconds: def.restSeconds,
      tempo: def.tempo,
      targetRir: def.targetRir,
      targetRpe: def.targetRpe,
      technique: def.technique,
      commonErrors: def.commonErrors,
      alternatives: def.alternatives,
      rationale: def.physiologicalRationale,
    };

    onUpdatePlan((plan) => ({
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((d) =>
        d.id !== dayId ? d : { ...d, exercises: [...d.exercises, newPlanned] }
      ),
    }));
    setAddingToDayId(null);
  };

  const handleUpdateCardio = (
    dayId: string,
    type: CardioType,
    equipment: CardioEquipment,
    durationMin: number
  ) => {
    onUpdatePlan((plan) => ({
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((d) => {
        if (d.id !== dayId) return d;
        return {
          ...d,
          cardio: {
            id: d.cardio?.id || `cardio_${dayId}`,
            type,
            equipment,
            durationMin,
            intensityDescription:
              type === 'HIIT'
                ? 'Intervalos de alta intensidad (82–92% FCR)'
                : type === 'MISS'
                ? 'Ritmo aeróbico medio (68–78% FCR)'
                : 'Zona 2 constante (55–68% FCR)',
            targetHrMin: d.cardio?.targetHrMin,
            targetHrMax: d.cardio?.targetHrMax,
            rationale:
              d.cardio?.rationale ||
              'Cardio ajustado según disponibilidad semanal y capacidad de recuperación.',
          },
        };
      }),
    }));
  };

  const modalityLabel = (m: string) =>
    m === 'strength'
      ? 'Fuerza'
      : m === 'hypertrophy'
      ? 'Hipertrofia'
      : m === 'functional'
      ? 'Funcional'
      : m === 'cardio'
      ? 'Cardiovascular'
      : 'Movilidad y Recuperación';

  return (
    <div className="space-y-6">
      {/* Dynamic Reconfiguration Bar */}
      <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="text-xs text-slate-400">Personalización Total Sin Pérdida de Historial</div>
          <h2 className="font-display text-2xl font-bold text-white">{state.plan.splitName}</h2>
          <p className="text-xs text-slate-400 leading-relaxed">{state.plan.rationaleSummary}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="plan-days" className="block text-xs text-slate-400 mb-1">
              Días/semana (2–7)
            </label>
            <select
              id="plan-days"
              value={daysInput}
              onChange={(e) => setDaysInput(Number(e.target.value))}
              className="bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-sm text-white font-mono min-h-[40px]"
            >
              {[2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d} días
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="plan-duration" className="block text-xs text-slate-400 mb-1">
              Duración sesión
            </label>
            <select
              id="plan-duration"
              value={durationInput}
              onChange={(e) => setDurationInput(Number(e.target.value))}
              className="bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-sm text-white font-mono min-h-[40px]"
            >
              {[40, 50, 60, 65, 75, 90].map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleApplyScheduleChange}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-xs hover:bg-[var(--t-accent-hover)] transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reorganizar Planificación
          </button>
        </div>
      </section>

      {/* Periodization Cycle (Macro / Meso / Micro) */}
      <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
        <div>
          <div className="text-xs text-slate-400">
            {state.plan.periodization.macrocycleName} · {state.plan.periodization.mesocycleName}
          </div>
          <h3 className="text-base font-semibold text-white mt-0.5">
            Periodización por Microciclos (Mesociclo de 4 Semanas)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {state.plan.periodization.microcycles.map((week) => {
            const isCurrent = week.weekNumber === state.plan.periodization.currentWeek;
            return (
              <button
                key={week.weekNumber}
                type="button"
                onClick={() => handleChangeWeek(week.weekNumber)}
                className={`text-left rounded-lg p-4 border transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[var(--t-inner)] border-[var(--t-accent)]'
                    : 'bg-[var(--t-inner)]/60 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className={isCurrent ? 'text-[var(--t-accent)] font-semibold' : 'text-slate-400'}>
                    Semana {week.weekNumber} {isCurrent ? '· Actual' : ''}
                  </span>
                  <span className={week.isDeload ? 'text-[var(--t-secondary)]' : 'text-slate-300'}>
                    {week.phase}
                  </span>
                </div>
                <div className="text-xs font-medium text-white mt-2">{week.objective}</div>
                <div className="mt-2 pt-2 border-t border-white/5 text-[11px] font-mono tabular-nums text-slate-400 space-y-0.5">
                  <div>Volumen: ~{week.targetWeeklySetsPerMuscle} series/músculo</div>
                  <div>RPE objetivo: {week.targetRpeRange}</div>
                  <div className="text-slate-500 font-sans">{week.expectedProgression}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Day-by-Day Detailed Sessions */}
      <section className="space-y-4">
        {state.plan.days.map((day) => (
          <div key={day.id} className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">
                  Enfoque: {modalityLabel(day.primaryFocus)} · Duración estimada ~{day.estimatedMinutes} min
                </div>
                <h3 className="text-lg font-semibold text-white mt-0.5">{day.title}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAddingToDayId(addingToDayId === day.id ? null : day.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 whitespace-nowrap min-h-[38px] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Añadir Ejercicio
                </button>
                <button
                  type="button"
                  onClick={() => onStartDay(day.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] text-xs font-semibold hover:bg-[var(--t-accent-hover)] whitespace-nowrap min-h-[38px] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Entrenar
                </button>
              </div>
            </div>

            {addingToDayId === day.id && (
              <div className="bg-[var(--t-inner)] border border-white/15 rounded-lg p-3 flex flex-wrap items-center gap-3">
                <select
                  aria-label="Seleccionar ejercicio para añadir"
                  value={newExerciseChoice}
                  onChange={(e) => setNewExerciseChoice(e.target.value)}
                  className="flex-1 min-w-[220px] bg-[var(--t-card)] border border-white/15 rounded px-3 py-2 text-xs text-white"
                >
                  {EXERCISE_LIBRARY.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name} ({ex.primaryMuscle} · {modalityLabel(ex.modality)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleAddExerciseToDay(day.id)}
                  className="px-4 py-2 rounded bg-[var(--t-accent)] text-[var(--t-accent-ink)] text-xs font-semibold cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            )}

            {day.exercises.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] text-slate-400">
                      <th className="py-2 pr-3 font-medium">Ejercicio y Justificación</th>
                      <th className="py-2 px-2 font-medium">Tipo</th>
                      <th className="py-2 px-2 font-medium">Series</th>
                      <th className="py-2 px-2 font-medium">Reps</th>
                      <th className="py-2 px-2 font-medium">Peso Base (kg)</th>
                      <th className="py-2 px-2 font-medium">Descanso / Tempo / RIR</th>
                      <th className="py-2 pl-2 text-right font-medium">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs">
                    {day.exercises.map((ex) => (
                      <tr key={ex.id} className="align-top">
                        <td className="py-3 pr-3 min-w-[240px]">
                          <div className="font-semibold text-white text-sm">{ex.name}</div>
                          <div className="text-slate-400 mt-0.5">
                            Principal: {ex.primaryMuscle}
                            {ex.secondaryMuscles.length > 0
                              ? ` · Secundarios: ${ex.secondaryMuscles.join(', ')}`
                              : ''}
                          </div>
                          <div className="text-slate-500 mt-1 leading-relaxed">{ex.rationale}</div>
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap text-slate-300">
                          {modalityLabel(ex.modality)}
                        </td>
                        <td className="py-3 px-2 font-mono tabular-nums">
                          <input
                            type="number"
                            min="1"
                            max="8"
                            aria-label={`Series de ${ex.name}`}
                            value={ex.sets}
                            onChange={(e) =>
                              handleUpdateExerciseField(day.id, ex.id, 'sets', Number(e.target.value))
                            }
                            className="w-14 bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1 text-white"
                          />
                        </td>
                        <td className="py-3 px-2 font-mono tabular-nums whitespace-nowrap">
                          <input
                            type="number"
                            min="1"
                            max="30"
                            aria-label={`Reps mínimas de ${ex.name}`}
                            value={ex.repRangeMin}
                            onChange={(e) =>
                              handleUpdateExerciseField(
                                day.id,
                                ex.id,
                                'repRangeMin',
                                Number(e.target.value)
                              )
                            }
                            className="w-12 bg-[var(--t-inner)] border border-white/15 rounded px-1.5 py-1 text-white"
                          />
                          <span className="mx-1 text-slate-500">–</span>
                          <input
                            type="number"
                            min="1"
                            max="35"
                            aria-label={`Reps máximas de ${ex.name}`}
                            value={ex.repRangeMax}
                            onChange={(e) =>
                              handleUpdateExerciseField(
                                day.id,
                                ex.id,
                                'repRangeMax',
                                Number(e.target.value)
                              )
                            }
                            className="w-12 bg-[var(--t-inner)] border border-white/15 rounded px-1.5 py-1 text-white"
                          />
                        </td>
                        <td className="py-3 px-2 font-mono tabular-nums">
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            aria-label={`Peso inicial de ${ex.name}`}
                            value={ex.recommendedWeightKg}
                            onChange={(e) =>
                              handleUpdateExerciseField(
                                day.id,
                                ex.id,
                                'recommendedWeightKg',
                                Number(e.target.value)
                              )
                            }
                            className="w-16 bg-[var(--t-inner)] border border-white/15 rounded px-2 py-1 text-white"
                          />
                        </td>
                        <td className="py-3 px-2 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          <div>{ex.restSeconds}s · RIR {ex.targetRir}</div>
                          <div className="text-slate-500 mt-0.5">
                            Tempo {ex.tempo} · RPE {ex.targetRpe}
                          </div>
                        </td>
                        <td className="py-3 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveExercise(day.id, ex.id)}
                            aria-label={`Quitar ${ex.name}`}
                            className="p-2 rounded text-slate-500 hover:text-red-400 hover:bg-white/5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Cardio + Mobility inline summaries */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--t-secondary)]">
                    Cardio Programado ({day.cardio ? day.cardio.type : 'Opcional'})
                  </span>
                  {day.cardio?.targetHrMin && (
                    <span className="text-xs font-mono text-slate-400">
                      FC: {day.cardio.targetHrMin}–{day.cardio.targetHrMax} lpm
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label={`Tipo de cardio ${day.title}`}
                    value={day.cardio?.type || 'LISS'}
                    onChange={(e) =>
                      handleUpdateCardio(
                        day.id,
                        e.target.value as CardioType,
                        day.cardio?.equipment || 'Caminata inclinada',
                        day.cardio?.durationMin || 20
                      )
                    }
                    className="bg-[var(--t-card)] border border-white/15 rounded px-2 py-1.5 text-xs text-white"
                  >
                    <option value="LISS">LISS</option>
                    <option value="MISS">MISS</option>
                    <option value="HIIT">HIIT</option>
                  </select>
                  <select
                    aria-label={`Modalidad de cardio ${day.title}`}
                    value={day.cardio?.equipment || 'Caminata inclinada'}
                    onChange={(e) =>
                      handleUpdateCardio(
                        day.id,
                        day.cardio?.type || 'LISS',
                        e.target.value as CardioEquipment,
                        day.cardio?.durationMin || 20
                      )
                    }
                    className="bg-[var(--t-card)] border border-white/15 rounded px-2 py-1.5 text-xs text-white"
                  >
                    <option value="Caminata inclinada">Caminata inclinada</option>
                    <option value="Bicicleta estática">Bicicleta</option>
                    <option value="Elíptica">Elíptica</option>
                    <option value="Carrera / Cinta">Carrera</option>
                    <option value="Remo ergómetro">Remo</option>
                    <option value="Otro">Otro</option>
                  </select>
                  <input
                    type="number"
                    min="5"
                    max="90"
                    aria-label={`Minutos de cardio ${day.title}`}
                    value={day.cardio?.durationMin || 20}
                    onChange={(e) =>
                      handleUpdateCardio(
                        day.id,
                        day.cardio?.type || 'LISS',
                        day.cardio?.equipment || 'Caminata inclinada',
                        Number(e.target.value)
                      )
                    }
                    className="bg-[var(--t-card)] border border-white/15 rounded px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                {day.cardio && (
                  <p className="text-[11px] text-slate-400">{day.cardio.rationale}</p>
                )}
              </div>

              {day.mobility && (
                <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      {day.mobility.title}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {day.mobility.durationMin} min
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-400">
                    {day.mobility.drills.map((dr) => (
                      <li key={dr.name}>
                        <span className="text-slate-200">{dr.name}:</span> {dr.prescription}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
