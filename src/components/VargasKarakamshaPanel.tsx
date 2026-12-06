import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Layers, Sparkles } from 'lucide-react';
import {
  ClassicalPlanetId,
  FriendshipLevel,
} from '../engine/kundaleeAnalysis';
import {
  DEITY_VARGA_BY_DIVISION,
  DEITY_VARGA_IDS,
  DeityVargaId,
  computeIntraVargaLongitudes,
  computeVargaDeitiesTable,
  computeVargottamaReport,
} from '../engine/natalReferenceEngine';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  CLASSICAL_SEVEN_IDS,
  SHODASHAVARGA_DIVISIONS,
  computeKarakamshaAnalysis,
  computeVargaAnalysis,
  getVargaMeta,
} from '../engine/vargaEngine';
import { VedicChartSvg } from './VedicChartSvg';

interface VargasKarakamshaPanelProps {
  chart: ChartCalculationResult;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (planet: PlanetId | null) => void;
}

type SelectionMode = 'varga' | 'karakamsha_d9' | 'karakamsha_d1';
type AnalyticsSubTab =
  | 'positions'
  | 'intra'
  | 'deities'
  | 'vargottama'
  | 'drishti'
  | 'maitri';

const ALL_SIXTY_OPTIONS = Array.from({ length: 60 }, (_, idx) => {
  const d = idx + 1;
  return getVargaMeta(d);
});

const PLANET_DOT_COLOR: Record<PlanetId, string> = {
  Sun: '#F59E0B',
  Moon: '#E2E8F0',
  Mars: '#EF4444',
  Mercury: '#10B981',
  Jupiter: '#FBBF24',
  Venus: '#F472B6',
  Saturn: '#60A5FA',
  Rahu: '#A78BFA',
  Ketu: '#FB923C',
};

function getUchchadiStyle(code: number): string {
  if (code === 9) return 'text-[#6EE7B7] bg-[#10B981]/14 border-[#10B981]/35';
  if (code === 8 || code === 7) return 'text-[#F2D184] bg-[#D4A853]/15 border-[#D4A853]/40';
  if (code === 6 || code === 5) return 'text-[#93C5FD] bg-[#3B82F6]/12 border-[#3B82F6]/30';
  if (code === 4) return 'text-[#C8CFD9] bg-[#1D2533] border-[#2C374A]';
  if (code === 3 || code === 2) return 'text-[#FCA5A5] bg-[#EF4444]/12 border-[#EF4444]/30';
  return 'text-[#F87171] bg-[#DC2626]/18 border-[#EF4444]/45';
}

function getMaitriCellStyle(level: FriendshipLevel): string {
  switch (level) {
    case 'Adhimitra':
      return 'text-[#6EE7B7] bg-[#10B981]/14';
    case 'Mitra':
      return 'text-[#A7F3D0] bg-[#10B981]/8';
    case 'Sama':
      return 'text-[#C8CFD9] bg-[#141A24]';
    case 'Shatru':
      return 'text-[#FDBA74] bg-[#F97316]/10';
    case 'Adhishatru':
      return 'text-[#FCA5A5] bg-[#EF4444]/14';
    default:
      return 'text-[#556074] bg-[#0F141D]';
  }
}

function getDrishtiTextStyle(virupas: number, friendship: FriendshipLevel): string {
  if (virupas < 0.5) return 'text-[#4A5568]';
  const strong = virupas >= 45;
  if (friendship === 'Adhimitra' || friendship === 'Mitra') {
    return strong ? 'text-[#6EE7B7] font-semibold' : 'text-[#86EFAC]';
  }
  if (friendship === 'Shatru' || friendship === 'Adhishatru') {
    return strong ? 'text-[#FCA5A5] font-semibold' : 'text-[#FDBA74]';
  }
  return strong ? 'text-[#F2D184] font-semibold' : 'text-[#D6DCE6]';
}

export const VargasKarakamshaPanel: React.FC<VargasKarakamshaPanelProps> = ({
  chart,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('varga');
  const [division, setDivision] = useState<number>(9);
  const [subTab, setSubTab] = useState<AnalyticsSubTab>('positions');

  const analysis = useMemo(() => {
    if (selectionMode === 'karakamsha_d9') {
      return computeKarakamshaAnalysis(chart, 'D9');
    }
    if (selectionMode === 'karakamsha_d1') {
      return computeKarakamshaAnalysis(chart, 'D1');
    }
    return computeVargaAnalysis(chart, division);
  }, [chart, selectionMode, division]);

  const intraLongitudes = useMemo(
    () => computeIntraVargaLongitudes(chart, analysis.division),
    [chart, analysis.division]
  );

  const deityRows = useMemo(() => computeVargaDeitiesTable(chart), [chart]);

  const vargottamaReport = useMemo(
    () => computeVargottamaReport(chart),
    [chart]
  );

  const activeDeityVargaId: DeityVargaId | null =
    DEITY_VARGA_BY_DIVISION[analysis.division] ?? null;

  const handleSelectDivision = (d: number) => {
    const clamped = Math.max(1, Math.min(60, Math.round(d)));
    setDivision(clamped);
    setSelectionMode('varga');
  };

  return (
    <div className="space-y-5">
      {/* Top Selector Bar */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#D4A853]" aria-hidden="true" />
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#F5EFE3]">
                All-60 Vargas (D1–D60) &amp; Karakamsha
              </h2>
            </div>
            <p className="text-xs text-[#9DA6B5] mt-0.5">
              Locked Vinay Jha <span className="font-mono text-[#D6DCE6]">Ancient</span> Varga engine (Phalit.exe v9.6.3) with D60 Arsha, Odd/Even reversed non-Shodashavargas, A45 Drishti/Maitri/Uchchadi, and Atmakaraka Swamsha.
            </p>
          </div>

          {/* Right Controls: Karakamsha Quick Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5">
              <button
                type="button"
                onClick={() => setSelectionMode('karakamsha_d9')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  selectionMode === 'karakamsha_d9'
                    ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7] border border-transparent'
                }`}
                title={`D9 Navamsha rotated to Atmakaraka (${analysis.atmakaraka.planetId}) D9 sign: ${analysis.atmakaraka.d9SignName}`}
              >
                D9 Karakamsha
              </button>
              <button
                type="button"
                onClick={() => setSelectionMode('karakamsha_d1')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  selectionMode === 'karakamsha_d1'
                    ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7] border border-transparent'
                }`}
                title={`D1 Rashi rotated to Atmakaraka (${analysis.atmakaraka.planetId}) D9 sign: ${analysis.atmakaraka.d9SignName}`}
              >
                D1 Karakamsha
              </button>
            </div>
          </div>
        </div>

        {/* Row 1: 16 Shodashavarga Quick-Pick Buttons */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wider font-medium text-[#7D889B]">
              16 BPHS Shodashavargas
            </span>
            <span className="text-[11px] font-mono text-[#9DA6B5]">
              AK: <strong className="text-[#F2D184]">{analysis.atmakaraka.planetId}</strong>{' '}
              ({analysis.atmakaraka.degreeInSign.toFixed(2)}° {analysis.atmakaraka.d1SignName}) → D9{' '}
              <strong className="text-[#EAE4D7]">{analysis.atmakaraka.d9SignName}</strong>
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SHODASHAVARGA_DIVISIONS.map((d) => {
              const active = selectionMode === 'varga' && division === d;
              const meta = getVargaMeta(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleSelectDivision(d)}
                  title={`${meta.code} ${meta.name} — ${meta.domain}`}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                    active
                      ? 'bg-[#D4A853] text-[#0B0E14] border-[#D4A853] font-semibold'
                      : 'bg-[#0D1119] text-[#C8CFD9] border-[#242E3F] hover:border-[#D4A853]/50 hover:text-[#F5EFE3]'
                  }`}
                >
                  D{d}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Arbitrary D1–D60 Picker + Stepper + Conditional chkVarg Toggle */}
        <div className="pt-3 border-t border-[#1D2533] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="varga-all-60-select"
              className="text-xs font-medium text-[#9DA6B5] whitespace-nowrap"
            >
              Any Varga (D1–D60):
            </label>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous Varga"
                onClick={() => handleSelectDivision(division > 1 ? division - 1 : 60)}
                className="p-1.5 rounded-md bg-[#0D1119] border border-[#283244] text-[#9DA6B5] hover:text-[#F5EFE3] hover:border-[#D4A853]/50 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <select
                id="varga-all-60-select"
                value={division}
                onChange={(e) => handleSelectDivision(Number(e.target.value))}
                className="bg-[#0D1119] border border-[#283244] rounded-md px-2.5 py-1.5 text-xs font-mono text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
              >
                {ALL_SIXTY_OPTIONS.map((opt) => (
                  <option key={opt.division} value={opt.division}>
                    {opt.code} — {opt.name}
                    {opt.isShodashavarga ? ' (Ancient)' : ' (Odd/Even Rev)'}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Next Varga"
                onClick={() => handleSelectDivision(division < 60 ? division + 1 : 1)}
                className="p-1.5 rounded-md bg-[#0D1119] border border-[#283244] text-[#9DA6B5] hover:text-[#F5EFE3] hover:border-[#D4A853]/50 transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <span className="text-[11px] text-[#7D889B]">Jump:</span>
              <input
                type="number"
                min={1}
                max={60}
                value={division}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) handleSelectDivision(val);
                }}
                aria-label="Varga division number 1 to 60"
                className="w-16 bg-[#0D1119] border border-[#283244] rounded-md px-2 py-1 text-xs font-mono tabular-nums text-[#F5EFE3] focus:outline-none focus:border-[#D4A853]"
              />
            </div>
          </div>

          {/* Locked Vinay Jha Ancient Method Badge */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#D4A853] bg-[#0D1119] border border-[#283244] rounded-md px-3 py-1.5">
            <span>Ancient (Phalit.exe v9.6.3)</span>
            <span className="text-[#4F5A6E]" aria-hidden="true">·</span>
            <span className="text-[#9DA6B5]">D60 Arsha · Kashi Layout</span>
          </div>
        </div>

        {/* Row 3: Compact Vargottama Detector (D1 = Ancient D9) Strip */}
        <div className="pt-3 border-t border-[#1D2533] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-medium text-[#7D889B]">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              Vargottama (D1 = Ancient D9):
            </span>
            {vargottamaReport.vargottamaBodies.length === 0 ? (
              <span className="text-[#7D889B]">None in this horoscope</span>
            ) : (
              vargottamaReport.vargottamaBodies.map((vb) => (
                <span
                  key={vb.bodyId}
                  onMouseEnter={() =>
                    onHoverPlanet(vb.bodyId === 'Lagna' ? null : vb.bodyId)
                  }
                  onMouseLeave={() => onHoverPlanet(null)}
                  title={`${vb.label} occupies ${vb.d1SignName} in D1 & Ancient D9 (${vb.shodashaD1Repeats}/16 Shodashavargas, ${vb.all60D1Repeats}/60 All-Vargas)`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/14 border border-emerald-500/35 text-emerald-300 font-mono text-[11px]"
                >
                  <strong>{vb.abbr}</strong>
                  <span className="font-sans text-[#D7F7E8]">{vb.d1SignAbbr}</span>
                  <span className="text-emerald-300/75 text-[10px]">
                    ({vb.shodashaD1Repeats}/16)
                  </span>
                </span>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={() => setSubTab('vargottama')}
            className="text-[11px] font-medium text-[#D4A853] hover:text-[#F2D184] transition-colors whitespace-nowrap"
          >
            Multi-Varga Dignity ({vargottamaReport.vargottamaBodies.length} VG) →
          </button>
        </div>
      </section>

      {/* Main Split Workspace: Chart + 3 Analytical Sub-Tabs */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Divisional / Karakamsha Chart SVG */}
        <section className="xl:col-span-5 bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif text-base sm:text-lg font-semibold text-[#F5EFE3]">
                {analysis.title}
              </h3>
              <p className="text-xs text-[#9DA6B5] mt-0.5">{analysis.subtitle}</p>
            </div>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-[#171E2B] border border-[#2B3649] text-[#F2D184] whitespace-nowrap">
              {analysis.vargaData.code}
            </span>
          </div>

          <div className="max-w-[440px] mx-auto">
            <VedicChartSvg
              chart={chart}
              vargaData={analysis.vargaData}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={onHoverPlanet}
            />
          </div>

          {/* Chart Metadata Summary */}
          <div className="pt-3 border-t border-[#1D2533] grid grid-cols-2 gap-3 text-xs">
            <div className="bg-[#0D1119] border border-[#1E2736] rounded-md px-3 py-2">
              <div className="text-[11px] text-[#7D889B]">
                {selectionMode === 'varga' ? 'Varga Lagna' : 'Karakamsha Lagna (H1)'}
              </div>
              <div className="font-mono tabular-nums text-[#F5EFE3] mt-0.5">
                {analysis.ascendantSignName} · {formatDMS(analysis.ascendantVargaDeg)}
              </div>
            </div>
            <div className="bg-[#0D1119] border border-[#1E2736] rounded-md px-3 py-2">
              <div className="text-[11px] text-[#7D889B]">Mapping Rule</div>
              <div className="font-mono text-[#D4A853] mt-0.5 truncate" title={analysis.ruleBadge}>
                {analysis.ruleBadge}
              </div>
            </div>
          </div>

          {/* Inline Compact Intra-Varga Longitudes alongside selected D2–D60 Chart */}
          {analysis.division >= 2 && (
            <div className="pt-3 border-t border-[#1D2533] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider font-medium text-[#D4A853]">
                  Intra-Varga Longitudes ({analysis.vargaData.code})
                </span>
                <button
                  type="button"
                  onClick={() => setSubTab('intra')}
                  className="text-[11px] text-[#9DA6B5] hover:text-[#F2D184] transition-colors"
                >
                  Full Table →
                </button>
              </div>
              <div className="overflow-x-auto rounded-md border border-[#1E2736]">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase text-[#7D889B]">
                      <th className="py-1.5 pl-2.5 pr-1.5 font-medium">Body</th>
                      <th className="py-1.5 px-1.5 font-medium">Sign &amp; Intra-Deg</th>
                      <th className="py-1.5 pl-1.5 pr-2.5 font-medium text-right">
                        Varga Nakshatra
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#18202D]">
                    {intraLongitudes.map((row) => {
                      const isHovered =
                        row.bodyId !== 'Lagna' && hoveredPlanet === row.bodyId;
                      return (
                        <tr
                          key={row.bodyId}
                          onMouseEnter={() =>
                            onHoverPlanet(row.bodyId === 'Lagna' ? null : row.bodyId)
                          }
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={
                            isHovered
                              ? 'bg-[#D4A853]/12'
                              : row.bodyId === 'Lagna'
                                ? 'bg-[#141A25]/60'
                                : 'hover:bg-[#151C28]'
                          }
                        >
                          <td className="py-1 pl-2.5 pr-1.5 font-mono font-semibold text-[#F2D184] whitespace-nowrap">
                            {row.abbr}
                            {row.isEvenSignReversed && (
                              <span
                                className="ml-1 text-[9px] text-[#7D889B] font-normal"
                                title="Even-sign reversal applied per locked Ancient Varga rule"
                              >
                                rev
                              </span>
                            )}
                          </td>
                          <td className="py-1 px-1.5 font-mono tabular-nums text-[#EAE4D7] whitespace-nowrap">
                            {row.vargaSignAbbr}{' '}
                            <span className="text-[#C8CFD9]">
                              {formatDMS(row.intraVargaDegInSign)}
                            </span>
                          </td>
                          <td className="py-1 pl-1.5 pr-2.5 text-right text-[#9DA6B5] whitespace-nowrap">
                            {row.nakshatraName}{' '}
                            <span className="font-mono text-[#7D889B]">
                              P{row.pada}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Right: 6 Analytical Sub-Tabs */}
        <section className="xl:col-span-7 bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4 min-w-0">
          {/* Sub-Tab Bar */}
          <div
            role="tablist"
            aria-label="Varga analytics tabs"
            className="flex flex-wrap gap-1.5 border-b border-[#1D2533] pb-3"
          >
            {[
              { id: 'positions' as const, label: 'Positions & Uchchadi' },
              { id: 'intra' as const, label: 'Intra-Varga Longitudes' },
              { id: 'deities' as const, label: 'Varga Deities (D2–D60)' },
              { id: 'vargottama' as const, label: 'Vargottama & Multi-Varga' },
              { id: 'drishti' as const, label: 'Sphuta Drishti' },
              { id: 'maitri' as const, label: 'Panchadha Maitri' },
            ].map((tab) => {
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/45'
                      : 'bg-[#0D1119] text-[#9DA6B5] border border-[#222B3A] hover:text-[#EAE4D7]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: Positions & Varga Uchchadi (1–9) */}
          {subTab === 'positions' && (
            <div className="space-y-3">
              <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[11px] uppercase tracking-wider text-[#7D889B]">
                      <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 font-medium">
                        Graha
                      </th>
                      <th className="py-2.5 px-2 font-medium">Varga Sign</th>
                      <th className="py-2.5 px-2 font-medium text-right">Varga Deg</th>
                      <th className="py-2.5 px-2 font-medium text-right">Varga Lon</th>
                      <th className="py-2.5 px-2 font-medium text-center">House</th>
                      <th className="py-2.5 px-2 font-medium">Uchchadi (1–9)</th>
                      <th className="py-2.5 pl-2 pr-3 font-medium">Lord · Maitri</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2230]">
                    {analysis.bodies.map((b) => {
                      const isHovered = hoveredPlanet === b.id;
                      return (
                        <tr
                          key={b.id}
                          onMouseEnter={() => onHoverPlanet(b.id)}
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={`transition-colors ${
                            isHovered ? 'bg-[#D4A853]/10' : 'hover:bg-[#151C28]'
                          }`}
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 whitespace-nowrap font-medium text-[#EAE4D7]">
                            <span
                              className="inline-block w-2 h-2 rounded-full mr-2"
                              style={{ backgroundColor: PLANET_DOT_COLOR[b.id] }}
                            />
                            {b.id}
                            {b.isRetrograde && (
                              <span className="ml-1 font-mono text-[10px] text-[#E07A5F]">(R)</span>
                            )}
                            {b.isAtmakaraka && (
                              <span className="ml-1.5 px-1 py-0.2 text-[10px] font-mono rounded bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/40">
                                AK
                              </span>
                            )}
                            {b.isVargottama && analysis.division !== 1 && (
                              <span
                                className="ml-1 px-1 py-0.2 text-[10px] font-mono rounded bg-[#10B981]/15 text-[#6EE7B7] border border-[#10B981]/30"
                                title="Same sign as D1 Rashi (Vargottama)"
                              >
                                VG
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap text-[#EAE4D7]">
                            {b.vargaSignName}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#C8CFD9] whitespace-nowrap">
                            {formatDMS(b.vargaDegInSign)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                            {b.vargaLon.toFixed(2)}°
                          </td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-[#F2D184]">
                            H{b.houseNumber}
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono text-[11px] ${getUchchadiStyle(
                                b.uchchadi.code
                              )}`}
                            >
                              <strong className="tabular-nums">{b.uchchadi.code}</strong>
                              <span className="font-sans">{b.uchchadi.dignityLabel}</span>
                            </span>
                          </td>
                          <td className="py-2 pl-2 pr-3 whitespace-nowrap text-[#9DA6B5]">
                            {b.uchchadi.signLord}{' '}
                            <span className="text-[#6E7A8E]">·</span>{' '}
                            <span className="text-[#C8CFD9]">{b.uchchadi.friendshipWithLord}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-[#7D889B] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#D4A853] shrink-0" aria-hidden="true" />
                Uchchadi 1–9 scale: 9 Exalted · 8 Moolatrikona · 7 Own · 6 Adhimitra · 5 Mitra · 4 Sama · 3 Shatru · 2 Adhishatru · 1 Debilitated (computed inside {analysis.vargaData.code}).
              </p>
            </div>
          )}

          {/* SUB-TAB 2: Intra-Varga Planetary Longitudes (Extras → Planetary longitudes in current division) */}
          {subTab === 'intra' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#C8CFD9]">
                  Scaled intra-varga longitudes (<span className="font-mono text-[#F2D184]">0°00&apos;00&quot;–29°59&apos;59&quot;</span>) for{' '}
                  <strong className="text-[#F5EFE3]">{analysis.vargaData.code} ({analysis.vargaData.name})</strong>
                </span>
                <span className="font-mono text-[11px] text-[#7D889B]">
                  1/{analysis.division} sign = {(30 / analysis.division).toFixed(2)}° span
                </span>
              </div>

              <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[11px] uppercase tracking-wider text-[#7D889B]">
                      <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 font-medium">
                        Body
                      </th>
                      <th className="py-2.5 px-2 font-medium">Varga Sign</th>
                      <th className="py-2.5 px-2 font-medium text-right">
                        Intra-Varga Deg
                      </th>
                      <th className="py-2.5 px-2 font-medium text-right">
                        Varga 360°
                      </th>
                      <th className="py-2.5 px-2 font-medium text-center">Part</th>
                      <th className="py-2.5 px-2 font-medium">
                        Intra-Varga Nakshatra &amp; Pada
                      </th>
                      {activeDeityVargaId && (
                        <th className="py-2.5 pl-2 pr-3 font-medium text-right">
                          {activeDeityVargaId} Deity
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2230]">
                    {intraLongitudes.map((row) => {
                      const isHovered =
                        row.bodyId !== 'Lagna' && hoveredPlanet === row.bodyId;
                      return (
                        <tr
                          key={row.bodyId}
                          onMouseEnter={() =>
                            onHoverPlanet(row.bodyId === 'Lagna' ? null : row.bodyId)
                          }
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={
                            isHovered
                              ? 'bg-[#D4A853]/12'
                              : row.bodyId === 'Lagna'
                                ? 'bg-[#141A25]/60'
                                : 'hover:bg-[#151C28]'
                          }
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 whitespace-nowrap font-medium text-[#EAE4D7]">
                            <span className="font-mono text-[11px] font-semibold text-[#D4A853] mr-1.5">
                              {row.abbr}
                            </span>
                            {row.label}
                            {row.isRetrograde && (
                              <span className="ml-1 font-mono text-[10px] text-[#E07A5F]">
                                (R)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap text-[#EAE4D7]">
                            {row.vargaSignName}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#F2D184] whitespace-nowrap">
                            {formatDMS(row.intraVargaDegInSign)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                            {formatDMS(row.intraVargaLon360)}
                          </td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                            {row.partNumber}/{row.division}
                            {row.isEvenSignReversed && (
                              <span
                                className="ml-1 text-[10px] text-amber-300"
                                title="Even-sign reversal applied per Ancient Varga rule"
                              >
                                (Rev)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap text-[#C8CFD9]">
                            {row.nakshatraName}{' '}
                            <span className="font-mono text-[#F2D184]">
                              P{row.pada}
                            </span>
                            <span className="ml-1.5 text-[11px] text-[#7D889B]">
                              ({PLANET_META[row.nakshatraLord].abbr})
                            </span>
                          </td>
                          {activeDeityVargaId && (
                            <td className="py-2 pl-2 pr-3 text-right whitespace-nowrap">
                              {row.deityCell ? (
                                <span
                                  className={
                                    row.deityCell.nature === 'Benefic'
                                      ? 'text-emerald-300 font-medium'
                                      : row.deityCell.nature === 'Malefic'
                                        ? 'text-rose-300 font-medium'
                                        : 'text-[#EAE4D7]'
                                  }
                                >
                                  {row.deityCell.deity}
                                </span>
                              ) : (
                                <span className="text-[#556074]">—</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-[#7D889B]">
                Even signs marked <span className="font-mono text-amber-300">(Rev)</span> reflect Vinay Jha&apos;s locked <span className="font-mono text-[#C8CFD9]">Ancient</span> reverse progression within the divisional sign.
              </p>
            </div>
          )}

          {/* SUB-TAB 3: Varga Deities (Vargas → Deities of divisional charts, D2–D60) */}
          {subTab === 'deities' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#C8CFD9]">
                  Classical BPHS Presiding Deities across all 15 deity-bearing Vargas (locked <span className="font-mono text-[#F2D184]">Ancient + Arsha</span>)
                </span>
                <span className="text-[11px] text-[#8D97A7]">
                  D60: <strong className="text-emerald-300 font-medium">Benefic</strong> ·{' '}
                  <strong className="text-rose-300 font-medium">Malefic</strong>
                </span>
              </div>

              <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[11px] text-[#7D889B]">
                      <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 border-r border-[#1E2736] whitespace-nowrap font-medium">
                        Body
                      </th>
                      {DEITY_VARGA_IDS.map((vId) => {
                        const isActiveCol = activeDeityVargaId === vId;
                        return (
                          <th
                            key={vId}
                            className={`py-2.5 px-2.5 font-mono whitespace-nowrap ${
                              isActiveCol
                                ? 'bg-[#D4A853]/18 text-[#F2D184]'
                                : vId === 'D9' || vId === 'D10' || vId === 'D60'
                                  ? 'text-[#D4A853]'
                                  : 'text-[#7D889B]'
                            }`}
                          >
                            {vId}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2230]">
                    {deityRows.map((row) => {
                      const isHovered =
                        row.bodyId !== 'Lagna' && hoveredPlanet === row.bodyId;
                      return (
                        <tr
                          key={row.bodyId}
                          onMouseEnter={() =>
                            onHoverPlanet(row.bodyId === 'Lagna' ? null : row.bodyId)
                          }
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={
                            isHovered
                              ? 'bg-[#D4A853]/12'
                              : row.bodyId === 'Lagna'
                                ? 'bg-[#141A25]/60'
                                : 'hover:bg-[#151C28]'
                          }
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 border-r border-[#1E2736] whitespace-nowrap font-medium text-[#EAE4D7]">
                            <span className="font-mono text-[11px] font-semibold text-[#D4A853] mr-1.5">
                              {row.abbr}
                            </span>
                            {row.label}
                          </td>
                          {DEITY_VARGA_IDS.map((vId) => {
                            const cell = row.cells[vId];
                            const isActiveCol = activeDeityVargaId === vId;
                            const isD60 = vId === 'D60';
                            const toneClass = isD60
                              ? cell.nature === 'Benefic'
                                ? 'text-emerald-300 font-medium'
                                : 'text-rose-300 font-medium'
                              : isActiveCol
                                ? 'text-[#F5EFE3] font-medium'
                                : 'text-[#C2CAD7]';
                            return (
                              <td
                                key={vId}
                                title={`${row.label} ${vId}: ${cell.deity} (${cell.signName}, Part #${cell.partNumber}${
                                  cell.evenReversed ? ' · Even-sign reversed' : ''
                                }${cell.nature ? ` · ${cell.nature}` : ''})`}
                                className={`py-2 px-2.5 whitespace-nowrap ${
                                  isActiveCol ? 'bg-[#D4A853]/8' : ''
                                } ${toneClass}`}
                              >
                                <span>{cell.deity}</span>
                                <span className="ml-1 font-mono text-[10px] text-[#667286]">
                                  {cell.signAbbr}
                                </span>
                                {isD60 && cell.nature && (
                                  <span
                                    className={`ml-1 text-[9.5px] font-mono ${
                                      cell.nature === 'Benefic'
                                        ? 'text-emerald-400/80'
                                        : 'text-rose-400/80'
                                    }`}
                                  >
                                    {cell.nature === 'Benefic' ? '(B)' : '(M)'}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-[#7D889B]">
                D2 Pitris/Devas · D3 Narada/Agastya/Durvasa · D4 Sanaka–Sanatana · D7 7 Rasas · D9 Deva/Manushya/Rakshasa · D10 10 Dikpalas · D12 Ganesha–Sarpa · D16 Brahma–Surya · D20 20 Shaktis · D24 12 Skanda–Ganesha · D27 27 Nakshatra Deities · D30 Agni–Varuna · D40 12 Vishnu–Varuna · D45 Trimurti · D60 60 Shashtiamsha (Ghora–Indurekha).
              </p>
            </div>
          )}

          {/* SUB-TAB 4: Vargottama Detector & Multi-Varga Dignity (Show → Vargottama) */}
          {subTab === 'vargottama' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#C8CFD9]">
                  D1 = Ancient D9 Vargottama, D1-sign repeat counts across Shodashavarga (16) &amp; D1–D60, and Dashavarga / Shodashavarga Dignity Amshas
                </span>
                <span className="font-mono text-[11px] text-emerald-300">
                  {vargottamaReport.vargottamaBodies.length} Vargottama
                </span>
              </div>

              <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[11px] uppercase tracking-wider text-[#7D889B]">
                      <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 font-medium">
                        Body
                      </th>
                      <th className="py-2.5 px-2 font-medium">D1 → D9</th>
                      <th className="py-2.5 px-2 font-medium text-center">
                        Vargottama
                      </th>
                      <th className="py-2.5 px-2 font-medium text-center">
                        D1 Repeats (16 / 60)
                      </th>
                      <th className="py-2.5 px-2 font-medium">
                        Dashavarga Dignity (10)
                      </th>
                      <th className="py-2.5 pl-2 pr-3 font-medium">
                        Shodashavarga Dignity (16)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2230]">
                    {vargottamaReport.rows.map((row) => {
                      const isHovered =
                        row.bodyId !== 'Lagna' && hoveredPlanet === row.bodyId;
                      return (
                        <tr
                          key={row.bodyId}
                          onMouseEnter={() =>
                            onHoverPlanet(row.bodyId === 'Lagna' ? null : row.bodyId)
                          }
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={
                            isHovered
                              ? 'bg-[#D4A853]/12'
                              : row.isVargottama
                                ? 'bg-emerald-500/[0.05] hover:bg-[#151C28]'
                                : 'hover:bg-[#151C28]'
                          }
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 whitespace-nowrap font-medium text-[#EAE4D7]">
                            <span className="font-mono text-[11px] font-semibold text-[#D4A853] mr-1.5">
                              {row.abbr}
                            </span>
                            {row.label}
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap font-mono text-[#C8CFD9]">
                            {row.d1SignAbbr}{' '}
                            <span className="text-[#5C687C]">→</span>{' '}
                            <span
                              className={
                                row.isVargottama
                                  ? 'text-emerald-300 font-semibold'
                                  : 'text-[#9DA6B5]'
                              }
                            >
                              {row.d9SignAbbr}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center whitespace-nowrap">
                            {row.isVargottama ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10.5px] font-semibold">
                                Vargottama
                              </span>
                            ) : (
                              <span className="text-[#556074] font-mono">—</span>
                            )}
                          </td>
                          <td
                            className="py-2 px-2 text-center font-mono tabular-nums whitespace-nowrap"
                            title={`Matching Shodashavargas: ${row.shodashaRepeatCodes.join(', ')}`}
                          >
                            <span className="text-[#F2D184] font-semibold">
                              {row.shodashaD1Repeats}/16
                            </span>
                            <span className="text-[#5C687C] mx-1">·</span>
                            <span className="text-[#9DA6B5]">
                              {row.all60D1Repeats}/60
                            </span>
                            <div className="text-[10px] text-[#7D889B] truncate max-w-[140px] mx-auto">
                              {row.shodashaRepeatCodes.join(', ')}
                            </div>
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap">
                            {row.dashavargaDignityCount !== null ? (
                              <span>
                                <span className="font-mono tabular-nums text-[#D4A853] mr-1.5">
                                  {row.dashavargaDignityCount}/10
                                </span>
                                <span
                                  className={
                                    row.dashavargaDignityCount >= 4
                                      ? 'text-emerald-300 font-medium'
                                      : row.dashavargaDignityCount >= 2
                                        ? 'text-[#EAE4D7]'
                                        : 'text-[#7D889B]'
                                  }
                                >
                                  {row.dashavargaTitle}
                                </span>
                              </span>
                            ) : (
                              <span className="text-[#556074] font-mono">—</span>
                            )}
                          </td>
                          <td className="py-2 pl-2 pr-3 whitespace-nowrap">
                            {row.shodashaDignityCount !== null ? (
                              <span>
                                <span className="font-mono tabular-nums text-[#D4A853] mr-1.5">
                                  {row.shodashaDignityCount}/16
                                </span>
                                <span
                                  className={
                                    row.shodashaDignityCount >= 5
                                      ? 'text-emerald-300 font-medium'
                                      : row.shodashaDignityCount >= 2
                                        ? 'text-[#EAE4D7]'
                                        : 'text-[#7D889B]'
                                  }
                                >
                                  {row.shodashaTitle}
                                </span>
                              </span>
                            ) : (
                              <span className="text-[#556074] font-mono">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-[#7D889B]">
                Dignity Amshas count Own Sign (Swakshetra), Moolatrikona, or Exaltation (Uchcha) across locked Ancient Vargas: Dashavarga (2 Parijatamsha, 3 Uttamamsha, 4 Gopuramsha, 5 Simhasanamsha, 6 Paravatamsha…) &amp; Shodashavarga (2 Bhedakamsha … 16 Shri Vallabhamsha).
              </p>
            </div>
          )}

          {/* SUB-TAB 2: Varga Sphuta Drishti Matrix (0–60 Virupas) */}
          {subTab === 'drishti' && (
            <div className="space-y-3">
              <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[11px] uppercase tracking-wider text-[#7D889B]">
                      <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 text-left font-medium whitespace-nowrap">
                        From ↓ \ To →
                      </th>
                      {CLASSICAL_SEVEN_IDS.map((dst) => (
                        <th key={dst} className="py-2.5 px-2 font-mono font-medium text-[#C8CFD9]">
                          {PLANET_META[dst].abbr}
                        </th>
                      ))}
                      <th className="py-2.5 pl-2 pr-3 font-mono font-medium text-[#D4A853] text-right">
                        Cast
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2230]">
                    {CLASSICAL_SEVEN_IDS.map((src: ClassicalPlanetId) => {
                      const isRowHover = hoveredPlanet === src;
                      return (
                        <tr
                          key={src}
                          onMouseEnter={() => onHoverPlanet(src)}
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={isRowHover ? 'bg-[#D4A853]/10' : 'hover:bg-[#151C28]'}
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 text-left font-medium text-[#EAE4D7] whitespace-nowrap">
                            {src}
                          </td>
                          {CLASSICAL_SEVEN_IDS.map((dst: ClassicalPlanetId) => {
                            const cell = analysis.drishtiMatrix[src][dst];
                            if (src === dst) {
                              return (
                                <td
                                  key={dst}
                                  className="py-2 px-2 font-mono text-[#4A5568] bg-[#0D1119]/60"
                                >
                                  —
                                </td>
                              );
                            }
                            return (
                              <td
                                key={dst}
                                title={`${src} → ${dst} in ${analysis.vargaData.code}: ${cell.virupas.toFixed(
                                  2
                                )} Virupas (${cell.friendship})`}
                                className={`py-2 px-2 font-mono tabular-nums ${getDrishtiTextStyle(
                                  cell.virupas,
                                  cell.friendship
                                )}`}
                              >
                                {cell.virupas >= 0.5 ? cell.virupas.toFixed(1) : '0.0'}
                              </td>
                            );
                          })}
                          <td className="py-2 pl-2 pr-3 text-right font-mono tabular-nums text-[#F2D184]">
                            {analysis.drishtiTotals[src].cast.toFixed(1)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#0D1119] border-t border-[#222B3A]">
                      <td className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-3 pr-2 text-left font-medium text-[#9DA6B5] whitespace-nowrap">
                        Received
                      </td>
                      {CLASSICAL_SEVEN_IDS.map((dst) => (
                        <td
                          key={dst}
                          className="py-2 px-2 font-mono tabular-nums text-[#C8CFD9]"
                        >
                          {analysis.drishtiTotals[dst].received.toFixed(1)}
                        </td>
                      ))}
                      <td className="py-2 pl-2 pr-3 text-right font-mono text-[11px] text-[#7D889B]">
                        Virupas
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#7D889B]">
                <span>Parashari Sphuta Drishti (0–60 V) computed on scaled {analysis.vargaData.code} longitudes.</span>
                <span className="text-[#6EE7B7]">Green = Friendly</span>
                <span className="text-[#F2D184]">Gold = Neutral</span>
                <span className="text-[#FCA5A5]">Coral = Enemy</span>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: Varga Panchadha Maitri Matrix (7×7) */}
          {subTab === 'maitri' && (
            <div className="space-y-3">
              <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[11px] uppercase tracking-wider text-[#7D889B]">
                      <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 text-left font-medium whitespace-nowrap">
                        Planet ↓ \ Target →
                      </th>
                      {CLASSICAL_SEVEN_IDS.map((dst) => (
                        <th key={dst} className="py-2.5 px-2 font-mono font-medium text-[#C8CFD9]">
                          {PLANET_META[dst].abbr}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2230]">
                    {CLASSICAL_SEVEN_IDS.map((src: ClassicalPlanetId) => {
                      const isRowHover = hoveredPlanet === src;
                      return (
                        <tr
                          key={src}
                          onMouseEnter={() => onHoverPlanet(src)}
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={isRowHover ? 'bg-[#D4A853]/10' : ''}
                        >
                          <td className="sticky left-0 z-10 bg-[#11161F] py-2 pl-3 pr-2 text-left font-medium text-[#EAE4D7] whitespace-nowrap border-r border-[#1E2736]">
                            {src}
                          </td>
                          {CLASSICAL_SEVEN_IDS.map((dst: ClassicalPlanetId) => {
                            const cell = analysis.maitriMatrix[src][dst];
                            return (
                              <td
                                key={dst}
                                title={
                                  src === dst
                                    ? 'Self'
                                    : `${src} → ${dst} (${analysis.vargaData.code}): ${cell.level} (Natural ${
                                        cell.natural >= 0 ? `+${cell.natural}` : cell.natural
                                      }, Tatkalika ${
                                        cell.temporary >= 0 ? `+${cell.temporary}` : cell.temporary
                                      } = ${cell.totalScore >= 0 ? `+${cell.totalScore}` : cell.totalScore})`
                                }
                                className={`py-2 px-2 font-mono tabular-nums border-r border-[#1A2230]/70 last:border-r-0 ${getMaitriCellStyle(
                                  cell.level
                                )}`}
                              >
                                {cell.shortCode}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[#7D889B]">
                <span>Tatkalika (2/3/4/10/11/12 in {analysis.vargaData.code}) + Naisargika:</span>
                <span className="font-mono text-[#6EE7B7]">AM Adhimitra (+2)</span>
                <span className="font-mono text-[#A7F3D0]">Mi Mitra (+1)</span>
                <span className="font-mono text-[#C8CFD9]">Sa Sama (0)</span>
                <span className="font-mono text-[#FDBA74]">Sh Shatru (-1)</span>
                <span className="font-mono text-[#FCA5A5]">AS Adhishatru (-2)</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
