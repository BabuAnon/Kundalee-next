import {
  BirthInput,
  CalculationPreset,
  SuryaSiddhantaConfig,
  createPresetConfig,
} from '../engine/suryaSiddhanta';

export interface SavedChartRecord {
  id: string;
  createdAt: string;
  birth: BirthInput;
}

const CHARTS_STORAGE_KEY = 'kundalee_next_saved_charts_v1';
const CONFIG_STORAGE_KEY = 'kundalee_config_v051';

export const DEFAULT_REFERENCE_CHARTS: SavedChartRecord[] = [
  {
    id: 'ref-ramanujan',
    createdAt: '2026-01-01T00:00:00.000Z',
    birth: {
      name: 'Srinivasa Ramanujan',
      date: '1887-12-22',
      time: '18:20:00',
      utcOffset: 5.5,
      latitude: 11.341,
      longitude: 77.7172,
      locationName: 'Erode, Tamil Nadu, India',
    },
  },
  {
    id: 'ref-vivekananda',
    createdAt: '2026-01-01T00:00:00.000Z',
    birth: {
      name: 'Swami Vivekananda',
      date: '1863-01-12',
      time: '06:33:00',
      utcOffset: 5.89,
      latitude: 22.5726,
      longitude: 88.3639,
      locationName: 'Kolkata, West Bengal, India',
    },
  },
  {
    id: 'ref-ujjain-y2k',
    createdAt: '2026-01-01T00:00:00.000Z',
    birth: {
      name: 'Ujjain Meridian Epoch',
      date: '2000-01-01',
      time: '07:15:00',
      utcOffset: 5.5,
      latitude: 23.1765,
      longitude: 75.7667,
      locationName: 'Ujjain (Lanka Meridian), India',
    },
  },
];

export function loadSavedCharts(): SavedChartRecord[] {
  try {
    const raw = window.localStorage.getItem(CHARTS_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(CHARTS_STORAGE_KEY, JSON.stringify(DEFAULT_REFERENCE_CHARTS));
      return DEFAULT_REFERENCE_CHARTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_REFERENCE_CHARTS;
    return parsed.filter(isValidSavedChart);
  } catch {
    return DEFAULT_REFERENCE_CHARTS;
  }
}

export function saveChartsToStorage(charts: SavedChartRecord[]): void {
  try {
    window.localStorage.setItem(CHARTS_STORAGE_KEY, JSON.stringify(charts));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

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

function isValidBirthInput(obj: unknown): obj is BirthInput {
  if (!obj || typeof obj !== 'object') return false;
  const b = obj as Record<string, unknown>;
  return (
    typeof b.name === 'string' &&
    typeof b.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(b.date) &&
    typeof b.time === 'string' &&
    /^\d{2}:\d{2}(:\d{2})?$/.test(b.time) &&
    typeof b.utcOffset === 'number' &&
    Number.isFinite(b.utcOffset) &&
    typeof b.latitude === 'number' &&
    Number.isFinite(b.latitude) &&
    typeof b.longitude === 'number' &&
    Number.isFinite(b.longitude) &&
    typeof b.locationName === 'string'
  );
}

function isValidSavedChart(obj: unknown): obj is SavedChartRecord {
  if (!obj || typeof obj !== 'object') return false;
  const r = obj as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.createdAt === 'string' &&
    isValidBirthInput(r.birth)
  );
}

export function exportChartsAsJson(charts: SavedChartRecord[]): void {
  const payload = {
    application: 'Kundalee Next',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    charts,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kundalee-next-charts-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedChartsJson(text: string): {
  charts: SavedChartRecord[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(text);
    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray(parsed.charts)
        ? parsed.charts
        : null;

    if (!rawList) {
      return { charts: [], error: 'JSON must be an array of charts or a Kundalee Next export file.' };
    }

    const valid: SavedChartRecord[] = [];
    for (const item of rawList) {
      if (isValidSavedChart(item)) {
        valid.push({
          ...item,
          birth: {
            ...item.birth,
            time: item.birth.time.length === 5 ? `${item.birth.time}:00` : item.birth.time,
          },
        });
      } else if (isValidBirthInput(item)) {
        valid.push({
          id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
          birth: {
            ...item,
            time: item.time.length === 5 ? `${item.time}:00` : item.time,
          },
        });
      }
    }

    if (valid.length === 0) {
      return { charts: [], error: 'No valid birth chart records found in JSON file.' };
    }

    return { charts: valid };
  } catch {
    return { charts: [], error: 'Invalid JSON syntax. Please check the file and try again.' };
  }
}
