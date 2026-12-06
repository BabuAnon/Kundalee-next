import React, { useMemo, useState } from 'react';
import {
  ASHTAKAVARGA_PLANETS,
  AshtakavargaReductionMode,
  AshtakavargaResult,
  computeDivisionalAshtakavarga,
} from '../engine/ashtakavarga';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  RASHI_NAMES,
} from '../engine/suryaSiddhanta';
import {
  A54_GRAHA_GUNAKARAS,
  A54_RASHI_GUNAKARAS,
  computeA54ShodhanaAshtakavarga,
} from '../engine/v07bEngine';
import { SHODASHAVARGA_DIVISIONS, getVargaMeta } from '../engine/vargaEngine';

interface AshtakavargaPanelProps {
  chart: ChartCalculationResult;
  ashtakavarga: AshtakavargaResult;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

type ColumnOrder = 'rashi' | 'house';
type VisualMode = 'bar' | 'grid';
type A54SubView = 'pinda' | 'trikona' | 'ekadhipatya';

const REDUCTION_META: Record<
  AshtakavargaReductionMode,
  { label: string; note: string }
> = {
  raw: {
    label: 'Raw Bindus (337)',
    note: 'Complete Parashari Bhinnashtakavarga & Sarvashtakavarga benefic points from 7 planets + Lagna',
  },
  trikona: {
    label: 'Trikona Shodhana',
    note: 'Elemental triad reduction (Fire, Earth, Air, Water) subtracting the minimum Bindu in each triad',
  },
  ekadhipatya: {
    label: 'Ekadhipatya Shodhana',
    note: 'Dual-sign lordship reduction applied after Trikona Shodhana based on planetary occupancy',
  },
};

// South Indian 4x4 fixed sign layout for the Rashi Strength Grid
const SOUTH_GRID_SLOTS: Array<{ row: number; col: number; signIndex: number }> = [
  { row: 0, col: 0, signIndex: 11 }, // Pisces
  { row: 0, col: 1, signIndex: 0 }, // Aries
  { row: 0, col: 2, signIndex: 1 }, // Taurus
  { row: 0, col: 3, signIndex: 2 }, // Gemini
  { row: 1, col: 3, signIndex: 3 }, // Cancer
  { row: 2, col: 3, signIndex: 4 }, // Leo
  { row: 3, col: 3, signIndex: 5 }, // Virgo
  { row: 3, col: 2, signIndex: 6 }, // Libra
  { row: 3, col: 1, signIndex: 7 }, // Scorpio
  { row: 3, col: 0, signIndex: 8 }, // Sagittarius
  { row: 2, col: 0, signIndex: 9 }, // Capricorn
  { row: 1, col: 0, signIndex: 10 }, // Aquarius
];

function getSavColorClass(value: number, mode: AshtakavargaReductionMode): string {
  if (mode !== 'raw') {
    if (value >= 16) return 'text-emerald-300 font-semibold';
    if (value <= 6) return 'text-rose-300';
    return 'text-[#EAE4D7]';
  }
  if (value >= 28) return 'text-emerald-300 bg-emerald-500/12 font-semibold';
  if (value <= 24) return 'text-rose-300 bg-rose-500/12 font-semibold';
  return 'text-[#E8C574] font-medium';
}

function getBavCellClass(value: number, mode: AshtakavargaReductionMode): string {
  if (mode !== 'raw') {
    if (value === 0) return 'text-[#4D586B]';
    if (value >= 3) return 'text-emerald-300 font-medium';
    return 'text-[#C8D0DC]';
  }
  if (value >= 5) return 'text-emerald-300 font-semibold';
  if (value === 4) return 'text-[#E5DFD3]';
  if (value === 3) return 'text-[#9DA6B5]';
  return 'text-rose-300/90';
}

export const AshtakavargaPanel: React.FC<AshtakavargaPanelProps> = ({
  chart,
  ashtakavarga,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [selectedDivision, setSelectedDivision] = useState<number>(1);
  const [reductionMode, setReductionMode] =
    useState<AshtakavargaReductionMode>('raw');
  const [columnOrder, setColumnOrder] = useState<ColumnOrder>('rashi');
  const [visualMode, setVisualMode] = useState<VisualMode>('bar');
  const [a54View, setA54View] = useState<A54SubView>('pinda');
  const [triggerHouse, setTriggerHouse] = useState<9 | 10 | 11>(9);

  const vargaMeta = useMemo(
    () => getVargaMeta(selectedDivision),
    [selectedDivision]
  );

  const activeAshtakavarga = useMemo(
    () =>
      selectedDivision === 1
        ? ashtakavarga
        : computeDivisionalAshtakavarga(chart, selectedDivision),
    [selectedDivision, ashtakavarga, chart]
  );

  const a54 = useMemo(
    () => computeA54ShodhanaAshtakavarga(chart, activeAshtakavarga),
    [chart, activeAshtakavarga]
  );

  const activeSet = activeAshtakavarga[reductionMode];
  const lagnaSign = activeAshtakavarga.lagnaSignIndex;

  // Ordered 12 columns (either Aries..Pisces or H1..H12 starting from Varga Lagna)
  const columns = Array.from({ length: 12 }, (_, idx) => {
    const signIndex =
      columnOrder === 'rashi' ? idx : (lagnaSign + idx) % 12;
    const houseFromLagna = ((signIndex - lagnaSign + 12) % 12) + 1;
    return {
      signIndex,
      houseFromLagna,
      signName: RASHI_NAMES[signIndex].en,
      signAbbr: RASHI_NAMES[signIndex].abbr,
    };
  });

  const maxSav = Math.max(
    reductionMode === 'raw' ? 44 : 24,
    ...activeSet.sav
  );

  // Compute strongest and weakest houses
  const houseStats = activeAshtakavarga.houses.map((h) => ({
    ...h,
    value:
      reductionMode === 'raw'
        ? h.sav
        : reductionMode === 'trikona'
          ? h.trikonaSav
          : h.ekadhipatyaSav,
  }));

  const strongest = [...houseStats].sort((a, b) => b.value - a.value)[0];
  const weakest = [...houseStats].sort((a, b) => a.value - b.value)[0];

  return (
    <div className="space-y-6">
      {/* Main 7x12 BAV + SAV Table Card */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        {/* Header & Mode Controls */}
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
              Parashari Ashtakavarga ({vargaMeta.code} · {vargaMeta.name})
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              {REDUCTION_META[reductionMode].note}
              {selectedDivision > 1 ? ` · Locked Ancient ${vargaMeta.code} signs` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Reduction Toggle */}
            <div
              className="inline-flex flex-wrap items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Ashtakavarga reduction mode"
            >
              {(['raw', 'trikona', 'ekadhipatya'] as AshtakavargaReductionMode[]).map(
                (mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setReductionMode(mode)}
                    className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                      reductionMode === mode
                        ? 'bg-[#D4A853] text-[#0B0E14]'
                        : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                    }`}
                  >
                    {REDUCTION_META[mode].label}
                  </button>
                )
              )}
            </div>

            {/* Rashi vs House Column Ordering */}
            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Column order"
            >
              <button
                type="button"
                onClick={() => setColumnOrder('rashi')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  columnOrder === 'rashi'
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#8994A7] hover:text-[#EAE4D7]'
                }`}
              >
                Ar–Pi
              </button>
              <button
                type="button"
                onClick={() => setColumnOrder('house')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  columnOrder === 'house'
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#8994A7] hover:text-[#EAE4D7]'
                }`}
              >
                H1–H12
              </button>
            </div>
          </div>
        </div>

        {/* Divisional Ashtakavarga Selector (16 Shodashavargas + All D1–D60) */}
        <div className="px-5 py-2.5 border-b border-[#1A212E] bg-[#0B0E14]/75 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10.5px] uppercase tracking-wider text-[#7D889B] mr-1.5">
              Varga:
            </span>
            {SHODASHAVARGA_DIVISIONS.map((d) => {
              const active = selectedDivision === d;
              return (
                <button
                  key={`av-d-${d}`}
                  type="button"
                  onClick={() => setSelectedDivision(d)}
                  className={`px-2 py-1 rounded text-[11px] font-mono whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#D4A853]/22 border border-[#D4A853]/55 text-[#F2D184] font-semibold'
                      : 'bg-[#11161F] border border-[#222B3A] text-[#9DA6B5] hover:text-[#EAE4D7] hover:border-[#344259]'
                  }`}
                >
                  D{d}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Select Divisional Chart D1 to D60 for Ashtakavarga"
            value={selectedDivision}
            onChange={(e) => setSelectedDivision(Number(e.target.value))}
            className="bg-[#11161F] border border-[#283244] rounded-md px-2.5 py-1 text-xs font-mono text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
          >
            {Array.from({ length: 60 }, (_, idx) => idx + 1).map((d) => {
              const m = getVargaMeta(d);
              return (
                <option key={`av-opt-${d}`} value={d}>
                  {m.code} · {m.name}
                </option>
              );
            })}
          </select>
        </div>

        {/* Summary Strip */}
        <div className="px-5 py-2.5 border-b border-[#1A212E] bg-[#0D1118]/70 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9DA6B5]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Total Bindus:{' '}
              <strong className="font-mono tabular-nums text-[#F2D184]">
                {activeSet.savTotal}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Peak:{' '}
              <strong className="text-emerald-300 font-medium">
                H{strongest.houseNumber} {strongest.signName} ({strongest.value})
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Lowest:{' '}
              <strong className="text-rose-300 font-medium">
                H{weakest.houseNumber} {weakest.signName} ({weakest.value})
              </strong>
            </span>
          </div>
          {reductionMode === 'raw' && (
            <span className="text-[11px] text-[#7D889B]">
              SAV Highlight:{' '}
              <span className="text-emerald-300 font-medium">≥ 28 Strong</span> ·{' '}
              <span className="text-[#E8C574]">25–27 Moderate</span> ·{' '}
              <span className="text-rose-300 font-medium">≤ 24 Weak</span>
            </span>
          )}
        </div>

        {/* 7x12 BAV + SAV Table */}
        <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] font-medium text-[#7F8B9E]">
                <th className="py-2.5 pl-4 sm:pl-5 pr-3 text-left whitespace-nowrap sticky left-0 z-10 bg-[#0D1118] border-r border-[#1C2432]">
                  Graha (BAV)
                </th>
                {columns.map((col) => {
                  const isLagna = col.signIndex === lagnaSign;
                  return (
                    <th
                      key={col.signIndex}
                      className={`py-2 px-2 whitespace-nowrap font-mono ${
                        isLagna ? 'text-[#D4A853]' : ''
                      }`}
                      title={`${col.signName} — House ${col.houseFromLagna} from Lagna`}
                    >
                      <div>{col.signAbbr}</div>
                      <div className="text-[9.5px] font-normal text-[#657286]">
                        H{col.houseFromLagna}
                      </div>
                    </th>
                  );
                })}
                <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap font-mono">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A212E] font-mono tabular-nums text-xs">
              {ASHTAKAVARGA_PLANETS.map((planetId) => {
                const row = activeSet.bav[planetId];
                const isHovered = hoveredPlanet === planetId;
                const vargaPlanetSign = activeAshtakavarga.planetSigns[planetId];
                return (
                  <tr
                    key={planetId}
                    onMouseEnter={() => onHoverPlanet(planetId)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className={`transition-colors group ${
                      isHovered ? 'bg-[#D4A853]/[0.10]' : 'hover:bg-[#171E2B]/80'
                    }`}
                  >
                    <td
                      className={`py-2.5 pl-4 sm:pl-5 pr-3 text-left font-sans whitespace-nowrap sticky left-0 z-10 border-r border-[#1C2432] transition-colors ${
                        isHovered
                          ? 'bg-[#21201C]'
                          : 'bg-[#11161F] group-hover:bg-[#171E2B]'
                      }`}
                    >
                      <span className="font-mono font-semibold text-[#D4A853] mr-2 inline-block w-5">
                        {PLANET_META[planetId].abbr}
                      </span>
                      <span className="text-[#EAE4D7] font-medium">{planetId}</span>
                    </td>
                    {columns.map((col) => {
                      const val = row[col.signIndex];
                      const isOccupied = vargaPlanetSign === col.signIndex;
                      return (
                        <td
                          key={col.signIndex}
                          title={`${planetId} BAV in ${col.signName} (H${col.houseFromLagna}): ${val} Bindus${
                            isOccupied ? ` · ${planetId} ${vargaMeta.code} sign` : ''
                          }`}
                          className={`py-2 px-2 ${getBavCellClass(val, reductionMode)} ${
                            isOccupied
                              ? 'underline decoration-[#D4A853]/70 underline-offset-4'
                              : ''
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="py-2.5 pl-3 pr-5 text-right text-[#D5CFC2] font-semibold">
                      {activeSet.bavTotals[planetId]}
                    </td>
                  </tr>
                );
              })}

              {/* Sarvashtakavarga (SAV) Summary Row */}
              <tr className="bg-[#0D1118] border-t-2 border-[#2A3548] text-[13px]">
                <td className="py-3 pl-4 sm:pl-5 pr-3 text-left font-sans whitespace-nowrap sticky left-0 z-10 bg-[#0D1118] border-r border-[#1C2432]">
                  <span className="font-semibold text-[#F5EFE3]">
                    Sarvashtakavarga (SAV)
                  </span>
                </td>
                {columns.map((col) => {
                  const savVal = activeSet.sav[col.signIndex];
                  return (
                    <td
                      key={col.signIndex}
                      title={`${col.signName} (H${col.houseFromLagna}): ${savVal} SAV Bindus`}
                      className={`py-3 px-2 ${getSavColorClass(savVal, reductionMode)}`}
                    >
                      {savVal}
                    </td>
                  );
                })}
                <td className="py-3 pl-3 pr-5 text-right text-[#F2D184] font-semibold">
                  {activeSet.savTotal}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 12-House Bar Chart & Rashi Grid Visualizer */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
              Sarvashtakavarga House &amp; Rashi Distribution
            </h3>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Comparing 12 Bhavas from Natal Lagna ({RASHI_NAMES[lagnaSign].en}) · Underlined BAV cells above mark natal occupancy
            </p>
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
            role="group"
            aria-label="Ashtakavarga visual view"
          >
            <button
              type="button"
              onClick={() => setVisualMode('bar')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                visualMode === 'bar'
                  ? 'bg-[#D4A853] text-[#0B0E14]'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
              }`}
            >
              12-House Bar Chart
            </button>
            <button
              type="button"
              onClick={() => setVisualMode('grid')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                visualMode === 'grid'
                  ? 'bg-[#D4A853] text-[#0B0E14]'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
              }`}
            >
              Rashi Grid View
            </button>
          </div>
        </div>

        <div className="p-5">
          {visualMode === 'bar' ? (
            <div className="space-y-3">
              <div className="relative pt-2 pb-1">
                {/* 28-Bindu Reference Line in Raw Mode */}
                {reductionMode === 'raw' && (
                  <div
                    className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#D4A853]/45 flex justify-end"
                    style={{
                      bottom: `${(28 / maxSav) * 180 + 44}px`,
                    }}
                  >
                    <span className="text-[10px] font-mono text-[#D4A853] bg-[#11161F] px-1.5 -mt-2">
                      28 Bindu Baseline
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-12 gap-1.5 sm:gap-2.5 items-end h-[224px]">
                  {houseStats.map((h) => {
                    const barHeight = Math.max(
                      6,
                      Math.round((h.value / maxSav) * 180)
                    );
                    const barFill =
                      reductionMode === 'raw'
                        ? h.value >= 28
                          ? 'bg-emerald-500/75 border-emerald-400/60'
                          : h.value <= 24
                            ? 'bg-rose-500/70 border-rose-400/60'
                            : 'bg-[#D4A853]/70 border-[#E5BE6F]/60'
                        : 'bg-[#D4A853]/65 border-[#E5BE6F]/55';

                    return (
                      <div
                        key={h.houseNumber}
                        className="flex flex-col items-center justify-end h-full"
                        title={`House ${h.houseNumber} (${h.signName}): ${h.value} SAV Bindus`}
                      >
                        <span
                          className={`font-mono tabular-nums text-[11px] mb-1 ${
                            reductionMode === 'raw' && h.value >= 28
                              ? 'text-emerald-300 font-semibold'
                              : reductionMode === 'raw' && h.value <= 24
                                ? 'text-rose-300 font-semibold'
                                : 'text-[#EAE4D7]'
                          }`}
                        >
                          {h.value}
                        </span>
                        <div
                          className={`w-full max-w-[38px] rounded-t border ${barFill} transition-all`}
                          style={{ height: `${barHeight}px` }}
                        />
                        <div className="mt-1.5 text-center leading-tight">
                          <div className="font-mono text-[10.5px] font-semibold text-[#D4A853]">
                            H{h.houseNumber}
                          </div>
                          <div className="font-mono text-[9.5px] text-[#7D889B]">
                            {h.signAbbr}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* South Indian 4x4 Rashi Strength Grid */
            <div className="max-w-[480px] mx-auto grid grid-cols-4 gap-1.5 bg-[#0B0E14] p-2 rounded-md border border-[#1E2634]">
              {Array.from({ length: 16 }, (_, idx) => {
                const row = Math.floor(idx / 4);
                const col = idx % 4;

                // Central 2x2 summary block
                if (row === 1 && col === 1) {
                  return (
                    <div
                      key="center-plaque"
                      className="col-span-2 row-span-2 bg-[#11161F] border border-[#D4A853]/35 rounded flex flex-col items-center justify-center p-3 text-center"
                    >
                      <span className="font-mono text-[11px] font-semibold text-[#D4A853]">
                        SARVASHTAKAVARGA
                      </span>
                      <span className="font-serif text-2xl font-semibold text-[#F5EFE3] mt-1">
                        {activeSet.savTotal}
                      </span>
                      <span className="text-[11px] text-[#8994A7] mt-0.5">
                        {REDUCTION_META[reductionMode].label}
                      </span>
                      <span className="font-mono text-[10px] text-[#707C91] mt-1.5">
                        Lagna: {RASHI_NAMES[lagnaSign].en}
                      </span>
                    </div>
                  );
                }
                if (
                  (row === 1 && col === 2) ||
                  (row === 2 && col === 1) ||
                  (row === 2 && col === 2)
                ) {
                  return null;
                }

                const slot = SOUTH_GRID_SLOTS.find(
                  (s) => s.row === row && s.col === col
                );
                if (!slot) return null;

                const sIdx = slot.signIndex;
                const val = activeSet.sav[sIdx];
                const houseNum = ((sIdx - lagnaSign + 12) % 12) + 1;
                const isLagna = sIdx === lagnaSign;

                return (
                  <div
                    key={sIdx}
                    className={`min-h-[82px] rounded border p-2 flex flex-col justify-between ${
                      isLagna
                        ? 'border-[#D4A853]/60 bg-[#D4A853]/[0.07]'
                        : 'border-[#1E2634] bg-[#11161F]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-[#8994A7]">{RASHI_NAMES[sIdx].abbr}</span>
                      <span className={isLagna ? 'text-[#D4A853] font-semibold' : 'text-[#626E82]'}>
                        {isLagna ? 'Asc' : `H${houseNum}`}
                      </span>
                    </div>
                    <div
                      className={`text-center font-mono tabular-nums text-xl py-1 rounded ${getSavColorClass(
                        val,
                        reductionMode
                      )}`}
                    >
                      {val}
                    </div>
                    <div className="text-[9.5px] text-center text-[#707C91] truncate">
                      {RASHI_NAMES[sIdx].en}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Shodhana & Pinda Sadhana (A54_ShodhanAshtakvarg + Proc_94_1) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
              Shodhana &amp; Pinda Sadhana — {vargaMeta.code} (A54_ShodhanAshtakvarg)
            </h3>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Exact A54 Trikona &amp; Ekadhipatya reductions, Rashi/Graha/Shodhya Pinda &amp; Proc_94_1 triggers computed on {vargaMeta.code} ({vargaMeta.name}) signs
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex flex-wrap items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="A54 Shodhana view"
            >
              {(
                [
                  { id: 'pinda', label: 'Pinda & Triggers' },
                  { id: 'trikona', label: 'A54 Trikona BAV' },
                  { id: 'ekadhipatya', label: 'A54 Ekadhipatya BAV' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setA54View(v.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                    a54View === v.id
                      ? 'bg-[#D4A853] text-[#0B0E14]'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            {a54View === 'pinda' && (
              <div
                className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
                role="group"
                aria-label="Proc_94_1 house multiplier"
              >
                {([9, 10, 11] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setTriggerHouse(h)}
                    className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                      triggerHouse === h
                        ? 'bg-[#202939] text-[#F2D184]'
                        : 'text-[#8994A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    {h}th
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {a54View === 'pinda' ? (
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                  <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[125px]">
                    Graha
                  </th>
                  <th className="py-2.5 px-2.5 text-right">Eka. Sum</th>
                  <th className="py-2.5 px-2.5 text-right">Rashi Pinda</th>
                  <th className="py-2.5 px-2.5 text-right">Graha Pinda</th>
                  <th className="py-2.5 px-3 text-right text-[#F2D184]">
                    Shodhya Pinda
                  </th>
                  <th className="py-2.5 px-3">
                    Proc_94_1 ({triggerHouse}th House) Trinal Nakshatras
                  </th>
                  <th className="py-2.5 pl-3 pr-4">
                    Trinal Rashis ({triggerHouse}th)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171E2B]">
                {a54.planets.map((row) => {
                  const isHovered = hoveredPlanet === row.planetId;
                  const trig =
                    row.houseTriggers.find(
                      (t) => t.houseFromPlanet === triggerHouse
                    ) ?? row.houseTriggers[0];

                  return (
                    <tr
                      key={row.planetId}
                      onMouseEnter={() => onHoverPlanet(row.planetId)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className={`transition-colors ${
                        isHovered ? 'bg-[#18202E]' : 'hover:bg-[#151C28]'
                      }`}
                    >
                      <td
                        className={`py-2.5 pl-4 pr-3 sticky left-0 z-10 border-r border-[#1A2230] transition-colors ${
                          isHovered ? 'bg-[#18202E]' : 'bg-[#11161F]'
                        }`}
                      >
                        <span className="font-mono font-semibold text-[#D4A853] mr-1.5">
                          {row.abbr}
                        </span>
                        <span className="font-medium text-[#F5EFE3]">
                          {row.planetId}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#9DA6B5]">
                        {row.ekadhipatyaTotal}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#D8D2C5]">
                        {row.rashiPinda}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#D8D2C5]">
                        {row.grahaPinda}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#F2D184]">
                        {row.shodhyaPinda}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="text-[#EAE4D7]">
                          {trig.nakshatraNames.join(' · ')}
                        </div>
                        <div className="text-[10px] font-mono text-[#7D889B]">
                          {trig.isDirectFallback
                            ? `${trig.targetSignName} bindu = 0 (direct Shodhya Pinda % 27)`
                            : `${trig.targetSignName} (${trig.reducedBindu}) × ${row.shodhyaPinda} = ${trig.product}`}
                        </div>
                      </td>
                      <td className="py-2.5 pl-3 pr-4 whitespace-nowrap text-teal-300">
                        {trig.rashiNames.join(' · ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] font-medium text-[#7F8B9E]">
                  <th className="py-2.5 pl-4 pr-3 text-left whitespace-nowrap sticky left-0 z-10 bg-[#0D1118] border-r border-[#1C2432]">
                    Graha ({a54View === 'trikona' ? 'A54 Trikona' : 'A54 Ekadhipatya'})
                  </th>
                  {columns.map((col) => (
                    <th
                      key={col.signIndex}
                      className="py-2 px-2 whitespace-nowrap font-mono"
                    >
                      <div>{col.signAbbr}</div>
                      <div className="text-[9.5px] font-normal text-[#657286]">
                        ×{A54_RASHI_GUNAKARAS[col.signIndex]}
                      </div>
                    </th>
                  ))}
                  <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap font-mono">
                    Sum
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A212E] font-mono tabular-nums text-xs">
                {a54.planets.map((row) => {
                  const vals =
                    a54View === 'trikona'
                      ? row.trikonaBav
                      : row.ekadhipatyaBav;
                  const sum =
                    a54View === 'trikona'
                      ? row.trikonaTotal
                      : row.ekadhipatyaTotal;
                  return (
                    <tr
                      key={row.planetId}
                      onMouseEnter={() => onHoverPlanet(row.planetId)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className="hover:bg-[#171E2B]/80"
                    >
                      <td className="py-2.5 pl-4 pr-3 text-left font-sans whitespace-nowrap sticky left-0 z-10 bg-[#11161F] border-r border-[#1C2432]">
                        <span className="font-mono font-semibold text-[#D4A853] mr-2 inline-block w-5">
                          {row.abbr}
                        </span>
                        <span className="text-[#EAE4D7] font-medium">
                          {row.planetId}
                        </span>
                      </td>
                      {columns.map((col) => {
                        const v = vals[col.signIndex];
                        return (
                          <td
                            key={col.signIndex}
                            className={`py-2 px-2 ${
                              v === 0
                                ? 'text-[#4D586B]'
                                : v >= 3
                                  ? 'text-emerald-300 font-semibold'
                                  : 'text-[#D8D2C5]'
                            }`}
                          >
                            {v}
                          </td>
                        );
                      })}
                      <td className="py-2.5 pl-3 pr-5 text-right text-[#F2D184] font-semibold">
                        {sum}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#0D1118] border-t-2 border-[#2A3548] font-semibold">
                  <td className="py-2.5 pl-4 pr-3 text-left font-sans sticky left-0 z-10 bg-[#0D1118] border-r border-[#1C2432] text-[#F5EFE3]">
                    Reduced SAV
                  </td>
                  {columns.map((col) => {
                    const savV =
                      a54View === 'trikona'
                        ? a54.trikonaSav[col.signIndex]
                        : a54.ekadhipatyaSav[col.signIndex];
                    return (
                      <td key={col.signIndex} className="py-2.5 px-2 text-[#EAE4D7]">
                        {savV}
                      </td>
                    );
                  })}
                  <td className="py-2.5 pl-3 pr-5 text-right text-[#F2D184]">
                    {a54View === 'trikona'
                      ? a54.trikonaSavTotal
                      : a54.ekadhipatyaSavTotal}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="px-5 py-2.5 bg-[#0D1118] border-t border-[#1C2432] flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono text-[#7D889B]">
          <span>
            Graha Gunakaras: Su {A54_GRAHA_GUNAKARAS.Sun} · Mo {A54_GRAHA_GUNAKARAS.Moon} · Ma {A54_GRAHA_GUNAKARAS.Mars} · Me {A54_GRAHA_GUNAKARAS.Mercury} · Ju {A54_GRAHA_GUNAKARAS.Jupiter} · Ve {A54_GRAHA_GUNAKARAS.Venus} · Sa {A54_GRAHA_GUNAKARAS.Saturn}
          </span>
          <span>Total Shodhya Pinda: {a54.totalShodhyaPinda}</span>
        </div>
      </section>
    </div>
  );
};
