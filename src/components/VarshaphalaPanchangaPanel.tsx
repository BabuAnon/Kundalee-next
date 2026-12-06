import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Compass,
  MapPin,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { CityRecord, searchOfflineCities } from '../data/offlineCities';
import {
  computeBhavaMadhyaBhavesha,
  computeUchchadiMap,
} from '../engine/kundaleeAnalysis';
import { computeBarhaspatyaSamvatsaraAtJD } from '../engine/natalReferenceEngine';
import {
  ChoghadiyaQuality,
  PanchangaLocationInput,
  computePanchangaAndMuhurta,
} from '../engine/panchangaEngine';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  RASHI_NAMES,
  SuryaSiddhantaConfig,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  TajikaLocation,
  castChartAtJD,
  computeA73MasaGrid,
  computeParashariSolarReturns,
  formatDurationDaysCompact,
  formatSunDeg,
  getDefaultCompletedYears,
} from '../engine/tajikaEngine';
import { computeBhavaChalitaChart, computeVargaChart } from '../engine/vargas';
import { VedicChartSvg } from './VedicChartSvg';

interface VarshaphalaPanchangaPanelProps {
  natalChart: ChartCalculationResult;
  config: SuryaSiddhantaConfig;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (planet: PlanetId | null) => void;
}

type PrimaryView = 'varshaphala' | 'panchanga';
type PraveshaChartMode = 'BHAVA' | 'D1' | 'D9';

interface PraveshaSelection {
  tier: 'VPC' | 'MPC' | 'PPC' | 'SOOKSHMA';
  code: string;
  label: string;
  subtitle: string;
  jdUT: number;
  targetSunLon: number;
  displayTime: string;
}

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

function getUchchadiTone(code: number): string {
  const base = code > 10 ? code - 10 : code;
  if (base === 9) return 'text-[#6EE7B7]';
  if (base >= 7) return 'text-[#F2D184]';
  if (base >= 5) return 'text-[#93C5FD]';
  if (base === 4) return 'text-[#C8CFD9]';
  return 'text-[#FCA5A5]';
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
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [primaryView, setPrimaryView] = useState<PrimaryView>('varshaphala');

  // --- Pure Parashari Pravesha (VPC -> MPC -> PPC) State ---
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

  const [selectedMpcIdx, setSelectedMpcIdx] = useState<number>(0); // 0..11
  const [activePravesha, setActivePravesha] = useState<PraveshaSelection | null>(null);
  const [chartMode, setChartMode] = useState<PraveshaChartMode>('BHAVA');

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

  // Compute Pure Parashari Solar Return Bundle (VPC + 12 MPCs)
  const parashari = useMemo(
    () =>
      computeParashariSolarReturns(
        natalChart,
        completedYears,
        config,
        useCustomCity ? customLocation : undefined
      ),
    [natalChart, completedYears, config, useCustomCity, customLocation]
  );

  // Compute 12 PPCs (+ 12x12 A73 Sookshma grid) for the selected MPC
  const activeMpcItem = parashari.mpcs[selectedMpcIdx] ?? parashari.mpcs[0];
  const a73Grid = useMemo(
    () => computeA73MasaGrid(activeMpcItem, parashari.location.utcOffset, config),
    [activeMpcItem, parashari.location.utcOffset, config]
  );

  // Resolve the currently inspected Pravesha Chart (defaults to VPC)
  const inspectedPravesha = useMemo(() => {
    const sel: PraveshaSelection = activePravesha ?? {
      tier: 'VPC',
      code: `VPC Y${parashari.runningYearNumber}`,
      label: `Varsha Pravesha Chakra (Year ${parashari.runningYearNumber})`,
      subtitle: `Annual Solar Return · Natal Sun + 0°`,
      jdUT: parashari.varshaPraveshJD,
      targetSunLon: parashari.natalSunLon,
      displayTime: parashari.varshaPraveshDisplay,
    };

    const chart =
      sel.tier === 'VPC'
        ? parashari.vpcChart
        : castChartAtJD(sel.jdUT, parashari.location, config, sel.code);

    const bhavaData = computeBhavaChalitaChart(chart);
    const d1Data = computeVargaChart(chart, 'D1');
    const d9Data = computeVargaChart(chart, 'D9');
    const bhavesha = computeBhavaMadhyaBhavesha(chart);
    const uchchadi = computeUchchadiMap(chart.planets);

    const bhavaHouseByPlanet = {} as Record<
      PlanetId,
      { house: number; shifted: boolean }
    >;
    for (const bp of bhavaData.planets) {
      bhavaHouseByPlanet[bp.id] = {
        house: bp.houseNumber,
        shifted: Boolean(bp.shiftedFromRashi),
      };
    }

    return {
      selection: sel,
      chart,
      bhavaData,
      d1Data,
      d9Data,
      bhavesha,
      uchchadi,
      bhavaHouseByPlanet,
    };
  }, [activePravesha, parashari, config]);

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

  const panchangaJupiterYear = useMemo(
    () =>
      panchanga
        ? computeBarhaspatyaSamvatsaraAtJD(panchanga.selectedJD, config)
        : null,
    [panchanga, config]
  );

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
    setActivePravesha(null);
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

  const activeVargaData =
    chartMode === 'BHAVA'
      ? inspectedPravesha.bhavaData
      : chartMode === 'D1'
        ? inspectedPravesha.d1Data
        : inspectedPravesha.d9Data;

  const utcLabel = `UTC${
    parashari.location.utcOffset >= 0
      ? `+${parashari.location.utcOffset}`
      : parashari.location.utcOffset
  }`;

  return (
    <div className="space-y-5">
      {/* Top Primary Switcher: Parashari Pravesha (VPC·MPC·PPC) vs Panchanga & Muhurta (Panc01) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#F5EFE3]">
            Parashari Solar Returns (VPC · MPC · PPC) &amp; Panchanga (Panc01)
          </h2>
          <p className="text-xs text-[#9DA6B5] mt-0.5">
            Vinay Jha Non-Tajik Surya Siddhanta Solar Ingress Charts (Sripati Bhava Chalita + A73 True-Sun Grid) and 5-Limb Panchanga.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setPrimaryView('varshaphala')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              primaryView === 'varshaphala'
                ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            VPC · MPC · PPC
          </button>
          <button
            type="button"
            onClick={() => setPrimaryView('panchanga')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              primaryView === 'panchanga'
                ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Panchanga &amp; Muhurta (Panc01)
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PRIMARY VIEW 1: PURE PARASHARI VPC -> MPC -> PPC (NON-TAJIK)          */}
      {/* ===================================================================== */}
      {primaryView === 'varshaphala' && (
        <div className="space-y-5">
          {/* Controls Bar: Target Year of Life & Birth/Relocated City */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Age Stepper */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#9DA6B5]">Completed Age:</span>
                <div className="inline-flex items-center rounded-md border border-[#283244] bg-[#0D1119] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedYears((a) => Math.max(0, a - 1));
                      setActivePravesha(null);
                    }}
                    className="px-2.5 py-1.5 text-xs font-mono text-[#CBD3DF] hover:bg-[#192232] hover:text-[#F2D184] transition-colors"
                  >
                    −1y
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    aria-label="Completed age in years"
                    value={completedYears}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        setCompletedYears(Math.max(0, Math.min(120, val)));
                        setActivePravesha(null);
                      }
                    }}
                    className="w-14 text-center bg-transparent text-xs font-mono tabular-nums font-semibold text-[#F5EFE3] py-1.5 focus:outline-none border-x border-[#222B3A]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedYears((a) => Math.min(120, a + 1));
                      setActivePravesha(null);
                    }}
                    className="px-2.5 py-1.5 text-xs font-mono text-[#CBD3DF] hover:bg-[#192232] hover:text-[#F2D184] transition-colors"
                  >
                    +1y
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCompletedYears(defaultAge);
                    setActivePravesha(null);
                  }}
                  className="px-2.5 py-1.5 rounded-md border border-[#283244] bg-[#0D1119] text-xs text-[#C8CFD9] hover:border-[#D4A853]/50 hover:text-[#F2D184] whitespace-nowrap transition-colors"
                >
                  Current Age ({defaultAge})
                </button>

                <span className="text-xs font-mono text-[#F2D184] pl-1">
                  Running Year {parashari.runningYearNumber}
                </span>
              </div>

              {/* Relocated City Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setUseCustomCity(false);
                      setActivePravesha(null);
                    }}
                    className={`px-2.5 py-1 rounded whitespace-nowrap transition-colors ${
                      !useCustomCity
                        ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                    }`}
                  >
                    Birth City
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseCustomCity(true)}
                    className={`px-2.5 py-1 rounded whitespace-nowrap transition-colors ${
                      useCustomCity
                        ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                    }`}
                  >
                    Relocated City
                  </button>
                </div>

                {useCustomCity && (
                  <div className="relative w-56">
                    <input
                      type="text"
                      value={varshaCityQuery}
                      onFocus={() => setShowVarshaCityList(true)}
                      onBlur={() => setTimeout(() => setShowVarshaCityList(false), 180)}
                      onChange={(e) => {
                        setVarshaCityQuery(e.target.value);
                        setShowVarshaCityList(true);
                      }}
                      placeholder="Search city to relocate..."
                      className="w-full bg-[#0D1119] border border-[#283244] rounded-md px-2.5 py-1.5 text-xs text-[#F5EFE3] placeholder:text-[#5C667A] focus:outline-none focus:border-[#D4A853]"
                    />
                    {showVarshaCityList && varshaCityMatches.length > 0 && (
                      <div className="absolute right-0 left-0 top-full mt-1 z-30 bg-[#11161F] border border-[#2B3548] rounded-md shadow-xl max-h-48 overflow-y-auto divide-y divide-[#1A2230]">
                        {varshaCityMatches.map((city) => (
                          <button
                            key={city.id}
                            type="button"
                            onMouseDown={() => handleSelectVarshaCity(city)}
                            className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#192232] flex items-center justify-between gap-2"
                          >
                            <span className="text-[#EAE4D7] truncate">
                              {city.name}, {city.country}
                            </span>
                            <span className="font-mono text-[10px] text-[#8D97A7] shrink-0">
                              UTC{city.utcOffset >= 0 ? `+${city.utcOffset}` : city.utcOffset}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* VPC Exact Astronomical Summary Strip */}
            <div className="pt-2.5 border-t border-[#1D2533] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-[10.5px] uppercase tracking-wider text-[#7D889B]">
                  VPC Ingress ({utcLabel})
                </div>
                <div className="font-mono tabular-nums font-semibold text-[#F2D184] mt-0.5">
                  {parashari.varshaPraveshDisplay}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-wider text-[#7D889B]">
                  Natal True Sun Return
                </div>
                <div className="font-mono tabular-nums text-[#F5EFE3] mt-0.5">
                  {formatSunDeg(parashari.natalSunLon)}{' '}
                  <span className="text-[10.5px] text-[#6EE7B7]">
                    (Δ {parashari.convergenceResidualArcsec.toFixed(4)}&Prime;)
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-wider text-[#7D889B]">
                  VPC Lagna · Solar Year Span
                </div>
                <div className="text-[#EAE4D7] mt-0.5">
                  {parashari.vpcChart.ascendant.signName}{' '}
                  <span className="font-mono tabular-nums text-[#9DA6B5]">
                    {formatDMS(parashari.vpcChart.ascendant.degreeInSign)} ·{' '}
                    {parashari.yearSpanDays.toFixed(2)}d
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-wider text-[#7D889B]">
                  Cast Location
                </div>
                <div className="text-[#C8CFD9] truncate mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#D4A853] shrink-0" />
                  <span className="truncate">{parashari.location.locationName}</span>
                </div>
              </div>
            </div>
          </section>

          {/* 3-Tier Pravesha Navigator: Tier 1 VPC -> Tier 2 12 MPCs -> Tier 3 12 PPCs */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                  3-Tier Parashari Pravesha Navigator (VPC → MPC → PPC)
                </h3>
                <p className="text-xs text-[#8D97A7]">
                  Click VPC (annual), any of the 12 MPCs (+30° monthly), or any of the 12 PPCs (+2.5° ~2.5-day) to inspect its Sripati Bhava Chalita chart below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePravesha(null)}
                className={`px-3 py-1.5 rounded-md border text-xs font-mono whitespace-nowrap transition-colors ${
                  inspectedPravesha.selection.tier === 'VPC'
                    ? 'bg-[#D4A853]/20 border-[#D4A853]/50 text-[#F2D184] font-semibold'
                    : 'bg-[#0D1119] border-[#283244] text-[#CBD3DF] hover:border-[#D4A853]/45 hover:text-[#F2D184]'
                }`}
              >
                VPC · Year {parashari.runningYearNumber} ({parashari.varshaPraveshDate})
              </button>
            </div>

            {/* Tier 2: 12 MPCs (Maasa Pravesha Chakras) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#8D97A7]">
                <span className="uppercase tracking-wider font-medium">
                  Tier 2 · 12 Maasa Pravesha Chakras (MPC · Natal Sun + k × 30°)
                </span>
                <span className="font-mono text-[#7D889B]">
                  Active MPC #{activeMpcItem.masaNumber} of 12
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {parashari.mpcs.map((mpc, idx) => {
                  const isMpcSelected = selectedMpcIdx === idx;
                  const isMpcInspected =
                    inspectedPravesha.selection.tier === 'MPC' &&
                    inspectedPravesha.selection.code === `MPC ${mpc.masaNumber}`;
                  return (
                    <button
                      key={`mpc-${mpc.masaNumber}`}
                      type="button"
                      onClick={() => {
                        setSelectedMpcIdx(idx);
                        setActivePravesha({
                          tier: 'MPC',
                          code: `MPC ${mpc.masaNumber}`,
                          label: `Maasa Pravesha Chakra · Month ${mpc.masaNumber}`,
                          subtitle: `Natal Sun + ${(mpc.masaNumber - 1) * 30}° (${formatSunDeg(
                            mpc.targetSunLon
                          )})`,
                          jdUT: mpc.startJD,
                          targetSunLon: mpc.targetSunLon,
                          displayTime: mpc.startDisplay,
                        });
                      }}
                      className={`text-left rounded-md border px-2.5 py-2 transition-colors ${
                        isMpcInspected
                          ? 'bg-[#D4A853]/18 border-[#D4A853]/60 text-[#F2D184]'
                          : isMpcSelected
                            ? 'bg-[#172030] border-[#D4A853]/35 text-[#F5EFE3]'
                            : 'bg-[#0D1119] border-[#1E2736] text-[#CBD3DF] hover:border-[#324056]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-semibold">
                          MPC {mpc.masaNumber}
                        </span>
                        <span className="font-mono text-[10px] text-[#8D97A7]">
                          +{(mpc.masaNumber - 1) * 30}°
                        </span>
                      </div>
                      <div className="font-mono tabular-nums text-[10.5px] text-[#9DA6B5] mt-1">
                        {mpc.startDisplay.slice(0, 10)}
                      </div>
                      <div className="font-mono tabular-nums text-[10px] text-[#7D889B]">
                        {formatSunDeg(mpc.targetSunLon)} · {mpc.durationDays.toFixed(1)}d
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tier 3: 12 PPCs (Pratyantara Pravesha Chakras for Selected MPC) */}
            <div className="space-y-1.5 pt-2 border-t border-[#1D2533]">
              <div className="flex items-center justify-between text-[11px] text-[#8D97A7]">
                <span className="uppercase tracking-wider font-medium">
                  Tier 3 · 12 Pratyantara Pravesha Chakras (PPC · MPC {activeMpcItem.masaNumber} Sun + m × 2.5°)
                </span>
                <span className="font-mono text-[#7D889B]">
                  ~2.54d each · Click any PPC to cast Bhava Chalita
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {a73Grid.pratyantaras.map((ppc) => {
                  const ppcCode = `MPC ${activeMpcItem.masaNumber} · PPC ${ppc.pratyantaraNumber}`;
                  const isPpcInspected =
                    inspectedPravesha.selection.tier === 'PPC' &&
                    inspectedPravesha.selection.code === ppcCode;
                  const durDays = ppc.endJD - ppc.startJD;
                  return (
                    <button
                      key={`ppc-${activeMpcItem.masaNumber}-${ppc.pratyantaraNumber}`}
                      type="button"
                      onClick={() =>
                        setActivePravesha({
                          tier: 'PPC',
                          code: ppcCode,
                          label: `Pratyantara Pravesha · MPC ${activeMpcItem.masaNumber} / PPC ${ppc.pratyantaraNumber}`,
                          subtitle: `MPC ${activeMpcItem.masaNumber} Sun + ${(
                            (ppc.pratyantaraNumber - 1) *
                            2.5
                          ).toFixed(1)}° (${formatSunDeg(ppc.targetSunLon)})`,
                          jdUT: ppc.startJD,
                          targetSunLon: ppc.targetSunLon,
                          displayTime: ppc.startDisplay,
                        })
                      }
                      className={`text-left rounded-md border px-2.5 py-1.5 transition-colors ${
                        isPpcInspected
                          ? 'bg-[#D4A853]/18 border-[#D4A853]/60 text-[#F2D184]'
                          : 'bg-[#0B0E14] border-[#1E2736] text-[#CBD3DF] hover:border-[#34435A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[11px] font-semibold">
                          PPC {ppc.pratyantaraNumber}
                        </span>
                        <span className="font-mono text-[10px] text-[#7D889B]">
                          {formatDurationDaysCompact(durDays)}
                        </span>
                      </div>
                      <div className="font-mono tabular-nums text-[10.5px] text-[#9DA6B5] mt-0.5">
                        {ppc.shortDate} {ppc.shortTime}
                      </div>
                      <div className="font-mono tabular-nums text-[10px] text-[#7D889B]">
                        {formatSunDeg(ppc.targetSunLon)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Active Parashari Pravesha Chart Stage (Sripati Bhava Chalita + Planetary Table + Bhava-Madhya Lords) */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1D2533] pb-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#D4A853]">
                    {inspectedPravesha.selection.code}
                  </span>
                  <span className="text-[#455063]" aria-hidden="true">
                    /
                  </span>
                  <span className="text-xs text-[#9DA6B5]">
                    {inspectedPravesha.selection.subtitle}
                  </span>
                </div>
                <h3 className="font-serif text-base sm:text-lg font-semibold text-[#F5EFE3]">
                  {inspectedPravesha.selection.label}
                </h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9DA6B5]">
                  <span>
                    Ingress:{' '}
                    <strong className="font-mono tabular-nums text-[#F2D184]">
                      {inspectedPravesha.selection.displayTime}
                    </strong>{' '}
                    ({utcLabel})
                  </span>
                  <span>
                    Lagna:{' '}
                    <strong className="text-[#F5EFE3]">
                      {inspectedPravesha.chart.ascendant.signName}
                    </strong>{' '}
                    <span className="font-mono tabular-nums">
                      {formatDMS(inspectedPravesha.chart.ascendant.degreeInSign)}
                    </span>
                  </span>
                  <span>
                    True Sun:{' '}
                    <span className="font-mono tabular-nums text-[#EAE4D7]">
                      {formatSunDeg(inspectedPravesha.chart.planets[0].longitude)}
                    </span>
                  </span>
                </div>
              </div>

              <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
                {(
                  [
                    { id: 'BHAVA', label: 'Sripati Bhava' },
                    { id: 'D1', label: 'D1 Rashi' },
                    { id: 'D9', label: 'D9 Ancient' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChartMode(opt.id)}
                    className={`px-2.5 py-1 rounded whitespace-nowrap transition-colors ${
                      chartMode === opt.id
                        ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Kashi North Indian Sripati Bhava Chalita Chart */}
              <div className="lg:col-span-5 bg-[#0D1119] border border-[#1E2736] rounded-lg p-3.5 space-y-2.5">
                <div className="max-w-[390px] mx-auto">
                  <VedicChartSvg
                    chart={inspectedPravesha.chart}
                    vargaData={activeVargaData}
                    hoveredPlanet={hoveredPlanet}
                    onHoverPlanet={onHoverPlanet}
                  />
                </div>
                <div className="pt-2 border-t border-[#1A2230] flex items-center justify-between text-[11px] text-[#8D97A7]">
                  <span>
                    {inspectedPravesha.chart.panchanga.vara} ·{' '}
                    {inspectedPravesha.chart.panchanga.tithiName}
                  </span>
                  <span className="font-mono text-[#D4A853]">
                    * Sripati Bhava Shift
                  </span>
                </div>
              </div>

              {/* Right: Planetary Table + Bhava-Madhya Lords */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-[#0D1119] border border-[#1E2736] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#11161F] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                          <th className="py-2 pl-3 pr-2 font-medium">Graha</th>
                          <th className="py-2 px-2 font-medium">Sign &amp; Deg</th>
                          <th className="py-2 px-2 font-medium text-center">
                            Bhava
                          </th>
                          <th className="py-2 px-2 font-medium">Nakshatra</th>
                          <th className="py-2 pl-2 pr-3 font-medium text-right">
                            Uchchadi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1A2230]">
                        <tr className="bg-[#141A25]/60">
                          <td className="py-1.5 pl-3 pr-2 font-semibold text-[#F2D184] whitespace-nowrap">
                            Lagna
                          </td>
                          <td className="py-1.5 px-2 whitespace-nowrap text-[#F5EFE3]">
                            {RASHI_NAMES[inspectedPravesha.chart.ascendant.signIndex].abbr}{' '}
                            <span className="font-mono tabular-nums text-[#C8CFD9]">
                              {formatDMS(inspectedPravesha.chart.ascendant.degreeInSign)}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-center font-mono text-[#F2D184]">
                            H1
                          </td>
                          <td className="py-1.5 px-2 whitespace-nowrap text-[#9DA6B5]">
                            {inspectedPravesha.chart.ascendant.nakshatraName} P
                            {inspectedPravesha.chart.ascendant.pada}
                          </td>
                          <td className="py-1.5 pl-2 pr-3 text-right font-mono text-[11px] text-[#7D889B]">
                            Ascendant
                          </td>
                        </tr>
                        {inspectedPravesha.chart.planets.map((p) => {
                          const bh = inspectedPravesha.bhavaHouseByPlanet[p.id];
                          const uch = inspectedPravesha.uchchadi[p.id];
                          const isHovered = hoveredPlanet === p.id;
                          return (
                            <tr
                              key={p.id}
                              onMouseEnter={() => onHoverPlanet(p.id)}
                              onMouseLeave={() => onHoverPlanet(null)}
                              className={
                                isHovered
                                  ? 'bg-[#D4A853]/12'
                                  : 'hover:bg-[#151C28]'
                              }
                            >
                              <td className="py-1.5 pl-3 pr-2 font-medium text-[#F5EFE3] whitespace-nowrap">
                                {p.id}
                                {p.isRetrograde && (
                                  <span className="ml-1 font-mono text-[10px] text-[#F2D184]">
                                    (R)
                                  </span>
                                )}
                              </td>
                              <td className="py-1.5 px-2 whitespace-nowrap text-[#EAE4D7]">
                                {RASHI_NAMES[p.signIndex].abbr}{' '}
                                <span className="font-mono tabular-nums text-[#9DA6B5]">
                                  {formatDMS(p.degreeInSign)}
                                </span>
                              </td>
                              <td className="py-1.5 px-2 text-center font-mono tabular-nums whitespace-nowrap">
                                <span
                                  className={
                                    bh?.shifted
                                      ? 'text-[#F2D184] font-semibold'
                                      : 'text-[#C8CFD9]'
                                  }
                                >
                                  H{bh?.house ?? p.bhavaHouse}
                                  {bh?.shifted ? '*' : ''}
                                </span>
                              </td>
                              <td className="py-1.5 px-2 whitespace-nowrap text-[#9DA6B5]">
                                {p.nakshatraName} P{p.pada}
                              </td>
                              <td className="py-1.5 pl-2 pr-3 text-right whitespace-nowrap">
                                {uch ? (
                                  <span
                                    className={`font-mono text-[11px] ${getUchchadiTone(
                                      uch.code
                                    )}`}
                                  >
                                    {uch.code}{' '}
                                    <span className="font-sans text-[11px] opacity-90">
                                      {uch.sanskritLabel}
                                    </span>
                                    {uch.isCombust && (
                                      <span className="ml-1 text-rose-400">
                                        · Asta
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-[#5C667A]">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Bhava-Madhya Lords Strip */}
                <div className="bg-[#0D1119] border border-[#1E2736] rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-serif font-semibold text-[#F5EFE3]">
                      Bhava-Madhya Lords (Sripati Cusps)
                    </span>
                    <span className="font-mono text-[10.5px] text-[#7D889B]">
                      H1–H12 Midpoint &amp; Lord
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
                    {inspectedPravesha.chart.bhavaCusps.map((cusp) => {
                      const lord = inspectedPravesha.bhavesha.houseLord[cusp.house];
                      return (
                        <div
                          key={cusp.house}
                          className="bg-[#11161F] border border-[#1E2736] rounded px-2 py-1.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between font-mono">
                            <span className="text-[#7D889B]">H{cusp.house}</span>
                            <span className="text-[#F2D184] font-semibold">
                              {PLANET_META[lord].abbr}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#9DA6B5] font-mono tabular-nums mt-0.5">
                            {RASHI_NAMES[cusp.signIndex].abbr}{' '}
                            {(cusp.cusp % 30).toFixed(1)}°
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Intact A73 True-Sun Astronomical Sub-Period Timing Table (Masa -> Pratyantara -> Sookshma) */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                  A73 True-Sun Sub-Period Matrix — MPC {activeMpcItem.masaNumber} (12 PPC × 12 Sookshma)
                </h3>
                <p className="text-xs text-[#8D97A7]">
                  Each PPC advances True Sun by 2°30&prime; (~2.54d); each Sookshma cell advances by 0°12&prime;30&Prime; (~5.07h). Click any cell to cast its Parashari Bhava Chalita chart above.
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#D4A853]">
                {activeMpcItem.startDisplay.slice(0, 10)} → {activeMpcItem.endDisplay.slice(0, 10)}
              </span>
            </div>

            <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                    <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-2.5 pr-2 font-medium whitespace-nowrap">
                      PPC (2.5°)
                    </th>
                    {Array.from({ length: 12 }, (_, idx) => (
                      <th
                        key={`sk-hdr-${idx}`}
                        className="py-2 px-1.5 text-center font-medium whitespace-nowrap"
                      >
                        S{idx + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2230]">
                  {a73Grid.pratyantaras.map((row) => (
                    <tr key={`a73-row-${row.pratyantaraNumber}`} className="hover:bg-[#151C28]/60">
                      <td className="sticky left-0 z-10 bg-[#11161F] py-1.5 pl-2.5 pr-2 whitespace-nowrap border-r border-[#1E2736]">
                        <button
                          type="button"
                          onClick={() =>
                            setActivePravesha({
                              tier: 'PPC',
                              code: `MPC ${activeMpcItem.masaNumber} · PPC ${row.pratyantaraNumber}`,
                              label: `Pratyantara Pravesha · MPC ${activeMpcItem.masaNumber} / PPC ${row.pratyantaraNumber}`,
                              subtitle: `MPC ${activeMpcItem.masaNumber} Sun + ${(
                                (row.pratyantaraNumber - 1) *
                                2.5
                              ).toFixed(1)}° (${formatSunDeg(row.targetSunLon)})`,
                              jdUT: row.startJD,
                              targetSunLon: row.targetSunLon,
                              displayTime: row.startDisplay,
                            })
                          }
                          className="text-left hover:text-[#F2D184] transition-colors"
                        >
                          <div className="font-mono font-semibold text-[#EAE4D7]">
                            PPC {row.pratyantaraNumber}
                          </div>
                          <div className="font-mono tabular-nums text-[10px] text-[#7D889B]">
                            {row.shortDate} {row.shortTime}
                          </div>
                        </button>
                      </td>
                      {row.sookshmas.map((cell) => {
                        const cellCode = `M${activeMpcItem.masaNumber}·P${row.pratyantaraNumber}·S${cell.sookshmaNumber}`;
                        const isSelected =
                          inspectedPravesha.selection.tier === 'SOOKSHMA' &&
                          inspectedPravesha.selection.code === cellCode;
                        return (
                          <td
                            key={`sk-${row.pratyantaraNumber}-${cell.sookshmaNumber}`}
                            className="p-0.5 text-center"
                          >
                            <button
                              type="button"
                              title={`Cast ${cellCode} (${cell.display}) · True Sun ${formatSunDeg(
                                cell.targetSunLon
                              )}`}
                              onClick={() =>
                                setActivePravesha({
                                  tier: 'SOOKSHMA',
                                  code: cellCode,
                                  label: `A73 Sookshma Pravesha · MPC ${activeMpcItem.masaNumber} / PPC ${row.pratyantaraNumber} / S${cell.sookshmaNumber}`,
                                  subtitle: `True Sun ${formatSunDeg(cell.targetSunLon)}`,
                                  jdUT: cell.jdUT,
                                  targetSunLon: cell.targetSunLon,
                                  displayTime: cell.display,
                                })
                              }
                              className={`w-full rounded px-1 py-1 font-mono tabular-nums transition-colors ${
                                isSelected
                                  ? 'bg-[#D4A853]/25 text-[#F2D184] border border-[#D4A853]/60 font-semibold'
                                  : 'text-[#9DA6B5] hover:bg-[#192232] hover:text-[#F5EFE3] border border-transparent'
                              }`}
                            >
                              <div className="text-[10px] leading-tight">{cell.shortDate}</div>
                              <div className="text-[9.5px] text-[#7D889B] leading-tight">
                                {cell.shortTime}
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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

            {/* Two-Pass Sunrise / Sunset / Dinamana / Jupiter Year Bar */}
            <div className="pt-3 border-t border-[#1D2533] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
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
              <div>
                <div className="text-[10px] uppercase text-[#7D889B]">Sun / Moon Rashi</div>
                <div className="text-[#EAE4D7]">
                  {panchanga.sunSignName} · {panchanga.moonSignName}
                </div>
              </div>
              {panchangaJupiterYear && (
                <div
                  title={`Surya Siddhanta Ch. 1 v. 55 Barhaspatya Samvatsara · Kali Jovian Year #${panchangaJupiterYear.kaliJovianYearRunning} · Mean Guru in ${panchangaJupiterYear.meanJupiterSignName} (${panchangaJupiterYear.progressInSignPct.toFixed(1)}%)`}
                >
                  <div className="text-[10px] uppercase text-[#7D889B]">
                    Jupiter Year (Samvatsara)
                  </div>
                  <div className="text-[#F2D184] font-medium">
                    {panchangaJupiterYear.name}{' '}
                    <span className="font-mono text-[11px] text-[#9DA6B5]">
                      #{panchangaJupiterYear.number}/60
                    </span>
                  </div>
                </div>
              )}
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
