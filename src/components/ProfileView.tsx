import React, { useState } from 'react';
import { Download, RotateCcw, Save, Sparkles, Upload } from 'lucide-react';
import {
  AthleticAppState,
  BiologicalSex,
  DailyActivityLevel,
  EquipmentOption,
  ExperienceLevel,
  PhysicalGoal,
  UserProfile,
} from '../types/athletic';
import { exportAppStateJson, parseImportedAppState } from '../utils/storage';
import { getProfileDefaultsForSex } from '../data/seedData';
import { applyDocumentTheme } from '../utils/theme';

interface ProfileViewProps {
  state: AthleticAppState;
  onSaveProfileAndRegenerate: (profile: UserProfile) => void;
  onImportState: (nextState: AthleticAppState) => void;
  onResetDemo: () => void;
  onReopenOnboarding: () => void;
}

const GOAL_OPTIONS: Array<{ id: PhysicalGoal; label: string }> = [
  { id: 'recomposicion', label: 'Recomposición corporal' },
  { id: 'ganancia_muscular', label: 'Ganancia muscular' },
  { id: 'perdida_grasa', label: 'Pérdida de grasa' },
  { id: 'fuerza', label: 'Desarrollo de fuerza' },
  { id: 'hipertrofia_localizada', label: 'Hipertrofia localizada' },
  { id: 'resistencia_muscular', label: 'Resistencia muscular' },
  { id: 'acondicionamiento', label: 'Acondicionamiento físico' },
  { id: 'cardiovascular', label: 'Mejora cardiovascular' },
  { id: 'mantenimiento', label: 'Mantenimiento' },
];

const EQUIPMENT_OPTIONS: Array<{ id: EquipmentOption; label: string }> = [
  { id: 'barra', label: 'Barra y discos' },
  { id: 'mancuernas', label: 'Mancuernas' },
  { id: 'maquinas', label: 'Máquinas guiadas' },
  { id: 'poleas', label: 'Poleas' },
  { id: 'kettlebells', label: 'Kettlebells' },
  { id: 'peso_corporal', label: 'Peso corporal' },
  { id: 'bandas', label: 'Bandas elásticas' },
  { id: 'cardio_maquinas', label: 'Cardio (cinta/bici/elíptica)' },
];

const MUSCLE_GROUPS = [
  'Glúteos',
  'Cuádriceps',
  'Isquiosurales',
  'Espalda',
  'Pecho',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Pantorrillas',
  'Core',
];

function splitCommaList(val: string): string[] {
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  state,
  onSaveProfileAndRegenerate,
  onImportState,
  onResetDemo,
  onReopenOnboarding,
}) => {
  const [draft, setDraft] = useState<UserProfile>(state.profile);
  const [injuriesText, setInjuriesText] = useState<string>(state.profile.injuries.join(', '));
  const [painText, setPainText] = useState<string>(state.profile.movementPain.join(', '));
  const [jointsText, setJointsText] = useState<string>(state.profile.jointLimitations.join(', '));
  const [conditionsText, setConditionsText] = useState<string>(
    state.profile.medicalConditions.join(', ')
  );
  const [contraText, setContraText] = useState<string>(
    state.profile.contraindicatedExercises.join(', ')
  );
  const [favText, setFavText] = useState<string>(state.profile.favoriteExercises.join(', '));
  const [dislikedText, setDislikedText] = useState<string>(
    state.profile.dislikedExercises.join(', ')
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const toggleGoal = (goal: PhysicalGoal) => {
    setDraft((prev) => {
      const exists = prev.goals.includes(goal);
      const nextGoals = exists
        ? prev.goals.filter((g) => g !== goal)
        : [...prev.goals, goal];
      const safeGoals: PhysicalGoal[] = nextGoals.length > 0 ? nextGoals : [goal];
      return {
        ...prev,
        goals: safeGoals,
        primaryGoal: safeGoals.includes(prev.primaryGoal) ? prev.primaryGoal : safeGoals[0],
      };
    });
  };

  const toggleEquipment = (eq: EquipmentOption) => {
    setDraft((prev) => {
      const exists = prev.equipment.includes(eq);
      const next = exists ? prev.equipment.filter((e) => e !== eq) : [...prev.equipment, eq];
      return { ...prev, equipment: next.length > 0 ? next : [eq] };
    });
  };

  const togglePriorityMuscle = (muscle: string) => {
    setDraft((prev) => {
      const exists = prev.priorityMuscles.includes(muscle);
      return {
        ...prev,
        priorityMuscles: exists
          ? prev.priorityMuscles.filter((m) => m !== muscle)
          : [...prev.priorityMuscles, muscle],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedProfile: UserProfile = {
      ...draft,
      injuries: splitCommaList(injuriesText),
      movementPain: splitCommaList(painText),
      jointLimitations: splitCommaList(jointsText),
      medicalConditions: splitCommaList(conditionsText),
      contraindicatedExercises: splitCommaList(contraText),
      favoriteExercises: splitCommaList(favText),
      dislikedExercises: splitCommaList(dislikedText),
    };
    onSaveProfileAndRegenerate(updatedProfile);
    setSavedNotice(
      'Perfil, objetivos y antecedentes guardados. Tu programación se ha regenerado preservando todo tu historial.'
    );
  };

  const handleExportJson = () => {
    const json = exportAppStateJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `athletic-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') return;
        const parsed = parseImportedAppState(reader.result);
        onImportState(parsed);
        setDraft(parsed.profile);
        setSavedNotice('Respaldo JSON importado correctamente.');
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Archivo inválido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-xl border border-white/10 bg-[var(--t-card)] p-6">
        <img
          src="/src/assets/images/athletic_conditioning_rack_1797477733697.jpg"
          alt="Laboratorio de evaluación atlética"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[var(--t-bg)] via-[var(--t-bg)]/90 to-[var(--t-bg)]/60"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[var(--t-accent)] font-medium">Evaluación Inicial y Antecedentes</div>
            <h2 className="font-display text-2xl font-bold text-white">Perfil del Atleta</h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Todos tus datos personales, objetivos, zonas prioritarias y restricciones biomecánicas alimentan directamente el motor de programación.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onReopenOnboarding}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-xs whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Asistente Guiado
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Respaldo
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white whitespace-nowrap cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Importar JSON
              <input type="file" accept="application/json" onChange={handleImportJson} className="sr-only" />
            </label>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restablecer Demo
            </button>
          </div>
        </div>
      </section>

      {savedNotice && (
        <div role="status" className="bg-[var(--t-card)] border border-[var(--t-accent)]/40 rounded-xl p-4 text-xs text-[var(--t-accent)]">
          {savedNotice}
        </div>
      )}
      {importError && (
        <div role="alert" className="bg-[var(--t-card)] border border-red-400/40 rounded-xl p-4 text-xs text-red-300">
          {importError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Datos Personales */}
        <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
          <h3 className="text-base font-semibold text-white">01. Datos Personales y Disponibilidad</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label htmlFor="p-name" className="block text-slate-400 mb-1">Nombre</label>
              <input id="p-name" type="text" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
            <div>
              <label htmlFor="p-age" className="block text-slate-400 mb-1">Edad</label>
              <input id="p-age" type="number" min="14" max="90" value={draft.age} onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="p-sex" className="block text-slate-400 mb-1">Perfil biológico (Hombre / Mujer)</label>
              <select
                id="p-sex"
                value={draft.sex}
                onChange={(e) => {
                  const nextSex = e.target.value as BiologicalSex;
                  applyDocumentTheme(nextSex);
                  const defs = getProfileDefaultsForSex(nextSex);
                  setDraft({
                    ...draft,
                    sex: nextSex,
                    priorityMuscles:
                      draft.priorityMuscles.length > 0 ? draft.priorityMuscles : defs.priorityMuscles,
                  });
                }}
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white"
              >
                <option value="masculino">Hombre (Azul Noche)</option>
                <option value="femenino">Mujer (Rosa)</option>
                <option value="otro">Otro / Neutro</option>
              </select>
            </div>
            <div>
              <label htmlFor="p-height" className="block text-slate-400 mb-1">Estatura (cm)</label>
              <input id="p-height" type="number" min="120" max="230" value={draft.heightCm} onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="p-weight" className="block text-slate-400 mb-1">Peso actual (kg)</label>
              <input id="p-weight" type="number" step="0.1" value={draft.currentWeightKg} onChange={(e) => setDraft({ ...draft, currentWeightKg: Number(e.target.value) })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="p-target-weight" className="block text-slate-400 mb-1">Peso objetivo (opcional, kg)</label>
              <input id="p-target-weight" type="number" step="0.1" value={draft.targetWeightKg ?? ''} onChange={(e) => setDraft({ ...draft, targetWeightKg: e.target.value ? Number(e.target.value) : undefined })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="p-exp" className="block text-slate-400 mb-1">Nivel de experiencia</label>
              <select id="p-exp" value={draft.experienceLevel} onChange={(e) => setDraft({ ...draft, experienceLevel: e.target.value as ExperienceLevel })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white">
                <option value="principiante">Principiante</option>
                <option value="intermedio">Intermedio</option>
                <option value="avanzado">Avanzado</option>
                <option value="elite">Élite</option>
              </select>
            </div>
            <div>
              <label htmlFor="p-years" className="block text-slate-400 mb-1">Años entrenando</label>
              <input id="p-years" type="number" step="0.5" min="0" value={draft.yearsTraining} onChange={(e) => setDraft({ ...draft, yearsTraining: Number(e.target.value) })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="p-activity" className="block text-slate-400 mb-1">Actividad diaria</label>
              <select id="p-activity" value={draft.dailyActivity} onChange={(e) => setDraft({ ...draft, dailyActivity: e.target.value as DailyActivityLevel })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white">
                <option value="sedentario">Sedentario (oficina)</option>
                <option value="ligero">Ligero (6–8k pasos)</option>
                <option value="moderado">Moderado (8–11k pasos)</option>
                <option value="alto">Alto (trabajo activo)</option>
                <option value="muy_alto">Muy alto (atleta/obra)</option>
              </select>
            </div>
            <div>
              <label htmlFor="p-sleep" className="block text-slate-400 mb-1">Horas de sueño promedio</label>
              <input id="p-sleep" type="number" step="0.1" min="3" max="12" value={draft.sleepHoursAvg} onChange={(e) => setDraft({ ...draft, sleepHoursAvg: Number(e.target.value) })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="p-days" className="block text-slate-400 mb-1">Disponibilidad semanal (2–7 días)</label>
              <select id="p-days" value={draft.weeklyDays} onChange={(e) => setDraft({ ...draft, weeklyDays: Number(e.target.value) })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono">
                {[2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{d} días/semana</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="p-dur" className="block text-slate-400 mb-1">Tiempo por sesión (min)</label>
              <input id="p-dur" type="number" min="30" max="150" step="5" value={draft.sessionDurationMin} onChange={(e) => setDraft({ ...draft, sessionDurationMin: Number(e.target.value) })} className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white font-mono" />
            </div>
          </div>

          <div className="pt-2">
            <div className="text-xs text-slate-400 mb-2">Material disponible</div>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((eq) => {
                const active = draft.equipment.includes(eq.id);
                return (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => toggleEquipment(eq.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] border-[var(--t-accent)]'
                        : 'bg-[var(--t-inner)] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {eq.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Objetivos Físicos */}
        <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
          <h3 className="text-base font-semibold text-white">02. Objetivos Físicos y Zonas Prioritarias</h3>

          <div>
            <div className="text-xs text-slate-400 mb-2">Selecciona uno o varios objetivos</div>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((g) => {
                const active = draft.goals.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGoal(g.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] border-[var(--t-accent)]'
                        : 'bg-[var(--t-inner)] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label htmlFor="p-primary-goal" className="block text-slate-400 mb-1">Objetivo principal prioritario</label>
              <select
                id="p-primary-goal"
                value={draft.primaryGoal}
                onChange={(e) => setDraft({ ...draft, primaryGoal: e.target.value as PhysicalGoal })}
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white"
              >
                {draft.goals.map((gId) => {
                  const found = GOAL_OPTIONS.find((o) => o.id === gId);
                  return (
                    <option key={gId} value={gId}>
                      {found?.label || gId}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <div className="text-slate-400 mb-1">Zonas musculares a priorizar (+volumen)</div>
              <div className="flex flex-wrap gap-1.5">
                {MUSCLE_GROUPS.map((m) => {
                  const active = draft.priorityMuscles.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => togglePriorityMuscle(m)}
                      className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
                        active
                          ? 'bg-[var(--t-secondary)] text-[var(--t-accent-ink)] border-[var(--t-secondary)] font-semibold'
                          : 'bg-[var(--t-inner)] text-slate-300 border-white/10'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="p-physique-desc" className="block text-xs text-slate-400 mb-1">
              Descripción detallada del físico deseado y prioridades estéticas/funcionales
            </label>
            <textarea
              id="p-physique-desc"
              rows={2}
              value={draft.targetPhysiqueDescription}
              onChange={(e) => setDraft({ ...draft, targetPhysiqueDescription: e.target.value })}
              className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
            />
          </div>
        </section>

        {/* 3. Antecedentes */}
        <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-white">03. Antecedentes Médicos, Lesiones y Preferencias</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Separa múltiples elementos con coma. El motor excluirá automáticamente ejercicios de riesgo articular y priorizará alternativas seguras.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label htmlFor="p-injuries" className="block text-slate-400 mb-1">Lesiones anteriores (ej: Dolor lumbar, Rodilla)</label>
              <input id="p-injuries" type="text" value={injuriesText} onChange={(e) => setInjuriesText(e.target.value)} placeholder="Ninguna o especificar..." className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
            <div>
              <label htmlFor="p-pain" className="block text-slate-400 mb-1">Dolor durante determinados movimientos</label>
              <input id="p-pain" type="text" value={painText} onChange={(e) => setPainText(e.target.value)} placeholder="Ej: Molestia en hombro al empujar..." className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
            <div>
              <label htmlFor="p-joints" className="block text-slate-400 mb-1">Limitaciones articulares</label>
              <input id="p-joints" type="text" value={jointsText} onChange={(e) => setJointsText(e.target.value)} placeholder="Ej: Poca dorsiflexión de tobillo..." className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
            <div>
              <label htmlFor="p-cond" className="block text-slate-400 mb-1">Enfermedades o condiciones relevantes</label>
              <input id="p-cond" type="text" value={conditionsText} onChange={(e) => setConditionsText(e.target.value)} placeholder="Ninguna o especificar..." className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
            <div>
              <label htmlFor="p-contra" className="block text-slate-400 mb-1">Ejercicios contraindicados</label>
              <input id="p-contra" type="text" value={contraText} onChange={(e) => setContraText(e.target.value)} placeholder="Ej: Sentadilla trasera con barra" className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
            <div>
              <label htmlFor="p-fav" className="block text-slate-400 mb-1">Ejercicios favoritos</label>
              <input id="p-fav" type="text" value={favText} onChange={(e) => setFavText(e.target.value)} placeholder="Ej: Hip thrust con barra" className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="p-disliked" className="block text-slate-400 mb-1">Ejercicios que no deseas realizar</label>
              <input id="p-disliked" type="text" value={dislikedText} onChange={(e) => setDislikedText(e.target.value)} placeholder="Ej: Burpees, Prensa..." className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-white" />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-sm hover:bg-[var(--t-accent-hover)] transition-colors min-h-[44px] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Guardar Perfil y Regenerar Rutina
          </button>
        </div>
      </form>
    </div>
  );
};
