import { BiologicalSex } from '../types/athletic';

export type AppThemeMode = 'female' | 'male' | 'neutral';

export function getThemeModeForSex(sex: BiologicalSex | null | undefined): AppThemeMode {
  if (sex === 'femenino') return 'female';
  if (sex === 'masculino') return 'male';
  if (sex === 'otro') return 'neutral';
  return 'male';
}

export function applyDocumentTheme(sex: BiologicalSex | null | undefined): AppThemeMode {
  const mode = getThemeModeForSex(sex);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', mode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        mode === 'female' ? '#150912' : mode === 'male' ? '#060B16' : '#090C10'
      );
    }
  }
  return mode;
}

export function getChartThemeColors(sex: BiologicalSex | null | undefined): {
  accentColor: string;
  secondaryColor: string;
  innerBg: string;
} {
  const mode = getThemeModeForSex(sex);
  if (mode === 'female') {
    return {
      accentColor: '#F472B6',
      secondaryColor: '#FB7185',
      innerBg: '#12070F',
    };
  }
  if (mode === 'male') {
    return {
      accentColor: '#38BDF8',
      secondaryColor: '#818CF8',
      innerBg: '#070D1C',
    };
  }
  return {
    accentColor: '#C8F135',
    secondaryColor: '#38BDF8',
    innerBg: '#090C10',
  };
}
