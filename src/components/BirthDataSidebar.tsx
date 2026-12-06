import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Clock,
  Download,
  History,
  Save,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { CityRecord } from '../data/offlineCities';
import { computeBarhaspatyaSamvatsara } from '../engine/natalReferenceEngine';
import {
  BirthInput,
  ChartCalculationResult,
  SuryaSiddhantaConfig,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  SavedChartRecord,
  exportChartsAsJson,
  parseImportedChartsJson,
} from '../utils/chartStorage';
import { CitySearchCombobox } from './CitySearchCombobox';

interface BirthDataSidebarProps {
  birth: BirthInput;
  onChangeBirth: (next: BirthInput) => void;
  config: SuryaSiddhantaConfig;
  onToggleBhujantara: (enabled: boolean) => void;
  onOpenBijaInspector: () => void;
  onOpenSavedCharts: () => void;
  chart: ChartCalculationResult;
  savedCharts: SavedChartRecord[];
  activeChartId: string | null;
  onSaveChart: () => void;
  onLoadChart: (record: SavedChartRecord) => void;
  onDeleteChart: (id: string) => void;
  onImportCharts: (records: SavedChartRecord[]) => void;
}

/** Detect whether the current birth coordinates/location correspond to India */
function isIndianLocation(birth: BirthInput): boolean {
  const loc = birth.locationName.toLowerCase();
  if (loc.includes('india')) return true;
  // Approximate India geographic bounding box (excluding Nepal/Sri Lanka/Bangladesh/Pakistan labels)
  if (
    loc.includes('nepal') ||
    loc.includes('sri lanka') ||
    loc.includes('bangladesh') ||
    loc.includes('pakistan')
  ) {
    return false;
  }
  return (
    birth.latitude >= 6.5 &&
    birth.latitude <= 37.5 &&
    birth.longitude >= 68.0 &&
    birth.longitude <= 97.5 &&
    Math.abs(birth.utcOffset - 5.5) <= 1.25
  );
}

/** Madras Railway Time (80° 14' 54" E) = UTC +5h 20m 50s ≈ +5.3472 hours */
const MADRAS_TIME_OFFSET = 5.35;

export const BirthDataSidebar: React.FC<BirthDataSidebarProps> = ({
  birth,
  onChangeBirth,
  config,
  onToggleBhujantara,
  onOpenBijaInspector,
  onOpenSavedCharts,
  chart,
  savedCharts,
  activeChartId,
  onSaveChart,
  onLoadChart,
  onDeleteChart,
  onImportCharts,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const showTempFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const jupiterYear = useMemo(
    () =>
      computeBarhaspatyaSamvatsara(
        chart.ahargana,
        config.bhaganaBija.jupiter
      ),
    [chart.ahargana, config.bhaganaBija.jupiter]
  );

  // Historical India Timezone Detection (WWII War Time & Pre-1906 Standardization)
  const indiaTimezoneNotice = useMemo(() => {
    if (!isIndianLocation(birth) || !/^\d{4}-\d{2}-\d{2}$/.test(birth.date)) {
      return null;
    }

    // WWII India War Time: 1942-09-01 through 1945-10-14 (UTC+6:30)
    if (birth.date >= '1942-09-01' && birth.date <= '1945-10-14') {
      return {
        kind: 'war-time' as const,
        isApplied: Math.abs(birth.utcOffset - 6.5) < 0.01,
      };
    }

    // Pre-IST Era: Before 1906-01-01 (Madras Railway Time +5:20:50 or Local Mean Time)
    if (birth.date < '1906-01-01') {
      const lmtOffset = Number((birth.longitude / 15).toFixed(2));
      return {
        kind: 'pre-1906' as const,
        lmtOffset,
        isMadrasApplied: Math.abs(birth.utcOffset - MADRAS_TIME_OFFSET) < 0.02,
        isLmtApplied: Math.abs(birth.utcOffset - lmtOffset) < 0.02,
      };
    }

    return null;
  }, [birth]);

  const handleSetNow = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const offsetHours = -now.getTimezoneOffset() / 60;
    onChangeBirth({
      ...birth,
      name:
        birth.name.trim() === '' || birth.name.startsWith('Prashna')
          ? `Prashna (${date})`
          : birth.name,
      date,
      time,
      utcOffset: Number(offsetHours.toFixed(2)),
    });
  };

  const handleCitySelect = (city: CityRecord) => {
    onChangeBirth({
      ...birth,
      latitude: city.latitude,
      longitude: city.longitude,
      utcOffset: city.utcOffset,
      locationName: `${city.name}, ${city.region}, ${city.country}`,
    });
  };

  const handleSaveClick = () => {
    onSaveChart();
    showTempFeedback('ok', 'Chart saved to local storage.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedChartsJson(text);
      if (result.error) {
        showTempFeedback('err', result.error);
      } else {
        onImportCharts(result.charts);
        showTempFeedback(
          'ok',
          `Imported ${result.charts.length} chart${result.charts.length > 1 ? 's' : ''}.`
        );
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleNumberChange = (
    field: 'utcOffset' | 'latitude' | 'longitude',
    raw: string
  ) => {
    const num = parseFloat(raw);
    onChangeBirth({
      ...birth,
      [field]: Number.isFinite(num) ? num : 0,
    });
  };

  const ensureSecondsFormat = (val: string) => {
    if (!val) return '00:00:00';
    return val.length === 5 ? `${val}:00` : val;
  };

  return (
    <aside className="w-full lg:w-[368px] shrink-0 space-y-5">
      {/* Birth Data Form Panel */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
            Birth Data
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSetNow}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#D5CFC2] bg-[#18202D] border border-[#293447] rounded hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-[#D4A853]" />
              Now
            </button>
            <button
              type="button"
              onClick={handleSaveClick}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0B0E14] bg-[#D4A853] rounded hover:bg-[#E3BA68] transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        </div>

        {/* Name */}
        <div>
          <label htmlFor="birth-name" className="block text-xs font-medium text-[#9DA6B5] mb-1.5">
            Native / Chart Title
          </label>
          <input
            id="birth-name"
            type="text"
            value={birth.name}
            onChange={(e) => onChangeBirth({ ...birth, name: e.target.value })}
            placeholder="Enter name or event"
            className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-3 py-2 text-sm text-[#EAE4D7] placeholder-[#5D687B] focus:outline-none focus:border-[#D4A853] transition-colors"
          />
        </div>

        {/* Date & Time (with seconds) */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="birth-date" className="block text-xs font-medium text-[#9DA6B5] mb-1.5">
              Date
            </label>
            <input
              id="birth-date"
              type="date"
              value={birth.date}
              onChange={(e) => onChangeBirth({ ...birth, date: e.target.value })}
              className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-2.5 py-2 font-mono tabular-nums text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853] transition-colors [color-scheme:dark]"
            />
          </div>
          <div>
            <label htmlFor="birth-time" className="block text-xs font-medium text-[#9DA6B5] mb-1.5">
              Time (HH:MM:SS)
            </label>
            <input
              id="birth-time"
              type="time"
              step="1"
              value={birth.time}
              onChange={(e) =>
                onChangeBirth({ ...birth, time: ensureSecondsFormat(e.target.value) })
              }
              className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-2.5 py-2 font-mono tabular-nums text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853] transition-colors [color-scheme:dark]"
            />
          </div>
        </div>

        {/* Offline City Combobox */}
        <CitySearchCombobox
          currentLocationName={birth.locationName}
          onSelectCity={handleCitySelect}
          onChangeLocationName={(locationName) =>
            onChangeBirth({ ...birth, locationName })
          }
        />

        {/* Historical India Timezone Helper Banner */}
        {indiaTimezoneNotice?.kind === 'war-time' && (
          <div
            role="status"
            className="p-3 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs space-y-2"
          >
            <div className="flex items-start gap-2 text-amber-200">
              <History className="w-3.5 h-3.5 mt-0.5 text-amber-400 shrink-0" />
              <p className="leading-relaxed">
                <strong className="font-semibold">WWII India War Time (1942–1945):</strong>{' '}
                Clocks in British India ran at <span className="font-mono">UTC+6:30</span> (+1h ahead of IST) from 1 Sep 1942 to 14 Oct 1945.
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pl-5">
              {indiaTimezoneNotice.isApplied ? (
                <span className="text-[11px] font-mono text-emerald-300">
                  UTC+6.5 (War Time) active
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onChangeBirth({ ...birth, utcOffset: 6.5 })}
                  className="px-2.5 py-1 text-[11px] font-medium bg-amber-400/20 text-amber-200 border border-amber-400/40 rounded hover:bg-amber-400/30 transition-colors whitespace-nowrap"
                >
                  Apply UTC+6.5 (+1h)
                </button>
              )}
              {indiaTimezoneNotice.isApplied && (
                <button
                  type="button"
                  onClick={() => onChangeBirth({ ...birth, utcOffset: 5.5 })}
                  className="text-[11px] text-[#9DA6B5] hover:text-[#EAE4D7] underline"
                >
                  Revert to +5.5
                </button>
              )}
            </div>
          </div>
        )}

        {indiaTimezoneNotice?.kind === 'pre-1906' && (
          <div
            role="status"
            className="p-3 rounded-md bg-[#D4A853]/10 border border-[#D4A853]/30 text-xs space-y-2"
          >
            <div className="flex items-start gap-2 text-[#EBD094]">
              <History className="w-3.5 h-3.5 mt-0.5 text-[#D4A853] shrink-0" />
              <p className="leading-relaxed">
                <strong className="font-semibold">Pre-1906 India Time:</strong>{' '}
                Before IST (<span className="font-mono">+5:30</span>) was standardized on 1 Jan 1906, clocks followed Madras Railway Time (<span className="font-mono">+5:20:50</span>) or Local Mean Time (<span className="font-mono">+{indiaTimezoneNotice.lmtOffset}h</span>).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pl-5">
              <button
                type="button"
                onClick={() =>
                  onChangeBirth({ ...birth, utcOffset: MADRAS_TIME_OFFSET })
                }
                className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                  indiaTimezoneNotice.isMadrasApplied
                    ? 'bg-[#D4A853] text-[#0B0E14] border-[#D4A853]'
                    : 'bg-[#171E2B] text-[#E5C67E] border-[#D4A853]/40 hover:bg-[#D4A853]/20'
                }`}
              >
                Madras (+5.35h)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeBirth({ ...birth, utcOffset: indiaTimezoneNotice.lmtOffset })
                }
                className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                  indiaTimezoneNotice.isLmtApplied
                    ? 'bg-[#D4A853] text-[#0B0E14] border-[#D4A853]'
                    : 'bg-[#171E2B] text-[#E5C67E] border-[#D4A853]/40 hover:bg-[#D4A853]/20'
                }`}
              >
                Use LMT (+{indiaTimezoneNotice.lmtOffset}h)
              </button>
            </div>
          </div>
        )}

        {/* UTC Offset, Latitude, Longitude */}
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="birth-utc" className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
              UTC Offset (h)
            </label>
            <input
              id="birth-utc"
              type="number"
              step="0.01"
              min="-12"
              max="14"
              value={birth.utcOffset}
              onChange={(e) => handleNumberChange('utcOffset', e.target.value)}
              className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-2 py-1.5 font-mono tabular-nums text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
            />
          </div>
          <div>
            <label htmlFor="birth-lat" className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
              Latitude (°N)
            </label>
            <input
              id="birth-lat"
              type="number"
              step="0.0001"
              min="-65.5"
              max="65.5"
              value={birth.latitude}
              onChange={(e) => handleNumberChange('latitude', e.target.value)}
              className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-2 py-1.5 font-mono tabular-nums text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
            />
          </div>
          <div>
            <label htmlFor="birth-lon" className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
              Longitude (°E)
            </label>
            <input
              id="birth-lon"
              type="number"
              step="0.0001"
              min="-180"
              max="180"
              value={birth.longitude}
              onChange={(e) => handleNumberChange('longitude', e.target.value)}
              className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-2 py-1.5 font-mono tabular-nums text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
            />
          </div>
        </div>
      </section>

      {/* Surya Siddhanta Engine Preset & Telemetry Readout */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
            Surya Siddhanta Engine
          </h2>
          <button
            type="button"
            onClick={onOpenBijaInspector}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#D4A853] hover:text-[#ECC677] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Bija Inspector
          </button>
        </div>

        {/* Locked Pure Vinay Jha Engine Badge */}
        <div className="px-2.5 py-2 rounded-md bg-[#0B0E14] border border-[#D4A853]/30 flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[#F2D184]">
              Vinay Jha (kundlee.dll)
            </div>
            <div className="text-[10.5px] text-[#7F8B9E]">
              Phalit.exe v9.6.3 · Pure Surya Siddhanta
            </div>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D4A853]/15 text-[#F2D184] border border-[#D4A853]/30">
            Locked
          </span>
        </div>

        {/* Bhujantara (Ch. 2 v. 46) Quick Toggle */}
        <label className="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded bg-[#0D1118] border border-[#1E2634] cursor-pointer">
          <div className="min-w-0">
            <span className="text-xs font-medium text-[#EAE4D7] block">
              Bhujantara (Ch. 2 v. 46)
            </span>
            <span className="text-[11px] text-[#788498] font-mono tabular-nums">
              {config.applyBhujantara
                ? `Active (${chart.bhujantaraMinutes >= 0 ? '+' : ''}${chart.bhujantaraMinutes.toFixed(2)} min)`
                : 'Disabled (mean civil time)'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={config.applyBhujantara}
            onChange={(e) => onToggleBhujantara(e.target.checked)}
            className="h-4 w-4 accent-[#D4A853] rounded cursor-pointer shrink-0"
          />
        </label>

        {/* Astronomical Readout (Clean Hairline Key-Value List) */}
        <dl className="divide-y divide-[#1A212E] text-xs">
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Local Sunrise / Sunset</dt>
            <dd className="font-mono tabular-nums text-[#EAE4D7]">
              {chart.solarEvents.sunriseLocalTime}{' '}
              <span className="text-[#5C687C]">/</span>{' '}
              {chart.solarEvents.sunsetLocalTime}
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Vedic Vara</dt>
            <dd className="text-[#EAE4D7] text-right">
              {chart.panchanga.vara} · {chart.panchanga.varaSanskrit}
              {chart.panchanga.isPreSunriseVara && (
                <span className="text-[11px] text-[#D4A853] ml-1.5">(pre-sunrise)</span>
              )}
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Panchanga Tithi</dt>
            <dd className="text-[#EAE4D7] text-right">
              {chart.panchanga.paksha} {chart.panchanga.tithiName}
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Nitya Yoga · Karana</dt>
            <dd className="text-[#EAE4D7] text-right">
              <span>{chart.panchanga.yogaName}</span>
              <span className="text-[#5C687C] mx-1">·</span>
              <span className="text-[#C8D0DC]">{chart.panchanga.karanaName}</span>
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt
              className="text-[#8691A4]"
              title="Elapsed Vedic time since local sunrise (1 civil day = 60 Ghatis; 1 Ghati = 60 Palas = 24 min)"
            >
              Ishtakala (Since Sunrise)
            </dt>
            <dd className="font-mono tabular-nums text-[#E8C574]">
              {chart.panchanga.ishtakalaFormatted}
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Ahargana (Lanka)</dt>
            <dd className="font-mono tabular-nums text-[#EAE4D7]">
              {chart.ahargana.toFixed(5)} d
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Kaliyuga Year</dt>
            <dd className="font-mono tabular-nums text-[#EAE4D7]">
              {chart.kaliyugaYear.toFixed(3)}
            </dd>
          </div>
          <div
            className="py-2 flex items-center justify-between gap-2"
            title={`Surya Siddhanta Ch. 1 v. 55 Barhaspatya Samvatsara · Kali Jovian Year #${jupiterYear.kaliJovianYearRunning} · Mean Guru in ${jupiterYear.meanJupiterSignName} (${jupiterYear.progressInSignPct.toFixed(1)}%)`}
          >
            <dt className="text-[#8691A4]">Jupiter Year (Samvatsara)</dt>
            <dd className="text-right">
              <span className="font-medium text-[#F2D184]">
                {jupiterYear.name}
              </span>
              <span className="ml-1.5 font-mono tabular-nums text-[11px] text-[#8D97A7]">
                #{jupiterYear.number}/60
              </span>
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">SSS Ayanamsha</dt>
            <dd className="font-mono tabular-nums text-[#D4A853]">
              {formatDMS(chart.ayanamsha)}
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Obliquity (ε) · Charaphala</dt>
            <dd className="font-mono tabular-nums text-[#C8D0DC]">
              {chart.obliquity.toFixed(1)}° ·{' '}
              {chart.solarEvents.charaphalaMinutes >= 0 ? '+' : ''}
              {chart.solarEvents.charaphalaMinutes.toFixed(1)}m
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-[#8691A4]">Deshantara (75°46&apos;E)</dt>
            <dd className="font-mono tabular-nums text-[#C8D0DC]">
              {chart.deshantaraMinutes >= 0 ? '+' : ''}
              {chart.deshantaraMinutes.toFixed(1)} min
            </dd>
          </div>
        </dl>
      </section>

      {/* Saved Charts Quick Library */}
      <section
        id="saved-charts"
        className="bg-[#11161F] border border-[#222B3A] rounded-lg p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenSavedCharts}
            className="inline-flex items-center gap-2 text-left group"
          >
            <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] group-hover:text-[#F2D184] transition-colors tracking-wide">
              Saved Charts
            </h2>
            <span className="font-mono tabular-nums text-xs text-[#7E899B]">
              ({savedCharts.length})
            </span>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSavedCharts}
              title="Open full Saved Charts manager with tags, notes, and search"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#F2D184] bg-[#D4A853]/12 border border-[#D4A853]/35 rounded hover:bg-[#D4A853]/20 transition-colors whitespace-nowrap"
            >
              <Bookmark className="w-3 h-3" />
              Manage
            </button>
            <button
              type="button"
              onClick={() => exportChartsAsJson(savedCharts)}
              title="Export saved charts as JSON"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#C5CCD8] bg-[#161D29] border border-[#252F40] rounded hover:border-[#D4A853]/60 hover:text-[#F2ECE0] transition-colors whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              Export
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import charts from JSON"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#C5CCD8] bg-[#161D29] border border-[#252F40] rounded hover:border-[#D4A853]/60 hover:text-[#F2ECE0] transition-colors whitespace-nowrap"
            >
              <Upload className="w-3 h-3" />
              Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {feedback && (
          <p
            role="status"
            className={`text-xs px-2.5 py-1.5 rounded border ${
              feedback.type === 'ok'
                ? 'bg-[#D4A853]/10 border-[#D4A853]/30 text-[#E5C67E]'
                : 'bg-[#E07A5F]/10 border-[#E07A5F]/30 text-[#E89882]'
            }`}
          >
            {feedback.text}
          </p>
        )}

        {savedCharts.length === 0 ? (
          <p className="text-xs text-[#7D889B] py-3">
            No saved charts yet. Enter birth details above and click Save to store locally.
          </p>
        ) : (
          <ul className="divide-y divide-[#1A212E] max-h-64 overflow-y-auto -mx-1 px-1">
            {savedCharts.map((record) => {
              const isSelected = activeChartId === record.id;
              return (
                <li
                  key={record.id}
                  className="py-2 flex items-center justify-between gap-2 group"
                >
                  <button
                    type="button"
                    onClick={() => onLoadChart(record)}
                    className="min-w-0 flex-1 text-left focus:outline-none"
                  >
                    <div
                      className={`text-sm font-medium truncate transition-colors ${
                        isSelected
                          ? 'text-[#D4A853]'
                          : 'text-[#EAE4D7] group-hover:text-[#F5EFE3]'
                      }`}
                    >
                      {record.birth.name || 'Untitled Chart'}
                    </div>
                    <div className="text-[11px] text-[#7D889B] font-mono tabular-nums truncate mt-0.5">
                      {record.birth.date} · {record.birth.time}
                      {record.category && (
                        <span className="font-sans text-[#BFA875]">
                          {' '}· {record.category}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#667286] truncate">
                      {record.birth.locationName}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteChart(record.id)}
                    aria-label={`Delete ${record.birth.name}`}
                    className="p-1.5 text-[#667286] hover:text-[#E07A5F] rounded transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
};
