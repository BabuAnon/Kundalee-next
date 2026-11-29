import {
  CalculationPreset,
  SuryaSiddhantaConfig,
  createPresetConfig,
} from '../engine/suryaSiddhanta';

export {
  CHART_CATEGORY_TAGS,
  DEFAULT_REFERENCE_CHARTS,
  SAVED_CHARTS_STORAGE_KEY,
  exportChartsAsJson,
  loadSavedCharts,
  mergeImportedCharts,
  parseImportedChartsJson,
  saveChartsToStorage,
} from './chartStorage';
export type { ChartCategoryTag, SavedChartRecord } from './chartStorage';

const CONFIG_STORAGE_KEY = 'kundalee_config_v051';

export function loadEngineConfig(): SuryaSiddhantaConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return createPresetConfig('vinayjha');
    const parsed = JSON.parse(raw) as Partial<SuryaSiddhantaConfig>;
    const preset: CalculationPreset =
      parsed.preset === 'classical' ||
      parsed.preset === 'makaranda' ||
      parsed.preset === 'vinayjha'
        ? parsed.preset
        : 'vinayjha';
    const base = createPresetConfig(preset);
    return {
      preset,
      applyBhujantara:
        typeof parsed.applyBhujantara === 'boolean'
          ? parsed.applyBhujantara
          : base.applyBhujantara,
      bhaganaBija: { ...base.bhaganaBija, ...(parsed.bhaganaBija ?? {}) },
      arcminOffsets: { ...base.arcminOffsets, ...(parsed.arcminOffsets ?? {}) },
      ayanamsha: { ...base.ayanamsha, ...(parsed.ayanamsha ?? {}) },
    };
  } catch {
    return createPresetConfig('vinayjha');
  }
}

export function saveEngineConfig(config: SuryaSiddhantaConfig): void {
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
