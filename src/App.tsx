import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarRange,
  Dumbbell,
  HeartPulse,
  Play,
  UserCheck,
} from 'lucide-react';
import {
  AthleticAppState,
  BodyMeasurementEntry,
  NutritionRecoveryEntry,
  StagnationFinding,
  UserProfile,
  WorkoutSessionLog,
} from './types/athletic';
import {
  loadAppState,
  resetToSeedState,
  saveAppState,
} from './utils/storage';
import { applyDocumentTheme } from './utils/theme';
import { createFreshUserAppState } from './data/seedData';
import { generateTrainingPlan } from './engines/programmingEngine';
import { applyAnalyzerPatch } from './engines/performanceAnalyzer';
import { DashboardView } from './components/DashboardView';
import { LiveWorkoutView } from './components/LiveWorkoutView';
import { PlanPeriodizationView } from './components/PlanPeriodizationView';
import { AnalyzerView } from './components/AnalyzerView';
import { AnthropometryNutritionView } from './components/AnthropometryNutritionView';
import { ProfileView } from './components/ProfileView';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { EXERCISE_LIBRARY } from './data/exerciseLibrary';

type ActiveTab = 'dashboard' | 'live' | 'plan' | 'analyzer' | 'body' | 'profile';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Inicio', icon: BarChart3 },
  { id: 'live', label: 'Entreno en Vivo', shortLabel: 'Entreno', icon: Dumbbell },
  { id: 'plan', label: 'Planificación', shortLabel: 'Plan', icon: CalendarRange },
  { id: 'analyzer', label: 'Performance Analyzer', shortLabel: 'Analyzer', icon: Activity },
  { id: 'body', label: 'Medidas y Salud', shortLabel: 'Medidas', icon: HeartPulse },
  { id: 'profile', label: 'Perfil y Antecedentes', shortLabel: 'Perfil', icon: UserCheck },
];

export default function App() {
  const [state, setState] = useState<AthleticAppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [liveDayId, setLiveDayId] = useState<string | undefined>(undefined);
  const [showOnboardingOverride, setShowOnboardingOverride] = useState<boolean>(false);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (state.onboardingCompleted !== false && !showOnboardingOverride) {
      applyDocumentTheme(state.profile.sex);
    }
  }, [state.profile.sex, state.onboardingCompleted, showOnboardingOverride]);

  const handleStartWorkout = (dayId: string) => {
    setLiveDayId(dayId);
    setActiveTab('live');
  };

  const handleSaveWorkoutSession = (session: WorkoutSessionLog) => {
    setState((prev) => ({
      ...prev,
      workoutLogs: [...prev.workoutLogs, session],
    }));
  };

  const handleSwapExerciseInPlan = (dayId: string, exerciseId: string, newExerciseName: string) => {
    const matchedDef = EXERCISE_LIBRARY.find(
      (e) => e.name.toLowerCase() === newExerciseName.toLowerCase()
    );
    setState((prev) => ({
      ...prev,
      plan: {
        ...prev.plan,
        updatedAt: new Date().toISOString(),
        days: prev.plan.days.map((day) => {
          if (day.id !== dayId) return day;
          return {
            ...day,
            exercises: day.exercises.map((ex) =>
              ex.exerciseId === exerciseId
                ? {
                    ...ex,
                    exerciseId: matchedDef?.id || ex.exerciseId,
                    name: newExerciseName,
                    technique: matchedDef?.technique || ex.technique,
                    commonErrors: matchedDef?.commonErrors || ex.commonErrors,
                    alternatives: matchedDef?.alternatives || ex.alternatives,
                  }
                : ex
            ),
          };
        }),
      },
    }));
  };

  const handleUpdateWeeklyDaysAndReorganize = (days: number, durationMin: number) => {
    setState((prev) => {
      const updatedProfile: UserProfile = {
        ...prev.profile,
        weeklyDays: days,
        sessionDurationMin: durationMin,
      };
      const nextPlan = generateTrainingPlan(
        updatedProfile,
        prev.workoutLogs,
        prev.nutritionRecovery
      );
      return {
        ...prev,
        profile: updatedProfile,
        plan: nextPlan,
      };
    });
  };

  const handleUpdatePlan = (updater: (plan: AthleticAppState['plan']) => AthleticAppState['plan']) => {
    setState((prev) => ({
      ...prev,
      plan: updater(prev.plan),
    }));
  };

  const handleApplyPatch = (patch: NonNullable<StagnationFinding['patchAction']>) => {
    setState((prev) => ({
      ...prev,
      plan: applyAnalyzerPatch(prev.plan, patch),
    }));
  };

  const handleAddMeasurement = (entry: BodyMeasurementEntry) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        currentWeightKg: entry.weightKg,
      },
      measurements: [...prev.measurements, entry],
    }));
  };

  const handleAddNutritionRecovery = (entry: NutritionRecoveryEntry) => {
    setState((prev) => ({
      ...prev,
      nutritionRecovery: [...prev.nutritionRecovery, entry],
    }));
  };

  const handleSaveProfileAndRegenerate = (updatedProfile: UserProfile) => {
    setState((prev) => {
      const nextPlan = generateTrainingPlan(
        updatedProfile,
        prev.workoutLogs,
        prev.nutritionRecovery
      );
      return {
        ...prev,
        profile: updatedProfile,
        plan: nextPlan,
      };
    });
    setActiveTab('plan');
  };

  const handleImportState = (nextState: AthleticAppState) => {
    setState(nextState);
  };

  const handleResetDemo = () => {
    setState(resetToSeedState());
    setShowOnboardingOverride(false);
  };

  const handleCompleteOnboarding = (profile: UserProfile) => {
    const fresh = createFreshUserAppState(profile);
    setState(fresh);
    setShowOnboardingOverride(false);
    setActiveTab('dashboard');
  };

  const handleUseDemoFromOnboarding = () => {
    const seed = resetToSeedState();
    setState({ ...seed, onboardingCompleted: true });
    setShowOnboardingOverride(false);
    setActiveTab('dashboard');
  };

  if (state.onboardingCompleted === false || showOnboardingOverride) {
    return (
      <OnboardingWizard
        initialProfile={showOnboardingOverride ? state.profile : undefined}
        onComplete={handleCompleteOnboarding}
        onUseDemo={handleUseDemoFromOnboarding}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const sexBadgeText =
    state.profile.sex === 'femenino'
      ? 'Mujer'
      : state.profile.sex === 'masculino'
      ? 'Hombre'
      : 'Personalizado';

  return (
    <div className="min-h-screen bg-[var(--t-bg)] text-[#F1F5F9] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[var(--t-sidebar)] border-r border-white/10">
        <div className="h-16 px-6 flex items-center border-b border-white/10">
          <span className="font-display text-xl font-bold tracking-wide text-white whitespace-nowrap shrink-0">
            ATHLETIC PRO AI
          </span>
        </div>

        <nav aria-label="Navegación principal" className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[42px] ${
                  active
                    ? 'bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs text-slate-400 space-y-2">
          <div>
            <div className="font-medium text-slate-200 truncate">
              {state.profile.name} · {sexBadgeText}
            </div>
            <div className="truncate">{state.plan.splitName}</div>
          </div>
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setShowOnboardingOverride(true)}
            className="w-full py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-slate-200 text-center cursor-pointer"
          >
            Reconfigurar Perfil / Asistente
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract: Brand (mobile) / Breadcrumb + Single Primary CTA */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[var(--t-bg)]/90 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display text-lg font-bold tracking-wide text-white whitespace-nowrap shrink-0">
              ATHLETIC PRO AI
            </span>
            <span className="hidden lg:inline text-sm font-semibold text-white whitespace-nowrap truncate">
              {currentNav.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="lg:hidden">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() => handleStartWorkout(state.plan.days[0]?.id || 'day_1')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] font-semibold text-xs hover:bg-[var(--t-accent-hover)] transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Entreno en Vivo
            </button>
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-7 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              onStartWorkout={handleStartWorkout}
              onNavigate={setActiveTab}
              onQuickRecoverySave={handleAddNutritionRecovery}
            />
          )}
          {activeTab === 'live' && (
            <LiveWorkoutView
              state={state}
              initialDayId={liveDayId}
              onSaveSession={handleSaveWorkoutSession}
              onSwapExerciseInPlan={handleSwapExerciseInPlan}
            />
          )}
          {activeTab === 'plan' && (
            <PlanPeriodizationView
              state={state}
              onUpdateWeeklyDaysAndReorganize={handleUpdateWeeklyDaysAndReorganize}
              onUpdatePlan={handleUpdatePlan}
              onStartDay={handleStartWorkout}
            />
          )}
          {activeTab === 'analyzer' && (
            <AnalyzerView state={state} onApplyPatch={handleApplyPatch} />
          )}
          {activeTab === 'body' && (
            <AnthropometryNutritionView
              state={state}
              onAddMeasurement={handleAddMeasurement}
              onAddNutritionRecovery={handleAddNutritionRecovery}
            />
          )}
          {activeTab === 'profile' && (
            <ProfileView
              state={state}
              onSaveProfileAndRegenerate={handleSaveProfileAndRegenerate}
              onImportState={handleImportState}
              onResetDemo={handleResetDemo}
              onReopenOnboarding={() => setShowOnboardingOverride(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Thumb Bar (<= 64px height, within 15% mobile viewport cap) */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[var(--t-sidebar)]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-6 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center h-full min-w-[44px] cursor-pointer ${
                active ? 'text-[var(--t-accent)]' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium mt-1 whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
      <OfflineIndicator />
    </div>
  );
}
