import { createSeedAppState } from '../data/seedData';
import { AthleticAppState } from '../types/athletic';

const STORAGE_KEY = 'athletic_pro_ai_state_v1';

export function loadAppState(): AthleticAppState {
  if (typeof window === 'undefined') {
    return createSeedAppState();
  }
  const forceAutostart = window.location.search.includes('autostart=1');
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      if (forceAutostart) {
        const seed = createSeedAppState();
        saveAppState(seed);
        return seed;
      }
      const initial = createSeedAppState();
      return {
        ...initial,
        onboardingCompleted: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AthleticAppState>;
    if (!parsed.profile || !parsed.plan || !Array.isArray(parsed.workoutLogs)) {
      const seed = createSeedAppState();
      saveAppState(seed);
      return seed;
    }
    return {
      onboardingCompleted: forceAutostart ? true : (parsed.onboardingCompleted ?? true),
      profile: parsed.profile,
      plan: parsed.plan,
      workoutLogs: parsed.workoutLogs,
      measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
      nutritionRecovery: Array.isArray(parsed.nutritionRecovery) ? parsed.nutritionRecovery : [],
    };
  } catch {
    return createSeedAppState();
  }
}

export function saveAppState(state: AthleticAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetToSeedState(): AthleticAppState {
  const seed = createSeedAppState();
  saveAppState(seed);
  return seed;
}

export function exportAppStateJson(state: AthleticAppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedAppState(rawJson: string): AthleticAppState {
  const parsed = JSON.parse(rawJson) as Partial<AthleticAppState>;
  if (!parsed || !parsed.profile || !parsed.plan || !Array.isArray(parsed.workoutLogs)) {
    throw new Error('El archivo JSON no contiene una estructura válida de Athletic Pro AI.');
  }
  return {
    profile: parsed.profile,
    plan: parsed.plan,
    workoutLogs: parsed.workoutLogs,
    measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
    nutritionRecovery: Array.isArray(parsed.nutritionRecovery) ? parsed.nutritionRecovery : [],
  };
}
