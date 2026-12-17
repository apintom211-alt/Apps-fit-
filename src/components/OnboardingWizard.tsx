import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  HeartPulse,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  BiologicalSex,
  DailyActivityLevel,
  EquipmentOption,
  ExperienceLevel,
  PhysicalGoal,
  UserProfile,
} from '../types/athletic';
import { applyDocumentTheme } from '../utils/theme';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';

interface OnboardingWizardProps {
  initialProfile?: UserProfile;
  onComplete: (profile: UserProfile) => void;
  onUseDemo: () => void;
}

const EXPERIENCE_CARDS: Array<{
  id: ExperienceLevel;
  title: string;
  desc: string;
  years: number;
}> = [
  {
    id: 'principiante',
    title: 'Principiante',
    desc: 'Menos de 6 meses entrenando fuerza con constancia.',
    years: 0.5,
  },
  {
    id: 'intermedio',
    title: 'Intermedio',
    desc: 'Entre 6 meses y 3 años dominando técnica básica.',
    years: 2,
  },
  {
    id: 'avanzado',
    title: 'Avanzado',
    desc: 'Más de 3 años planificando cargas y volumen.',
    years: 4,
  },
  {
    id: 'elite',
    title: 'Élite',
    desc: 'Nivel competitivo o alta tolerancia a volumen e intensidad.',
    years: 6,
  },
];

const GOAL_CHOICES: Array<{ id: PhysicalGoal; label: string; hint: string }> = [
  {
    id: 'recomposicion',
    label: 'Recomposición corporal',
    hint: 'Ganar músculo firme mientras reduces grasa gradualmente',
  },
  {
    id: 'ganancia_muscular',
    label: 'Ganancia muscular',
    hint: 'Aumentar volumen y tono muscular de forma limpia',
  },
  {
    id: 'perdida_grasa',
    label: 'Pérdida de grasa',
    hint: 'Definir silueta protegiendo tu fuerza y masa magra',
  },
  {
    id: 'fuerza',
    label: 'Desarrollo de fuerza',
    hint: 'Subir cargas en movimientos básicos con control técnico',
  },
  {
    id: 'acondicionamiento',
    label: 'Acondicionamiento físico',
    hint: 'Sentirte más ágil, resistente y con mejor energía diaria',
  },
  {
    id: 'cardiovascular',
    label: 'Mejora cardiovascular',
    hint: 'Mejorar capacidad aeróbica y resistencia cardíaca',
  },
];

const MUSCLE_OPTIONS = [
  'Glúteos',
  'Cuádriceps',
  'Isquiosurales',
  'Espalda',
  'Pecho',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Core',
];

const COMMON_INJURY_CHIPS = [
  'Dolor lumbar',
  'Rodilla sensible',
  'Molestia en hombro',
  'Muñeca delicada',
];

const EQUIPMENT_CHOICES: Array<{ id: EquipmentOption; label: string }> = [
  { id: 'barra', label: 'Barra y discos' },
  { id: 'mancuernas', label: 'Mancuernas' },
  { id: 'maquinas', label: 'Máquinas de gimnasio' },
  { id: 'poleas', label: 'Poleas' },
  { id: 'kettlebells', label: 'Kettlebells' },
  { id: 'peso_corporal', label: 'Peso corporal' },
  { id: 'bandas', label: 'Bandas elásticas' },
  { id: 'cardio_maquinas', label: 'Cinta / Bici / Elíptica' },
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  initialProfile,
  onComplete,
  onUseDemo,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stepError, setStepError] = useState<string | null>(null);

  const [sex, setSex] = useState<BiologicalSex | null>(initialProfile?.sex ?? null);
  const [name, setName] = useState<string>(initialProfile?.name ?? '');
  const [age, setAge] = useState<string>(initialProfile?.age ? String(initialProfile.age) : '');
  const [heightCm, setHeightCm] = useState<string>(
    initialProfile?.heightCm ? String(initialProfile.heightCm) : ''
  );
  const [currentWeightKg, setCurrentWeightKg] = useState<string>(
    initialProfile?.currentWeightKg ? String(initialProfile.currentWeightKg) : ''
  );
  const [targetWeightKg, setTargetWeightKg] = useState<string>(
    initialProfile?.targetWeightKg ? String(initialProfile.targetWeightKg) : ''
  );
  const [dailyActivity, setDailyActivity] = useState<DailyActivityLevel | ''>(
    initialProfile?.dailyActivity ?? ''
  );
  const [sleepHoursAvg, setSleepHoursAvg] = useState<string>(
    initialProfile?.sleepHoursAvg ? String(initialProfile.sleepHoursAvg) : ''
  );

  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | null>(
    initialProfile?.experienceLevel ?? null
  );
  const [weeklyDays, setWeeklyDays] = useState<number | null>(initialProfile?.weeklyDays ?? null);
  const [sessionDurationMin, setSessionDurationMin] = useState<number | null>(
    initialProfile?.sessionDurationMin ?? null
  );
  const [goals, setGoals] = useState<PhysicalGoal[]>(initialProfile?.goals ?? []);
  const [priorityMuscles, setPriorityMuscles] = useState<string[]>(
    initialProfile?.priorityMuscles ?? []
  );
  const [targetPhysiqueDescription, setTargetPhysiqueDescription] = useState<string>(
    initialProfile?.targetPhysiqueDescription ?? ''
  );

  const [selectedInjuries, setSelectedInjuries] = useState<string[]>(
    initialProfile?.injuries ?? []
  );
  const [extraDisliked, setExtraDisliked] = useState<string>(
    initialProfile?.dislikedExercises?.join(', ') ?? ''
  );
  const [favoriteExercises, setFavoriteExercises] = useState<string>(
    initialProfile?.favoriteExercises?.join(', ') ?? ''
  );
  const [equipment, setEquipment] = useState<EquipmentOption[]>(initialProfile?.equipment ?? []);

  // Apply Rosa / Azul Noche theme live as soon as the user picks Mujer or Hombre
  useEffect(() => {
    applyDocumentTheme(sex);
  }, [sex]);

  const handleSelectSex = (nextSex: BiologicalSex) => {
    setSex(nextSex);
    setStepError(null);
  };

  const toggleGoal = (goalId: PhysicalGoal) => {
    setStepError(null);
    setGoals((prev) =>
      prev.includes(goalId) ? prev.filter((g) => g !== goalId) : [...prev, goalId]
    );
  };

  const toggleMuscle = (m: string) => {
    setPriorityMuscles((prev) =>
      prev.includes(m) ? prev.filter((item) => item !== m) : [...prev, m]
    );
  };

  const toggleInjuryChip = (inj: string) => {
    setSelectedInjuries((prev) =>
      prev.includes(inj) ? prev.filter((i) => i !== inj) : [...prev, inj]
    );
  };

  const toggleEquipment = (eq: EquipmentOption) => {
    setStepError(null);
    setEquipment((prev) =>
      prev.includes(eq) ? prev.filter((e) => e !== eq) : [...prev, eq]
    );
  };

  const applyEquipmentPreset = (preset: 'gym' | 'dumbbells' | 'home') => {
    setStepError(null);
    if (preset === 'gym') {
      setEquipment([
        'barra',
        'mancuernas',
        'maquinas',
        'poleas',
        'kettlebells',
        'peso_corporal',
        'cardio_maquinas',
      ]);
    } else if (preset === 'dumbbells') {
      setEquipment(['barra', 'mancuernas', 'peso_corporal', 'bandas']);
    } else {
      setEquipment(['peso_corporal', 'bandas', 'mancuernas']);
    }
  };

  const handleNextStep = () => {
    setStepError(null);
    if (step === 1) {
      if (!sex) {
        setStepError('Selecciona Mujer, Hombre u Otro para adaptar colores, cargas y métricas.');
        return;
      }
      if (!name.trim()) {
        setStepError('Ingresa tu nombre para personalizar tu perfil.');
        return;
      }
      const parsedAge = Number(age);
      const parsedHeight = Number(heightCm);
      const parsedWeight = Number(currentWeightKg);
      if (!parsedAge || parsedAge < 14 || parsedAge > 90) {
        setStepError('Ingresa una edad válida (14 a 90 años).');
        return;
      }
      if (!parsedHeight || parsedHeight < 120 || parsedHeight > 230) {
        setStepError('Ingresa tu estatura en centímetros (ej: 165).');
        return;
      }
      if (!parsedWeight || parsedWeight < 35 || parsedWeight > 250) {
        setStepError('Ingresa tu peso actual en kilogramos (ej: 62).');
        return;
      }
      if (!dailyActivity) {
        setStepError('Selecciona tu nivel de actividad diaria.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!experienceLevel) {
        setStepError('Elige tu nivel de experiencia entrenando.');
        return;
      }
      if (!weeklyDays) {
        setStepError('Selecciona cuántos días por semana entrenarás (2 a 7).');
        return;
      }
      if (!sessionDurationMin) {
        setStepError('Elige cuánto tiempo dura cada sesión.');
        return;
      }
      if (goals.length === 0) {
        setStepError('Selecciona al menos un objetivo físico.');
        return;
      }
      setStep(3);
    }
  };

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    setStepError(null);

    if (!sex || !experienceLevel || !weeklyDays || !sessionDurationMin || goals.length === 0 || !dailyActivity) {
      setStepError('Faltan datos de los pasos anteriores por completar.');
      return;
    }
    if (equipment.length === 0) {
      setStepError('Selecciona al menos una opción de material disponible para armar tu rutina.');
      return;
    }

    const expMeta = EXPERIENCE_CARDS.find((c) => c.id === experienceLevel);
    const parsedSleep = Number(sleepHoursAvg);

    const profile: UserProfile = {
      name: name.trim(),
      age: Number(age),
      sex,
      heightCm: Number(heightCm),
      currentWeightKg: Number(currentWeightKg),
      targetWeightKg: targetWeightKg.trim() ? Number(targetWeightKg) : undefined,
      restingHrBpm: 60,
      experienceLevel,
      yearsTraining: expMeta?.years ?? 1,
      dailyActivity,
      sleepHoursAvg: parsedSleep >= 3 && parsedSleep <= 12 ? parsedSleep : 7.5,
      weeklyDays,
      sessionDurationMin,
      equipment,
      goals,
      primaryGoal: goals[0],
      targetPhysiqueDescription:
        targetPhysiqueDescription.trim() || 'Plan personalizado según tus datos y prioridades.',
      priorityMuscles,
      injuries: selectedInjuries,
      movementPain: [],
      jointLimitations: [],
      medicalConditions: [],
      contraindicatedExercises: [],
      favoriteExercises: favoriteExercises
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dislikedExercises: extraDisliked
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    onComplete(profile);
  };

  return (
    <div className="min-h-screen bg-[var(--t-bg)] text-[#F1F5F9] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[var(--t-sidebar)] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
        <div>
          <div className="font-display text-xl font-bold tracking-wide text-white">
            ATHLETIC PRO AI
          </div>
          <div className="text-xs text-slate-400">
            Ingresa tus datos desde cero para crear tu entorno y rutina a medida
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onUseDemo}
            className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver ejemplo demo
          </button>
        </div>
      </header>

      {/* Main Wizard Container */}
      <main className="flex-1 px-4 py-6 sm:py-10 max-w-4xl w-full mx-auto space-y-6">
        {/* Progress Header */}
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[var(--t-accent)] font-medium">
                Paso {step} de 3 · Completa tu perfil inicial
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                {step === 1 && 'Cuéntanos sobre ti'}
                {step === 2 && 'Tu objetivo y días disponibles'}
                {step === 3 && 'Cuidado articular y material disponible'}
              </h1>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs shrink-0">
              {[1, 2, 3].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    if (num < step) {
                      setStepError(null);
                      setStep(num as 1 | 2 | 3);
                    }
                  }}
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center font-semibold cursor-pointer ${
                    step === num
                      ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] border-[var(--t-accent)]'
                      : step > num
                      ? 'bg-white/10 text-[var(--t-accent)] border-white/20'
                      : 'bg-[var(--t-inner)] text-slate-400 border-white/10'
                  }`}
                >
                  {step > num ? <Check className="w-4 h-4" /> : num}
                </button>
              ))}
            </div>
          </div>
        </div>

        {stepError && (
          <div
            role="alert"
            className="bg-[var(--t-card)] border border-amber-400/50 rounded-xl p-4 text-xs text-amber-200"
          >
            {stepError}
          </div>
        )}

        <form onSubmit={handleFinish} className="space-y-6">
          {/* STEP 1 */}
          {step === 1 && (
            <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-6">
              <div>
                <div className="text-sm font-semibold text-white mb-1">
                  Elige tu perfil para adaptar la app (colores, cargas y fisiología)
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Mujer activa el tema Rosa; Hombre activa el tema Azul Noche y calibra tus cálculos metabólicos y medidas.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'mujer' as const,
                      value: 'femenino' as BiologicalSex,
                      title: 'Mujer (Tema Rosa)',
                      subtitle:
                        'Interfaz rosa, cargas y volumen calibrados, referencia ICC ≤ 0.85 y contexto de ciclo hormonal.',
                    },
                    {
                      id: 'hombre' as const,
                      value: 'masculino' as BiologicalSex,
                      title: 'Hombre (Azul Noche)',
                      subtitle:
                        'Interfaz azul noche, progresión estructural, calorías y referencia ICC ≤ 0.95.',
                    },
                    {
                      id: 'otro' as const,
                      value: 'otro' as BiologicalSex,
                      title: 'Otro / Neutro',
                      subtitle:
                        'Estilo neutro con progresión guiada por tus registros reales.',
                    },
                  ].map((opt) => {
                    const active = sex === opt.value;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectSex(opt.value)}
                        className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-white/10 border-[var(--t-accent)] text-white'
                            : 'bg-[var(--t-inner)] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-bold text-white">{opt.title}</span>
                          {active && <Check className="w-4 h-4 text-[var(--t-accent)] shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          {opt.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label htmlFor="onb-name" className="block text-slate-300 mb-1.5 font-medium">
                    Nombre *
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Escribe tu nombre"
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[var(--t-accent)]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-age" className="block text-slate-300 mb-1.5 font-medium">
                    Edad (años) *
                  </label>
                  <input
                    id="onb-age"
                    type="number"
                    min="14"
                    max="90"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Ej: 26"
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[var(--t-accent)]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-height" className="block text-slate-300 mb-1.5 font-medium">
                    Estatura (cm) *
                  </label>
                  <input
                    id="onb-height"
                    type="number"
                    min="120"
                    max="230"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="Ej: 168"
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[var(--t-accent)]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-weight" className="block text-slate-300 mb-1.5 font-medium">
                    Peso actual (kg) *
                  </label>
                  <input
                    id="onb-weight"
                    type="number"
                    step="0.1"
                    min="35"
                    max="250"
                    value={currentWeightKg}
                    onChange={(e) => setCurrentWeightKg(e.target.value)}
                    placeholder="Ej: 64"
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[var(--t-accent)]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-target-weight" className="block text-slate-300 mb-1.5 font-medium">
                    Peso objetivo (opcional, kg)
                  </label>
                  <input
                    id="onb-target-weight"
                    type="number"
                    step="0.1"
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    placeholder="Opcional"
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[var(--t-accent)]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-sleep" className="block text-slate-300 mb-1.5 font-medium">
                    Horas de sueño habituales
                  </label>
                  <input
                    id="onb-sleep"
                    type="number"
                    step="0.5"
                    min="3"
                    max="12"
                    value={sleepHoursAvg}
                    onChange={(e) => setSleepHoursAvg(e.target.value)}
                    placeholder="Ej: 7.5"
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[var(--t-accent)]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="onb-activity" className="block text-xs text-slate-300 mb-1.5 font-medium">
                  Actividad diaria fuera del gimnasio *
                </label>
                <select
                  id="onb-activity"
                  value={dailyActivity}
                  onChange={(e) => setDailyActivity(e.target.value as DailyActivityLevel | '')}
                  className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Selecciona tu actividad diaria...</option>
                  <option value="sedentario">Trabajo de escritorio / pocos pasos al día</option>
                  <option value="ligero">Actividad ligera (6.000 – 8.000 pasos diarios)</option>
                  <option value="moderado">Actividad moderada (8.000 – 11.000 pasos diarios)</option>
                  <option value="alto">Trabajo activo de pie o alto movimiento</option>
                  <option value="muy_alto">Muy activo / desgaste físico constante</option>
                </select>
              </div>
            </section>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-6">
              <div>
                <div className="text-sm font-semibold text-white mb-2">
                  Tu experiencia entrenando *
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {EXPERIENCE_CARDS.map((card) => {
                    const active = experienceLevel === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => {
                          setStepError(null);
                          setExperienceLevel(card.id);
                        }}
                        className={`text-left rounded-lg p-3.5 border cursor-pointer ${
                          active
                            ? 'bg-white/10 border-[var(--t-accent)]'
                            : 'bg-[var(--t-inner)] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-semibold text-white">{card.title}</div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{card.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-300 mb-2 font-medium">
                    ¿Cuántos días a la semana quieres entrenar? *
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {[2, 3, 4, 5, 6, 7].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setStepError(null);
                          setWeeklyDays(d);
                        }}
                        className={`py-2.5 rounded-lg font-mono text-sm font-semibold border cursor-pointer ${
                          weeklyDays === d
                            ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] border-[var(--t-accent)]'
                            : 'bg-[var(--t-inner)] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-300 mb-2 font-medium">
                    Tiempo disponible por sesión *
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[45, 60, 75, 90].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setStepError(null);
                          setSessionDurationMin(mins);
                        }}
                        className={`py-2.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer ${
                          sessionDurationMin === mins
                            ? 'bg-[var(--t-secondary)] text-[var(--t-accent-ink)] border-[var(--t-secondary)]'
                            : 'bg-[var(--t-inner)] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {mins} min
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold text-white mb-2">
                  ¿Qué objetivos buscas? * (elige uno o varios)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {GOAL_CHOICES.map((g) => {
                    const active = goals.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGoal(g.id)}
                        className={`text-left rounded-lg p-3 border cursor-pointer ${
                          active
                            ? 'bg-white/10 border-[var(--t-accent)]'
                            : 'bg-[var(--t-inner)] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-semibold text-white">{g.label}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{g.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-300 mb-2 font-medium">
                  Zonas musculares que te gustaría priorizar (opcional)
                </div>
                <div className="flex flex-wrap gap-2">
                  {MUSCLE_OPTIONS.map((m) => {
                    const active = priorityMuscles.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleMuscle(m)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] border-[var(--t-accent)] font-semibold'
                            : 'bg-[var(--t-inner)] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="onb-physique" className="block text-xs text-slate-300 mb-1.5 font-medium">
                  Describe brevemente el físico o resultado que quieres conseguir (opcional)
                </label>
                <input
                  id="onb-physique"
                  type="text"
                  value={targetPhysiqueDescription}
                  onChange={(e) => setTargetPhysiqueDescription(e.target.value)}
                  placeholder="Ej: Tonificar piernas y espalda, mejorar resistencia y energía..."
                  className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>
            </section>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <section className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white mb-1">
                  <HeartPulse className="w-4 h-4 text-[var(--t-accent)]" />
                  ¿Tienes alguna molestia articular o lesión que debamos cuidar?
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Si no tienes molestias, déjalo sin marcar. Si marcas alguna zona, evitaremos ejercicios de riesgo y pondremos alternativas seguras.
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMMON_INJURY_CHIPS.map((inj) => {
                    const active = selectedInjuries.includes(inj);
                    return (
                      <button
                        key={inj}
                        type="button"
                        onClick={() => toggleInjuryChip(inj)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-amber-400/15 text-amber-200 border-amber-400'
                            : 'bg-[var(--t-inner)] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {inj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Dumbbell className="w-4 h-4 text-[var(--t-secondary)]" />
                    Material disponible para entrenar *
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => applyEquipmentPreset('gym')}
                      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
                    >
                      Gimnasio completo
                    </button>
                    <button
                      type="button"
                      onClick={() => applyEquipmentPreset('dumbbells')}
                      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
                    >
                      Pesas libres
                    </button>
                    <button
                      type="button"
                      onClick={() => applyEquipmentPreset('home')}
                      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
                    >
                      En casa
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {EQUIPMENT_CHOICES.map((eq) => {
                    const active = equipment.includes(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() => toggleEquipment(eq.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] border-[var(--t-accent)] font-semibold'
                            : 'bg-[var(--t-inner)] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {eq.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="onb-fav" className="block text-xs text-slate-300 mb-1.5 font-medium">
                    Ejercicios favoritos (opcional, separados por coma)
                  </label>
                  <input
                    id="onb-fav"
                    type="text"
                    value={favoriteExercises}
                    onChange={(e) => setFavoriteExercises(e.target.value)}
                    placeholder="Ej: Hip thrust, Dominadas..."
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label htmlFor="onb-disliked" className="block text-xs text-slate-300 mb-1.5 font-medium">
                    Ejercicios a evitar (opcional, separados por coma)
                  </label>
                  <input
                    id="onb-disliked"
                    type="text"
                    value={extraDisliked}
                    onChange={(e) => setExtraDisliked(e.target.value)}
                    placeholder="Ej: Burpees, Sentadilla trasera..."
                    className="w-full bg-[var(--t-inner)] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="bg-[var(--t-inner)] border border-white/10 rounded-lg p-4 text-xs text-slate-300 space-y-1">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[var(--t-accent)]" />
                  Resumen de tu configuración ({sex === 'femenino' ? 'Mujer · Rosa' : sex === 'masculino' ? 'Hombre · Azul Noche' : 'Personalizado'})
                </div>
                <div>
                  {name} · {age} años · {heightCm} cm · {currentWeightKg} kg · {weeklyDays} días/semana ({sessionDurationMin} min)
                </div>
                <div className="text-slate-400">
                  Zonas prioritarias: {priorityMuscles.length > 0 ? priorityMuscles.join(', ') : 'Balance completo'}
                </div>
              </div>
            </section>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepError(null);
                  setStep((s) => (s === 3 ? 2 : 1));
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 min-h-[44px] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Anterior
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                key="btn-next"
                type="button"
                onClick={handleNextStep}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-sm hover:bg-[var(--t-accent-hover)] min-h-[44px] cursor-pointer"
              >
                Continuar
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                key="btn-submit"
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-sm hover:bg-[var(--t-accent-hover)] min-h-[44px] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Crear Mi Plan Personalizado
              </button>
            )}
          </div>
        </form>
      </main>
      <OfflineIndicator />
    </div>
  );
};
