import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  NativeRole,
  PADA_TABLE_108,
  ScoreBand,
  computeAshtakoota,
  computeMelapakaWheel,
  getPadaIndexFromLongitude,
  searchPadasBySyllable,
} from '../engine/melapakaEngine';
import {
  BirthInput,
  ChartCalculationResult,
  PlanetId,
  SuryaSiddhantaConfig,
  calculateBirthChart,
  formatDMS,
} from '../engine/suryaSiddhanta';
import { computeVargaChart } from '../engine/vargas';
import { SavedChartRecord } from '../utils/chartStorage';
import { CitySearchCombobox } from './CitySearchCombobox';
import { MelapakaWheelSvg } from './MelapakaWheelSvg';
import { VedicChartSvg } from './VedicChartSvg';

type MatchingMode = 'd1_moon' | 'syllable' | 'saved_compare';

interface MelapakaPanelProps {
  natalChart: ChartCalculationResult;
  config: SuryaSiddhantaConfig;
  savedCharts: SavedChartRecord[];
  activeChartId: string | null;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

function formatScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function getBandTextClass(band: ScoreBand): string {
  if (band === 'strong') return 'text-emerald-400';
  if (band === 'moderate') return 'text-[#F2C166]';
  return 'text-rose-400';
}

function getBandBarClass(band: ScoreBand): string {
  if (band === 'strong') return 'bg-emerald-500';
  if (band === 'moderate') return 'bg-[#D4A853]';
  return 'bg-rose-500';
}

export const MelapakaPanel: React.FC<MelapakaPanelProps> = ({
  natalChart,
  config,
  savedCharts,
  activeChartId,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const natalMoon = natalChart.planets.find((p) => p.id === 'Moon')!;
  const natalMoonPadaIdx = useMemo(
    () => getPadaIndexFromLongitude(natalMoon.longitude),
    [natalMoon.longitude]
  );

  // Core UI state
  const [mode, setMode] = useState<MatchingMode>('d1_moon');
  const [nativeRole, setNativeRole] = useState<NativeRole>('groom');
  const [showDevanagari, setShowDevanagari] = useState<boolean>(false);

  // Wheel interaction state
  const [selectedPadaIndex, setSelectedPadaIndex] =
    useState<number>(natalMoonPadaIdx);
  const [hoveredPadaIndex, setHoveredPadaIndex] = useState<number | null>(null);

  // Mode 2: Name Syllable Lookup state (can target Partner or override Native)
  const [syllableTarget, setSyllableTarget] = useState<'partner' | 'native'>(
    'partner'
  );
  const [syllableQuery, setSyllableQuery] = useState<string>('');
  const [nativeOverridePadaIdx, setNativeOverridePadaIdx] = useState<
    number | null
  >(null);

  // Mode 3: Saved Chart / Quick Partner Entry state
  const otherSavedCharts = useMemo(
    () => savedCharts.filter((c) => c.id !== activeChartId),
    [savedCharts, activeChartId]
  );
  const [partnerSource, setPartnerSource] = useState<'saved' | 'custom'>(() =>
    otherSavedCharts.length > 0 ? 'saved' : 'custom'
  );
  const [selectedSavedId, setSelectedSavedId] = useState<string>(
    () => otherSavedCharts[0]?.id ?? savedCharts[0]?.id ?? ''
  );
  const [partnerBirth, setPartnerBirth] = useState<BirthInput>(() => ({
    name: 'Partner Chart',
    date: '1988-06-15',
    time: '10:30:00',
    utcOffset: natalChart.input.utcOffset,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    locationName: natalChart.input.locationName,
  }));

  // Keep selected saved ID valid if savedCharts list changes
  useEffect(() => {
    if (
      partnerSource === 'saved' &&
      savedCharts.length > 0 &&
      !savedCharts.some((c) => c.id === selectedSavedId)
    ) {
      setSelectedSavedId(otherSavedCharts[0]?.id ?? savedCharts[0].id);
    }
  }, [savedCharts, otherSavedCharts, partnerSource, selectedSavedId]);

  // Sync default wheel selection when active chart changes in D1 Moon mode
  useEffect(() => {
    if (mode === 'd1_moon') {
      setSelectedPadaIndex(natalMoonPadaIdx);
    }
  }, [natalMoonPadaIdx, mode]);

  // Compute Partner Surya Siddhanta chart in Mode 3
  const activePartnerBirth: BirthInput | null = useMemo(() => {
    if (mode !== 'saved_compare') return null;
    if (partnerSource === 'saved') {
      const rec = savedCharts.find((c) => c.id === selectedSavedId);
      return rec?.birth ?? null;
    }
    return partnerBirth;
  }, [mode, partnerSource, savedCharts, selectedSavedId, partnerBirth]);

  const partnerChart = useMemo(() => {
    if (!activePartnerBirth) return null;
    return calculateBirthChart(activePartnerBirth, config);
  }, [activePartnerBirth, config]);

  const partnerMoon = partnerChart?.planets.find((p) => p.id === 'Moon') ?? null;
  const partnerMoonPadaIdx = useMemo(
    () =>
      partnerMoon ? getPadaIndexFromLongitude(partnerMoon.longitude) : null,
    [partnerMoon]
  );

  // Lock wheel target to partner's Moon when in Saved Compare mode
  useEffect(() => {
    if (mode === 'saved_compare' && partnerMoonPadaIdx !== null) {
      setSelectedPadaIndex(partnerMoonPadaIdx);
    }
  }, [mode, partnerMoonPadaIdx]);

  // Effective Native Pada & Longitude
  const effectiveNativePadaIdx =
    mode === 'syllable' && nativeOverridePadaIdx !== null
      ? nativeOverridePadaIdx
      : natalMoonPadaIdx;
  const effectiveNativeExactLon =
    mode === 'syllable' && nativeOverridePadaIdx !== null
      ? undefined
      : natalMoon.longitude;

  // Effective Partner/Target Pada (hover previews live, otherwise locked selection)
  const effectivePartnerPadaIdx = hoveredPadaIndex ?? selectedPadaIndex;
  const isUsingPartnerExactLon =
    mode === 'saved_compare' &&
    hoveredPadaIndex === null &&
    partnerMoon !== null &&
    selectedPadaIndex === partnerMoonPadaIdx;

  // All 108 wheel segments scored live against effective Native
  const wheelSegments = useMemo(
    () =>
      computeMelapakaWheel(effectiveNativePadaIdx, {
        nativeRole,
        nativeExactLon: effectiveNativeExactLon,
      }),
    [effectiveNativePadaIdx, nativeRole, effectiveNativeExactLon]
  );

  // Summary counts across all 108 padas
  const bandCounts = useMemo(() => {
    let strong = 0;
    let moderate = 0;
    let weak = 0;
    for (const seg of wheelSegments) {
      if (seg.band === 'strong') strong += 1;
      else if (seg.band === 'moderate') moderate += 1;
      else weak += 1;
    }
    return { strong, moderate, weak };
  }, [wheelSegments]);

  // Active live Ashtakoota comparison result
  const activeMatch = useMemo(
    () =>
      computeAshtakoota(effectiveNativePadaIdx, effectivePartnerPadaIdx, {
        nativeRole,
        nativeExactLon: effectiveNativeExactLon,
        partnerExactLon: isUsingPartnerExactLon
          ? partnerMoon?.longitude
          : undefined,
      }),
    [
      effectiveNativePadaIdx,
      effectivePartnerPadaIdx,
      nativeRole,
      effectiveNativeExactLon,
      isUsingPartnerExactLon,
      partnerMoon,
    ]
  );

  // Mode 2 filtered syllable matches
  const syllableMatches = useMemo(
    () => searchPadasBySyllable(syllableQuery).slice(0, 24),
    [syllableQuery]
  );

  // Mode 3 Sripati Bhava Chalita charts side-by-side
  const natalBhava = useMemo(
    () => (mode === 'saved_compare' ? computeVargaChart(natalChart, 'BHAVA') : null),
    [natalChart, mode]
  );
  const partnerBhava = useMemo(
    () =>
      mode === 'saved_compare' && partnerChart
        ? computeVargaChart(partnerChart, 'BHAVA')
        : null,
    [partnerChart, mode]
  );

  const handleSelectSyllablePada = (padaIndex: number) => {
    if (syllableTarget === 'native') {
      setNativeOverridePadaIdx(padaIndex);
    } else {
      setSelectedPadaIndex(padaIndex);
    }
  };

  const nativeDisplayLabel =
    mode === 'syllable' && nativeOverridePadaIdx !== null
      ? `Namakshar (${activeMatch.nativePada.syllable})`
      : natalChart.input.name || 'Active Native';

  const partnerDisplayLabel =
    hoveredPadaIndex !== null
      ? `Hovered Pada (${activeMatch.partnerPada.syllable})`
      : mode === 'saved_compare' && activePartnerBirth
        ? activePartnerBirth.name || 'Partner Chart'
        : `Selected Pada (${activeMatch.partnerPada.syllable})`;

  return (
    <div className="space-y-6">
      {/* Header & Three Matching Modes Bar */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg">
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5EFE3] tracking-wide">
              Melapaka Chakra
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#919CAE] mt-1">
              <span>Ashtakoota 36-Point Compatibility Wheel</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#D4A853]">
                Native Moon: {activeMatch.nativePada.nakshatraName} P
                {activeMatch.nativePada.pada} ({activeMatch.nativePada.syllable} /{' '}
                {activeMatch.nativePada.devanagari})
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeMatch.nativePada.signName}</span>
            </div>
          </div>

          {/* Role & Script Controls */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Native role for Varna, Vashya and Gana orientation"
            >
              <button
                type="button"
                onClick={() => setNativeRole('groom')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  nativeRole === 'groom'
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#8994A7] hover:text-[#EAE4D7]'
                }`}
              >
                Native: Groom
              </button>
              <button
                type="button"
                onClick={() => setNativeRole('bride')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  nativeRole === 'bride'
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#8994A7] hover:text-[#EAE4D7]'
                }`}
              >
                Native: Bride
              </button>
            </div>

            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Syllable script"
            >
              <button
                type="button"
                onClick={() => setShowDevanagari(false)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  !showDevanagari
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#8994A7] hover:text-[#EAE4D7]'
                }`}
              >
                Roman
              </button>
              <button
                type="button"
                onClick={() => setShowDevanagari(true)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  showDevanagari
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#8994A7] hover:text-[#EAE4D7]'
                }`}
              >
                देवनागरी
              </button>
            </div>
          </div>
        </div>

        {/* 3 Matching Mode Tabs */}
        <div className="px-5 py-2.5 border-b border-[#1C2432] bg-[#0D1118] flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Chart matching input modes"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'd1_moon'}
              onClick={() => setMode('d1_moon')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === 'd1_moon'
                  ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/40'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7] border border-transparent'
              }`}
            >
              1. D1 Moon (Default)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'syllable'}
              onClick={() => setMode('syllable')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === 'syllable'
                  ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/40'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7] border border-transparent'
              }`}
            >
              2. Name Syllable (Namakshar)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'saved_compare'}
              onClick={() => setMode('saved_compare')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === 'saved_compare'
                  ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/40'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7] border border-transparent'
              }`}
            >
              3. Compare Two Charts
            </button>
          </div>

          <div className="text-[11px] font-mono tabular-nums text-[#8D98AB] flex items-center gap-2">
            <span className="text-emerald-400">{bandCounts.strong} Strong</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#F2C166]">{bandCounts.moderate} Moderate</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-400">{bandCounts.weak} Weak/Nadi</span>
          </div>
        </div>

        {/* Mode-Specific Control Drawer */}
        {mode === 'syllable' && (
          <div className="px-5 py-4 border-b border-[#1C2432] bg-[#0F141D] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-64 sm:w-80">
                  <Search className="w-3.5 h-3.5 text-[#6E7A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={syllableQuery}
                    onChange={(e) => setSyllableQuery(e.target.value)}
                    placeholder="Type syllable or name (e.g. Du, vi, chu, डू, वी)..."
                    className="w-full bg-[#0B0E14] border border-[#242D3C] rounded-md pl-8 pr-3 py-1.5 text-xs text-[#EAE4D7] placeholder-[#5D687B] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>

                <div
                  className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
                  role="group"
                  aria-label="Apply Namakshar selection to"
                >
                  <button
                    type="button"
                    onClick={() => setSyllableTarget('partner')}
                    className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                      syllableTarget === 'partner'
                        ? 'bg-[#202939] text-[#F5EFE3]'
                        : 'text-[#8994A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    Set Partner
                  </button>
                  <button
                    type="button"
                    onClick={() => setSyllableTarget('native')}
                    className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                      syllableTarget === 'native'
                        ? 'bg-[#202939] text-[#F5EFE3]'
                        : 'text-[#8994A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    Set Native (No Birth Time)
                  </button>
                </div>
              </div>

              {nativeOverridePadaIdx !== null && (
                <button
                  type="button"
                  onClick={() => setNativeOverridePadaIdx(null)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#D4A853] hover:text-[#F2D184] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore Natal D1 Moon
                </button>
              )}
            </div>

            {/* Matching Syllable Quick-Pick Strip */}
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
              {syllableMatches.length === 0 ? (
                <span className="text-xs text-[#7D889B]">
                  No matching Nakshatra Pada syllable found. Try Roman (e.g. chu, vi, Du) or Devanagari (चू, वी, डू).
                </span>
              ) : (
                syllableMatches.map((p) => {
                  const seg = wheelSegments[p.padaIndex];
                  const isPicked =
                    syllableTarget === 'native'
                      ? effectiveNativePadaIdx === p.padaIndex
                      : selectedPadaIndex === p.padaIndex;
                  return (
                    <button
                      key={p.padaIndex}
                      type="button"
                      onMouseEnter={() =>
                        syllableTarget === 'partner' &&
                        setHoveredPadaIndex(p.padaIndex)
                      }
                      onMouseLeave={() => setHoveredPadaIndex(null)}
                      onClick={() => handleSelectSyllablePada(p.padaIndex)}
                      className={`px-2.5 py-1 rounded text-xs font-mono tabular-nums transition-colors border whitespace-nowrap ${
                        isPicked
                          ? 'bg-[#D4A853]/20 border-[#D4A853]/60 text-[#F5EFE3]'
                          : 'bg-[#11161F] border-[#242D3C] text-[#C8D0DC] hover:border-[#D4A853]/40'
                      }`}
                    >
                      <span className="font-semibold text-[#F2D184]">
                        {p.syllable}
                      </span>{' '}
                      <span className="text-[#8D98AB]">{p.devanagari}</span>
                      <span className="text-[#6E7A8D] mx-1">·</span>
                      <span className="font-sans text-[11px]">
                        {p.nakshatraName} P{p.pada}
                      </span>
                      {syllableTarget === 'partner' && (
                        <>
                          <span className="text-[#6E7A8D] mx-1">·</span>
                          <span className={getBandTextClass(seg.band)}>
                            {formatScore(seg.score)}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {mode === 'saved_compare' && (
          <div className="px-5 py-4 border-b border-[#1C2432] bg-[#0F141D] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
                role="group"
                aria-label="Partner chart source"
              >
                <button
                  type="button"
                  onClick={() => setPartnerSource('saved')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    partnerSource === 'saved'
                      ? 'bg-[#202939] text-[#F5EFE3]'
                      : 'text-[#8994A7] hover:text-[#EAE4D7]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Saved Charts ({savedCharts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerSource('custom')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    partnerSource === 'custom'
                      ? 'bg-[#202939] text-[#F5EFE3]'
                      : 'text-[#8994A7] hover:text-[#EAE4D7]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Quick Partner Birth Entry
                </button>
              </div>

              {partnerChart && partnerMoon && (
                <div className="text-xs text-[#9DA6B5] font-mono tabular-nums">
                  Partner Moon:{' '}
                  <span className="text-[#F2D184]">
                    {partnerMoon.signName} {formatDMS(partnerMoon.degreeInSign)}
                  </span>{' '}
                  · {partnerMoon.nakshatraName} P{partnerMoon.pada} (
                  {PADA_TABLE_108[partnerMoonPadaIdx ?? 0].syllable})
                </div>
              )}
            </div>

            {partnerSource === 'saved' ? (
              <div className="flex flex-wrap items-center gap-3">
                {savedCharts.length === 0 ? (
                  <p className="text-xs text-[#8D98AB]">
                    No saved charts yet. Switch to Quick Partner Birth Entry to compute a partner chart immediately.
                  </p>
                ) : (
                  <>
                    <label
                      htmlFor="partner-saved-select"
                      className="text-xs font-medium text-[#9DA6B5] whitespace-nowrap"
                    >
                      Select Partner Chart:
                    </label>
                    <select
                      id="partner-saved-select"
                      value={selectedSavedId}
                      onChange={(e) => setSelectedSavedId(e.target.value)}
                      className="bg-[#0B0E14] border border-[#242D3C] rounded-md px-3 py-1.5 text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853] min-w-[260px]"
                    >
                      {savedCharts.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.birth.name || 'Untitled'} — {rec.birth.date}{' '}
                          {rec.birth.time} ({rec.birth.locationName})
                          {rec.id === activeChartId ? ' [Active]' : ''}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
                    Partner Name
                  </label>
                  <input
                    type="text"
                    value={partnerBirth.name}
                    onChange={(e) =>
                      setPartnerBirth((b) => ({ ...b, name: e.target.value }))
                    }
                    className="w-full bg-[#0B0E14] border border-[#242D3C] rounded-md px-2.5 py-1.5 text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
                    Birth Date
                  </label>
                  <input
                    type="date"
                    value={partnerBirth.date}
                    onChange={(e) =>
                      setPartnerBirth((b) => ({ ...b, date: e.target.value }))
                    }
                    className="w-full bg-[#0B0E14] border border-[#242D3C] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
                    Birth Time (24h)
                  </label>
                  <input
                    type="time"
                    step={1}
                    value={partnerBirth.time}
                    onChange={(e) =>
                      setPartnerBirth((b) => ({ ...b, time: e.target.value }))
                    }
                    className="w-full bg-[#0B0E14] border border-[#242D3C] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
                    UTC Offset (hrs)
                  </label>
                  <input
                    type="number"
                    step={0.25}
                    value={partnerBirth.utcOffset}
                    onChange={(e) =>
                      setPartnerBirth((b) => ({
                        ...b,
                        utcOffset: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[#0B0E14] border border-[#242D3C] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <CitySearchCombobox
                    currentLocationName={partnerBirth.locationName}
                    onSelectCity={(city) =>
                      setPartnerBirth((b) => ({
                        ...b,
                        latitude: city.latitude,
                        longitude: city.longitude,
                        utcOffset: city.utcOffset,
                        locationName: `${city.name}, ${city.region}, ${city.country}`,
                      }))
                    }
                    onChangeLocationName={(loc) =>
                      setPartnerBirth((b) => ({ ...b, locationName: loc }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
                    Latitude (°N)
                  </label>
                  <input
                    type="number"
                    step={0.0001}
                    value={partnerBirth.latitude}
                    onChange={(e) =>
                      setPartnerBirth((b) => ({
                        ...b,
                        latitude: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[#0B0E14] border border-[#242D3C] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#9DA6B5] mb-1">
                    Longitude (°E)
                  </label>
                  <input
                    type="number"
                    step={0.0001}
                    value={partnerBirth.longitude}
                    onChange={(e) =>
                      setPartnerBirth((b) => ({
                        ...b,
                        longitude: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[#0B0E14] border border-[#242D3C] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TOP-LEFT SCORE CARD & TOP-RIGHT ATTRIBUTE TABLE ================= */}
        <div className="p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Top-Left Score Card (5 cols) */}
            <div className="xl:col-span-5 bg-[#0D1118] border border-[#1E2634] rounded-lg p-4 sm:p-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#1B2230] pb-3.5">
                  <div>
                    <div className="text-xs font-medium text-[#8D98AB]">
                      Ashtakoota Guna Milan
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span
                        className={`font-mono tabular-nums text-4xl font-bold tracking-tight ${getBandTextClass(activeMatch.band)}`}
                      >
                        {formatScore(activeMatch.totalScore)}
                      </span>
                      <span className="font-mono text-sm text-[#6E7A8D]">
                        / 36
                      </span>
                    </div>
                    <div
                      className={`text-xs font-medium mt-1 ${getBandTextClass(activeMatch.band)}`}
                    >
                      {activeMatch.verdict}
                    </div>
                  </div>

                  <div className="text-right text-[11px] text-[#8D98AB] space-y-1">
                    <div className="font-mono text-[#EAE4D7]">
                      {activeMatch.nativePada.syllable} ↔{' '}
                      {activeMatch.partnerPada.syllable}
                    </div>
                    <div>
                      {hoveredPadaIndex !== null
                        ? 'Live Hover Preview'
                        : 'Locked Comparison'}
                    </div>
                    {selectedPadaIndex !== natalMoonPadaIdx &&
                      mode !== 'saved_compare' && (
                        <button
                          type="button"
                          onClick={() => setSelectedPadaIndex(natalMoonPadaIdx)}
                          className="text-[#D4A853] hover:text-[#F2D184] transition-colors"
                        >
                          Reset to Native
                        </button>
                      )}
                  </div>
                </div>

                {/* All 8 Koota Scores Breakdown */}
                <div className="space-y-2">
                  {activeMatch.kootas.map((k) => {
                    const pct = Math.max(0, Math.min(100, (k.score / k.maxScore) * 100));
                    const barColor =
                      k.isDosha
                        ? 'bg-rose-500'
                        : pct >= 75
                          ? 'bg-emerald-500'
                          : 'bg-[#D4A853]';
                    return (
                      <div key={k.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#C8D0DC]">
                            {k.label}{' '}
                            <span className="text-[#6E7A8D] text-[11px]">
                              {k.sanskrit}
                            </span>
                          </span>
                          <span
                            className={`font-mono tabular-nums font-semibold ${
                              k.isDosha
                                ? 'text-rose-400'
                                : pct >= 75
                                  ? 'text-emerald-400'
                                  : 'text-[#F2C166]'
                            }`}
                          >
                            {formatScore(k.score)}
                            <span className="text-[#6E7A8D] font-normal">
                              {' '}
                              / {k.maxScore}
                            </span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#18202D] rounded-sm overflow-hidden">
                          <div
                            className={`h-full ${barColor} transition-all duration-150`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dosha & Classical Exception Notes */}
              <div className="mt-4 pt-3 border-t border-[#1B2230] space-y-1.5">
                {activeMatch.doshaNotes.length === 0 ? (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>No Nadi, Bhakoot, or Gana Dosha detected.</span>
                  </div>
                ) : (
                  activeMatch.doshaNotes.map((note, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-1.5 text-[11.5px] text-amber-200/90 leading-snug"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Top-Right Attribute Comparison Table (7 cols) */}
            <div className="xl:col-span-7 bg-[#0D1118] border border-[#1E2634] rounded-lg p-4 sm:p-5 flex flex-col">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#1B2230]">
                <h2 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                  Side-by-Side Avakahada Attributes
                </h2>
                <div className="text-xs text-[#8D98AB] font-mono tabular-nums">
                  {activeMatch.nativePada.nakshatraName} P
                  {activeMatch.nativePada.pada} ({activeMatch.nativePada.signAbbr}) vs{' '}
                  {activeMatch.partnerPada.nakshatraName} P
                  {activeMatch.partnerPada.pada} ({activeMatch.partnerPada.signAbbr})
                </div>
              </div>

              <div className="overflow-x-auto mt-3 flex-1">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                      <th className="py-2 pr-3 font-medium">Koota</th>
                      <th className="py-2 px-3 font-medium text-[#D4A853]">
                        {nativeDisplayLabel}
                      </th>
                      <th className="py-2 px-3 font-medium text-sky-300">
                        {partnerDisplayLabel}
                      </th>
                      <th className="py-2 px-3 font-medium hidden sm:table-cell">
                        Assessment
                      </th>
                      <th className="py-2 pl-2 text-right font-medium">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#171E2B]">
                    <tr className="bg-[#11161F]/60 text-[11.5px]">
                      <td className="py-2 pr-3 text-[#9DA6B5] font-medium">
                        Nakshatra / Pada
                      </td>
                      <td className="py-2 px-3 text-[#F2ECE0] font-mono tabular-nums">
                        {activeMatch.nativePada.nakshatraName} P
                        {activeMatch.nativePada.pada} ({activeMatch.nativePada.syllable})
                      </td>
                      <td className="py-2 px-3 text-[#F2ECE0] font-mono tabular-nums">
                        {activeMatch.partnerPada.nakshatraName} P
                        {activeMatch.partnerPada.pada} (
                        {activeMatch.partnerPada.syllable})
                      </td>
                      <td className="py-2 px-3 text-[#8D98AB] hidden sm:table-cell">
                        {activeMatch.nativePada.signName} ·{' '}
                        {activeMatch.partnerPada.signName}
                      </td>
                      <td className="py-2 pl-2 text-right font-mono text-[#6E7A8D]">
                        —
                      </td>
                    </tr>
                    {activeMatch.kootas.map((k) => (
                      <tr key={k.id} className="hover:bg-[#141B27]/60">
                        <td className="py-2 pr-3 font-medium text-[#EAE4D7] whitespace-nowrap">
                          {k.label}
                        </td>
                        <td className="py-2 px-3 text-[#D5CFC2]">
                          {k.nativeValue}
                        </td>
                        <td className="py-2 px-3 text-[#D5CFC2]">
                          {k.partnerValue}
                        </td>
                        <td className="py-2 px-3 text-[#8D98AB] hidden sm:table-cell">
                          {k.detail}
                        </td>
                        <td
                          className={`py-2 pl-2 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            k.isDosha
                              ? 'text-rose-400'
                              : k.score === k.maxScore
                                ? 'text-emerald-400'
                                : 'text-[#F2C166]'
                          }`}
                        >
                          {formatScore(k.score)}/{k.maxScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#263144] font-semibold">
                      <td className="pt-2.5 pr-3 text-[#EAE4D7]" colSpan={3}>
                        Total Ashtakoota Guna Score
                      </td>
                      <td
                        className={`pt-2.5 px-3 hidden sm:table-cell ${getBandTextClass(activeMatch.band)}`}
                      >
                        {activeMatch.verdict}
                      </td>
                      <td
                        className={`pt-2.5 pl-2 text-right font-mono tabular-nums text-sm ${getBandTextClass(activeMatch.band)}`}
                      >
                        {formatScore(activeMatch.totalScore)}/36
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* ================= DOMINANT FOCAL ANCHOR: 360° MELAPAKA CHAKRA WHEEL ================= */}
          <div className="bg-[#0D1118] border border-[#1E2634] rounded-lg p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                  Interactive 360° Melapaka Chakra (12 Rashis · 27 Nakshatras · 108 Padas)
                </h2>
                <p className="text-xs text-[#8D98AB] mt-0.5">
                  Hover any outer syllable to inspect its live Ashtakoota breakdown; click to lock. Counter-clockwise from 0° Aries at 3 o&apos;clock.
                </p>
              </div>

              {/* Non-Hue-Only Explicit Legend */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9DA6B5]">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-xs ${getBandBarClass('strong')}`} />
                  Strong (≥ 28)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-xs ${getBandBarClass('moderate')}`} />
                  Moderate (18–27.5)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-xs ${getBandBarClass('weak')}`} />
                  Weak (&lt; 18 / Nadi Dosha)
                </span>
              </div>
            </div>

            <MelapakaWheelSvg
              segments={wheelSegments}
              nativePada={activeMatch.nativePada}
              nativeExactLon={effectiveNativeExactLon}
              selectedPadaIndex={selectedPadaIndex}
              hoveredPadaIndex={hoveredPadaIndex}
              activeScore={activeMatch.totalScore}
              activeBand={activeMatch.band}
              showDevanagari={showDevanagari}
              onHoverPada={setHoveredPadaIndex}
              onSelectPada={(idx) => setSelectedPadaIndex(idx)}
            />
          </div>
        </div>
      </section>

      {/* ================= MODE 3: SIDE-BY-SIDE SRIPATI BHAVA CHALITA CHARTS ================= */}
      {mode === 'saved_compare' && partnerChart && natalBhava && partnerBhava && (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-5 border-b border-[#1E2634]">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#F5EFE3]">
                Side-by-Side Sripati Bhava Chalita Comparison
              </h2>
              <p className="text-xs text-[#8D98AB] mt-0.5">
                Both charts cast with the locked Vinay Jha Surya Siddhanta engine (Kashi North Indian layout).
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#D4A853]">
              Guna Milan: {formatScore(activeMatch.totalScore)} / 36
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Native Sripati Bhava Chalita */}
            <div className="flex flex-col items-center">
              <div className="w-full max-w-[460px] flex items-baseline justify-between mb-2.5 px-1 gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-xs font-semibold text-[#D4A853] mr-2">
                    NATIVE
                  </span>
                  <span className="font-serif text-lg font-semibold text-[#F2ECE0] truncate">
                    {natalChart.input.name || 'Active Native'}
                  </span>
                </div>
                <span className="text-xs text-[#7E899B] whitespace-nowrap font-mono tabular-nums">
                  Lagna {natalChart.ascendant.signName} · Mo {natalMoon.signName}
                </span>
              </div>
              <VedicChartSvg
                chart={natalChart}
                vargaData={natalBhava}
                hoveredPlanet={hoveredPlanet}
                onHoverPlanet={onHoverPlanet}
                compact
              />
            </div>

            {/* Partner Sripati Bhava Chalita */}
            <div className="flex flex-col items-center">
              <div className="w-full max-w-[460px] flex items-baseline justify-between mb-2.5 px-1 gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-xs font-semibold text-sky-300 mr-2">
                    PARTNER
                  </span>
                  <span className="font-serif text-lg font-semibold text-[#F2ECE0] truncate">
                    {partnerChart.input.name || 'Partner Chart'}
                  </span>
                </div>
                <span className="text-xs text-[#7E899B] whitespace-nowrap font-mono tabular-nums">
                  Lagna {partnerChart.ascendant.signName} · Mo{' '}
                  {partnerMoon?.signName ?? '—'}
                </span>
              </div>
              <VedicChartSvg
                chart={partnerChart}
                vargaData={partnerBhava}
                hoveredPlanet={hoveredPlanet}
                onHoverPlanet={onHoverPlanet}
                compact
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
