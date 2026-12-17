import React, { useMemo, useState } from 'react';
import { Camera, Plus } from 'lucide-react';
import {
  AthleticAppState,
  BodyMeasurementEntry,
  NutritionRecoveryEntry,
} from '../types/athletic';
import {
  calculateNutritionTargets,
  computePeriodComparisons,
  evaluateWaistToHipRatio,
} from '../engines/anthropometryEngine';
import { TrendLineChart } from './Charts';
import { getChartThemeColors } from '../utils/theme';

interface AnthropometryNutritionViewProps {
  state: AthleticAppState;
  onAddMeasurement: (entry: BodyMeasurementEntry) => void;
  onAddNutritionRecovery: (entry: NutritionRecoveryEntry) => void;
}

export const AnthropometryNutritionView: React.FC<AnthropometryNutritionViewProps> = ({
  state,
  onAddMeasurement,
  onAddNutritionRecovery,
}) => {
  const latestM = useMemo(() => {
    const sorted = [...state.measurements].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1];
  }, [state.measurements]);

  const [mDate, setMDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState<string>(
    latestM?.weightKg ? String(latestM.weightKg) : state.profile.currentWeightKg ? String(state.profile.currentWeightKg) : ''
  );
  const [waistCm, setWaistCm] = useState<string>(latestM?.waistCm ? String(latestM.waistCm) : '');
  const [abdomenCm, setAbdomenCm] = useState<string>(latestM?.abdomenCm ? String(latestM.abdomenCm) : '');
  const [hipCm, setHipCm] = useState<string>(latestM?.hipCm ? String(latestM.hipCm) : '');
  const [glutesCm, setGlutesCm] = useState<string>(latestM?.glutesCm ? String(latestM.glutesCm) : '');
  const [rightThighCm, setRightThighCm] = useState<string>(latestM?.rightThighCm ? String(latestM.rightThighCm) : '');
  const [leftThighCm, setLeftThighCm] = useState<string>(latestM?.leftThighCm ? String(latestM.leftThighCm) : '');
  const [calfCm, setCalfCm] = useState<string>(latestM?.calfCm ? String(latestM.calfCm) : '');
  const [rightArmCm, setRightArmCm] = useState<string>(latestM?.rightArmCm ? String(latestM.rightArmCm) : '');
  const [leftArmCm, setLeftArmCm] = useState<string>(latestM?.leftArmCm ? String(latestM.leftArmCm) : '');
  const [chestCm, setChestCm] = useState<string>(latestM?.chestCm ? String(latestM.chestCm) : '');
  const [contextFactor, setContextFactor] =
    useState<NonNullable<BodyMeasurementEntry['contextFactor']>>('normal');
  const [mNotes, setMNotes] = useState<string>('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);

  // Nutrition & Recovery Form State (empty until user records or loads history)
  const latestNR = state.nutritionRecovery[state.nutritionRecovery.length - 1];
  const [nrDate, setNrDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [caloriesKcal, setCaloriesKcal] = useState<string>(latestNR?.caloriesKcal ? String(latestNR.caloriesKcal) : '');
  const [proteinG, setProteinG] = useState<string>(latestNR?.proteinG ? String(latestNR.proteinG) : '');
  const [hydrationLiters, setHydrationLiters] = useState<string>(latestNR?.hydrationLiters ? String(latestNR.hydrationLiters) : '');
  const [sleepHours, setSleepHours] = useState<string>(latestNR?.sleepHours ? String(latestNR.sleepHours) : '');
  const [energyLevel, setEnergyLevel] = useState<1 | 2 | 3 | 4 | 5>(latestNR?.energyLevel ?? 4);
  const [stressLevel, setStressLevel] = useState<1 | 2 | 3 | 4 | 5>(latestNR?.stressLevel ?? 2);
  const [muscleFatigue, setMuscleFatigue] = useState<1 | 2 | 3 | 4 | 5>(latestNR?.muscleFatigue ?? 2);
  const [muscleSoreness, setMuscleSoreness] = useState<1 | 2 | 3 | 4 | 5>(latestNR?.muscleSoreness ?? 2);
  const [nrNotes, setNrNotes] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const comparisons = useMemo(
    () => computePeriodComparisons(state.measurements, state.profile.sex),
    [state.measurements, state.profile.sex]
  );

  const nutritionTargets = useMemo(
    () => calculateNutritionTargets(state.profile),
    [state.profile]
  );

  const whrWaist = latestM?.waistCm ?? Number(waistCm || 0);
  const whrHip = latestM?.hipCm ?? Number(hipCm || 0);
  const whrEval = useMemo(() => {
    if (!whrWaist || !whrHip) return null;
    return evaluateWaistToHipRatio(whrWaist, whrHip, state.profile.sex);
  }, [whrWaist, whrHip, state.profile.sex]);

  const chartColors = getChartThemeColors(state.profile.sex);

  const chartData = useMemo(
    () =>
      [...state.measurements]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((m) => ({
          label: m.date.slice(5),
          value: m.weightKg,
          secondaryValue: m.waistCm,
        })),
    [state.measurements]
  );

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedWeight = Number(weightKg);
    if (!parsedWeight || parsedWeight <= 0) {
      setFeedbackMsg('Ingresa al menos tu peso corporal actual para guardar la evaluación.');
      return;
    }
    onAddMeasurement({
      id: `m_${Date.now()}`,
      date: mDate,
      weightKg: parsedWeight,
      waistCm: Number(waistCm) || 0,
      abdomenCm: Number(abdomenCm) || 0,
      hipCm: Number(hipCm) || 0,
      glutesCm: Number(glutesCm) || 0,
      rightThighCm: Number(rightThighCm) || 0,
      leftThighCm: Number(leftThighCm) || 0,
      calfCm: Number(calfCm) || 0,
      rightArmCm: Number(rightArmCm) || 0,
      leftArmCm: Number(leftArmCm) || 0,
      chestCm: Number(chestCm) || 0,
      contextFactor,
      photoDataUrl,
      notes: mNotes.trim() || undefined,
    });
    setMNotes('');
    setPhotoDataUrl(undefined);
    setFeedbackMsg('Evaluación antropométrica guardada y tendencia recalculada.');
  };

  const handleSaveNutrition = (e: React.FormEvent) => {
    e.preventDefault();
    onAddNutritionRecovery({
      id: `nr_${Date.now()}`,
      date: nrDate,
      caloriesKcal: Number(caloriesKcal) || nutritionTargets.targetCaloriesKcal,
      proteinG: Number(proteinG) || nutritionTargets.proteinGramsMin,
      hydrationLiters: Number(hydrationLiters) || nutritionTargets.hydrationLiters,
      sleepHours: Number(sleepHours) || state.profile.sleepHoursAvg || 7.5,
      energyLevel,
      stressLevel,
      muscleFatigue,
      muscleSoreness,
      notes: nrNotes.trim() || undefined,
    });
    setNrNotes('');
    setFeedbackMsg('Registro diario de nutrición y recuperación guardado.');
  };

  return (
    <div className="space-y-6">
      {feedbackMsg && (
        <div
          role="status"
          className="bg-[var(--t-card)] border border-[var(--t-accent)]/50 rounded-xl p-4 text-xs text-[var(--t-accent)]"
        >
          {feedbackMsg}
        </div>
      )}

      {/* Period Comparisons: Weekly / Monthly / Quarterly */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Evaluación Física, Antropometría y Contexto Fisiológico
          </h2>
          <p className="text-xs text-slate-400">
            Comparación semanal, mensual y trimestral cruzando peso con perímetros, hidratación, glucógeno y recuperación.
          </p>
        </div>

        {/* Sex-specific Waist-to-Hip Ratio summary */}
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-400">
              Índice Cintura / Cadera (referencia adaptada a{' '}
              {state.profile.sex === 'femenino' ? 'Mujer' : state.profile.sex === 'masculino' ? 'Hombre' : 'tu perfil'})
            </div>
            {whrEval ? (
              <div className="text-sm font-semibold text-white mt-0.5">
                ICC actual: <span className="font-mono text-[var(--t-accent)]">{whrEval.ratio}</span> · {whrEval.label}
              </div>
            ) : (
              <div className="text-xs text-slate-300 mt-0.5">
                Ingresa tu cintura y cadera en el formulario para calcular tu relación cintura-cadera.
              </div>
            )}
          </div>
          <div className="text-xs text-slate-400">
            {whrEval
              ? whrEval.detail
              : state.profile.sex === 'femenino'
              ? 'Referencia saludable en mujer ≤ 0.85.'
              : 'Referencia saludable en hombre ≤ 0.95.'}
          </div>
        </div>

        {comparisons.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {comparisons.map((comp) => (
              <div key={comp.periodLabel} className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--t-accent)]">Comparativa {comp.periodLabel}</span>
                  <span className="font-mono text-slate-500">
                    {comp.startDate.slice(5)} → {comp.endDate.slice(5)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
                  <div className="bg-[var(--t-inner)] rounded p-2">
                    <div className="text-slate-500 text-[10px]">Peso</div>
                    <div className="text-white font-semibold">
                      {comp.weightDeltaKg >= 0 ? '+' : ''}
                      {comp.weightDeltaKg} kg
                    </div>
                  </div>
                  <div className="bg-[var(--t-inner)] rounded p-2">
                    <div className="text-slate-500 text-[10px]">Cintura</div>
                    <div className="text-white font-semibold">
                      {comp.waistDeltaCm >= 0 ? '+' : ''}
                      {comp.waistDeltaCm} cm
                    </div>
                  </div>
                  <div className="bg-[var(--t-inner)] rounded p-2">
                    <div className="text-slate-500 text-[10px]">Glúteos</div>
                    <div className="text-white font-semibold">
                      {comp.glutesDeltaCm >= 0 ? '+' : ''}
                      {comp.glutesDeltaCm} cm
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{comp.physiologicalInterpretation}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Chart + Measurement Form */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TrendLineChart
          title="Evolución Antropométrica: Peso vs Cintura"
          subtitle="Un peso estable o en ligero ascenso con cintura a la baja refleja recomposición favorable"
          data={chartData}
          primaryLabel="Peso"
          primaryUnit="kg"
          secondaryLabel="Cintura"
          secondaryUnit="cm"
          accentColor={chartColors.accentColor}
          secondaryColor={chartColors.secondaryColor}
        />

        <form
          onSubmit={handleSaveMeasurement}
          className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4"
        >
          <h3 className="text-base font-semibold text-white">Registrar Nueva Evaluación Corporal</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="m-date" className="block text-slate-400 mb-1">Fecha</label>
              <input id="m-date" type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-weight" className="block text-slate-400 mb-1">Peso (kg) *</label>
              <input id="m-weight" type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="kg" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-waist" className="block text-slate-400 mb-1">Cintura (cm)</label>
              <input id="m-waist" type="number" step="0.1" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-abdomen" className="block text-slate-400 mb-1">Abdomen (cm)</label>
              <input id="m-abdomen" type="number" step="0.1" value={abdomenCm} onChange={(e) => setAbdomenCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-hip" className="block text-slate-400 mb-1">Cadera (cm)</label>
              <input id="m-hip" type="number" step="0.1" value={hipCm} onChange={(e) => setHipCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-glutes" className="block text-slate-400 mb-1">Glúteos (cm)</label>
              <input id="m-glutes" type="number" step="0.1" value={glutesCm} onChange={(e) => setGlutesCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-rthigh" className="block text-slate-400 mb-1">Muslo Der. (cm)</label>
              <input id="m-rthigh" type="number" step="0.1" value={rightThighCm} onChange={(e) => setRightThighCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-lthigh" className="block text-slate-400 mb-1">Muslo Izq. (cm)</label>
              <input id="m-lthigh" type="number" step="0.1" value={leftThighCm} onChange={(e) => setLeftThighCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-calf" className="block text-slate-400 mb-1">Pantorrilla (cm)</label>
              <input id="m-calf" type="number" step="0.1" value={calfCm} onChange={(e) => setCalfCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-rarm" className="block text-slate-400 mb-1">Brazo Der. (cm)</label>
              <input id="m-rarm" type="number" step="0.1" value={rightArmCm} onChange={(e) => setRightArmCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-larm" className="block text-slate-400 mb-1">Brazo Izq. (cm)</label>
              <input id="m-larm" type="number" step="0.1" value={leftArmCm} onChange={(e) => setLeftArmCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="m-chest" className="block text-slate-400 mb-1">Pecho (cm)</label>
              <input id="m-chest" type="number" step="0.1" value={chestCm} onChange={(e) => setChestCm(e.target.value)} placeholder="cm" className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="m-context" className="block text-slate-400 mb-1">Contexto fisiológico</label>
              <select
                id="m-context"
                value={contextFactor}
                onChange={(e) =>
                  setContextFactor(e.target.value as NonNullable<BodyMeasurementEntry['contextFactor']>)
                }
                className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white"
              >
                <option value="normal">Condiciones basales normales</option>
                <option value="alta_hidratacion_glucogeno">Carga alta de glucógeno / hidratación</option>
                {state.profile.sex !== 'masculino' && (
                  <option value="ciclo_menstrual">Fase lútea / ciclo menstrual</option>
                )}
                <option value="estres_digestivo">Variación digestiva / estrés puntual</option>
                <option value="post_entreno_intenso">Inflamación muscular post-sesión</option>
              </select>
              {state.profile.sex === 'femenino' && (
                <p className="text-[11px] text-[var(--t-secondary)] mt-1">
                  Nota hormonal: variaciones de +0.5 a +1.5 kg en fase lútea/premenstrual son retención hídrica fisiológica, no grasa.
                </p>
              )}
            </div>
            <div>
              <label htmlFor="m-photo" className="block text-slate-400 mb-1">Fotografía opcional</label>
              <label
                htmlFor="m-photo"
                className="flex items-center justify-center gap-2 w-full bg-[var(--t-inner)] border border-dashed border-white/20 rounded px-3 py-2 text-slate-300 hover:border-[var(--t-accent)] cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {photoDataUrl ? 'Foto cargada' : 'Adjuntar foto de progreso'}
              </label>
              <input id="m-photo" type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
            </div>
          </div>

          <div>
            <label htmlFor="m-notes" className="block text-xs text-slate-400 mb-1">Observaciones</label>
            <input
              id="m-notes"
              type="text"
              value={mNotes}
              onChange={(e) => setMNotes(e.target.value)}
              placeholder="Ej: Medición en ayunas tras día de descanso..."
              className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-3 py-2 text-xs text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-xs hover:bg-[var(--t-accent-hover)] min-h-[40px] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Guardar Medición Corporal
          </button>
        </form>
      </section>

      {/* Nutrition & Recovery Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-white">Objetivos Nutricionales y Recuperación Orientativos</h3>
            <p className="text-xs text-slate-400 mt-0.5">{nutritionTargets.guidanceNote}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 font-mono tabular-nums text-xs">
            <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5">
              <div className="text-slate-400">Calorías orientativas</div>
              <div className="text-xl font-semibold text-white mt-1">
                {nutritionTargets.targetCaloriesKcal} kcal
              </div>
              <div className="text-slate-500 mt-0.5">TDEE est: {nutritionTargets.estimatedTdeeKcal} kcal</div>
            </div>
            <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5">
              <div className="text-slate-400">Proteína objetivo</div>
              <div className="text-xl font-semibold text-[var(--t-accent)] mt-1">
                {nutritionTargets.proteinGramsMin}–{nutritionTargets.proteinGramsMax} g
              </div>
              <div className="text-slate-500 mt-0.5">Síntesis y saciedad muscular</div>
            </div>
            <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5">
              <div className="text-slate-400">Hidratación mínima</div>
              <div className="text-xl font-semibold text-[var(--t-secondary)] mt-1">
                {nutritionTargets.hydrationLiters} L/día
              </div>
              <div className="text-slate-500 mt-0.5">Base + reposición por sudor</div>
            </div>
            <div className="bg-[var(--t-inner)] border border-white/5 rounded-lg p-3.5">
              <div className="text-slate-400">Sueño reparador</div>
              <div className="text-xl font-semibold text-white mt-1">
                {nutritionTargets.sleepHoursTarget}
              </div>
              <div className="text-slate-500 mt-0.5">Crítico para síntesis proteica</div>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <div className="text-xs font-semibold text-slate-300">Últimos registros diarios</div>
            {state.nutritionRecovery.length === 0 ? (
              <div className="text-xs text-slate-500 py-2">
                Aún no has registrado tu nutrición o sueño diario.
              </div>
            ) : (
              <div className="divide-y divide-white/5 text-xs font-mono tabular-nums">
                {[...state.nutritionRecovery].slice(-4).reverse().map((nr) => (
                  <div key={nr.id} className="py-2 flex items-center justify-between gap-2 text-slate-300">
                    <span>{nr.date}</span>
                    <span>{nr.proteinG}g prot · {nr.hydrationLiters}L · {nr.sleepHours}h</span>
                    <span className="text-slate-400">Energía {nr.energyLevel}/5 · Fatiga {nr.muscleFatigue}/5</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSaveNutrition}
          className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5 space-y-4"
        >
          <h3 className="text-base font-semibold text-white">Registrar Nutrición, Sueño y Fatiga Hoy</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="nr-date" className="block text-slate-400 mb-1">Fecha</label>
              <input id="nr-date" type="date" value={nrDate} onChange={(e) => setNrDate(e.target.value)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="nr-kcal" className="block text-slate-400 mb-1">Calorías aprox.</label>
              <input id="nr-kcal" type="number" value={caloriesKcal} onChange={(e) => setCaloriesKcal(e.target.value)} placeholder={String(nutritionTargets.targetCaloriesKcal)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="nr-prot" className="block text-slate-400 mb-1">Proteína (g)</label>
              <input id="nr-prot" type="number" value={proteinG} onChange={(e) => setProteinG(e.target.value)} placeholder={String(nutritionTargets.proteinGramsMin)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="nr-hyd" className="block text-slate-400 mb-1">Hidratación (L)</label>
              <input id="nr-hyd" type="number" step="0.1" value={hydrationLiters} onChange={(e) => setHydrationLiters(e.target.value)} placeholder={String(nutritionTargets.hydrationLiters)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="nr-sleep" className="block text-slate-400 mb-1">Horas de sueño</label>
              <input id="nr-sleep" type="number" step="0.1" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} placeholder={String(state.profile.sleepHoursAvg || 7.5)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono" />
            </div>
            <div>
              <label htmlFor="nr-energy" className="block text-slate-400 mb-1">Energía (1–5)</label>
              <select id="nr-energy" value={energyLevel} onChange={(e) => setEnergyLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono">
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="nr-stress" className="block text-slate-400 mb-1">Estrés (1–5)</label>
              <select id="nr-stress" value={stressLevel} onChange={(e) => setStressLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono">
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="nr-fatigue" className="block text-slate-400 mb-1">Fatiga muscular (1–5)</label>
              <select id="nr-fatigue" value={muscleFatigue} onChange={(e) => setMuscleFatigue(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono">
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="nr-soreness" className="block text-slate-400 mb-1">Dolor/Agujetas (1–5)</label>
              <select id="nr-soreness" value={muscleSoreness} onChange={(e) => setMuscleSoreness(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-2.5 py-2 text-white font-mono">
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="nr-notes" className="block text-xs text-slate-400 mb-1">Notas de recuperación</label>
            <input
              id="nr-notes"
              type="text"
              value={nrNotes}
              onChange={(e) => setNrNotes(e.target.value)}
              placeholder="Ej: Dormí profundo, algo de agujetas en piernas..."
              className="w-full bg-[var(--t-inner)] border border-white/15 rounded px-3 py-2 text-xs text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-xs hover:bg-[var(--t-accent-hover)] min-h-[40px] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Guardar Registro Diario
          </button>
        </form>
      </section>
    </div>
  );
};
