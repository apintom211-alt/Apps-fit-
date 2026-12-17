import React, { useMemo, useState } from 'react';
import { AlertTriangle, BrainCircuit, CheckCircle2, Send, Wrench } from 'lucide-react';
import { AthleticAppState, StagnationFinding } from '../types/athletic';
import { analyzePerformance } from '../engines/performanceAnalyzer';
import { evaluateExerciseProgression } from '../engines/progressionEngine';

interface AnalyzerViewProps {
  state: AthleticAppState;
  onApplyPatch: (patch: NonNullable<StagnationFinding['patchAction']>) => void;
}

interface AiAuditReport {
  criticalVerdict: string;
  biomechanicalNotes: string;
  weeklyOptimization: string;
  nutritionRecoveryNote: string;
}

export const AnalyzerView: React.FC<AnalyzerViewProps> = ({ state, onApplyPatch }) => {
  const [aiAudit, setAiAudit] = useState<AiAuditReport | null>(null);
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const [question, setQuestion] = useState<string>('');
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);
  const [qaLoading, setQaLoading] = useState<boolean>(false);
  const [qaError, setQaError] = useState<string | null>(null);

  const [patchAppliedMsg, setPatchAppliedMsg] = useState<string | null>(null);

  const findings = useMemo(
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

  const exerciseProgressions = useMemo(() => {
    const uniqueExercises = new Map<string, typeof state.plan.days[0]['exercises'][0]>();
    for (const day of state.plan.days) {
      for (const ex of day.exercises) {
        if (!uniqueExercises.has(ex.exerciseId)) {
          uniqueExercises.set(ex.exerciseId, ex);
        }
      }
    }
    return Array.from(uniqueExercises.values()).map((ex) =>
      evaluateExerciseProgression(ex, state.workoutLogs, state.nutritionRecovery)
    );
  }, [state]);

  const handleRunAiAudit = async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const response = await fetch('/api/ai/coach-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: state.profile,
          plan: state.plan,
          workoutLogs: state.workoutLogs,
          measurements: state.measurements,
          nutritionRecovery: state.nutritionRecovery,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'No se pudo completar la auditoría con IA.');
      }
      setAiAudit(data as AiAuditReport);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Error de conexión con el servidor IA.');
    } finally {
      setAuditLoading(false);
    }
  };

  const handleAskCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setQaLoading(true);
    setQaError(null);
    try {
      const response = await fetch('/api/ai/ask-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          context: {
            profile: state.profile,
            split: state.plan.splitName,
            findings,
            recentLogs: state.workoutLogs.slice(-5),
            recentRecovery: state.nutritionRecovery.slice(-5),
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al consultar al preparador IA.');
      }
      setQaAnswer(data.answer);
    } catch (err) {
      setQaError(err instanceof Error ? err.message : 'Error de red en consulta IA.');
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs text-[var(--t-accent)] font-medium">
            Motor Analítico de Estancamiento y Sobrecarga Progresiva
          </div>
          <h2 className="font-display text-2xl font-bold text-white">Performance Analyzer</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Evalúa volumen efectivo, adherencia, fatiga acumulada, sueño, proteína y estancamientos de carga. Nunca inventa causas si faltan registros.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunAiAudit}
          disabled={auditLoading}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-xs hover:bg-[var(--t-accent-hover)] disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
        >
          <BrainCircuit className="w-4 h-4" />
          {auditLoading ? 'Ejecutando Auditoría IA...' : 'Ejecutar Auditoría IA Semanal'}
        </button>
      </section>

      {patchAppliedMsg && (
        <div
          role="status"
          className="bg-[var(--t-card)] border border-[var(--t-accent)]/40 rounded-xl p-4 text-xs text-[var(--t-accent)]"
        >
          {patchAppliedMsg}
        </div>
      )}

      {/* AI Audit Output or Honest Error */}
      {auditError && (
        <div className="bg-[var(--t-card)] border border-amber-400/40 rounded-xl p-4 text-xs text-amber-300">
          Auditoría IA no disponible: {auditError} (El motor científico determinista inferior sigue operando al 100%).
        </div>
      )}

      {aiAudit && (
        <section className="bg-[var(--t-card)] border border-[var(--t-accent)]/30 rounded-xl p-5 space-y-4">
          <div className="text-xs font-semibold text-[var(--t-accent)]">
            Informe Crítico del Equipo Multidisciplinario IA
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 space-y-1">
              <div className="font-semibold text-white">Veredicto Analítico</div>
              <p className="text-slate-300 leading-relaxed">{aiAudit.criticalVerdict}</p>
            </div>
            <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 space-y-1">
              <div className="font-semibold text-white">Biomecánica y Selección</div>
              <p className="text-slate-300 leading-relaxed">{aiAudit.biomechanicalNotes}</p>
            </div>
            <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 space-y-1">
              <div className="font-semibold text-white">Optimización Semanal</div>
              <p className="text-slate-300 leading-relaxed">{aiAudit.weeklyOptimization}</p>
            </div>
            <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 space-y-1">
              <div className="font-semibold text-white">Nutrición y Recuperación</div>
              <p className="text-slate-300 leading-relaxed">{aiAudit.nutritionRecoveryNote}</p>
            </div>
          </div>
        </section>
      )}

      {/* Structured Stagnation Findings */}
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-white">
          Hallazgos Basados en Evidencia ({findings.length})
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {findings.map((finding) => (
            <article
              key={finding.id}
              className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {finding.severity === 'high' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                  )}
                  <h4 className="text-base font-semibold text-white">{finding.problemDetected}</h4>
                </div>
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap shrink-0">
                  Confianza: {finding.confidenceLevel}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5 space-y-1">
                  <div className="font-semibold text-slate-200">1. Evidencia encontrada en registros</div>
                  <p className="text-slate-400 leading-relaxed">{finding.evidenceFound}</p>
                </div>
                <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5 space-y-1">
                  <div className="font-semibold text-slate-200">2. Posibles causas fisiológicas</div>
                  <ul className="list-disc list-inside text-slate-400 space-y-0.5">
                    {finding.possibleCauses.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5 space-y-1">
                  <div className="font-semibold text-slate-200">3. Solución recomendada</div>
                  <p className="text-slate-300 leading-relaxed">{finding.recommendedSolution}</p>
                </div>
                <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5 space-y-2">
                  <div className="font-semibold text-slate-200">4. Cambios específicos en planificación</div>
                  <p className="text-slate-300 leading-relaxed">{finding.specificPlanChanges}</p>
                  {finding.patchAction && finding.patchAction.type !== 'none' && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPatch(finding.patchAction!);
                        setPatchAppliedMsg(`Ajuste aplicado al plan: ${finding.patchAction!.label}.`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-xs hover:bg-[var(--t-accent-hover)] cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {finding.patchAction.label}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Progressive Overload Decision Matrix */}
      <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-white">
            Motor de Sobrecarga Progresiva por Ejercicio
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Decisión automática de incremento, mantenimiento o descarga considerando repeticiones, RIR, calidad técnica y sueño/fatiga.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[11px] text-slate-400">
                <th className="py-2 pr-3 font-medium">Ejercicio</th>
                <th className="py-2 px-2 font-medium">Historial reciente</th>
                <th className="py-2 px-2 font-medium">Decisión</th>
                <th className="py-2 px-2 font-medium">Carga sugerida</th>
                <th className="py-2 pl-2 font-medium">Justificación científica</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {exerciseProgressions.map((item) => (
                <tr key={item.exerciseId} className="align-top">
                  <td className="py-3 pr-3 font-medium text-white whitespace-nowrap">
                    {item.exerciseName}
                  </td>
                  <td className="py-3 px-2 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                    {item.recentHistorySummary}
                  </td>
                  <td className="py-3 px-2 whitespace-nowrap">
                    <span
                      className={`font-semibold ${
                        item.action === 'increase'
                          ? 'text-[var(--t-accent)]'
                          : item.action === 'deload'
                          ? 'text-amber-400'
                          : 'text-[var(--t-secondary)]'
                      }`}
                    >
                      {item.action === 'increase'
                        ? 'Subir peso'
                        : item.action === 'deload'
                        ? 'Descarga'
                        : item.action === 'adjust_reps'
                        ? 'Sumar reps'
                        : 'Mantener'}
                    </span>
                  </td>
                  <td className="py-3 px-2 font-mono tabular-nums text-white whitespace-nowrap">
                    {item.recommendedWeightKg} kg · {item.recommendedRepRange}
                  </td>
                  <td className="py-3 pl-2 text-slate-300 leading-relaxed min-w-[280px]">
                    {item.justification}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ask Scientific Coach */}
      <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-white">Consulta Directa al Preparador Físico IA</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Pregunta sobre técnica, sustituciones biomecánicas, fatiga o estancamientos basándose en tus datos reales.
          </p>
        </div>

        <form onSubmit={handleAskCoach} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ej: ¿Por qué me estanqué en 70 kg en press banca y cómo lo desbloqueo?"
            className="flex-1 bg-[var(--t-inner)] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[var(--t-accent)]"
          />
          <button
            type="submit"
            disabled={qaLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {qaLoading ? 'Analizando...' : 'Analizar Consulta'}
          </button>
        </form>

        {qaError && <div className="text-xs text-amber-300">{qaError}</div>}
        {qaAnswer && (
          <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 text-xs text-slate-200 leading-relaxed whitespace-pre-line">
            {qaAnswer}
          </div>
        )}
      </section>
    </div>
  );
};
