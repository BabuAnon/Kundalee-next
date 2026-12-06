import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Layers } from 'lucide-react';
import {
  ClassicalPlanetId,
  FriendshipLevel,
} from '../engine/kundaleeAnalysis';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  CLASSICAL_SEVEN_IDS,
  D60StartMode,
  SHODASHAVARGA_DIVISIONS,
  VargaScheme,
  computeKarakamshaAnalysis,
  computeVargaAnalysis,
  getVargaMeta,
  isShodashavargaDivision,
} from '../engine/vargaEngine';
import { ChartStyle, VedicChartSvg } from './VedicChartSvg';

interface VargasKarakamshaPanelProps {
  chart: ChartCalculationResult;
  chartStyle: ChartStyle;
  onChangeChartStyle: (style: ChartStyle) => void;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (planet: PlanetId | null) => void;
}

type SelectionMode = 'varga' | 'karakamsha_d9' | 'karakamsha_d1';
type AnalyticsSubTab = 'positions' | 'drishti' | 'maitri';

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
  chartStyle,
  onChangeChartStyle,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('varga');
  const [division, setDivision] = useState<number>(9);
  const [chkVarg, setChkVarg] = useState<boolean>(false);
  const [vargaScheme, setVargaScheme] = useState<VargaScheme>('bphs');
  const [d60Start, setD60Start] = useState<D60StartMode>('sign');
  const [subTab, setSubTab] = useState<AnalyticsSubTab>('positions');

  const analysis = useMemo(() => {
    if (selectionMode === 'karakamsha_d9') {
      return computeKarakamshaAnalysis(chart, 'D9', vargaScheme);
    }
    if (selectionMode === 'karakamsha_d1') {
      return computeKarakamshaAnalysis(chart, 'D1', vargaScheme);
    }
    return computeVargaAnalysis(chart, division, chkVarg, vargaScheme, d60Start);
  }, [chart, selectionMode, division, chkVarg, vargaScheme, d60Start]);

  const isNonShodashavarga =
    selectionMode === 'varga' && !isShodashavargaDivision(division);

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
              Exact BPHS Shodashavarga rules, Vinay Jha <span className="font-mono text-[#D6DCE6]">chkVarg</span> harmonics for D1–D60, A45 Varga Drishti/Maitri/Uchchadi, and Atmakaraka Swamsha.
            </p>
          </div>

          {/* Right Controls: Karakamsha Quick Chips & North/South Style Toggle */}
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

            <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5">
              <button
                type="button"
                onClick={() => onChangeChartStyle('north')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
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
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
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
                    {opt.isShodashavarga ? ' (BPHS)' : ' (Harmonic)'}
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

          {/* Right-side Scheme & Rule Controls: BPHS vs Sitaram Jha (B04), D60 chkD60, or chkVarg */}
          <div className="flex flex-wrap items-center gap-3">
            {isNonShodashavarga ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono text-[#9DA6B5]">chkVarg:</span>
                <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5">
                  <button
                    type="button"
                    onClick={() => setChkVarg(false)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      !chkVarg
                        ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                    }`}
                  >
                    Continuous Harmonic
                  </button>
                  <button
                    type="button"
                    onClick={() => setChkVarg(true)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      chkVarg
                        ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                        : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                    }`}
                  >
                    Odd/Even Reverse
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-[#9DA6B5]">Scheme:</span>
                  <div
                    className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5"
                    role="group"
                    aria-label="Shodashavarga calculation scheme"
                  >
                    <button
                      type="button"
                      onClick={() => setVargaScheme('bphs')}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        vargaScheme === 'bphs'
                          ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                          : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                      }`}
                    >
                      Parashari (BPHS)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVargaScheme('sitaramjha')}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        vargaScheme === 'sitaramjha'
                          ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                          : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                      }`}
                    >
                      Sitaram Jha (B04)
                    </button>
                  </div>
                </div>

                {selectionMode === 'varga' && division === 60 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono text-[#9DA6B5]">
                      D60 Start (chkD60):
                    </span>
                    <div
                      className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5"
                      role="group"
                      aria-label="D60 Shashtiamsha starting sign"
                    >
                      <button
                        type="button"
                        onClick={() => setD60Start('sign')}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          d60Start === 'sign'
                            ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                            : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                        }`}
                      >
                        From Sign
                      </button>
                      <button
                        type="button"
                        onClick={() => setD60Start('aries')}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          d60Start === 'aries'
                            ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                            : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                        }`}
                      >
                        From Aries
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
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
              style={chartStyle}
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
        </section>

        {/* Right: 3 Clean Sub-Tabs (Positions & Uchchadi, Sphuta Drishti, Panchadha Maitri) */}
        <section className="xl:col-span-7 bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4 min-w-0">
          {/* Sub-Tab Bar */}
          <div
            role="tablist"
            aria-label="Varga analytics tabs"
            className="flex flex-wrap gap-1.5 border-b border-[#1D2533] pb-3"
          >
            {[
              { id: 'positions' as const, label: 'Positions & Uchchadi (1–9)' },
              { id: 'drishti' as const, label: 'Varga Sphuta Drishti Matrix' },
              { id: 'maitri' as const, label: 'Varga Panchadha Maitri' },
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
