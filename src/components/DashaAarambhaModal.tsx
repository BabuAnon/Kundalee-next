import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, MapPin, RotateCcw, X } from 'lucide-react';
import { CityRecord, searchOfflineCities } from '../data/offlineCities';
import {
  computeBhavaMadhyaBhavesha,
  computeDrishtiMatrix,
  computeUchchadiMap,
} from '../engine/kundaleeAnalysis';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  RASHI_NAMES,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  TajikaLocation,
  castChartAtJD,
  formatJDToLocalDateTime,
} from '../engine/tajikaEngine';
import { computeBhavaChalitaChart, computeVargaChart } from '../engine/vargas';
import { DrishtiMatrixCard } from './DrishtiMatrixCard';
import { VedicChartSvg } from './VedicChartSvg';

export interface DacSelection {
  dashaChain: string;
  levelCode: 'MD' | 'AD' | 'PD' | 'SD' | 'PrD';
  levelLabel: string;
  onsetJDUT: number;
  endDate: string;
  isBirthClipped?: boolean;
}

interface DashaAarambhaModalProps {
  selection: DacSelection | null;
  natalChart: ChartCalculationResult;
  onClose: () => void;
}

type DacChartMode = 'BHAVA' | 'D1' | 'D9';

function getUchchadiTone(code: number): string {
  const base = code > 10 ? code - 10 : code;
  if (base === 9) return 'text-[#6EE7B7]';
  if (base >= 7) return 'text-[#F2D184]';
  if (base >= 5) return 'text-[#93C5FD]';
  if (base === 4) return 'text-[#C8CFD9]';
  return 'text-[#FCA5A5]';
}

export const DashaAarambhaModal: React.FC<DashaAarambhaModalProps> = ({
  selection,
  natalChart,
  onClose,
}) => {
  const [chartMode, setChartMode] = useState<DacChartMode>('BHAVA');
  const [showDrishti, setShowDrishti] = useState<boolean>(false);
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetId | null>(null);

  // Optional inline coordinate override (defaults to natal birth coordinates)
  const [showRelocate, setShowRelocate] = useState<boolean>(false);
  const [useOverride, setUseOverride] = useState<boolean>(false);
  const [overrideLocation, setOverrideLocation] = useState<TajikaLocation>({
    locationName: natalChart.input.locationName,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    utcOffset: natalChart.input.utcOffset,
  });
  const [cityQuery, setCityQuery] = useState<string>('');
  const [showCityList, setShowCityList] = useState<boolean>(false);

  // Sync default override location whenever natal chart changes
  useEffect(() => {
    setOverrideLocation({
      locationName: natalChart.input.locationName,
      latitude: natalChart.input.latitude,
      longitude: natalChart.input.longitude,
      utcOffset: natalChart.input.utcOffset,
    });
    setUseOverride(false);
    setShowRelocate(false);
  }, [
    natalChart.input.locationName,
    natalChart.input.latitude,
    natalChart.input.longitude,
    natalChart.input.utcOffset,
  ]);

  // ESC key dismissal
  useEffect(() => {
    if (!selection) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selection, onClose]);

  const cityMatches = useMemo(
    () => (cityQuery.trim() ? searchOfflineCities(cityQuery, 10) : []),
    [cityQuery]
  );

  const activeLocation: TajikaLocation = useMemo(
    () =>
      useOverride
        ? overrideLocation
        : {
            locationName: natalChart.input.locationName,
            latitude: natalChart.input.latitude,
            longitude: natalChart.input.longitude,
            utcOffset: natalChart.input.utcOffset,
          },
    [
      useOverride,
      overrideLocation,
      natalChart.input.locationName,
      natalChart.input.latitude,
      natalChart.input.longitude,
      natalChart.input.utcOffset,
    ]
  );

  const dacBundle = useMemo(() => {
    if (!selection) return null;
    const onsetFmt = formatJDToLocalDateTime(
      selection.onsetJDUT,
      activeLocation.utcOffset
    );
    const dacChart = castChartAtJD(
      selection.onsetJDUT,
      activeLocation,
      natalChart.config,
      `DAC · ${selection.dashaChain}`
    );
    const bhavaData = computeBhavaChalitaChart(dacChart);
    const d1Data = computeVargaChart(dacChart, 'D1');
    const d9Data = computeVargaChart(dacChart, 'D9');
    const bhavesha = computeBhavaMadhyaBhavesha(dacChart);
    const uchchadi = computeUchchadiMap(dacChart.planets);
    const drishti = computeDrishtiMatrix(dacChart, bhavesha);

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
      onsetFmt,
      dacChart,
      bhavaData,
      d1Data,
      d9Data,
      bhavesha,
      uchchadi,
      drishti,
      bhavaHouseByPlanet,
    };
  }, [selection, activeLocation, natalChart.config]);

  if (!selection || !dacBundle) return null;

  const {
    onsetFmt,
    dacChart,
    bhavaData,
    d1Data,
    d9Data,
    bhavesha,
    uchchadi,
    drishti,
    bhavaHouseByPlanet,
  } = dacBundle;

  const activeVargaData =
    chartMode === 'BHAVA' ? bhavaData : chartMode === 'D1' ? d1Data : d9Data;

  const utcLabel = `UTC${
    activeLocation.utcOffset >= 0
      ? `+${activeLocation.utcOffset}`
      : activeLocation.utcOffset
  }`;

  const handleSelectCity = (city: CityRecord) => {
    setOverrideLocation({
      locationName: `${city.name}, ${city.country}`,
      latitude: city.latitude,
      longitude: city.longitude,
      utcOffset: city.utcOffset,
    });
    setUseOverride(true);
    setCityQuery('');
    setShowCityList(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Dashaa Aarambha Chakra for ${selection.dashaChain}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] overflow-y-auto bg-[#0D1119] border border-[#2A3448] rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-20 bg-[#11161F]/95 backdrop-blur-sm border-b border-[#222B3A] px-4 sm:px-5 py-3.5 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#D4A853]">
                Dashaa Aarambha Chakra · {selection.levelCode}
              </span>
              <span className="text-[#4B5669]" aria-hidden="true">
                /
              </span>
              <span className="text-[11px] text-[#9DA6B5]">
                {selection.levelLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#F5EFE3]">
                {selection.dashaChain}
              </h3>
              <span className="font-mono tabular-nums text-xs sm:text-sm text-[#F2D184]">
                {onsetFmt.display}{' '}
                <span className="text-[#8D97A7]">({utcLabel})</span>
              </span>
              <span className="text-xs text-[#C8CFD9]">
                DAC Lagna:{' '}
                <strong className="text-[#F5EFE3] font-medium">
                  {dacChart.ascendant.signName}
                </strong>{' '}
                <span className="font-mono tabular-nums text-[#9DA6B5]">
                  {formatDMS(dacChart.ascendant.degreeInSign)}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRelocate((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs whitespace-nowrap transition-colors ${
                useOverride || showRelocate
                  ? 'bg-[#D4A853]/15 border-[#D4A853]/45 text-[#F2D184]'
                  : 'bg-[#0B0E14] border-[#263042] text-[#A8B2C4] hover:text-[#F5EFE3]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {useOverride ? 'Relocated' : 'Location'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close DAC modal"
              className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#0B0E14] border border-[#263042] text-[#9DA6B5] hover:text-[#F5EFE3] hover:border-[#D4A853]/50 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Inline Location Override Bar */}
        {showRelocate && (
          <div className="bg-[#11161F] border-b border-[#1E2736] px-4 sm:px-5 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#C8CFD9]">
                Active Coordinates:{' '}
                <strong className="text-[#F5EFE3]">
                  {activeLocation.locationName}
                </strong>{' '}
                <span className="font-mono tabular-nums text-[#8D97A7]">
                  ({activeLocation.latitude.toFixed(4)}°N,{' '}
                  {activeLocation.longitude.toFixed(4)}°E, {utcLabel})
                </span>
              </span>
              {useOverride && (
                <button
                  type="button"
                  onClick={() => {
                    setUseOverride(false);
                    setOverrideLocation({
                      locationName: natalChart.input.locationName,
                      latitude: natalChart.input.latitude,
                      longitude: natalChart.input.longitude,
                      utcOffset: natalChart.input.utcOffset,
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#2B3548] bg-[#0B0E14] text-[11px] text-[#F2D184] hover:border-[#D4A853]/50 whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset to Birth City
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-5 relative">
                <input
                  type="text"
                  value={cityQuery}
                  onFocus={() => setShowCityList(true)}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
                    setShowCityList(true);
                  }}
                  placeholder="Search offline city to relocate DAC..."
                  className="w-full bg-[#0B0E14] border border-[#263042] rounded-md px-2.5 py-1.5 text-xs text-[#F5EFE3] placeholder:text-[#5C667A] focus:outline-none focus:border-[#D4A853]"
                />
                {showCityList && cityMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[#11161F] border border-[#2C374B] rounded-md shadow-xl max-h-48 overflow-y-auto divide-y divide-[#1A2230]">
                    {cityMatches.map((c) => (
                      <button
                        key={`${c.name}-${c.latitude}-${c.longitude}`}
                        type="button"
                        onClick={() => handleSelectCity(c)}
                        className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#1A2232] flex items-center justify-between gap-2"
                      >
                        <span className="text-[#EAE4D7] truncate">
                          {c.name}, {c.country}
                        </span>
                        <span className="font-mono text-[10.5px] text-[#8D97A7] shrink-0">
                          {c.latitude.toFixed(2)}, {c.longitude.toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-7 grid grid-cols-3 gap-2">
                <label className="flex items-center gap-1.5 bg-[#0B0E14] border border-[#263042] rounded-md px-2 py-1 text-[11px] text-[#8D97A7]">
                  <span>Lat</span>
                  <input
                    type="number"
                    step="0.01"
                    value={overrideLocation.latitude}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!Number.isNaN(val)) {
                        setOverrideLocation((prev) => ({
                          ...prev,
                          locationName: 'Custom Coordinates',
                          latitude: val,
                        }));
                        setUseOverride(true);
                      }
                    }}
                    className="w-full bg-transparent text-[#F5EFE3] font-mono tabular-nums focus:outline-none text-right"
                  />
                </label>
                <label className="flex items-center gap-1.5 bg-[#0B0E14] border border-[#263042] rounded-md px-2 py-1 text-[11px] text-[#8D97A7]">
                  <span>Lon</span>
                  <input
                    type="number"
                    step="0.01"
                    value={overrideLocation.longitude}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!Number.isNaN(val)) {
                        setOverrideLocation((prev) => ({
                          ...prev,
                          locationName: 'Custom Coordinates',
                          longitude: val,
                        }));
                        setUseOverride(true);
                      }
                    }}
                    className="w-full bg-transparent text-[#F5EFE3] font-mono tabular-nums focus:outline-none text-right"
                  />
                </label>
                <label className="flex items-center gap-1.5 bg-[#0B0E14] border border-[#263042] rounded-md px-2 py-1 text-[11px] text-[#8D97A7]">
                  <span>UTC</span>
                  <input
                    type="number"
                    step="0.5"
                    value={overrideLocation.utcOffset}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!Number.isNaN(val)) {
                        setOverrideLocation((prev) => ({
                          ...prev,
                          utcOffset: val,
                        }));
                        setUseOverride(true);
                      }
                    }}
                    className="w-full bg-transparent text-[#F5EFE3] font-mono tabular-nums focus:outline-none text-right"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-4 sm:p-5 space-y-5">
          {/* Metadata strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9DA6B5] pb-2 border-b border-[#1A2230]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Location:{' '}
                <span className="text-[#EAE4D7]">
                  {activeLocation.locationName}
                </span>
              </span>
              <span className="font-mono tabular-nums">
                JD(UT) {selection.onsetJDUT.toFixed(5)}
              </span>
              <span>
                Period Ends:{' '}
                <span className="font-mono tabular-nums text-[#EAE4D7]">
                  {selection.endDate}
                </span>
              </span>
              {selection.isBirthClipped && (
                <span className="text-[#D4A853]">
                  (Birth-clipped onset; natal chart preserved)
                </span>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#7D889B]">
              True Tithi Onset · Sripati Bhava Chalita · Kashi North Indian
            </div>
          </div>

          {/* Primary 2-Column Stage: Chart Left + Planetary & Bhava Table Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Kashi North Indian Chart */}
            <div className="lg:col-span-5 bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-sm font-semibold text-[#F5EFE3]">
                    {chartMode === 'BHAVA'
                      ? 'DAC Sripati Bhava Chalita'
                      : chartMode === 'D1'
                        ? 'DAC Rashi (D1)'
                        : 'DAC Navamsha (D9 · Ancient)'}
                  </h4>
                  <p className="text-[11px] text-[#8D97A7]">
                    {dacChart.ascendant.signName} Asc ·{' '}
                    {dacChart.panchanga.vara} · {dacChart.panchanga.tithiName}
                  </p>
                </div>

                <div className="inline-flex rounded-md border border-[#263042] bg-[#0B0E14] p-0.5 text-[11px]">
                  {(
                    [
                      { id: 'BHAVA', label: 'Bhava' },
                      { id: 'D1', label: 'D1' },
                      { id: 'D9', label: 'D9' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChartMode(opt.id)}
                      className={`px-2 py-0.5 rounded whitespace-nowrap transition-colors ${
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

              <div className="max-w-[380px] mx-auto">
                <VedicChartSvg
                  chart={dacChart}
                  vargaData={activeVargaData}
                  hoveredPlanet={hoveredPlanet}
                  onHoverPlanet={setHoveredPlanet}
                />
              </div>

              <div className="pt-2 border-t border-[#1A2230] flex items-center justify-between text-[11px] text-[#8D97A7]">
                <span>* Marks Sripati Bhava shift from Rashi</span>
                <span className="font-mono text-[#D4A853]">
                  Ayanamsha {formatDMS(dacChart.ayanamsha)}
                </span>
              </div>
            </div>

            {/* Right: Planetary Table + Bhava-Madhya Lords */}
            <div className="lg:col-span-7 space-y-4">
              {/* Compact Planetary Longitude & Dignity Table */}
              <div className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#1D2533] flex items-center justify-between gap-2">
                  <h4 className="font-serif text-sm font-semibold text-[#F5EFE3]">
                    DAC Planetary Positions & Uchchadi Dignity
                  </h4>
                  <span className="text-[11px] font-mono text-[#7D889B]">
                    9 Grahas · Sripati Bhava
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="py-2 pl-3 pr-2 font-medium">Graha</th>
                        <th className="py-2 px-2 font-medium">Sign & Deg</th>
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
                          {RASHI_NAMES[dacChart.ascendant.signIndex].abbr}{' '}
                          <span className="font-mono tabular-nums text-[#C8CFD9]">
                            {formatDMS(dacChart.ascendant.degreeInSign)}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-center font-mono text-[#F2D184]">
                          H1
                        </td>
                        <td className="py-1.5 px-2 whitespace-nowrap text-[#9DA6B5]">
                          {dacChart.ascendant.nakshatraName} P
                          {dacChart.ascendant.pada}
                        </td>
                        <td className="py-1.5 pl-2 pr-3 text-right font-mono text-[11px] text-[#7D889B]">
                          Ascendant
                        </td>
                      </tr>
                      {dacChart.planets.map((p) => {
                        const bh = bhavaHouseByPlanet[p.id];
                        const uch = uchchadi[p.id];
                        const isHovered = hoveredPlanet === p.id;
                        return (
                          <tr
                            key={p.id}
                            onMouseEnter={() => setHoveredPlanet(p.id)}
                            onMouseLeave={() => setHoveredPlanet(null)}
                            className={`transition-colors ${
                              isHovered
                                ? 'bg-[#D4A853]/12'
                                : 'hover:bg-[#151C28]'
                            }`}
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

              {/* Bhava-Madhya Lords Grid */}
              <div className="bg-[#11161F] border border-[#222B3A] rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-sm font-semibold text-[#F5EFE3]">
                    Bhava-Madhya Lords (Sripati Cusps)
                  </h4>
                  <span className="text-[10.5px] font-mono text-[#7D889B]">
                    House · Midpoint Sign · Lord
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
                  {dacChart.bhavaCusps.map((cusp) => {
                    const lord = bhavesha.houseLord[cusp.house];
                    return (
                      <div
                        key={cusp.house}
                        className="bg-[#0B0E14] border border-[#1E2736] rounded px-2 py-1.5 text-[11px]"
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

          {/* Toggleable 60-Virupa Sphuta Drishti Matrix */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowDrishti((v) => !v)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
                  showDrishti
                    ? 'bg-[#D4A853]/16 border-[#D4A853]/45 text-[#F2D184]'
                    : 'bg-[#11161F] border-[#263042] text-[#CBD3DF] hover:border-[#D4A853]/45 hover:text-[#F5EFE3]'
                }`}
              >
                {showDrishti ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                {showDrishti
                  ? 'Hide DAC 60-Virupa Sphuta Drishti Matrix'
                  : 'Inspect DAC 60-Virupa Sphuta Drishti Matrix'}
              </button>
              <span className="text-[11px] text-[#7D889B]">
                Natal chart remains untouched in the background
              </span>
            </div>

            {showDrishti && (
              <DrishtiMatrixCard
                chart={dacChart}
                bhavesha={bhavesha}
                drishti={drishti}
                hoveredPlanet={hoveredPlanet}
                onHoverPlanet={setHoveredPlanet}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
