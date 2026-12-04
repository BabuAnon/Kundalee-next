import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { CityRecord, searchOfflineCities } from '../data/offlineCities';
import { ClassicalPlanetId } from '../engine/kundaleeAnalysis';
import {
  ChoghadiyaQuality,
  PanchangaLocationInput,
  computePanchangaAndMuhurta,
} from '../engine/panchangaEngine';
import {
  ChartCalculationResult,
  PlanetId,
  SuryaSiddhantaConfig,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  TajikaLocation,
  VishwaBalaTier,
  castChartAtJD,
  computeA73MasaGrid,
  computeTajikaVarshaphala,
  formatDurationDaysCompact,
  formatSunDeg,
  getDefaultCompletedYears,
} from '../engine/tajikaEngine';
import { computeVargaChart } from '../engine/vargas';
import { ChartStyle, VedicChartSvg } from './VedicChartSvg';

interface VarshaphalaPanchangaPanelProps {
  natalChart: ChartCalculationResult;
  config: SuryaSiddhantaConfig;
  chartStyle: ChartStyle;
  onChangeChartStyle: (style: ChartStyle) => void;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (planet: PlanetId | null) => void;
}

type PrimaryView = 'varshaphala' | 'panchanga';
type VarshaSubTab = 'a73' | 'mudda' | 'patyayini' | 'sahamas';

const CLASSICAL_SEVEN: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

function getNowLocalDateTime(): { date: string; time: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}:${ss}` };
}

function stepDateByDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  return `${String(dt.getUTCFullYear()).padStart(4, '0')}-${String(
    dt.getUTCMonth() + 1
  ).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function getVishwaTierClass(tier: VishwaBalaTier): string {
  switch (tier) {
    case 'Poorna':
      return 'text-[#6EE7B7]';
    case 'Madhyama':
      return 'text-[#F2D184]';
    case 'Alpa':
      return 'text-[#93C5FD]';
    case 'Heena':
      return 'text-[#FCA5A5]';
  }
}

function getChoghadiyaClass(q: ChoghadiyaQuality): string {
  switch (q) {
    case 'Auspicious':
      return 'text-[#6EE7B7] bg-[#10B981]/12 border-[#10B981]/30';
    case 'Neutral':
      return 'text-[#93C5FD] bg-[#3B82F6]/12 border-[#3B82F6]/30';
    case 'Inauspicious':
      return 'text-[#FCA5A5] bg-[#EF4444]/12 border-[#EF4444]/30';
  }
}

export const VarshaphalaPanchangaPanel: React.FC<VarshaphalaPanchangaPanelProps> = ({
  natalChart,
  config,
  chartStyle,
  onChangeChartStyle,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [primaryView, setPrimaryView] = useState<PrimaryView>('varshaphala');

  // --- Varshaphala State ---
  const defaultAge = useMemo(
    () => getDefaultCompletedYears(natalChart),
    [natalChart]
  );
  const [completedYears, setCompletedYears] = useState<number>(defaultAge);
  const [useCustomCity, setUseCustomCity] = useState<boolean>(false);
  const [customLocation, setCustomLocation] = useState<TajikaLocation>({
    locationName: natalChart.input.locationName,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    utcOffset: natalChart.input.utcOffset,
  });
  const [varshaCityQuery, setVarshaCityQuery] = useState<string>('');
  const [showVarshaCityList, setShowVarshaCityList] = useState<boolean>(false);

  const [varshaSubTab, setVarshaSubTab] = useState<VarshaSubTab>('a73');
  const [selectedMasaIdx, setSelectedMasaIdx] = useState<number>(0); // 0..11
  const [subPeriodSelection, setSubPeriodSelection] = useState<{
    label: string;
    subtitle: string;
    jdUT: number;
  } | null>(null);

  // Mudda & Patyayini Drilldown State
  const [selectedMuddaMdIdx, setSelectedMuddaMdIdx] = useState<number>(0);
  const [selectedMuddaAdIdx, setSelectedMuddaAdIdx] = useState<number>(0);
  const [selectedPatMdIdx, setSelectedPatMdIdx] = useState<number>(0);

  // --- Panchanga State ---
  const initialNow = useMemo(() => getNowLocalDateTime(), []);
  const [pDate, setPDate] = useState<string>(initialNow.date);
  const [pTime, setPTime] = useState<string>(initialNow.time);
  const [pLocation, setPLocation] = useState<TajikaLocation>({
    locationName: natalChart.input.locationName,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    utcOffset: natalChart.input.utcOffset,
  });
  const [pCityQuery, setPCityQuery] = useState<string>('');
  const [showPCityList, setShowPCityList] = useState<boolean>(false);

  const varshaCityMatches = useMemo(
    () => searchOfflineCities(varshaCityQuery, 10),
    [varshaCityQuery]
  );
  const panchangaCityMatches = useMemo(
    () => searchOfflineCities(pCityQuery, 10),
    [pCityQuery]
  );

  // Compute Tajika Varshaphala Bundle
  const tajika = useMemo(
    () =>
      computeTajikaVarshaphala(
        natalChart,
        completedYears,
        config,
        useCustomCity ? customLocation : undefined
      ),
    [natalChart, completedYears, config, useCustomCity, customLocation]
  );

  const varshaD1Varga = useMemo(
    () => computeVargaChart(tajika.varshaChart, 'D1'),
    [tajika.varshaChart]
  );

  // Compute A73 12x12 Grid for active Masa
  const activeMasaItem = tajika.a73Masas[selectedMasaIdx] ?? tajika.a73Masas[0];
  const a73Grid = useMemo(
    () => computeA73MasaGrid(activeMasaItem, tajika.location.utcOffset, config),
    [activeMasaItem, tajika.location.utcOffset, config]
  );

  // On-demand Sub-Period Chart cast (Masa / Pratyantara / Sookshma)
  const subPeriodChartBundle = useMemo(() => {
    if (!subPeriodSelection) return null;
    const subChart = castChartAtJD(
      subPeriodSelection.jdUT,
      tajika.location,
      config,
      subPeriodSelection.label
    );
    return {
      ...subPeriodSelection,
      chart: subChart,
      varga: computeVargaChart(subChart, 'D1'),
    };
  }, [subPeriodSelection, tajika.location, config]);

  // Compute Panchanga & Muhurta (only when Panchanga view is active)
  const panchanga = useMemo(() => {
    if (primaryView !== 'panchanga') return null;
    const input: PanchangaLocationInput = {
      date: pDate,
      time: pTime,
      utcOffset: pLocation.utcOffset,
      latitude: pLocation.latitude,
      longitude: pLocation.longitude,
      locationName: pLocation.locationName,
    };
    return computePanchangaAndMuhurta(input, config);
  }, [primaryView, pDate, pTime, pLocation, config]);

  const handleSelectVarshaCity = (city: CityRecord) => {
    setCustomLocation({
      locationName: `${city.name}, ${city.country}`,
      latitude: city.latitude,
      longitude: city.longitude,
      utcOffset: city.utcOffset,
    });
    setVarshaCityQuery('');
    setShowVarshaCityList(false);
    setUseCustomCity(true);
  };

  const handleSelectPanchangaCity = (city: CityRecord) => {
    setPLocation({
      locationName: `${city.name}, ${city.country}`,
      latitude: city.latitude,
      longitude: city.longitude,
      utcOffset: city.utcOffset,
    });
    setPCityQuery('');
    setShowPCityList(false);
  };

  const activeMuddaMd =
    tajika.muddaDasha.mahadashas[selectedMuddaMdIdx] ??
    tajika.muddaDasha.mahadashas[0];
  const activeMuddaAd =
    activeMuddaMd.antardashas[selectedMuddaAdIdx] ??
    activeMuddaMd.antardashas[0];
  const activePatMd =
    tajika.patyayiniDasha.mahadashas[selectedPatMdIdx] ??
    tajika.patyayiniDasha.mahadashas[0];

  return (
    <div className="space-y-5">
      {/* Top Primary Switcher: Varshaphala (Tajika + A73) vs Panchanga & Muhurta (Panc01) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#F5EFE3]">
            Varshaphala (Tajika + A73) &amp; Panchanga (Panc01)
          </h2>
          <p className="text-xs text-[#9DA6B5] mt-0.5">
            Surya Siddhanta Solar Return, True-Sun Masa/Pratyantara/Sookshma Sub-Charts, Mudda &amp; Patyayini Dashas, 20 Sahamas, and 5-Limb Panchanga.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Varshaphala or Panchanga mode"
          className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-1 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={primaryView === 'varshaphala'}
            onClick={() => setPrimaryView('varshaphala')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              primaryView === 'varshaphala'
                ? 'bg-[#D4A853] text-[#0B0E14] font-semibold'
                : 'text-[#C8CFD9] hover:text-[#F5EFE3]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            Varshaphala (Tajika + A73)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={primaryView === 'panchanga'}
            onClick={() => setPrimaryView('panchanga')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              primaryView === 'panchanga'
                ? 'bg-[#D4A853] text-[#0B0E14] font-semibold'
                : 'text-[#C8CFD9] hover:text-[#F5EFE3]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            Panchanga &amp; Muhurta (Panc01)
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PRIMARY VIEW 1: VARSHAPHALA (TAJIKA + A73)                            */}
      {/* ===================================================================== */}
      {primaryView === 'varshaphala' && (
        <div className="space-y-5">
          {/* Controls: Age/Year Selector + Birth vs Custom City Relocator */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Age Stepper */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#9DA6B5]">
                  Completed Age:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCompletedYears((y) => Math.max(0, y - 1));
                    setSubPeriodSelection(null);
                  }}
                  className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#0D1119] border border-[#283244] text-[#C8CFD9] hover:border-[#D4A853]/60"
                >
                  -1Y
                </button>
                <input
                  type="number"
                  min={0}
                  max={140}
                  aria-label="Completed age in years"
                  value={completedYears}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n) && n >= 0) {
                      setCompletedYears(n);
                      setSubPeriodSelection(null);
                    }
                  }}
                  className="w-16 text-center bg-[#0D1119] border border-[#283244] rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-[#F5EFE3] focus:outline-none focus:border-[#D4A853]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setCompletedYears((y) => y + 1);
                    setSubPeriodSelection(null);
                  }}
                  className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#0D1119] border border-[#283244] text-[#C8CFD9] hover:border-[#D4A853]/60"
                >
                  +1Y
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompletedYears(defaultAge);
                    setSubPeriodSelection(null);
                  }}
                  className="px-2.5 py-1.5 text-xs rounded-md bg-[#D4A853]/16 border border-[#D4A853]/40 text-[#F2D184] hover:bg-[#D4A853]/25 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Current Age ({defaultAge}y)
                </button>
                <span className="text-xs font-mono text-[#8D97A7]">
                  Running Year #{tajika.runningYearNumber}
                </span>
              </div>

              {/* Birth City vs Relocated City Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setUseCustomCity(false)}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      !useCustomCity
                        ? 'bg-[#1D2533] text-[#F2D184] font-medium'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    Birth City
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseCustomCity(true)}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      useCustomCity
                        ? 'bg-[#1D2533] text-[#F2D184] font-medium'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    Relocated City
                  </button>
                </div>

                {/* North / South Chart Style */}
                <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => onChangeChartStyle('north')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      chartStyle === 'north'
                        ? 'bg-[#1D2533] text-[#F5EFE3]'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    North
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeChartStyle('south')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      chartStyle === 'south'
                        ? 'bg-[#1D2533] text-[#F5EFE3]'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    South
                  </button>
                </div>
              </div>
            </div>

            {/* Relocated City Offline Picker */}
            {useCustomCity && (
              <div className="pt-3 border-t border-[#1D2533] flex flex-wrap items-center gap-3 text-xs">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <input
                    type="text"
                    value={varshaCityQuery}
                    onFocus={() => setShowVarshaCityList(true)}
                    onBlur={() => setTimeout(() => setShowVarshaCityList(false), 180)}
                    onChange={(e) => {
                      setVarshaCityQuery(e.target.value);
                      setShowVarshaCityList(true);
                    }}
                    placeholder={`Search offline city (active: ${customLocation.locationName})`}
                    className="w-full bg-[#0D1119] border border-[#283244] rounded-md px-3 py-1.5 text-xs text-[#EAE4D7] placeholder-[#68758A] focus:outline-none focus:border-[#D4A853]"
                  />
                  {showVarshaCityList && varshaCityMatches.length > 0 && (
                    <ul className="absolute z-30 mt-1 w-full bg-[#11161F] border border-[#2D384D] rounded-md shadow-xl max-h-48 overflow-y-auto divide-y divide-[#1A2230]">
                      {varshaCityMatches.map((city) => (
                        <li key={city.id}>
                          <button
                            type="button"
                            onMouseDown={() => handleSelectVarshaCity(city)}
                            className="w-full text-left px-3 py-1.5 hover:bg-[#192232] flex items-center justify-between gap-2"
                          >
                            <span className="text-[#EAE4D7]">
                              {city.name}, {city.region}
                            </span>
                            <span className="font-mono text-[10px] text-[#8D97A7]">
                              UTC{city.utcOffset >= 0 ? `+${city.utcOffset}` : city.utcOffset}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <span className="font-mono text-[11px] text-[#8D97A7]">
                  <MapPin className="w-3 h-3 inline mr-1 text-[#D4A853]" />
                  {customLocation.locationName} ({customLocation.latitude.toFixed(2)}°,{' '}
                  {customLocation.longitude.toFixed(2)}°, UTC
                  {customLocation.utcOffset >= 0
                    ? `+${customLocation.utcOffset}`
                    : customLocation.utcOffset}
                  )
                </span>
              </div>
            )}
          </section>

          {/* Varsha Pravesh + Varshesha + Muntha Hero Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Varsha Pravesh Card */}
            <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-1.5">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Varsha Pravesh (Solar Return)
              </div>
              <div className="font-mono tabular-nums text-base font-semibold text-[#F5EFE3]">
                {tajika.varshaPraveshDisplay}
              </div>
              <div className="text-xs text-[#9DA6B5]">
                {tajika.isDayReturn ? 'Day Return (Dinamana)' : 'Night Return (Ratrimana)'} ·{' '}
                {tajika.location.locationName}
              </div>
              <div className="text-[11px] font-mono text-[#7D889B] pt-1">
                Sun {formatSunDeg(tajika.natalSunLon)} · Span {tajika.yearSpanDays.toFixed(4)}d ·
                err {tajika.convergenceResidualArcsec.toFixed(4)}&quot;
              </div>
            </section>

            {/* Varshesha Card */}
            <section className="bg-[#11161F] border border-[#D4A853]/35 rounded-lg p-4 space-y-1.5">
              <div className="text-[11px] uppercase tracking-wider text-[#D4A853]">
                Varshesha (Lord of the Year)
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-serif text-xl font-semibold text-[#F5EFE3]">
                  {tajika.varshesha.lord}
                </span>
                <span
                  className={`font-mono text-xs font-semibold ${getVishwaTierClass(
                    tajika.varshesha.tier
                  )}`}
                >
                  {tajika.varshesha.vishwaBala.toFixed(2)} / 20 VB ({tajika.varshesha.tier})
                </span>
              </div>
              <div className="text-xs text-[#B7C0CE]">
                Selected via {tajika.varshesha.selectedFromRole}
              </div>
              <div className="text-[11px] text-[#8D97A7] leading-snug">
                {tajika.varshesha.reason}
              </div>
            </section>

            {/* Muntha Card */}
            <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                  Muntha &amp; Munthesha
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    tajika.muntha.favorability === 'Favorable'
                      ? 'text-[#6EE7B7]'
                      : tajika.muntha.favorability === 'Moderate'
                        ? 'text-[#F2D184]'
                        : 'text-[#FCA5A5]'
                  }`}
                >
                  {tajika.muntha.favorability}
                </span>
              </div>
              <div className="font-serif text-xl font-semibold text-[#F5EFE3]">
                {tajika.muntha.signName}{' '}
                <span className="font-mono text-sm text-[#D4A853]">
                  (H{tajika.muntha.houseInVarsha})
                </span>
              </div>
              <div className="text-xs text-[#B7C0CE]">
                Lord: <strong className="text-[#EAE4D7]">{tajika.muntha.lord}</strong> in Varsha H
                {tajika.muntha.lordHouseInVarsha}
              </div>
              <div className="text-[11px] text-[#8D97A7] leading-snug">
                {tajika.muntha.favorabilityNote}
              </div>
            </section>
          </div>

          {/* Varsha Chart + Pancha-Vargiya Bala & Panchadhikari + Tajika Yogas */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left: Varsha Chart */}
            <section className="xl:col-span-5 bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                    Varshaphala Kundali (Year #{tajika.runningYearNumber})
                  </h3>
                  <p className="text-xs text-[#9DA6B5]">
                    Varsha Lagna: {tajika.varshaChart.ascendant.signName}{' '}
                    {formatDMS(tajika.varshaChart.ascendant.degreeInSign)} · Muntha:{' '}
                    {tajika.muntha.signName} (H{tajika.muntha.houseInVarsha})
                  </p>
                </div>
              </div>
              <div className="max-w-[430px] mx-auto">
                <VedicChartSvg
                  chart={tajika.varshaChart}
                  vargaData={varshaD1Varga}
                  style={chartStyle}
                  hoveredPlanet={hoveredPlanet}
                  onHoverPlanet={onHoverPlanet}
                />
              </div>
            </section>

            {/* Right: Pancha-Vargiya Bala & Panchadhikari */}
            <div className="xl:col-span-7 space-y-5 min-w-0">
              {/* Pancha-Vargiya Bala Table */}
              <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                    Pancha-Vargiya Bala (0–20 Vishwa Bala)
                  </h3>
                  <span className="text-[11px] font-mono text-[#7D889B]">
                    (Kshetra 30 + Uchcha 20 + Hadda 15 + D3 10 + D9 5) ÷ 4
                  </span>
                </div>

                <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-3 pr-2 font-medium">
                          Graha
                        </th>
                        <th className="py-2 px-2 font-medium text-center">H</th>
                        <th className="py-2 px-2 font-medium text-right">Ksh (30)</th>
                        <th className="py-2 px-2 font-medium text-right">Uch (20)</th>
                        <th className="py-2 px-2 font-medium text-right">Had (15)</th>
                        <th className="py-2 px-2 font-medium text-right">D3 (10)</th>
                        <th className="py-2 px-2 font-medium text-right">D9 (5)</th>
                        <th className="py-2 px-2 font-medium text-right text-[#D4A853]">
                          Vishwa (20)
                        </th>
                        <th className="py-2 pl-2 pr-3 font-medium">Tier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2230]">
                      {CLASSICAL_SEVEN.map((pid) => {
                        const r = tajika.panchaVargiyaBala[pid];
                        const isVarshesha = tajika.varshesha.lord === pid;
                        return (
                          <tr
                            key={pid}
                            onMouseEnter={() => onHoverPlanet(pid)}
                            onMouseLeave={() => onHoverPlanet(null)}
                            className={
                              isVarshesha
                                ? 'bg-[#D4A853]/12'
                                : hoveredPlanet === pid
                                  ? 'bg-[#172030]'
                                  : 'hover:bg-[#151C28]'
                            }
                          >
                            <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 font-medium text-[#EAE4D7] whitespace-nowrap">
                              {pid}
                              {isVarshesha && (
                                <span className="ml-1.5 font-mono text-[10px] text-[#F2D184]">
                                  ★ VL
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2 text-center font-mono text-[#9DA6B5]">
                              H{r.houseInVarsha}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-[#C8CFD9]">
                              {r.kshetraBala.toFixed(1)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-[#C8CFD9]">
                              {r.uchchaBala.toFixed(2)}
                            </td>
                            <td
                              className="py-2 px-2 text-right font-mono tabular-nums text-[#C8CFD9]"
                              title={`Hadda Lord: ${r.haddaLord}`}
                            >
                              {r.haddaBala.toFixed(1)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-[#C8CFD9]">
                              {r.drekkanaBala.toFixed(1)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums text-[#C8CFD9]">
                              {r.navamshaBala.toFixed(2)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-[#F2D184]">
                              {r.vishwaBala.toFixed(2)}
                            </td>
                            <td
                              className={`py-2 pl-2 pr-3 font-mono text-[11px] font-medium whitespace-nowrap ${getVishwaTierClass(
                                r.tier
                              )}`}
                            >
                              {r.tier}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Panchadhikari (5 Office-Bearers) Table */}
              <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
                <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                  Panchadhikari (Five Office-Bearers)
                </h3>
                <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-3 pr-2 font-medium">
                          Office
                        </th>
                        <th className="py-2 px-2 font-medium">Lord</th>
                        <th className="py-2 px-2 font-medium">Varsha Pos</th>
                        <th className="py-2 px-2 font-medium">Tajika Aspect to Lagna</th>
                        <th className="py-2 pl-2 pr-3 font-medium text-right">
                          Vishwa Bala
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2230]">
                      {tajika.panchadhikari.map((c) => (
                        <tr
                          key={c.role}
                          className={
                            c.isVarshesha ? 'bg-[#D4A853]/12' : 'hover:bg-[#151C28]'
                          }
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 font-medium text-[#EAE4D7] whitespace-nowrap">
                            {c.role}
                          </td>
                          <td className="py-2 px-2 font-semibold text-[#F2D184] whitespace-nowrap">
                            {c.lord}
                            {c.isVarshesha && (
                              <span className="ml-1.5 font-mono text-[10px] text-[#6EE7B7]">
                                [Varshesha]
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-[#C8CFD9] whitespace-nowrap">
                            {c.signName} (H{c.houseInVarsha})
                          </td>
                          <td
                            className={`py-2 px-2 whitespace-nowrap ${
                              c.aspectsVarshaLagna ? 'text-[#6EE7B7]' : 'text-[#7D889B]'
                            }`}
                          >
                            {c.aspectLabel}
                          </td>
                          <td className="py-2 pl-2 pr-3 text-right font-mono tabular-nums text-[#EAE4D7] whitespace-nowrap">
                            {c.vishwaBala.toFixed(2)} ({c.tier})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>

          {/* Orb-Based Tajika Yogas */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D4A853]" aria-hidden="true" />
                <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                  Tajika Yogas ({tajika.tajikaYogas.length})
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#7D889B]">
                Deeptamsha Orbs: Su 15° · Mo 12° · Ju/Sa 9° · Ma 8° · Me/Ve 7°
              </span>
            </div>

            {tajika.tajikaYogas.length === 0 ? (
              <p className="text-xs text-[#8D97A7]">
                No planetary pairs lie within Deeptamsha Tajika aspect orbs in this solar return chart.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {tajika.tajikaYogas.map((y) => (
                  <div
                    key={y.id}
                    className="bg-[#0D1119] border border-[#1E2736] rounded-md p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          y.type === 'Kamboola' || y.type === 'Nakta' || y.type === 'Yamaya'
                            ? 'text-[#F2D184]'
                            : y.type === 'Ithasala'
                              ? 'text-[#6EE7B7]'
                              : 'text-[#FCA5A5]'
                        }`}
                      >
                        {y.type} · {y.planets.join('–')}
                      </span>
                      <span className="font-mono text-[10px] text-[#8D97A7]">
                        Δ {y.orbDiffDeg.toFixed(1)}° / {y.maxOrbDeg.toFixed(1)}°
                      </span>
                    </div>
                    <p className="text-[11px] text-[#B7C0CE] leading-relaxed">
                      {y.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4 Sub-Tabs: A73 True-Sun Grid, Mudda Dasha, Patyayini Dasha, 20 Sahamas */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
            <div
              role="tablist"
              aria-label="Varshaphala sub-modules"
              className="flex flex-wrap gap-1.5 border-b border-[#1D2533] pb-3"
            >
              {[
                { id: 'a73' as const, label: 'A73 True-Sun Grid (Masa → Pratyantara → Sookshma)' },
                { id: 'mudda' as const, label: 'Mudda Dasha (MD → AD → PD)' },
                { id: 'patyayini' as const, label: 'Patyayini Dasha (MD → AD)' },
                { id: 'sahamas' as const, label: '20 Tajika Sahamas' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={varshaSubTab === t.id}
                  onClick={() => setVarshaSubTab(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    varshaSubTab === t.id
                      ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/45'
                      : 'bg-[#0D1119] text-[#9DA6B5] border border-[#222B3A] hover:text-[#EAE4D7]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* SUB-TAB 1: A73 TRUE-SUN ASTRONOMICAL GRID */}
            {varshaSubTab === 'a73' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-[#9DA6B5]">
                    Select any of the 12 Solar Masas (30° True-Sun steps), then click any{' '}
                    <span className="text-rose-400 font-medium">Pratyantara (2.5°)</span> or{' '}
                    <span className="text-[#EAE4D7] font-medium">Sookshma (0°12&apos;30&quot;)</span>{' '}
                    cell to cast its exact Sub-Period Tajika Chart.
                  </div>
                </div>

                {/* 12 Masa Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {tajika.a73Masas.map((m, idx) => {
                    const active = idx === selectedMasaIdx;
                    return (
                      <button
                        key={m.masaNumber}
                        type="button"
                        onClick={() => {
                          setSelectedMasaIdx(idx);
                          setSubPeriodSelection({
                            label: `Masa ${m.masaNumber} Pravesh`,
                            subtitle: `${m.startDisplay} · True Sun ${formatSunDeg(
                              m.targetSunLon
                            )} · Masa Muntha: ${m.munthaSignName}`,
                            jdUT: m.startJD,
                          });
                        }}
                        className={`text-left p-2.5 rounded-md border transition-colors ${
                          active
                            ? 'bg-[#D4A853]/16 border-[#D4A853]/60 text-[#F5EFE3]'
                            : 'bg-[#0D1119] border-[#1E2736] text-[#B7C0CE] hover:border-[#34425B]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className={active ? 'text-[#F2D184] font-semibold' : 'text-[#D4A853]'}>
                            M{m.masaNumber}
                          </span>
                          <span className="text-[#7D889B]">{m.durationDays.toFixed(1)}d</span>
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-[#EAE4D7] mt-0.5">
                          {m.startDisplay.slice(0, 10)}
                        </div>
                        <div className="text-[10px] text-[#7D889B] truncate">
                          {m.startDisplay.slice(11, 16)} · {m.munthaSignName}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 12 x 12 Pratyantara (Crimson) -> Sookshma Grid */}
                <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-3 pr-2 font-medium whitespace-nowrap text-rose-400">
                          Pratyantara (2.5°)
                        </th>
                        {Array.from({ length: 12 }, (_, idx) => (
                          <th
                            key={idx}
                            className="py-2 px-1.5 font-mono font-medium text-center whitespace-nowrap"
                          >
                            S{idx + 1}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2230]">
                      {a73Grid.pratyantaras.map((row) => (
                        <tr key={row.pratyantaraNumber} className="hover:bg-[#151C28]/70">
                          <td className="sticky left-0 z-10 bg-[#11161F] py-1.5 pl-2.5 pr-2 border-r border-[#1E2736] whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setSubPeriodSelection({
                                  label: `M${activeMasaItem.masaNumber} · Pratyantara ${row.pratyantaraNumber}`,
                                  subtitle: `${row.startDisplay} · True Sun ${formatSunDeg(
                                    row.targetSunLon
                                  )}`,
                                  jdUT: row.startJD,
                                })
                              }
                              className="text-left px-2 py-1 rounded bg-rose-500/12 border border-rose-500/35 hover:border-rose-400 transition-colors w-full"
                            >
                              <div className="font-mono font-semibold text-rose-300">
                                P{row.pratyantaraNumber} · {row.shortDate}
                              </div>
                              <div className="font-mono text-[10px] text-rose-200/75">
                                {row.shortTime} · {formatSunDeg(row.targetSunLon)}
                              </div>
                            </button>
                          </td>
                          {row.sookshmas.map((cell) => {
                            const isSelected =
                              subPeriodSelection &&
                              Math.abs(subPeriodSelection.jdUT - cell.jdUT) < 1e-6;
                            return (
                              <td key={cell.sookshmaNumber} className="p-1 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSubPeriodSelection({
                                      label: `M${activeMasaItem.masaNumber} · P${row.pratyantaraNumber} · S${cell.sookshmaNumber}`,
                                      subtitle: `${cell.display} · True Sun ${formatSunDeg(
                                        cell.targetSunLon
                                      )}`,
                                      jdUT: cell.jdUT,
                                    })
                                  }
                                  title={`${cell.display} (True Sun ${formatSunDeg(
                                    cell.targetSunLon
                                  )}) — Click to cast Sub-Period Chart`}
                                  className={`px-1.5 py-1 rounded font-mono tabular-nums transition-colors w-full whitespace-nowrap ${
                                    isSelected
                                      ? 'bg-[#D4A853] text-[#0B0E14] font-semibold'
                                      : cell.sookshmaNumber === 1
                                        ? 'bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                                        : 'bg-[#0D1119] text-[#C8CFD9] hover:bg-[#1B2435] hover:text-[#F5EFE3]'
                                  }`}
                                >
                                  <div>{cell.shortDate}</div>
                                  <div className="text-[10px] opacity-80">{cell.shortTime}</div>
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Click-to-Cast Sub-Period Tajika Chart Preview */}
                {subPeriodChartBundle && (
                  <div className="bg-[#0D1119] border border-[#D4A853]/45 rounded-lg p-4 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider font-mono text-[#D4A853]">
                          A73 Sub-Period Tajika Chart
                        </div>
                        <h4 className="font-serif text-base font-semibold text-[#F5EFE3]">
                          {subPeriodChartBundle.label}
                        </h4>
                        <p className="text-xs font-mono text-[#9DA6B5]">
                          {subPeriodChartBundle.subtitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubPeriodSelection(null)}
                        aria-label="Close sub-period chart preview"
                        className="p-1.5 rounded-md border border-[#283244] text-[#9DA6B5] hover:text-[#F5EFE3] hover:border-[#D4A853]/50"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                      <div className="lg:col-span-5 max-w-[340px] mx-auto w-full">
                        <VedicChartSvg
                          chart={subPeriodChartBundle.chart}
                          vargaData={subPeriodChartBundle.varga}
                          style={chartStyle}
                          hoveredPlanet={hoveredPlanet}
                          onHoverPlanet={onHoverPlanet}
                        />
                      </div>
                      <div className="lg:col-span-7 overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#11161F] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                              <th className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 font-medium">
                                Body
                              </th>
                              <th className="py-2 px-2 font-medium">Sign</th>
                              <th className="py-2 px-2 font-medium text-right">Degree</th>
                              <th className="py-2 pl-2 pr-3 font-medium">Nakshatra</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1A2230]">
                            <tr className="bg-[#D4A853]/8">
                              <td className="sticky left-0 z-10 bg-[#0D1119] py-1.5 pl-3 pr-2 font-semibold text-[#F2D184]">
                                Lagna
                              </td>
                              <td className="py-1.5 px-2 text-[#F5EFE3]">
                                {subPeriodChartBundle.chart.ascendant.signName}
                              </td>
                              <td className="py-1.5 px-2 text-right font-mono tabular-nums text-[#EAE4D7]">
                                {formatDMS(subPeriodChartBundle.chart.ascendant.degreeInSign)}
                              </td>
                              <td className="py-1.5 pl-2 pr-3 text-[#9DA6B5]">
                                {subPeriodChartBundle.chart.ascendant.nakshatraName} P
                                {subPeriodChartBundle.chart.ascendant.pada}
                              </td>
                            </tr>
                            {subPeriodChartBundle.chart.planets.map((p) => (
                              <tr key={p.id}>
                                <td className="sticky left-0 z-10 bg-[#0D1119] py-1.5 pl-3 pr-2 font-medium text-[#EAE4D7] whitespace-nowrap">
                                  {p.id}
                                  {p.isRetrograde && (
                                    <span className="ml-1 font-mono text-[10px] text-[#E07A5F]">
                                      (R)
                                    </span>
                                  )}
                                </td>
                                <td className="py-1.5 px-2 text-[#C8CFD9] whitespace-nowrap">
                                  {p.signName}
                                </td>
                                <td className="py-1.5 px-2 text-right font-mono tabular-nums text-[#C8CFD9] whitespace-nowrap">
                                  {formatDMS(p.degreeInSign)}
                                </td>
                                <td className="py-1.5 pl-2 pr-3 text-[#9DA6B5] whitespace-nowrap">
                                  {p.nakshatraName} P{p.pada}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 2: MUDDA DASHA (MD -> AD -> PD) */}
            {varshaSubTab === 'mudda' && (
              <div className="space-y-4">
                <div className="text-xs text-[#9DA6B5]">
                  Annual Vimshottari starting from{' '}
                  <strong className="text-[#F2D184]">{tajika.muddaDasha.startLord}</strong>{' '}
                  (remainder code {tajika.muddaDasha.remainderCode}), scaled across{' '}
                  <span className="font-mono text-[#EAE4D7]">
                    {tajika.yearSpanDays.toFixed(3)} days
                  </span>
                  . Click any Mahadasha → Antardasha to drill down into Pratyantardashas.
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Column 1: Mahadasha */}
                  <div className="border border-[#1E2736] rounded-md overflow-hidden">
                    <div className="bg-[#0D1119] px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-[#D4A853] border-b border-[#1E2736]">
                      1. Mahadasha (9)
                    </div>
                    <div className="divide-y divide-[#1A2230]">
                      {tajika.muddaDasha.mahadashas.map((md, idx) => {
                        const active = idx === selectedMuddaMdIdx;
                        return (
                          <button
                            key={md.lord}
                            type="button"
                            onClick={() => {
                              setSelectedMuddaMdIdx(idx);
                              setSelectedMuddaAdIdx(0);
                            }}
                            className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                              active
                                ? 'bg-[#D4A853]/16 text-[#F5EFE3]'
                                : 'hover:bg-[#151C28] text-[#C8CFD9]'
                            }`}
                          >
                            <div>
                              <div className="font-semibold flex items-center gap-1.5">
                                {md.lord}
                                <span className="font-mono text-[10px] text-[#8D97A7]">
                                  ({formatDurationDaysCompact(md.durationDays)})
                                </span>
                              </div>
                              <div className="font-mono text-[10px] text-[#7D889B] tabular-nums">
                                {md.startDisplay.slice(0, 10)} → {md.endDisplay.slice(0, 10)}
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-[#7D889B]" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 2: Antardasha */}
                  <div className="border border-[#1E2736] rounded-md overflow-hidden">
                    <div className="bg-[#0D1119] px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-[#93C5FD] border-b border-[#1E2736]">
                      2. Antardasha ({activeMuddaMd.lord})
                    </div>
                    <div className="divide-y divide-[#1A2230]">
                      {activeMuddaMd.antardashas.map((ad, idx) => {
                        const active = idx === selectedMuddaAdIdx;
                        return (
                          <button
                            key={`${activeMuddaMd.lord}-${ad.lord}`}
                            type="button"
                            onClick={() => setSelectedMuddaAdIdx(idx)}
                            className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                              active
                                ? 'bg-[#3B82F6]/16 text-[#F5EFE3]'
                                : 'hover:bg-[#151C28] text-[#C8CFD9]'
                            }`}
                          >
                            <div>
                              <div className="font-semibold flex items-center gap-1.5">
                                {activeMuddaMd.abbr}–{ad.lord}
                                <span className="font-mono text-[10px] text-[#8D97A7]">
                                  ({formatDurationDaysCompact(ad.durationDays)})
                                </span>
                              </div>
                              <div className="font-mono text-[10px] text-[#7D889B] tabular-nums">
                                {ad.startDisplay.slice(0, 16)} → {ad.endDisplay.slice(5, 16)}
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-[#7D889B]" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 3: Pratyantardasha */}
                  <div className="border border-[#1E2736] rounded-md overflow-hidden">
                    <div className="bg-[#0D1119] px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-[#6EE7B7] border-b border-[#1E2736]">
                      3. Pratyantardasha ({activeMuddaMd.abbr}–{activeMuddaAd.abbr})
                    </div>
                    <div className="divide-y divide-[#1A2230]">
                      {activeMuddaAd.pratyantardashas.map((pd) => (
                        <div
                          key={`${activeMuddaAd.lord}-${pd.lord}`}
                          className="px-3 py-2 text-xs text-[#C8CFD9]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[#EAE4D7]">
                              {activeMuddaMd.abbr}–{activeMuddaAd.abbr}–{pd.lord}
                            </span>
                            <span className="font-mono text-[10px] text-[#8D97A7]">
                              {formatDurationDaysCompact(pd.durationDays)}
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-[#7D889B] tabular-nums">
                            {pd.startDisplay.slice(5, 16)} → {pd.endDisplay.slice(5, 16)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 3: PATYAYINI DASHA (MD -> AD) */}
            {varshaSubTab === 'patyayini' && (
              <div className="space-y-4">
                <div className="text-xs text-[#9DA6B5]">
                  7 classical planets + Varsha Lagna sorted ascending by Krishnamsha (degree-in-sign; max ={' '}
                  <span className="font-mono text-[#F2D184]">
                    {tajika.patyayiniDasha.maxKrishnamshaDeg.toFixed(2)}°
                  </span>
                  ). Click any Mahadasha row to inspect its Antardashas.
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-7 overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                          <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-3 pr-2 font-medium">
                            Body (MD)
                          </th>
                          <th className="py-2 px-2 font-medium text-right">Krishnamsha</th>
                          <th className="py-2 px-2 font-medium text-right">Patyamsha</th>
                          <th className="py-2 px-2 font-medium text-right">Duration</th>
                          <th className="py-2 pl-2 pr-3 font-medium">Span</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1A2230]">
                        {tajika.patyayiniDasha.mahadashas.map((md, idx) => {
                          const active = idx === selectedPatMdIdx;
                          return (
                            <tr
                              key={md.bodyId}
                              onClick={() => setSelectedPatMdIdx(idx)}
                              className={`cursor-pointer transition-colors ${
                                active ? 'bg-[#D4A853]/16' : 'hover:bg-[#151C28]'
                              }`}
                            >
                              <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 font-semibold text-[#EAE4D7] whitespace-nowrap">
                                {md.bodyId}
                              </td>
                              <td className="py-2 px-2 text-right font-mono tabular-nums text-[#C8CFD9]">
                                {md.krishnamshaDeg.toFixed(2)}°
                              </td>
                              <td className="py-2 px-2 text-right font-mono tabular-nums text-[#F2D184]">
                                {md.patyamshaDeg.toFixed(2)}°
                              </td>
                              <td className="py-2 px-2 text-right font-mono tabular-nums text-[#EAE4D7] whitespace-nowrap">
                                {formatDurationDaysCompact(md.durationDays)}
                              </td>
                              <td className="py-2 pl-2 pr-3 font-mono text-[11px] tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                {md.startDisplay.slice(0, 10)} → {md.endDisplay.slice(0, 10)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Patyayini Antardasha Breakdown */}
                  <div className="lg:col-span-5 border border-[#1E2736] rounded-md overflow-hidden">
                    <div className="bg-[#0D1119] px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-[#6EE7B7] border-b border-[#1E2736]">
                      Patyayini Antardasha ({activePatMd.bodyId})
                    </div>
                    <div className="divide-y divide-[#1A2230]">
                      {activePatMd.antardashas.map((ad) => (
                        <div
                          key={`${activePatMd.bodyId}-${ad.bodyId}`}
                          className="px-3 py-2 text-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-medium text-[#EAE4D7]">
                              {activePatMd.abbr}–{ad.bodyId}
                            </div>
                            <div className="font-mono text-[10px] text-[#7D889B] tabular-nums">
                              {ad.startDisplay.slice(5, 16)} → {ad.endDisplay.slice(5, 16)}
                            </div>
                          </div>
                          <span className="font-mono text-[11px] text-[#C8CFD9]">
                            {formatDurationDaysCompact(ad.durationDays)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 4: 20 CLASSICAL TAJIKA SAHAMAS */}
            {varshaSubTab === 'sahamas' && (
              <div className="space-y-3">
                <div className="text-xs text-[#9DA6B5]">
                  Computed using{' '}
                  <strong className="text-[#F2D184]">
                    {tajika.isDayReturn ? 'Daytime' : 'Nighttime'}
                  </strong>{' '}
                  Tajika Neelakanthi formulas (<span className="font-mono">A − B + Asc</span>, adding
                  +30° whenever Asc lies outside the forward arc B → A).
                </div>

                <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 font-medium whitespace-nowrap">
                          Sahama
                        </th>
                        <th className="py-2.5 px-2 font-medium whitespace-nowrap">Sign &amp; Deg</th>
                        <th className="py-2.5 px-2 font-medium text-center">House</th>
                        <th className="py-2.5 px-2 font-medium">Lord</th>
                        <th className="py-2.5 px-2 font-medium">Formula</th>
                        <th className="py-2.5 pl-2 pr-3 font-medium">Signification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2230]">
                      {tajika.sahamas.map((s) => (
                        <tr key={s.name} className="hover:bg-[#151C28]">
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 font-medium text-[#EAE4D7] whitespace-nowrap">
                            <span className="font-mono text-[10px] text-[#7D889B] mr-1.5">
                              {String(s.index).padStart(2, '0')}
                            </span>
                            {s.name}
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap text-[#F5EFE3]">
                            {s.signName}{' '}
                            <span className="font-mono tabular-nums text-[#9DA6B5]">
                              {formatDMS(s.degreeInSign)}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center font-mono text-[#F2D184]">
                            H{s.houseInVarsha}
                          </td>
                          <td className="py-2 px-2 font-medium text-[#C8CFD9] whitespace-nowrap">
                            {s.lord}
                          </td>
                          <td className="py-2 px-2 font-mono text-[11px] text-[#8D97A7] whitespace-nowrap">
                            {s.formulaLabel}
                            {s.added30ArcRule && (
                              <span className="ml-1 text-[#D4A853]">(+30°)</span>
                            )}
                          </td>
                          <td className="py-2 pl-2 pr-3 text-[#9DA6B5] whitespace-nowrap">
                            {s.signification}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PRIMARY VIEW 2: PANCHANGA & MUHURTA (PANC01 REFINED)                  */}
      {/* ===================================================================== */}
      {primaryView === 'panchanga' && panchanga && (
        <div className="space-y-5">
          {/* Date, Time & Offline City Controls */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="Panchanga date"
                  value={pDate}
                  onChange={(e) => {
                    if (e.target.value) setPDate(e.target.value);
                  }}
                  className="bg-[#0D1119] border border-[#283244] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#F5EFE3] focus:outline-none focus:border-[#D4A853]"
                />
                <input
                  type="time"
                  step={1}
                  aria-label="Panchanga time"
                  value={pTime}
                  onChange={(e) => {
                    if (e.target.value) {
                      setPTime(
                        e.target.value.length === 5
                          ? `${e.target.value}:00`
                          : e.target.value
                      );
                    }
                  }}
                  className="bg-[#0D1119] border border-[#283244] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#F5EFE3] focus:outline-none focus:border-[#D4A853]"
                />
                <button
                  type="button"
                  onClick={() => setPDate((d) => stepDateByDays(d, -1))}
                  className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#0D1119] border border-[#283244] text-[#C8CFD9] hover:border-[#D4A853]/60"
                >
                  -1D
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const n = getNowLocalDateTime();
                    setPDate(n.date);
                    setPTime(n.time);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#D4A853]/18 border border-[#D4A853]/45 text-[#F2D184] hover:bg-[#D4A853]/28 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Now
                </button>
                <button
                  type="button"
                  onClick={() => setPDate((d) => stepDateByDays(d, 1))}
                  className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#0D1119] border border-[#283244] text-[#C8CFD9] hover:border-[#D4A853]/60"
                >
                  +1D
                </button>
              </div>

              {/* Offline City Selector */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[210px]">
                  <input
                    type="text"
                    value={pCityQuery}
                    onFocus={() => setShowPCityList(true)}
                    onBlur={() => setTimeout(() => setShowPCityList(false), 180)}
                    onChange={(e) => {
                      setPCityQuery(e.target.value);
                      setShowPCityList(true);
                    }}
                    placeholder={`City: ${pLocation.locationName}`}
                    className="w-full bg-[#0D1119] border border-[#283244] rounded-md px-3 py-1.5 text-xs text-[#EAE4D7] placeholder-[#8D97A7] focus:outline-none focus:border-[#D4A853]"
                  />
                  {showPCityList && panchangaCityMatches.length > 0 && (
                    <ul className="absolute right-0 z-30 mt-1 w-72 bg-[#11161F] border border-[#2D384D] rounded-md shadow-xl max-h-52 overflow-y-auto divide-y divide-[#1A2230]">
                      {panchangaCityMatches.map((city) => (
                        <li key={city.id}>
                          <button
                            type="button"
                            onMouseDown={() => handleSelectPanchangaCity(city)}
                            className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#192232] flex items-center justify-between gap-2"
                          >
                            <span className="text-[#EAE4D7]">
                              {city.name}, {city.region}
                            </span>
                            <span className="font-mono text-[10px] text-[#8D97A7]">
                              UTC{city.utcOffset >= 0 ? `+${city.utcOffset}` : city.utcOffset}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPLocation({
                      locationName: natalChart.input.locationName,
                      latitude: natalChart.input.latitude,
                      longitude: natalChart.input.longitude,
                      utcOffset: natalChart.input.utcOffset,
                    })
                  }
                  className="px-2.5 py-1.5 text-xs rounded-md bg-[#0D1119] border border-[#283244] text-[#9DA6B5] hover:text-[#EAE4D7]"
                >
                  Birth City
                </button>
              </div>
            </div>

            {/* Two-Pass Sunrise / Sunset / Dinamana Bar */}
            <div className="pt-3 border-t border-[#1D2533] grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Sunrise className="w-4 h-4 text-[#F2D184] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-[10px] uppercase text-[#7D889B]">Sunrise</div>
                  <div className="font-mono tabular-nums font-semibold text-[#F5EFE3]">
                    {panchanga.sunriseLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Sunset className="w-4 h-4 text-[#FB923C] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-[10px] uppercase text-[#7D889B]">Sunset</div>
                  <div className="font-mono tabular-nums font-semibold text-[#F5EFE3]">
                    {panchanga.sunsetLabel}
                  </div>
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#7D889B]">Next Sunrise</div>
                <div className="font-mono tabular-nums text-[#C8CFD9]">
                  {panchanga.nextSunriseLabel}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#7D889B]">
                  Dinamana / Ratrimana
                </div>
                <div className="font-mono tabular-nums text-[#C8CFD9]">
                  {panchanga.dinamanaHours.toFixed(2)}h / {panchanga.ratrimanaHours.toFixed(2)}h
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-[10px] uppercase text-[#7D889B]">Sun / Moon Rashi</div>
                <div className="text-[#EAE4D7]">
                  {panchanga.sunSignName} · {panchanga.moonSignName}
                </div>
              </div>
            </div>
          </section>

          {/* 5-Limb Panchanga Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
            {/* 1. Tithi */}
            <article className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#D4A853]">
                <span>01. Tithi</span>
                <span className="font-mono text-[#9DA6B5]">
                  {panchanga.tithi.progressPct.toFixed(0)}%
                </span>
              </div>
              <div className="font-serif text-base font-semibold text-[#F5EFE3]">
                {panchanga.tithi.name}
              </div>
              <div className="text-[11px] text-[#9DA6B5]">{panchanga.tithi.extraDetail}</div>
              <div className="pt-2 border-t border-[#1A2230] text-[11px] font-mono text-[#C8CFD9]">
                Ends: <strong className="text-[#F2D184]">{panchanga.tithi.endTimeLabel}</strong>
                <div className="text-[10px] text-[#7D889B] mt-0.5">
                  Next: {panchanga.tithi.nextName}
                </div>
              </div>
            </article>

            {/* 2. Vara */}
            <article className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-[#D4A853]">
                02. Vara (Weekday)
              </div>
              <div className="font-serif text-base font-semibold text-[#F5EFE3]">
                {panchanga.vara.name}
              </div>
              <div className="text-[11px] text-[#9DA6B5]">
                {panchanga.vara.sanskrit} · Lord: {panchanga.vara.lord}
              </div>
              <div className="pt-2 border-t border-[#1A2230] text-[11px] text-[#8D97A7] leading-snug">
                {panchanga.vara.note}
              </div>
            </article>

            {/* 3. Nakshatra */}
            <article className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#D4A853]">
                <span>03. Nakshatra</span>
                <span className="font-mono text-[#9DA6B5]">
                  {panchanga.nakshatra.progressPct.toFixed(0)}%
                </span>
              </div>
              <div className="font-serif text-base font-semibold text-[#F5EFE3]">
                {panchanga.nakshatra.name}
              </div>
              <div className="text-[11px] text-[#9DA6B5]">
                {panchanga.nakshatra.subDetail}
              </div>
              <div className="pt-2 border-t border-[#1A2230] text-[11px] font-mono text-[#C8CFD9]">
                Ends:{' '}
                <strong className="text-[#F2D184]">{panchanga.nakshatra.endTimeLabel}</strong>
                <div className="text-[10px] text-[#7D889B] mt-0.5">
                  Next: {panchanga.nakshatra.nextName}
                </div>
              </div>
            </article>

            {/* 4. Yoga */}
            <article className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#D4A853]">
                <span>04. Yoga</span>
                <span className="font-mono text-[#9DA6B5]">
                  {panchanga.yoga.progressPct.toFixed(0)}%
                </span>
              </div>
              <div className="font-serif text-base font-semibold text-[#F5EFE3]">
                {panchanga.yoga.name}
              </div>
              <div className="text-[11px] text-[#9DA6B5]">{panchanga.yoga.subDetail}</div>
              <div className="pt-2 border-t border-[#1A2230] text-[11px] font-mono text-[#C8CFD9]">
                Ends: <strong className="text-[#F2D184]">{panchanga.yoga.endTimeLabel}</strong>
                <div className="text-[10px] text-[#7D889B] mt-0.5">
                  Next: {panchanga.yoga.nextName}
                </div>
              </div>
            </article>

            {/* 5. Karana */}
            <article className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#D4A853]">
                <span>05. Karana</span>
                <span className="font-mono text-[#9DA6B5]">
                  {panchanga.karana.progressPct.toFixed(0)}%
                </span>
              </div>
              <div className="font-serif text-base font-semibold text-[#F5EFE3]">
                {panchanga.karana.name}
              </div>
              <div className="text-[11px] text-[#9DA6B5]">{panchanga.karana.subDetail}</div>
              <div className="pt-2 border-t border-[#1A2230] text-[11px] font-mono text-[#C8CFD9]">
                Ends:{' '}
                <strong className="text-[#F2D184]">{panchanga.karana.endTimeLabel}</strong>
                <div className="text-[10px] text-[#7D889B] mt-0.5">
                  Next: {panchanga.karana.nextName}
                </div>
              </div>
            </article>
          </div>

          {/* Muhurta Timeline */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#D4A853]" aria-hidden="true" />
              <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                Daily Muhurta &amp; Inauspicious Windows
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
              {panchanga.muhurtas.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-md border p-3.5 space-y-1.5 ${
                    m.isActiveNow
                      ? 'bg-[#D4A853]/14 border-[#D4A853]'
                      : 'bg-[#0D1119] border-[#1E2736]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        m.kind === 'Auspicious' ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {m.name}
                    </span>
                    {m.isActiveNow && (
                      <span className="font-mono text-[10px] uppercase text-[#F2D184] font-semibold">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="font-mono tabular-nums text-sm font-semibold text-[#F5EFE3]">
                    {m.startLabel} – {m.endLabel}
                  </div>
                  <div className="text-[10px] font-mono text-[#7D889B]">
                    {m.durationMinutes} min · {m.kind}
                  </div>
                  <p className="text-[11px] text-[#9DA6B5] leading-snug">{m.note}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Day & Night Choghadiya Grid */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                Choghadiya Table (8 Day + 8 Night)
              </h3>
              <div className="flex items-center gap-3 text-[11px] text-[#8D97A7]">
                <span className="text-[#6EE7B7]">Amrit / Shubh / Labh = Auspicious</span>
                <span className="text-[#93C5FD]">Char = Neutral</span>
                <span className="text-[#FCA5A5]">Rog / Kaal / Udveg = Inauspicious</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[
                { title: 'Day Choghadiya (Sunrise → Sunset)', slots: panchanga.dayChoghadiya },
                {
                  title: 'Night Choghadiya (Sunset → Next Sunrise)',
                  slots: panchanga.nightChoghadiya,
                },
              ].map((block) => (
                <div
                  key={block.title}
                  className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]"
                >
                  <div className="bg-[#0D1119] px-3 py-2 text-xs font-medium text-[#D4A853] border-b border-[#1E2736]">
                    {block.title}
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D1119]/70 border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-3 pr-2 font-medium">
                          Choghadiya
                        </th>
                        <th className="py-2 px-2 font-medium">Window</th>
                        <th className="py-2 px-2 font-medium">Lord</th>
                        <th className="py-2 pl-2 pr-3 font-medium text-right">Quality</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2230]">
                      {block.slots.map((slot) => (
                        <tr
                          key={`${slot.period}-${slot.index}`}
                          className={
                            slot.isActiveNow ? 'bg-[#D4A853]/14' : 'hover:bg-[#151C28]'
                          }
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 font-medium text-[#EAE4D7] whitespace-nowrap">
                            <span className="font-mono text-[10px] text-[#7D889B] mr-1.5">
                              {slot.index}.
                            </span>
                            {slot.name}
                            {slot.isActiveNow && (
                              <span className="ml-1.5 font-mono text-[10px] text-[#F2D184]">
                                ●
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums text-[#C8CFD9] whitespace-nowrap">
                            {slot.startLabel} – {slot.endLabel}
                          </td>
                          <td className="py-2 px-2 text-[#9DA6B5] whitespace-nowrap">
                            {slot.lord}
                          </td>
                          <td className="py-2 pl-2 pr-3 text-right whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[10px] font-medium ${getChoghadiyaClass(
                                slot.quality
                              )}`}
                            >
                              {slot.quality}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </section>

          {/* 24-Hour Planetary Hora Table */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#D4A853]" aria-hidden="true" />
                <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                  24 Planetary Horas (Chaldean Order from {panchanga.vara.lord})
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#7D889B]">
                12 Day Horas (Dinamana/12) + 12 Night Horas (Ratrimana/12)
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[
                { title: 'Day Horas (1–12)', list: panchanga.horas.slice(0, 12) },
                { title: 'Night Horas (13–24)', list: panchanga.horas.slice(12, 24) },
              ].map((grp) => (
                <div
                  key={grp.title}
                  className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]"
                >
                  <div className="bg-[#0D1119] px-3 py-2 text-xs font-medium text-[#D4A853] border-b border-[#1E2736]">
                    {grp.title}
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D1119]/70 border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-3 pr-2 font-medium">
                          Hora
                        </th>
                        <th className="py-2 px-2 font-medium">Ruling Planet</th>
                        <th className="py-2 pl-2 pr-3 font-medium text-right">Time Window</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2230]">
                      {grp.list.map((h) => (
                        <tr
                          key={h.horaNumber}
                          className={
                            h.isActiveNow ? 'bg-[#D4A853]/14' : 'hover:bg-[#151C28]'
                          }
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-1.5 pl-3 pr-2 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                            #{String(h.horaNumber).padStart(2, '0')}
                            {h.isActiveNow && (
                              <span className="ml-1.5 text-[10px] text-[#F2D184] font-semibold">
                                NOW
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 px-2 font-medium text-[#F5EFE3] whitespace-nowrap">
                            {h.lord}
                          </td>
                          <td className="py-1.5 pl-2 pr-3 text-right font-mono tabular-nums text-[#C8CFD9] whitespace-nowrap">
                            {h.startLabel} – {h.endLabel}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
