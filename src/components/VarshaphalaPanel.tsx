import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, MapPin, RotateCcw } from 'lucide-react';
import { CityRecord } from '../data/cities';
import {
  ChartCalculationResult,
  PRESET_LABELS,
  PlanetId,
  SuryaSiddhantaConfig,
  dateToJulianDayUT,
  formatDMS,
} from '../engine/suryaSiddhanta';
import { CharaKarakaScheme, computeVargaChart } from '../engine/vargas';
import {
  ReturnLocationOverride,
  ReturnMode,
  computeAllMasaTimestamps,
  computeVarshaphala,
  formatDaysHoursDuration,
} from '../engine/varshaphala';
import { CitySearchCombobox } from './CitySearchCombobox';
import { PlanetaryTable } from './PlanetaryTable';
import { ChartStyle, VedicChartSvg } from './VedicChartSvg';

interface VarshaphalaPanelProps {
  natalChart: ChartCalculationResult;
  config: SuryaSiddhantaConfig;
  chartStyle: ChartStyle;
  onChangeChartStyle: (style: ChartStyle) => void;
  karakaScheme: CharaKarakaScheme;
  onChangeKarakaScheme: (scheme: CharaKarakaScheme) => void;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

const MUDDA_BAR_SHADES: Record<string, string> = {
  Sun: 'bg-[#C98A3D]',
  Moon: 'bg-[#8EA4BF]',
  Mars: 'bg-[#B85A4A]',
  Mercury: 'bg-[#5E937C]',
  Jupiter: 'bg-[#D4A853]',
  Venus: 'bg-[#B99574]',
  Saturn: 'bg-[#5A6C88]',
  Rahu: 'bg-[#6F7B90]',
  Ketu: 'bg-[#8F7A5B]',
};

function computeCurrentCompletedYears(natalChart: ChartCalculationResult): number {
  const now = new Date();
  const nowJD = dateToJulianDayUT(
    now.getUTCFullYear(),
    now.getUTCMonth() + 1,
    now.getUTCDate(),
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds(),
    0
  );
  const diffYears = Math.floor((nowJD - natalChart.julianDayUT) / 365.258756);
  return Math.max(0, Math.min(120, diffYears));
}

export const VarshaphalaPanel: React.FC<VarshaphalaPanelProps> = ({
  natalChart,
  config,
  chartStyle,
  onChangeChartStyle,
  karakaScheme,
  onChangeKarakaScheme,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const birthYear = useMemo(() => {
    const y = Number(natalChart.input.date.split('-')[0]);
    return Number.isFinite(y) ? y : 2000;
  }, [natalChart.input.date]);

  const defaultCompletedYears = useMemo(
    () => computeCurrentCompletedYears(natalChart),
    [natalChart]
  );

  const [completedYears, setCompletedYears] = useState<number>(defaultCompletedYears);
  const [returnMode, setReturnMode] = useState<ReturnMode>('varsha');
  const [masaIndex, setMasaIndex] = useState<number>(0);
  const [returnChartView, setReturnChartView] = useState<'D1' | 'BHAVA'>('D1');
  const [showLocationOverride, setShowLocationOverride] = useState<boolean>(false);
  const [locationOverride, setLocationOverride] =
    useState<ReturnLocationOverride | null>(null);
  const [expandedMuddaIdx, setExpandedMuddaIdx] = useState<number | null>(0);

  // Sync completed years if user loads a completely different birth chart
  const [lastNatalKey, setLastNatalKey] = useState<string>(
    `${natalChart.input.date}-${natalChart.input.time}`
  );
  const natalKey = `${natalChart.input.date}-${natalChart.input.time}`;
  if (natalKey !== lastNatalKey) {
    setLastNatalKey(natalKey);
    setCompletedYears(computeCurrentCompletedYears(natalChart));
    setMasaIndex(0);
  }

  const todayJD = useMemo(() => {
    const now = new Date();
    return dateToJulianDayUT(
      now.getUTCFullYear(),
      now.getUTCMonth() + 1,
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds(),
      0
    );
  }, []);

  const varsha = useMemo(
    () =>
      computeVarshaphala(
        natalChart,
        completedYears,
        returnMode,
        masaIndex,
        config,
        locationOverride
      ),
    [natalChart, completedYears, returnMode, masaIndex, config, locationOverride]
  );

  const activeUtcOffset = locationOverride?.utcOffset ?? natalChart.input.utcOffset;

  const masaEntries = useMemo(() => {
    if (returnMode !== 'masa') return [];
    return computeAllMasaTimestamps(
      natalChart,
      completedYears,
      config,
      activeUtcOffset
    );
  }, [returnMode, natalChart, completedYears, config, activeUtcOffset]);

  const returnD1Varga = useMemo(
    () => computeVargaChart(varsha.returnChart, 'D1'),
    [varsha.returnChart]
  );
  const returnBhavaVarga = useMemo(
    () => computeVargaChart(varsha.returnChart, 'BHAVA'),
    [varsha.returnChart]
  );

  const handleSelectCityOverride = (city: CityRecord) => {
    setLocationOverride({
      locationName: `${city.name}, ${city.country}`,
      latitude: city.latitude,
      longitude: city.longitude,
      utcOffset: city.utcOffset,
    });
  };

  const activeLocationName =
    locationOverride?.locationName ?? natalChart.input.locationName;
  const utcLabel = `UTC${activeUtcOffset >= 0 ? `+${activeUtcOffset}` : activeUtcOffset}`;
  const calendarYearApprox = birthYear + completedYears;

  return (
    <div className="space-y-6">
      {/* Controls & Exact Return Moment Header Card */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                {returnMode === 'varsha'
                  ? `Varshaphala (Year ${varsha.runningYearNumber} · Age ${varsha.completedYears})`
                  : `Masapravesha (Year ${varsha.runningYearNumber} · Masa ${varsha.masaIndex + 1})`}
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Exact Surya Siddhanta Solar Return · {PRESET_LABELS[config.preset]} · Target Sun{' '}
                <span className="font-mono tabular-nums text-[#D4A853]">
                  {formatDMS(varsha.targetSunLongitude)}
                </span>{' '}
                (residual {varsha.convergenceErrorArcsec.toFixed(4)}&quot;)
              </p>
            </div>

            {/* Mode Toggle: Varshapravesha vs Masapravesha */}
            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Solar return mode"
            >
              <button
                type="button"
                onClick={() => {
                  setReturnMode('varsha');
                  setMasaIndex(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  returnMode === 'varsha'
                    ? 'bg-[#D4A853] text-[#0B0E14]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                Varshapravesha (Annual)
              </button>
              <button
                type="button"
                onClick={() => setReturnMode('masa')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  returnMode === 'masa'
                    ? 'bg-[#D4A853] text-[#0B0E14]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                Masapravesha (12 Monthly)
              </button>
            </div>
          </div>

          {/* Year / Age Selector & Residence Override Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#1A212E]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#8994A7]">Completed Years (Age):</span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCompletedYears((y) => Math.max(0, y - 1))}
                  className="px-2.5 py-1 text-xs font-mono bg-[#0B0E14] border border-[#232C3C] text-[#EAE4D7] rounded hover:border-[#D4A853]/60"
                  aria-label="Previous solar year"
                >
                  −
                </button>
                <input
                  type="number"
                  min={0}
                  max={140}
                  value={completedYears}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) setCompletedYears(Math.max(0, Math.min(140, n)));
                  }}
                  aria-label="Completed years age"
                  className="w-16 text-center bg-[#0B0E14] border border-[#252F40] rounded py-1 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                />
                <button
                  type="button"
                  onClick={() => setCompletedYears((y) => Math.min(140, y + 1))}
                  className="px-2.5 py-1 text-xs font-mono bg-[#0B0E14] border border-[#232C3C] text-[#EAE4D7] rounded hover:border-[#D4A853]/60"
                  aria-label="Next solar year"
                >
                  +
                </button>
              </div>
              <span className="font-mono text-xs text-[#9DA6B5]">
                ({calendarYearApprox}–{calendarYearApprox + 1})
              </span>
              <button
                type="button"
                onClick={() => setCompletedYears(defaultCompletedYears)}
                className="px-2.5 py-1 text-xs text-[#D4A853] hover:text-[#ECC677] transition-colors whitespace-nowrap"
              >
                Current Year
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLocationOverride((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  locationOverride
                    ? 'bg-[#D4A853]/15 border-[#D4A853]/50 text-[#F2D184]'
                    : 'bg-[#0B0E14] border-[#232C3C] text-[#B6C0D0] hover:border-[#D4A853]/50'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                {locationOverride
                  ? `Residence: ${locationOverride.locationName}`
                  : 'Birth Location (Override)'}
              </button>
              {locationOverride && (
                <button
                  type="button"
                  onClick={() => setLocationOverride(null)}
                  title="Reset return chart location to Birth City"
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-[#9DA6B5] hover:text-[#EAE4D7]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Optional Current Residence City Override Drawer */}
          {showLocationOverride && (
            <div className="p-3.5 bg-[#0D1118] border border-[#1E2634] rounded-md space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#EAE4D7]">
                  Return Location Override (Current Residence City)
                </span>
                <span className="text-[11px] text-[#7D889B]">
                  Adjusts return Lagna, Sripati cusps, and local clock time
                </span>
              </div>
              <CitySearchCombobox
                currentLocationName={activeLocationName}
                onSelectCity={handleSelectCityOverride}
              />
            </div>
          )}

          {/* 12 Monthly Returns Grid (when Masapravesha is selected) */}
          {returnMode === 'masa' && (
            <div className="pt-2 border-t border-[#1A212E]">
              <div className="text-[11px] font-medium text-[#7F8B9E] mb-2">
                12 Masapravesha Solar Returns (Each +30° Sidereal Solar Step)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                {masaEntries.map((entry) => {
                  const active = masaIndex === entry.masaIndex;
                  return (
                    <button
                      key={entry.masaIndex}
                      type="button"
                      onClick={() => setMasaIndex(entry.masaIndex)}
                      className={`text-left px-2.5 py-2 rounded border transition-colors ${
                        active
                          ? 'bg-[#D4A853]/18 border-[#D4A853]/55 text-[#F5EFE3]'
                          : 'bg-[#0B0E14] border-[#1E2634] text-[#B6C0D0] hover:border-[#2E3B52]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="font-semibold text-[#D4A853]">
                          M{entry.masaIndex + 1}
                        </span>
                        <span className="text-[#707C91]">+{entry.sunOffsetDeg}°</span>
                      </div>
                      <div className="font-mono tabular-nums text-[10.5px] text-[#D5CFC2] mt-0.5 truncate">
                        {entry.dateTime}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Exact Return Moment, Muntha & Varshesha Summary Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#1E2634] bg-[#0D1118]/75">
          {/* Return Moment */}
          <div className="p-4">
            <div className="text-[11px] font-medium text-[#7F8B9E]">
              Exact {returnMode === 'varsha' ? 'Varshapravesha' : 'Masapravesha'} Moment
            </div>
            <div className="font-mono tabular-nums text-base font-semibold text-[#F5EFE3] mt-1">
              {varsha.returnLocalDate} · {varsha.returnLocalTime}
            </div>
            <div className="text-xs text-[#9DA6B5] mt-1">
              {activeLocationName} ({utcLabel}) ·{' '}
              <span className="text-[#D4A853]">
                {varsha.isDayReturn ? 'Day Return' : 'Night Return'}
              </span>
            </div>
          </div>

          {/* Muntha */}
          <div className="p-4">
            <div className="text-[11px] font-medium text-[#7F8B9E]">
              Muntha &amp; Munthesha
            </div>
            <div className="text-base font-semibold text-[#F5EFE3] mt-1">
              {varsha.muntha.signName}{' '}
              <span className="font-mono text-xs text-[#D4A853] font-medium">
                (H{varsha.muntha.houseInReturn} in Return)
              </span>
            </div>
            <div className="text-xs text-[#9DA6B5] mt-1">
              Lord: <strong className="text-[#EAE4D7] font-medium">{varsha.muntha.lord}</strong>
              {returnMode === 'masa' && (
                <>
                  {' '}· Masa Muntha:{' '}
                  <span className="text-[#E8C574]">
                    {varsha.muntha.masaSignName} (H{varsha.muntha.masaHouseInReturn})
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Varshesha (Year Lord) */}
          <div className="p-4">
            <div className="text-[11px] font-medium text-[#7F8B9E]">
              Varshesha (Year Lord)
            </div>
            <div className="text-base font-semibold text-[#F2D184] mt-1">
              {varsha.varshesha.lord}{' '}
              <span className="text-xs font-normal text-[#9DA6B5]">
                via {varsha.varshesha.selectedFromRole}
              </span>
            </div>
            <div className="text-[11.5px] text-[#8994A7] mt-1 leading-snug">
              {varsha.varshesha.reason}
            </div>
          </div>
        </div>
      </section>

      {/* Return Chart + Panchadhikari Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Return Chart Canvas (7 cols) */}
        <section className="xl:col-span-7 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#F2ECE0]">
                {returnMode === 'varsha' ? 'Varshaphala Chart' : `Masa ${varsha.masaIndex + 1} Chart`}
              </h3>
              <span className="text-xs text-[#8994A7] font-mono tabular-nums">
                Varsha Lagna: {varsha.returnChart.ascendant.signName}{' '}
                {formatDMS(varsha.returnChart.ascendant.degreeInSign)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
                role="group"
                aria-label="Return chart type"
              >
                <button
                  type="button"
                  onClick={() => setReturnChartView('D1')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    returnChartView === 'D1'
                      ? 'bg-[#D4A853] text-[#0B0E14]'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                  }`}
                >
                  Rashi (D1)
                </button>
                <button
                  type="button"
                  onClick={() => setReturnChartView('BHAVA')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    returnChartView === 'BHAVA'
                      ? 'bg-[#D4A853] text-[#0B0E14]'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                  }`}
                >
                  Bhava Chalita
                </button>
              </div>

              <div
                className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
                role="group"
                aria-label="Return chart style"
              >
                <button
                  type="button"
                  onClick={() => onChangeChartStyle('north')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    chartStyle === 'north'
                      ? 'bg-[#202939] text-[#F5EFE3]'
                      : 'text-[#8994A7] hover:text-[#EAE4D7]'
                  }`}
                >
                  North
                </button>
                <button
                  type="button"
                  onClick={() => onChangeChartStyle('south')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    chartStyle === 'south'
                      ? 'bg-[#202939] text-[#F5EFE3]'
                      : 'text-[#8994A7] hover:text-[#EAE4D7]'
                  }`}
                >
                  South
                </button>
              </div>
            </div>
          </div>

          <div className="p-5 flex justify-center">
            <VedicChartSvg
              chart={varsha.returnChart}
              vargaData={returnChartView === 'D1' ? returnD1Varga : returnBhavaVarga}
              style={chartStyle}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={onHoverPlanet}
            />
          </div>
        </section>

        {/* Panchadhikari (5 Office-Bearers) Table (5 cols) */}
        <section className="xl:col-span-5 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634]">
            <h3 className="font-serif text-lg font-semibold text-[#F2ECE0]">
              Panchadhikari (5 Office-Bearers)
            </h3>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Tajika Year Lord candidates &amp; aspect eligibility to Varsha Lagna
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] text-[#7F8B9E]">
                  <th className="py-2 pl-4 pr-2">Office</th>
                  <th className="py-2 px-2">Lord</th>
                  <th className="py-2 px-2">Pos</th>
                  <th className="py-2 px-2 text-center">Uch</th>
                  <th className="py-2 pl-2 pr-4 text-right">Lagna Aspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A212E]">
                {varsha.panchadhikari.map((c) => {
                  const isChosen =
                    c.lord === varsha.varshesha.lord &&
                    c.sanskritRole === varsha.varshesha.selectedFromRole;
                  return (
                    <tr
                      key={c.sanskritRole}
                      onMouseEnter={() => onHoverPlanet(c.lord)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className={
                        isChosen
                          ? 'bg-[#D4A853]/12 text-[#F5EFE3]'
                          : 'hover:bg-[#171E2B] text-[#C8D0DC]'
                      }
                    >
                      <td className="py-2.5 pl-4 pr-2">
                        <div className="font-medium text-[#EAE4D7]">{c.sanskritRole}</div>
                        <div className="text-[10.5px] text-[#788498]">{c.role}</div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className="font-semibold text-[#D4A853]">{c.lord}</span>
                        {isChosen && (
                          <span className="block text-[10px] text-[#F2D184]">Varshesha</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap font-mono tabular-nums text-[11px]">
                        H{c.houseInReturn} · {c.signName.slice(0, 3)}
                      </td>
                      <td
                        className="py-2.5 px-2 text-center font-mono tabular-nums whitespace-nowrap"
                        title={
                          c.isCombust
                            ? `Uchchadi ${c.uchchadiCode} (Asta / Combust: base dignity ${c.baseDignity} penalized to ${c.effectiveDignity.toFixed(1)} for Varshesha ranking)`
                            : `Uchchadi ${c.uchchadiCode} (base dignity ${c.baseDignity})`
                        }
                      >
                        <span className={c.isCombust ? 'text-amber-300 font-semibold' : ''}>
                          {c.uchchadiCode}
                        </span>
                        {c.isCombust && (
                          <span className="ml-1 text-[10px] font-sans text-amber-400">
                            Asta
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                        <span
                          className={
                            c.aspectsVarshaLagna ? 'text-emerald-300' : 'text-[#707C91]'
                          }
                          title={c.aspectNote}
                        >
                          {c.aspectsVarshaLagna ? 'Yes' : 'No'}
                        </span>
                        <div className="text-[10px] text-[#707C91]">{c.aspectNote}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Return Planetary Table (with full Uchchadi & Bhavesha) */}
      <PlanetaryTable
        chart={varsha.returnChart}
        uchchadi={varsha.returnUchchadi}
        bhavesha={varsha.returnBhavesha}
        karakaScheme={karakaScheme}
        onChangeKarakaScheme={onChangeKarakaScheme}
        hoveredPlanet={hoveredPlanet}
        onHoverPlanet={onHoverPlanet}
      />

      {/* Mudda Dasha (360-Day Compressed Vimshottari down to Antardasha) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
              {returnMode === 'varsha' ? 'Mudda Dasha (1-Year Compressed Vimshottari)' : 'Masa Mudda Dasha (1-Month Compressed)'}
            </h3>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Return Moon Nakshatra:{' '}
              <strong className="text-[#EAE4D7] font-medium">
                {varsha.muddaDasha.startNakshatra}
              </strong>{' '}
              (P{varsha.muddaDasha.startPada}) · Opening Lord:{' '}
              <span className="text-[#D4A853] font-medium">
                {varsha.muddaDasha.startLord}
              </span>{' '}
              · Span:{' '}
              <span className="font-mono tabular-nums">
                {varsha.muddaDasha.spanDays.toFixed(2)} days
              </span>
            </p>
          </div>
          <span className="text-[11px] text-[#7D889B]">
            Click any Mudda period to expand Antardasha sub-periods
          </span>
        </div>

        {/* Proportional Bar */}
        <div className="px-5 py-3 border-b border-[#1C2432] bg-[#0D1118]/70">
          <div className="flex w-full h-6 rounded overflow-hidden border border-[#232C3C] gap-px bg-[#0B0E14]">
            {varsha.muddaDasha.mahadashas.map((m) => {
              const pct = (m.effectiveDays / varsha.muddaDasha.spanDays) * 100;
              const isExpanded = expandedMuddaIdx === m.index;
              const isCurrent = todayJD >= m.startJD && todayJD < m.endJD;
              const shade = MUDDA_BAR_SHADES[m.lord] ?? 'bg-[#64748B]';
              return (
                <button
                  key={`${m.index}-${m.lord}`}
                  type="button"
                  onClick={() =>
                    setExpandedMuddaIdx((prev) => (prev === m.index ? null : m.index))
                  }
                  style={{ width: `${pct}%` }}
                  title={`${m.lord} Mudda: ${m.startDate} → ${m.endDate}`}
                  className={`h-full flex items-center justify-center text-[10.5px] font-mono font-semibold transition-opacity ${shade} ${
                    isExpanded
                      ? 'opacity-100 text-[#0B0E14] ring-1 ring-inset ring-[#F5EFE3]'
                      : isCurrent
                        ? 'opacity-90 text-[#0B0E14]'
                        : 'opacity-55 hover:opacity-85 text-[#0B0E14]'
                  }`}
                >
                  {pct >= 5 && m.abbr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mudda Accordion (Mahadasha -> Antardasha) */}
        <div className="divide-y divide-[#1A212E]">
          {varsha.muddaDasha.mahadashas.map((m) => {
            const isExpanded = expandedMuddaIdx === m.index;
            const isCurrent = todayJD >= m.startJD && todayJD < m.endJD;
            return (
              <div key={`${m.index}-${m.lord}`}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedMuddaIdx((prev) => (prev === m.index ? null : m.index))
                  }
                  aria-expanded={isExpanded}
                  className={`w-full px-5 py-2.5 flex items-center justify-between gap-4 text-left transition-colors ${
                    isExpanded ? 'bg-[#171E2B]' : 'hover:bg-[#141B26]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-[#D4A853] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#6B778B] shrink-0" />
                    )}
                    <span className="font-mono text-xs font-semibold text-[#D4A853] w-6 shrink-0">
                      {m.abbr}
                    </span>
                    <span className="text-sm font-medium text-[#F2ECE0]">
                      {m.lord} Mudda
                    </span>
                    <span className="text-xs text-[#7B879B]">{m.sanskritName}</span>
                    {isCurrent && (
                      <span className="text-xs font-medium text-[#D4A853]">
                        · Active
                      </span>
                    )}
                    {m.isOpeningBalance && (
                      <span className="text-xs text-[#8994A7]">· Opening Balance</span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums text-xs">
                    <span className="hidden sm:inline text-[#8994A7]">
                      {formatDaysHoursDuration(m.effectiveDays)}
                    </span>
                    <span className="text-[#D5CFC2]">
                      {m.startDate} <span className="text-[#5E6A7D] mx-1">→</span>{' '}
                      {m.endDate}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="bg-[#0C1017] border-t border-[#1C2432] px-5 py-2.5">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#1A212E] text-[11px] text-[#707C91]">
                            <th className="py-1.5 pr-3">Mudda Antardasha</th>
                            <th className="py-1.5 px-3">Start</th>
                            <th className="py-1.5 px-3">End</th>
                            <th className="py-1.5 pl-3 text-right">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#141B26] font-mono tabular-nums text-[11.5px]">
                          {m.antardashas.map((ad) => {
                            const isCurrentAd =
                              todayJD >= ad.startJD && todayJD < ad.endJD;
                            return (
                              <tr
                                key={`${m.index}-${ad.lord}`}
                                className={
                                  isCurrentAd
                                    ? 'bg-[#D4A853]/14 text-[#F5EFE3]'
                                    : 'text-[#C2CAD8] hover:bg-[#131924]'
                                }
                              >
                                <td className="py-1.5 pr-3 whitespace-nowrap font-sans">
                                  <span className="font-mono text-[#D4A853] mr-2">
                                    {m.abbr}-{ad.abbr}
                                  </span>
                                  <span className="font-medium text-[#EAE4D7]">
                                    {ad.lord}
                                  </span>
                                  {isCurrentAd && (
                                    <span className="ml-2 text-[#F5D384] font-semibold">
                                      · Now
                                    </span>
                                  )}
                                </td>
                                <td className="py-1.5 px-3 whitespace-nowrap">
                                  {ad.startDateTime}
                                </td>
                                <td className="py-1.5 px-3 whitespace-nowrap">
                                  {ad.endDateTime}
                                </td>
                                <td className="py-1.5 pl-3 whitespace-nowrap text-right text-[#8994A7]">
                                  {formatDaysHoursDuration(ad.durationDays)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
