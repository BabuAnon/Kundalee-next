import { BirthInput } from '../engine/suryaSiddhanta';

export type ChartCategoryTag =
  | 'Personal'
  | 'Family'
  | 'Research'
  | 'Client'
  | 'Mundane'
  | 'Other';

export const CHART_CATEGORY_TAGS: ReadonlyArray<ChartCategoryTag> = [
  'Personal',
  'Family',
  'Research',
  'Client',
  'Mundane',
  'Other',
];

export interface SavedChartRecord {
  id: string;
  createdAt: string;
  updatedAt?: string;
  category?: ChartCategoryTag;
  notes?: string;
  birth: BirthInput;
}

export const SAVED_CHARTS_STORAGE_KEY = 'kundalee_saved_charts_v1';
const LEGACY_CHARTS_STORAGE_KEY = 'kundalee_next_saved_charts_v1';

export const DEFAULT_REFERENCE_CHARTS: SavedChartRecord[] = [
  {
    id: 'ref-ramanujan',
    createdAt: '2026-01-01T00:00:00.000Z',
    category: 'Research',
    notes: 'Mathematical prodigy reference horoscope (Erode, Tamil Nadu).',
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
    category: 'Research',
    notes: 'Classical Kolkata reference chart (pre-1906 local mean time).',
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
    category: 'Research',
    notes: 'Surya Siddhanta prime meridian (Ujjain / Lanka 75°46\'E) epoch reference.',
    birth: {
      name: 'Ujjain Meridian Epoch',
      date: '2000-01-01',
      time: '07:15:00',
      utcOffset: 5.5,
      latitude: 23.1765,
      longitude: 75.7667,
      locationName: 'Ujjain (Lanka Meridian), Madhya Pradesh, India',
    },
  },
];

function isValidCategoryTag(val: unknown): val is ChartCategoryTag {
  return (
    typeof val === 'string' &&
    (CHART_CATEGORY_TAGS as ReadonlyArray<string>).includes(val)
  );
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

function normalizeRecord(item: unknown): SavedChartRecord | null {
  if (!item || typeof item !== 'object') return null;
  const r = item as Record<string, unknown>;

  if (
    typeof r.id === 'string' &&
    typeof r.createdAt === 'string' &&
    isValidBirthInput(r.birth)
  ) {
    const birth: BirthInput = {
      ...r.birth,
      time: r.birth.time.length === 5 ? `${r.birth.time}:00` : r.birth.time,
    };
    const record: SavedChartRecord = {
      id: r.id,
      createdAt: r.createdAt,
      birth,
    };
    if (typeof r.updatedAt === 'string') {
      record.updatedAt = r.updatedAt;
    }
    if (isValidCategoryTag(r.category)) {
      record.category = r.category;
    }
    if (typeof r.notes === 'string' && r.notes.trim().length > 0) {
      record.notes = r.notes.trim().slice(0, 300);
    }
    return record;
  }

  if (isValidBirthInput(item)) {
    return {
      id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      birth: {
        ...item,
        time: item.time.length === 5 ? `${item.time}:00` : item.time,
      },
    };
  }

  return null;
}

export function loadSavedCharts(): SavedChartRecord[] {
  try {
    const raw = window.localStorage.getItem(SAVED_CHARTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .map(normalizeRecord)
          .filter((item): item is SavedChartRecord => item !== null);
      }
    }

    // Transparently migrate from legacy key if present
    const legacyRaw = window.localStorage.getItem(LEGACY_CHARTS_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw);
      if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
        const migrated = parsedLegacy
          .map(normalizeRecord)
          .filter((item): item is SavedChartRecord => item !== null);
        if (migrated.length > 0) {
          window.localStorage.setItem(
            SAVED_CHARTS_STORAGE_KEY,
            JSON.stringify(migrated)
          );
          return migrated;
        }
      }
    }

    window.localStorage.setItem(
      SAVED_CHARTS_STORAGE_KEY,
      JSON.stringify(DEFAULT_REFERENCE_CHARTS)
    );
    return DEFAULT_REFERENCE_CHARTS;
  } catch {
    return DEFAULT_REFERENCE_CHARTS;
  }
}

export function saveChartsToStorage(charts: SavedChartRecord[]): void {
  try {
    window.localStorage.setItem(SAVED_CHARTS_STORAGE_KEY, JSON.stringify(charts));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportChartsAsJson(charts: SavedChartRecord[]): void {
  const payload = {
    application: 'Kundalee Next',
    schemaVersion: 2,
    storageKey: SAVED_CHARTS_STORAGE_KEY,
    exportedAt: new Date().toISOString(),
    charts,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kundalee-saved-charts-${new Date().toISOString().slice(0, 10)}.json`;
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
    const parsed: unknown = JSON.parse(text);
    const rawList: unknown[] | null = Array.isArray(parsed)
      ? parsed
      : parsed &&
          typeof parsed === 'object' &&
          'charts' in parsed &&
          Array.isArray((parsed as { charts: unknown }).charts)
        ? ((parsed as { charts: unknown[] }).charts)
        : null;

    if (!rawList) {
      return {
        charts: [],
        error: 'JSON must be an array of charts or a Kundalee Next backup file.',
      };
    }

    const valid = rawList
      .map(normalizeRecord)
      .filter((item): item is SavedChartRecord => item !== null);

    if (valid.length === 0) {
      return {
        charts: [],
        error: 'No valid birth chart records found in this JSON file.',
      };
    }

    return { charts: valid };
  } catch {
    return {
      charts: [],
      error: 'Invalid JSON syntax. Please check the file and try again.',
    };
  }
}

export function mergeImportedCharts(
  existing: SavedChartRecord[],
  imported: SavedChartRecord[]
): SavedChartRecord[] {
  const existingIds = new Set(existing.map((c) => c.id));
  const prepared = imported.map((item) =>
    existingIds.has(item.id)
      ? {
          ...item,
          id: `${item.id}-${Math.random().toString(36).slice(2, 6)}`,
        }
      : item
  );
  return [...prepared, ...existing];
}
