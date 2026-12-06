import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Grid3X3,
  Orbit,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { AshtakavargaResult } from '../engine/ashtakavarga';
import { computeDetailedArudhaPositions } from '../engine/natalReferenceEngine';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  SuryaSiddhantaConfig,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  GocharVerdict,
  MoorthiType,
  SbcSourceMode,
  SbcVargaOption,
  SudarshanaBasis,
  SudarshanaSector,
  computeSarvatobhadraChakra,
  computeSudarshanaChakra,
  computeTransitChart,
  computeUchchadiGochar,
} from '../engine/transitEngine';
import { SHODASHAVARGA_DIVISIONS, getVargaMeta } from '../engine/vargaEngine';

interface GocharSbcSudarshanaPanelProps {
  natalChart: ChartCalculationResult;
  ashtakavarga: AshtakavargaResult;
  config: SuryaSiddhantaConfig;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (planet: PlanetId | null) => void;
}

type TransitSubTab = 'gochar' | 'sbc' | 'sudarshana';
type SudarshanaHighlightMode = 'all' | 'year' | 'month' | 'day';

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

function getCurrentLocalDateTimeStrings(): { date: string; time: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}:${ss}` };
}

function stepDateString(
  dateStr: string,
  unit: 'day' | 'month' | 'year',
  delta: number
): string {
  const parts = dateStr.split('-').map(Number);
  const y = parts[0] || 2000;
  const m = (parts[1] || 1) - 1;
  const d = parts[2] || 1;
  const dt = new Date(Date.UTC(y, m, d));
  if (unit === 'day') dt.setUTCDate(dt.getUTCDate() + delta);
  if (unit === 'month') dt.setUTCMonth(dt.getUTCMonth() + delta);
  if (unit === 'year') dt.setUTCFullYear(dt.getUTCFullYear() + delta);

  const ny = String(dt.getUTCFullYear()).padStart(4, '0');
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const nd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

function getUchchadiTone(code: number): string {
  const base = code > 10 ? code - 10 : code;
  if (base === 9) return 'text-[#6EE7B7]';
  if (base >= 7) return 'text-[#F2D184]';
  if (base >= 5) return 'text-[#93C5FD]';
  if (base === 4) return 'text-[#C8CFD9]';
  return 'text-[#FCA5A5]';
}

function getVerdictClasses(verdict: GocharVerdict): string {
  switch (verdict) {
    case 'Favorable':
      return 'text-[#6EE7B7] bg-[#10B981]/14 border-[#10B981]/35';
    case 'Obstructed (Vedha)':
      return 'text-[#FCD34D] bg-[#F59E0B]/14 border-[#F59E0B]/35';
    case 'Mixed':
      return 'text-[#93C5FD] bg-[#3B82F6]/12 border-[#3B82F6]/30';
    case 'Challenging':
      return 'text-[#FCA5A5] bg-[#EF4444]/14 border-[#EF4444]/35';
  }
}

function getMoorthiTone(type: MoorthiType): string {
  switch (type) {
    case 'Swarna':
      return 'text-[#F2D184]';
    case 'Rajata':
      return 'text-[#E2E8F0]';
    case 'Tamra':
      return 'text-[#FDBA74]';
    case 'Loha':
      return 'text-[#94A3B8]';
  }
}

function getSbcStatusTone(status: 'Protected' | 'Afflicted' | 'Mixed' | 'Clear'): string {
  switch (status) {
    case 'Protected':
      return 'text-[#6EE7B7]';
    case 'Afflicted':
      return 'text-[#FCA5A5]';
    case 'Mixed':
      return 'text-[#FCD34D]';
    case 'Clear':
      return 'text-[#7D889B]';
  }
}

/** SVG polar helper: 0 deg = 12 o'clock (top), advancing clockwise */
function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDegClockwiseFromTop: number
): { x: number; y: number } {
  const rad = ((angleDegClockwiseFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildAnnularSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, rOuter, startAngleDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endAngleDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endAngleDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startAngleDeg);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const GocharSbcSudarshanaPanel: React.FC<GocharSbcSudarshanaPanelProps> = ({
  natalChart,
  ashtakavarga,
  config,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const initialNow = useMemo(() => getCurrentLocalDateTimeStrings(), []);
  const [transitDate, setTransitDate] = useState<string>(initialNow.date);
  const [transitTime, setTransitTime] = useState<string>(initialNow.time);
  const [subTab, setSubTab] = useState<TransitSubTab>('gochar');

  // Sarvatobhadra Chakra controls
  const [sbcSourceMode, setSbcSourceMode] = useState<SbcSourceMode>('transit');
  const [sbcVarga, setSbcVarga] = useState<SbcVargaOption>('D1');
  const [useCornerSandhi, setUseCornerSandhi] = useState<boolean>(false);
  const [selectedSbcPlanet, setSelectedSbcPlanet] = useState<PlanetId | null>(null);
  const [hoveredSbcCellKey, setHoveredSbcCellKey] = useState<string | null>(null);

  // Sudarshana Chakra basis (D1..D60, Arudha Lagna AL, Karakamsha KL) & highlight filter
  const [sudarshanaBasis, setSudarshanaBasis] = useState<SudarshanaBasis>({
    kind: 'varga',
    division: 1,
  });
  const [sudarshanaFocus, setSudarshanaFocus] =
    useState<SudarshanaHighlightMode>('all');
  const [hoveredSudarshanaHouse, setHoveredSudarshanaHouse] = useState<number | null>(
    null
  );

  // Shared deterministic transit chart calculation
  const transitChart = useMemo(
    () => computeTransitChart(natalChart, transitDate, transitTime, config),
    [natalChart, transitDate, transitTime, config]
  );

  const gochar = useMemo(
    () =>
      computeUchchadiGochar(
        natalChart,
        ashtakavarga,
        transitDate,
        transitTime,
        config,
        transitChart
      ),
    [natalChart, ashtakavarga, transitDate, transitTime, config, transitChart]
  );

  const sbc = useMemo(
    () =>
      computeSarvatobhadraChakra(natalChart, transitChart, {
        sourceMode: sbcSourceMode,
        vargaId: sbcVarga,
        useCornerSandhi,
      }),
    [natalChart, transitChart, sbcSourceMode, sbcVarga, useCornerSandhi]
  );

  const sudarshana = useMemo(
    () => computeSudarshanaChakra(natalChart, transitChart, sudarshanaBasis),
    [natalChart, transitChart, sudarshanaBasis]
  );

  const detailedArudhas = useMemo(
    () => computeDetailedArudhaPositions(natalChart),
    [natalChart]
  );

  const handleSetNow = () => {
    const now = getCurrentLocalDateTimeStrings();
    setTransitDate(now.date);
    setTransitTime(now.time);
  };

  const handleStep = (unit: 'day' | 'month' | 'year', delta: number) => {
    setTransitDate((prev) => stepDateString(prev, unit, delta));
  };

  const utcLabel = `UTC${
    natalChart.input.utcOffset >= 0
      ? `+${natalChart.input.utcOffset}`
      : natalChart.input.utcOffset
  }`;

  // Determine which SBC planets' rays are actively highlighted in the 9x9 SVG
  const activeSbcPlanetFocus = useMemo(() => {
    if (selectedSbcPlanet) return selectedSbcPlanet;
    if (hoveredSbcCellKey) {
      const occ = sbc.cellOccupants[hoveredSbcCellKey];
      if (occ && occ.length === 1) return occ[0].planetId;
    }
    return null;
  }, [selectedSbcPlanet, hoveredSbcCellKey, sbc.cellOccupants]);

  const highlightedRayPlanets = useMemo(() => {
    if (activeSbcPlanetFocus) {
      return sbc.planets.filter((p) => p.planetId === activeSbcPlanetFocus);
    }
    if (hoveredSbcCellKey) {
      const occ = sbc.cellOccupants[hoveredSbcCellKey];
      if (occ && occ.length > 0) return occ;
      const incoming = sbc.cellVedhaHits[hoveredSbcCellKey] ?? [];
      if (incoming.length > 0) {
        const incomingIds = new Set(incoming.map((h) => h.planetId));
        return sbc.planets.filter((p) => incomingIds.has(p.planetId));
      }
    }
    return sbc.planets;
  }, [
    activeSbcPlanetFocus,
    hoveredSbcCellKey,
    sbc.planets,
    sbc.cellOccupants,
    sbc.cellVedhaHits,
  ]);

  const highlightedCellColors = useMemo(() => {
    const map: Record<string, { shubha: boolean; papa: boolean }> = {};
    for (const p of highlightedRayPlanets) {
      for (const ray of p.rays) {
        if (!ray.isActiveByMotion) continue;
        for (const c of ray.cells) {
          if (!map[c.key]) map[c.key] = { shubha: false, papa: false };
          if (p.nature === 'Shubha') map[c.key].shubha = true;
          else map[c.key].papa = true;
        }
      }
    }
    return map;
  }, [highlightedRayPlanets]);

  const sensitiveCellTagMap = useMemo(() => {
    const shortTag: Record<string, string> = {
      janma: 'Jn',
      karma: 'Km',
      sanghatika: 'Sg',
      samudayika: 'Sm',
      adhana: 'Ad',
      vinasha: 'Vn',
    };
    const m: Record<string, string> = {};
    for (const sp of sbc.sensitivePoints) {
      m[sp.cellKey] = shortTag[sp.id] ?? sp.name.slice(0, 2);
    }
    return m;
  }, [sbc.sensitivePoints]);

  const natalAnchorKeys = useMemo(
    () => new Set(sbc.natalAnchors.map((a) => a.cellKey)),
    [sbc.natalAnchors]
  );

  const inspectedSbcPlanetObj = useMemo(() => {
    if (!activeSbcPlanetFocus) return null;
    return sbc.planets.find((p) => p.planetId === activeSbcPlanetFocus) ?? null;
  }, [activeSbcPlanetFocus, sbc.planets]);

  return (
    <div className="space-y-5">
      {/* Shared Transit Date/Time Bar + 3-Subtab Selector */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#F5EFE3]">
              Gochar, Sarvatobhadra &amp; Sudarshana
            </h2>
            <p className="text-xs text-[#9DA6B5] mt-0.5">
              Uchchadi Gochar &amp; Ashtakavarga Transit Analyzer (A53), 28-Nakshatra Sarvatobhadra Chakra (A22/A56), and 3-Ring Sudarshana Chakra (A21).
            </p>
          </div>
          <div className="text-xs text-[#8D97A7] font-mono tabular-nums">
            {natalChart.input.locationName} · {utcLabel}
          </div>
        </div>

        {/* Shared Date/Time Picker & Quick Step Buttons */}
        <div className="pt-3 border-t border-[#1D2533] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="transit-date-v1" className="text-xs text-[#9DA6B5]">
              Desired Date
            </label>
            <input
              id="transit-date-v1"
              type="date"
              value={transitDate}
              onChange={(e) => {
                if (e.target.value) setTransitDate(e.target.value);
              }}
              className="bg-[#0D1119] border border-[#283244] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#F5EFE3] focus:outline-none focus:border-[#D4A853]"
            />
            <input
              aria-label="Desired transit time"
              type="time"
              step={1}
              value={transitTime}
              onChange={(e) => {
                if (e.target.value) {
                  setTransitTime(
                    e.target.value.length === 5
                      ? `${e.target.value}:00`
                      : e.target.value
                  );
                }
              }}
              className="bg-[#0D1119] border border-[#283244] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#F5EFE3] focus:outline-none focus:border-[#D4A853]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {[
              { label: '-1Y', unit: 'year' as const, delta: -1 },
              { label: '-1M', unit: 'month' as const, delta: -1 },
              { label: '-1D', unit: 'day' as const, delta: -1 },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => handleStep(btn.unit, btn.delta)}
                className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#0D1119] border border-[#283244] text-[#C8CFD9] hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors"
              >
                {btn.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleSetNow}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#D4A853]/18 border border-[#D4A853]/45 text-[#F2D184] hover:bg-[#D4A853]/28 transition-colors inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Now
            </button>
            {[
              { label: '+1D', unit: 'day' as const, delta: 1 },
              { label: '+1M', unit: 'month' as const, delta: 1 },
              { label: '+1Y', unit: 'year' as const, delta: 1 },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => handleStep(btn.unit, btn.delta)}
                className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#0D1119] border border-[#283244] text-[#C8CFD9] hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3 Clean Sub-Tab Switcher */}
        <div
          role="tablist"
          aria-label="Transit and chakra sub-modules"
          className="pt-3 border-t border-[#1D2533] flex flex-wrap gap-1.5"
        >
          {[
            { id: 'gochar' as const, label: 'Uchchadi Gochar (A53)', icon: Compass },
            { id: 'sbc' as const, label: 'Sarvatobhadra Chakra (A22/A56)', icon: Grid3X3 },
            { id: 'sudarshana' as const, label: 'Sudarshana Chakra (A21)', icon: Orbit },
          ].map((tab) => {
            const active = subTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-[#D4A853] text-[#0B0E14] font-semibold'
                    : 'bg-[#0D1119] text-[#C8CFD9] border border-[#242E3F] hover:border-[#D4A853]/50 hover:text-[#F5EFE3]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SUB-TAB 1: UCHCHADI GOCHAR & ASHTAKAVARGA TRANSIT ANALYZER (A53)       */}
      {/* ===================================================================== */}
      {subTab === 'gochar' && (
        <div className="space-y-5">
          {/* Shani Sade Sati & Dhaiya Banner */}
          <div
            role="status"
            className={`rounded-lg border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
              gochar.sadeSati.isActive
                ? gochar.sadeSati.phase === 'sadesati_peak'
                  ? 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                  : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                : 'bg-[#11161F] border-[#222B3A] text-[#C8D0DC]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {gochar.sadeSati.isActive ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              )}
              <div className="text-xs">
                <strong className="text-[#F5EFE3] font-semibold">
                  {gochar.sadeSati.title}
                </strong>
                <span className="mx-2 text-[#5B6678]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#B7C0CE]">{gochar.sadeSati.description}</span>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#9DA6B5]">
              Natal Moon: {gochar.natalMoonSignName} · Transit Saturn H
              {gochar.sadeSati.saturnHouseFromMoon}
            </span>
          </div>

          {/* Summary KPI Strip (Clean Hairline-Separated Readouts) */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3.5 grid grid-cols-2 sm:grid-cols-5 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[#1D2533]">
            <div className="pt-1 sm:pt-0">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Favorable
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-[#6EE7B7] mt-0.5">
                {gochar.counts.favorable}
              </div>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Obstructed (Vedha)
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-[#FCD34D] mt-0.5">
                {gochar.counts.obstructed}
              </div>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Mixed / Cushioned
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-[#93C5FD] mt-0.5">
                {gochar.counts.mixed}
              </div>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Challenging
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-[#FCA5A5] mt-0.5">
                {gochar.counts.challenging}
              </div>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4 col-span-2 sm:col-span-1">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Transit Moon SAV
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-[#F2D184] mt-0.5">
                {gochar.transitMoonSavScore}{' '}
                <span className="text-xs font-normal text-[#8D97A7]">
                  (H{gochar.transitMoonHouseFromNatalMoon} · {gochar.rows[1].moorthi.type})
                </span>
              </div>
            </div>
          </section>

          {/* Uchchadi Gochar & Ashtakavarga Table */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                Planetary Transits, Vedha &amp; Ashtakavarga Overlay
              </h3>
              <span className="text-xs text-[#8D97A7]">
                Natal Lagna: {gochar.natalLagnaSignName} · Natal Moon:{' '}
                {gochar.natalMoonSignName}
              </span>
            </div>

            <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[11px] uppercase tracking-wider text-[#7D889B]">
                    <th className="sticky left-0 z-10 bg-[#0D1119] py-2.5 pl-3 pr-2 font-medium whitespace-nowrap">
                      Graha
                    </th>
                    <th className="py-2.5 px-2 font-medium whitespace-nowrap">
                      Transit Sign &amp; Deg
                    </th>
                    <th className="py-2.5 px-2 font-medium whitespace-nowrap">
                      Nakshatra
                    </th>
                    <th className="py-2.5 px-2 font-medium whitespace-nowrap">
                      Uchchadi (1–9)
                    </th>
                    <th className="py-2.5 px-2 font-medium text-center whitespace-nowrap">
                      H / Moon
                    </th>
                    <th className="py-2.5 px-2 font-medium text-center whitespace-nowrap">
                      H / Lagna
                    </th>
                    <th className="py-2.5 px-2 font-medium whitespace-nowrap">
                      Vedha Status
                    </th>
                    <th className="py-2.5 px-2 font-medium whitespace-nowrap">
                      Moorthi
                    </th>
                    <th className="py-2.5 px-2 font-medium text-right whitespace-nowrap">
                      BAV / SAV
                    </th>
                    <th className="py-2.5 pl-2 pr-3 font-medium whitespace-nowrap">
                      Verdict
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2230]">
                  {gochar.rows.map((row) => {
                    const p = row.planet;
                    const isHover = hoveredPlanet === p.id;
                    return (
                      <tr
                        key={p.id}
                        onMouseEnter={() => onHoverPlanet(p.id)}
                        onMouseLeave={() => onHoverPlanet(null)}
                        className={
                          isHover ? 'bg-[#D4A853]/10' : 'hover:bg-[#151C28]'
                        }
                      >
                        <td className="sticky left-0 z-10 bg-[#11161F] py-2.5 pl-3 pr-2 font-medium text-[#EAE4D7] whitespace-nowrap">
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-2"
                            style={{ backgroundColor: PLANET_DOT_COLOR[p.id] }}
                          />
                          {p.id}
                          {p.isRetrograde && (
                            <span className="ml-1 font-mono text-[10px] text-[#E07A5F]">
                              (R)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-[#EAE4D7]">
                          {p.signName}{' '}
                          <span className="font-mono tabular-nums text-[#9DA6B5]">
                            {formatDMS(p.degreeInSign)}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-[#B7C0CE]">
                          {p.nakshatraName}{' '}
                          <span className="font-mono text-[#7D889B]">
                            P{p.pada}
                          </span>
                        </td>
                        <td
                          className="py-2.5 px-2 whitespace-nowrap"
                          title={row.uchchadi.tooltip}
                        >
                          <span
                            className={`font-mono tabular-nums font-semibold ${getUchchadiTone(
                              row.uchchadi.code
                            )}`}
                          >
                            {row.uchchadi.code}
                          </span>{' '}
                          <span className="text-[#B7C0CE]">
                            {row.uchchadi.dignityLabel}
                          </span>
                          {row.uchchadi.isCombust && (
                            <span className="ml-1 font-mono text-[10px] text-[#FCA5A5]">
                              · Asta
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#F2D184]">
                          H{row.houseFromMoon}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#C8CFD9]">
                          H{row.houseFromLagna}
                        </td>
                        <td className="py-2.5 px-2 text-[#B7C0CE] whitespace-nowrap">
                          {row.vedhaSummary}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <span
                            className={`font-medium ${getMoorthiTone(
                              row.moorthi.type
                            )}`}
                          >
                            {row.moorthi.type}
                          </span>{' '}
                          <span className="text-[#7D889B]">
                            ({row.moorthi.metal})
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          <span
                            className={
                              row.bavBindus === null
                                ? 'text-[#6E7A8E]'
                                : row.bavBindus >= 5
                                  ? 'text-[#6EE7B7]'
                                  : row.bavBindus <= 2
                                    ? 'text-[#FCA5A5]'
                                    : 'text-[#EAE4D7]'
                            }
                          >
                            {row.bavBindus === null ? '—' : `${row.bavBindus}/8`}
                          </span>
                          <span className="text-[#556074] mx-1">/</span>
                          <span
                            className={
                              row.savBindus >= 28
                                ? 'text-[#F2D184]'
                                : row.savBindus < 25
                                  ? 'text-[#FCA5A5]'
                                  : 'text-[#C8CFD9]'
                            }
                          >
                            {row.savBindus}
                          </span>
                        </td>
                        <td className="py-2.5 pl-2 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${getVerdictClasses(
                              row.verdict
                            )}`}
                          >
                            {row.verdict}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-[#7D889B]">
              Sun–Saturn and Moon–Mercury are mutually exempt from Vedha per classical Phaladeepika rules. Moorthi Nirnaya reflects Moon&apos;s transit house (H{gochar.transitMoonHouseFromNatalMoon}) from Natal Moon.
            </p>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-TAB 2: 28-NAKSHATRA SARVATOBHADRA CHAKRA (A22 / A56)               */}
      {/* ===================================================================== */}
      {subTab === 'sbc' && (
        <div className="space-y-5">
          {/* SBC Controls Bar */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Transit vs Natal Toggle */}
              <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSbcSourceMode('transit')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    sbcSourceMode === 'transit'
                      ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                      : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                  }`}
                >
                  Transit Planets
                </button>
                <button
                  type="button"
                  onClick={() => setSbcSourceMode('natal')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    sbcSourceMode === 'natal'
                      ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                      : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                  }`}
                >
                  Natal Planets
                </button>
              </div>

              {/* Varga SBC (A56) Selector */}
              <div className="inline-flex items-center gap-1.5 text-xs">
                <span className="text-[#8D97A7]">Varga (A56):</span>
                <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5">
                  {(['D1', 'D9', 'D10', 'D60'] as const).map((vid) => (
                    <button
                      key={vid}
                      type="button"
                      onClick={() => setSbcVarga(vid)}
                      className={`px-2 py-1 font-mono rounded transition-colors ${
                        sbcVarga === vid
                          ? 'bg-[#1D2533] text-[#F2D184] font-semibold'
                          : 'text-[#8D97A7] hover:text-[#EAE4D7]'
                      }`}
                    >
                      {vid}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4 Corner Sandhi Toggle */}
              <button
                type="button"
                onClick={() => setUseCornerSandhi((v) => !v)}
                className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors ${
                  useCornerSandhi
                    ? 'bg-[#D4A853]/18 border-[#D4A853]/50 text-[#F2D184]'
                    : 'bg-[#0D1119] border-[#283244] text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                4-Corner Sandhi: {useCornerSandhi ? 'On' : 'Off'}
              </button>
            </div>

            {/* Planet Focus Bar */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedSbcPlanet(null)}
                className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                  selectedSbcPlanet === null
                    ? 'bg-[#1D2533] border-[#D4A853]/50 text-[#F2D184]'
                    : 'bg-[#0D1119] border-[#242E3F] text-[#8D97A7] hover:text-[#EAE4D7]'
                }`}
              >
                All Rays
              </button>
              {sbc.planets.map((p) => {
                const active = selectedSbcPlanet === p.planetId;
                return (
                  <button
                    key={p.planetId}
                    type="button"
                    onClick={() =>
                      setSelectedSbcPlanet(active ? null : p.planetId)
                    }
                    className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                      active
                        ? p.nature === 'Shubha'
                          ? 'bg-[#10B981]/25 border-[#10B981] text-[#6EE7B7]'
                          : 'bg-[#EF4444]/25 border-[#EF4444] text-[#FCA5A5]'
                        : 'bg-[#0D1119] border-[#242E3F] text-[#C8CFD9] hover:border-[#3A465C]'
                    }`}
                    title={`${p.planetId} (${p.nature}, ${
                      p.isRetrograde ? 'Vakri/Left' : 'Direct/Right'
                    }) in ${p.cellLabel}`}
                  >
                    {p.abbr}
                    {p.isRetrograde ? 'R' : ''}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Main 9x9 Interactive Chakra SVG + Sensitive Points & Anchors */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left: Interactive 9x9 Sarvatobhadra Chakra SVG */}
            <section className="xl:col-span-7 bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                  9×9 Sarvatobhadra Chakra ({sbcVarga} ·{' '}
                  {sbcSourceMode === 'transit' ? 'Transit' : 'Natal'})
                </h3>
                <div className="flex items-center gap-3 text-[11px] text-[#9DA6B5]">
                  <span className="text-[#6EE7B7]">Green = Shubha Vedha</span>
                  <span className="text-[#FCA5A5]">Red = Papa Vedha</span>
                  <span className="font-mono text-[#D4A853]">
                    Tithi {sbc.moonTithiExact.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="w-full max-w-[612px] mx-auto">
                <svg
                  viewBox="0 0 720 720"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label="9 by 9 Sarvatobhadra Chakra with 28 Nakshatras and Vedha rays"
                >
                  <rect
                    x={0}
                    y={0}
                    width={720}
                    height={720}
                    rx={6}
                    fill="#0B0E14"
                    stroke="#2B3548"
                    strokeWidth={1.5}
                  />

                  {/* Render all 81 grid cells */}
                  {sbc.grid.flat().map((cell) => {
                    const x = cell.col * 80;
                    const y = cell.row * 80;
                    const hitInfo = highlightedCellColors[cell.key];
                    const occ = sbc.cellOccupants[cell.key] ?? [];
                    const isHovered = hoveredSbcCellKey === cell.key;
                    const sensTag = sensitiveCellTagMap[cell.key];
                    const isAnchor = natalAnchorKeys.has(cell.key);

                    let fill = '#101620';
                    if (cell.kind === 'nakshatra') fill = '#131B28';
                    else if (cell.kind === 'swara') fill = '#171E2C';
                    else if (cell.kind === 'rashi') fill = '#151E2E';
                    else if (cell.kind === 'tithi') fill = '#1B2130';

                    // Subtle Vedha cell shading when focused or hit
                    let overlayFill: string | null = null;
                    if (hitInfo) {
                      if (hitInfo.shubha && hitInfo.papa) {
                        overlayFill = 'rgba(245, 158, 11, 0.16)';
                      } else if (hitInfo.shubha) {
                        overlayFill = 'rgba(16, 185, 129, 0.16)';
                      } else if (hitInfo.papa) {
                        overlayFill = 'rgba(239, 68, 68, 0.16)';
                      }
                    }

                    const strokeColor = isHovered
                      ? '#D4A853'
                      : isAnchor
                        ? '#D4A853'
                        : cell.kind === 'rashi'
                          ? '#2E3B52'
                          : '#1E2736';

                    return (
                      <g
                        key={cell.key}
                        onMouseEnter={() => setHoveredSbcCellKey(cell.key)}
                        onMouseLeave={() => setHoveredSbcCellKey(null)}
                        onClick={() => {
                          if (occ.length > 0) {
                            setSelectedSbcPlanet((prev) =>
                              prev === occ[0].planetId ? null : occ[0].planetId
                            );
                          } else {
                            setSelectedSbcPlanet(null);
                          }
                        }}
                        className="cursor-pointer"
                      >
                        <title>{cell.fullName}</title>
                        <rect
                          x={x + 1}
                          y={y + 1}
                          width={78}
                          height={78}
                          fill={fill}
                          stroke={strokeColor}
                          strokeWidth={isHovered || isAnchor ? 1.8 : 0.8}
                        />
                        {overlayFill && (
                          <rect
                            x={x + 1.5}
                            y={y + 1.5}
                            width={77}
                            height={77}
                            fill={overlayFill}
                            pointerEvents="none"
                          />
                        )}

                        {/* Sensitive Tara corner tag */}
                        {sensTag && (
                          <text
                            x={x + 73}
                            y={y + 14}
                            textAnchor="end"
                            fill="#F2D184"
                            fontSize={10}
                            fontFamily="monospace"
                            fontWeight={700}
                          >
                            {sensTag}
                          </text>
                        )}

                        {/* Small index/sanskrit sublabel */}
                        {cell.subLabel && cell.kind !== 'tithi' && (
                          <text
                            x={x + 7}
                            y={y + 14}
                            textAnchor="start"
                            fill="#647084"
                            fontSize={9.5}
                            fontFamily="monospace"
                          >
                            {cell.subLabel}
                          </text>
                        )}

                        {/* Primary cell label */}
                        <text
                          x={x + 40}
                          y={occ.length > 0 ? y + 32 : y + 43}
                          textAnchor="middle"
                          fill={
                            cell.kind === 'rashi'
                              ? '#F2D184'
                              : cell.kind === 'tithi'
                                ? '#E8C574'
                                : cell.kind === 'swara'
                                  ? '#CBD5E1'
                                  : '#EAE4D7'
                          }
                          fontSize={
                            cell.kind === 'rashi' || cell.kind === 'tithi'
                              ? 14
                              : 12.5
                          }
                          fontWeight={
                            cell.kind === 'rashi' || cell.kind === 'tithi'
                              ? 700
                              : 600
                          }
                          fontFamily={
                            cell.kind === 'nakshatra'
                              ? 'ui-monospace, monospace'
                              : 'ui-sans-serif, sans-serif'
                          }
                        >
                          {cell.label}
                        </text>

                        {cell.kind === 'tithi' && (
                          <text
                            x={x + 40}
                            y={y + 58}
                            textAnchor="middle"
                            fill="#7D889B"
                            fontSize={9.5}
                          >
                            {cell.subLabel}
                          </text>
                        )}

                        {/* Occupying Planets inside Outer Cells */}
                        {occ.length > 0 && (
                          <g pointerEvents="none">
                            {occ.slice(0, 3).map((pl, idx) => {
                              const offsetX =
                                occ.length === 1
                                  ? 40
                                  : occ.length === 2
                                    ? idx === 0
                                      ? 24
                                      : 56
                                    : 18 + idx * 22;
                              return (
                                <g key={pl.planetId}>
                                  <rect
                                    x={x + offsetX - 13}
                                    y={y + 46}
                                    width={26}
                                    height={18}
                                    rx={3}
                                    fill={
                                      pl.nature === 'Shubha'
                                        ? 'rgba(16, 185, 129, 0.25)'
                                        : 'rgba(239, 68, 68, 0.25)'
                                    }
                                    stroke={
                                      pl.nature === 'Shubha'
                                        ? '#10B981'
                                        : '#EF4444'
                                    }
                                    strokeWidth={1}
                                  />
                                  <text
                                    x={x + offsetX}
                                    y={y + 58.5}
                                    textAnchor="middle"
                                    fill={
                                      pl.nature === 'Shubha'
                                        ? '#A7F3D0'
                                        : '#FECACA'
                                    }
                                    fontSize={9.5}
                                    fontFamily="monospace"
                                    fontWeight={700}
                                  >
                                    {pl.abbr}
                                    {pl.isRetrograde ? 'R' : ''}
                                  </text>
                                </g>
                              );
                            })}
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Active Vedha Ray Lines Layer */}
                  <g pointerEvents="none">
                    {highlightedRayPlanets.map((pl) =>
                      pl.rays
                        .filter((r) => r.isActiveByMotion && r.cells.length > 0)
                        .map((ray) => {
                          const x1 = pl.col * 80 + 40;
                          const y1 = pl.row * 80 + 40;
                          const last = ray.cells[ray.cells.length - 1];
                          const x2 = last.col * 80 + 40;
                          const y2 = last.row * 80 + 40;
                          const isFocused =
                            selectedSbcPlanet !== null ||
                            hoveredSbcCellKey !== null;
                          const stroke =
                            pl.nature === 'Shubha' ? '#10B981' : '#EF4444';
                          return (
                            <g key={`${pl.planetId}-${ray.direction}`}>
                              <line
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke={stroke}
                                strokeWidth={isFocused ? 2.6 : 1.4}
                                strokeOpacity={isFocused ? 0.85 : 0.32}
                                strokeDasharray={
                                  ray.direction === 'sammukha' ? undefined : '5 3'
                                }
                              />
                              <circle
                                cx={x2}
                                cy={y2}
                                r={isFocused ? 4 : 2.5}
                                fill={stroke}
                                fillOpacity={isFocused ? 0.9 : 0.45}
                              />
                            </g>
                          );
                        })
                    )}
                  </g>
                </svg>
              </div>

              {/* Active Planet Ray Inspector Footer */}
              <div className="pt-2.5 border-t border-[#1D2533] text-xs text-[#9DA6B5] flex flex-wrap items-center justify-between gap-2">
                {inspectedSbcPlanetObj ? (
                  <div>
                    <strong className="text-[#F5EFE3]">
                      {inspectedSbcPlanetObj.planetId}
                    </strong>{' '}
                    ({inspectedSbcPlanetObj.nature} ·{' '}
                    {inspectedSbcPlanetObj.isRetrograde
                      ? 'Vakri → Front + Left (Vama)'
                      : 'Direct → Front + Right (Dakshina)'}
                    ) in <span className="text-[#EAE4D7]">{inspectedSbcPlanetObj.cellLabel}</span> —{' '}
                    <span className="text-[#8D97A7]">
                      {inspectedSbcPlanetObj.natureReason}
                    </span>
                  </div>
                ) : (
                  <div>
                    Click or hover any planet or grid cell to isolate its active Vama / Sammukha / Dakshina Vedha rays. Solid line = Front (Sammukha); dashed = Motion diagonal.
                  </div>
                )}
              </div>
            </section>

            {/* Right: 6 Sensitive Tara Points + Natal Rashi/Tithi/Vara Vedha Summary */}
            <div className="xl:col-span-5 space-y-5">
              {/* 6 Sensitive 28-Nakshatra Tara Points */}
              <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                    6 Sensitive 28-Nakshatra Tara Points
                  </h3>
                  <p className="text-[11px] text-[#8D97A7] mt-0.5">
                    Measured from Natal Moon&apos;s 28-star position (including Abhijit). Hover any row to highlight on the Chakra.
                  </p>
                </div>

                <div className="divide-y divide-[#1A2230] text-xs">
                  {sbc.sensitivePoints.map((sp) => (
                    <div
                      key={sp.id}
                      onMouseEnter={() => setHoveredSbcCellKey(sp.cellKey)}
                      onMouseLeave={() => setHoveredSbcCellKey(null)}
                      className="py-2.5 flex items-start justify-between gap-3 hover:bg-[#151C28] px-2 -mx-2 rounded transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-[#D4A853]">
                            +{sp.offsetFromMoon}
                          </span>
                          <span className="font-medium text-[#EAE4D7]">
                            {sp.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8D97A7] mt-0.5">
                          Star: <span className="text-[#C8CFD9]">{sp.nakshatraName}</span>
                          {sp.occupants.length > 0 && (
                            <>
                              {' · '}Occ:{' '}
                              {sp.occupants
                                .map((o) => PLANET_META[o.planetId].abbr)
                                .join(', ')}
                            </>
                          )}
                        </div>
                        {(sp.shubhaHits.length > 0 || sp.papaHits.length > 0) && (
                          <div className="text-[11px] font-mono mt-1 flex flex-wrap gap-x-3">
                            {sp.shubhaHits.length > 0 && (
                              <span className="text-[#6EE7B7]">
                                Shubha:{' '}
                                {sp.shubhaHits
                                  .map((h) => PLANET_META[h.planetId].abbr)
                                  .join(', ')}
                              </span>
                            )}
                            {sp.papaHits.length > 0 && (
                              <span className="text-[#FCA5A5]">
                                Papa:{' '}
                                {sp.papaHits
                                  .map((h) => PLANET_META[h.planetId].abbr)
                                  .join(', ')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <span
                        className={`font-mono text-[11px] font-semibold shrink-0 ${getSbcStatusTone(
                          sp.status
                        )}`}
                      >
                        {sp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Natal Lagna Rashi, Moon Rashi, Tithi & Vara Vedha */}
              <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
                <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                  Natal Rashi, Tithi &amp; Vara Vedha
                </h3>
                <div className="divide-y divide-[#1A2230] text-xs">
                  {sbc.natalAnchors.map((anc) => (
                    <div
                      key={anc.id}
                      onMouseEnter={() => setHoveredSbcCellKey(anc.cellKey)}
                      onMouseLeave={() => setHoveredSbcCellKey(null)}
                      className="py-2.5 flex items-start justify-between gap-3 hover:bg-[#151C28] px-2 -mx-2 rounded transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="text-[#EAE4D7] font-medium">
                          {anc.label}
                        </div>
                        <div className="text-[11px] text-[#9DA6B5] mt-0.5">
                          {anc.value}
                        </div>
                        {(anc.shubhaHits.length > 0 || anc.papaHits.length > 0) && (
                          <div className="text-[11px] font-mono mt-1 flex flex-wrap gap-x-3">
                            {anc.shubhaHits.length > 0 && (
                              <span className="text-[#6EE7B7]">
                                Shubha:{' '}
                                {anc.shubhaHits
                                  .map((id) => PLANET_META[id].abbr)
                                  .join(', ')}
                              </span>
                            )}
                            {anc.papaHits.length > 0 && (
                              <span className="text-[#FCA5A5]">
                                Papa:{' '}
                                {anc.papaHits
                                  .map((id) => PLANET_META[id].abbr)
                                  .join(', ')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <span
                        className={`font-mono text-[11px] font-semibold shrink-0 ${getSbcStatusTone(
                          anc.status
                        )}`}
                      >
                        {anc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-TAB 3: 3-RING SUDARSHANA CHAKRA (A21)                              */}
      {/* ===================================================================== */}
      {subTab === 'sudarshana' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left: 3-Ring Concentric SVG Wheel */}
            <section className="xl:col-span-7 bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-base sm:text-lg font-semibold text-[#F5EFE3]">
                    3-Ring Sudarshana Chakra (A21) — {sudarshana.basisLabel}
                  </h3>
                  <p className="text-xs text-[#9DA6B5]">
                    Inner: {sudarshana.innerRingLabel} · Middle: Chandra (Moon) · Outer: Surya (Sun)
                  </p>
                </div>

                {/* Highlight Mode Toggle */}
                <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'year', label: 'Year' },
                      { id: 'month', label: 'Month' },
                      { id: 'day', label: 'Day' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSudarshanaFocus(opt.id)}
                      className={`px-2.5 py-1 rounded transition-colors ${
                        sudarshanaFocus === opt.id
                          ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/45'
                          : 'text-[#8D97A7] hover:text-[#EAE4D7] border border-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Divisional & Special Chart Basis Selector (D1–D60 + Arudha AL + Karakamsha KL) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1D2533]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { label: 'D1', basis: { kind: 'varga', division: 1 } as SudarshanaBasis },
                      { label: 'D9', basis: { kind: 'varga', division: 9 } as SudarshanaBasis },
                      { label: 'D10', basis: { kind: 'varga', division: 10 } as SudarshanaBasis },
                      { label: 'D60', basis: { kind: 'varga', division: 60 } as SudarshanaBasis },
                      { label: 'Arudha (AL)', basis: { kind: 'arudha' } as SudarshanaBasis },
                      { label: 'Karakamsha (KL)', basis: { kind: 'karakamsha' } as SudarshanaBasis },
                    ] as const
                  ).map((btn) => {
                    const active =
                      btn.basis.kind === sudarshanaBasis.kind &&
                      (btn.basis.kind !== 'varga' ||
                        (sudarshanaBasis.kind === 'varga' &&
                          btn.basis.division === sudarshanaBasis.division));
                    return (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => setSudarshanaBasis(btn.basis)}
                        className={`px-2.5 py-1 rounded border text-[11px] font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[#D4A853]/20 border-[#D4A853]/55 text-[#F2D184]'
                            : 'bg-[#0D1119] border-[#263042] text-[#9DA6B5] hover:text-[#F5EFE3] hover:border-[#36445C]'
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>

                <select
                  aria-label="Select Divisional Chart D1 to D60 for Sudarshana Chakra"
                  value={
                    sudarshanaBasis.kind === 'varga'
                      ? String(sudarshanaBasis.division)
                      : sudarshanaBasis.kind
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === 'arudha') {
                      setSudarshanaBasis({ kind: 'arudha' });
                    } else if (v === 'karakamsha') {
                      setSudarshanaBasis({ kind: 'karakamsha' });
                    } else {
                      setSudarshanaBasis({ kind: 'varga', division: Number(v) });
                    }
                  }}
                  className="bg-[#0D1119] border border-[#283244] rounded-md px-2.5 py-1 text-xs font-mono text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
                >
                  <optgroup label="16 Shodashavargas (Ancient)">
                    {SHODASHAVARGA_DIVISIONS.map((d) => {
                      const m = getVargaMeta(d);
                      return (
                        <option key={`sd-sh-${d}`} value={String(d)}>
                          {m.code} · {m.name}
                        </option>
                      );
                    })}
                  </optgroup>
                  <optgroup label="Special Bases">
                    <option value="arudha">AL · Arudha Lagna</option>
                    <option value="karakamsha">KL · Karakamsha (D9 AK)</option>
                  </optgroup>
                  <optgroup label="All Divisions (D1–D60)">
                    {Array.from({ length: 60 }, (_, idx) => idx + 1).map((d) => {
                      const m = getVargaMeta(d);
                      return (
                        <option key={`sd-all-${d}`} value={String(d)}>
                          {m.code} · {m.name}
                        </option>
                      );
                    })}
                  </optgroup>
                </select>
              </div>

              <div className="w-full max-w-[540px] mx-auto">
                <svg
                  viewBox="0 0 640 640"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label="Three-ring Sudarshana Chakra showing Lagna, Moon, and Sun houses"
                >
                  <circle
                    cx={320}
                    cy={320}
                    r={308}
                    fill="#0B0E14"
                    stroke="#242E3F"
                    strokeWidth={1.2}
                  />

                  {/* Render 3 concentric rings (Outer=Sun, Middle=Moon, Inner=Lagna) */}
                  {(
                    [
                      {
                        key: 'sun',
                        ring: sudarshana.sunRing,
                        rIn: 218,
                        rOut: 288,
                        baseFill: '#101622',
                      },
                      {
                        key: 'moon',
                        ring: sudarshana.moonRing,
                        rIn: 148,
                        rOut: 218,
                        baseFill: '#121A28',
                      },
                      {
                        key: 'lagna',
                        ring: sudarshana.lagnaRing,
                        rIn: 78,
                        rOut: 148,
                        baseFill: '#151F30',
                      },
                    ] as ReadonlyArray<{
                      key: string;
                      ring: SudarshanaSector[];
                      rIn: number;
                      rOut: number;
                      baseFill: string;
                    }>
                  ).map((layer) =>
                    layer.ring.map((sector) => {
                      const h = sector.house;
                      const startAngle = (h - 1) * 30 - 15;
                      const endAngle = startAngle + 30;
                      const midAngle = startAngle + 15;

                      const isYear =
                        (sudarshanaFocus === 'all' || sudarshanaFocus === 'year') &&
                        sudarshana.yearProgression.activeHouse === h;
                      const isMonth =
                        (sudarshanaFocus === 'all' || sudarshanaFocus === 'month') &&
                        sudarshana.monthProgression.activeHouse === h;
                      const isDay =
                        (sudarshanaFocus === 'all' || sudarshanaFocus === 'day') &&
                        sudarshana.dayProgression.activeHouse === h;
                      const isHover = hoveredSudarshanaHouse === h;

                      let fill = layer.baseFill;
                      if (isYear) fill = 'rgba(212, 168, 83, 0.24)';
                      else if (isMonth) fill = 'rgba(56, 189, 248, 0.17)';
                      else if (isDay) fill = 'rgba(16, 185, 129, 0.17)';
                      if (isHover) fill = 'rgba(212, 168, 83, 0.30)';

                      const signPt = polarToCartesian(
                        320,
                        320,
                        layer.rOut - 14,
                        midAngle
                      );
                      const planetsPt = polarToCartesian(
                        320,
                        320,
                        (layer.rIn + layer.rOut) / 2 - 4,
                        midAngle
                      );

                      const planetText = sector.planets
                        .map((p) => `${p.abbr}${p.isRetrograde ? 'R' : ''}`)
                        .join(' ');

                      // Split long planet lists into 2 lines so nothing clips
                      const pLine1 = sector.planets
                        .slice(0, 2)
                        .map((p) => `${p.abbr}${p.isRetrograde ? 'R' : ''}`)
                        .join(' ');
                      const pLine2 = sector.planets
                        .slice(2, 5)
                        .map((p) => `${p.abbr}${p.isRetrograde ? 'R' : ''}`)
                        .join(' ');

                      return (
                        <g
                          key={`${layer.key}-${h}`}
                          onMouseEnter={() => setHoveredSudarshanaHouse(h)}
                          onMouseLeave={() => setHoveredSudarshanaHouse(null)}
                          className="cursor-pointer"
                        >
                          <title>
                            {`House ${h} (${layer.key.toUpperCase()}): ${sector.signName}${
                              planetText ? ` — ${planetText}` : ''
                            }`}
                          </title>
                          <path
                            d={buildAnnularSectorPath(
                              320,
                              320,
                              layer.rIn,
                              layer.rOut,
                              startAngle,
                              endAngle
                            )}
                            fill={fill}
                            stroke={
                              isYear
                                ? '#D4A853'
                                : isMonth
                                  ? '#38BDF8'
                                  : isDay
                                    ? '#10B981'
                                    : '#243044'
                            }
                            strokeWidth={isYear || isMonth || isDay ? 1.5 : 0.9}
                          />
                          <text
                            x={signPt.x}
                            y={signPt.y + 3}
                            textAnchor="middle"
                            fill="#8E9BB0"
                            fontSize={9.5}
                            fontFamily="monospace"
                          >
                            {sector.signAbbr}
                          </text>
                          {pLine1 && (
                            <text
                              x={planetsPt.x}
                              y={pLine2 ? planetsPt.y - 1 : planetsPt.y + 4}
                              textAnchor="middle"
                              fill="#F5EFE3"
                              fontSize={layer.key === 'lagna' ? 9.5 : 10.5}
                              fontFamily="monospace"
                              fontWeight={700}
                            >
                              {pLine1}
                            </text>
                          )}
                          {pLine2 && (
                            <text
                              x={planetsPt.x}
                              y={planetsPt.y + 11}
                              textAnchor="middle"
                              fill="#E8C574"
                              fontSize={layer.key === 'lagna' ? 9 : 10}
                              fontFamily="monospace"
                              fontWeight={700}
                            >
                              {pLine2}
                            </text>
                          )}
                        </g>
                      );
                    })
                  )}

                  {/* Outer House Numbers H1..H12 */}
                  {Array.from({ length: 12 }, (_, idx) => {
                    const h = idx + 1;
                    const pt = polarToCartesian(320, 320, 299, idx * 30);
                    const activeY = sudarshana.yearProgression.activeHouse === h;
                    const activeM = sudarshana.monthProgression.activeHouse === h;
                    const activeD = sudarshana.dayProgression.activeHouse === h;
                    return (
                      <text
                        key={`hlabel-${h}`}
                        x={pt.x}
                        y={pt.y + 4}
                        textAnchor="middle"
                        fill={
                          activeY
                            ? '#F2D184'
                            : activeM
                              ? '#38BDF8'
                              : activeD
                                ? '#6EE7B7'
                                : '#7D889B'
                        }
                        fontSize={11}
                        fontFamily="monospace"
                        fontWeight={activeY || activeM || activeD ? 700 : 500}
                      >
                        H{h}
                      </text>
                    );
                  })}

                  {/* Center Hub */}
                  <circle
                    cx={320}
                    cy={320}
                    r={77}
                    fill="#0E131C"
                    stroke="#D4A853"
                    strokeOpacity={0.5}
                    strokeWidth={1.2}
                  />
                  <text
                    x={320}
                    y={296}
                    textAnchor="middle"
                    fill="#D4A853"
                    fontSize={10.5}
                    fontWeight={700}
                    letterSpacing={1.2}
                  >
                    SUDARSHANA · {sudarshana.basisCode}
                  </text>
                  <text
                    x={320}
                    y={316}
                    textAnchor="middle"
                    fill="#EAE4D7"
                    fontSize={10}
                    fontFamily="monospace"
                  >
                    In: {sudarshana.innerRingShort} · Mid: Mo · Out: Su
                  </text>
                  <text
                    x={320}
                    y={336}
                    textAnchor="middle"
                    fill="#F2D184"
                    fontSize={11}
                    fontFamily="monospace"
                    fontWeight={700}
                  >
                    Y: H{sudarshana.yearProgression.activeHouse} · M: H
                    {sudarshana.monthProgression.activeHouse} · D: H
                    {sudarshana.dayProgression.activeHouse}
                  </text>
                  <text
                    x={320}
                    y={354}
                    textAnchor="middle"
                    fill="#8D97A7"
                    fontSize={9.5}
                    fontFamily="monospace"
                  >
                    {sudarshana.isPreBirth
                      ? 'Pre-Birth Date'
                      : `Age ${sudarshana.ageYears.toFixed(2)}y`}
                  </text>
                </svg>
              </div>

              <div className="pt-2 border-t border-[#1D2533] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8D97A7]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[#F2D184]">Gold = Year House</span>
                  <span className="text-[#38BDF8]">Blue = Month House</span>
                  <span className="text-[#6EE7B7]">Green = Day House</span>
                </div>
                <span className="font-mono">
                  1 Sign/Yr · 1 Sign/Mo · 1 Sign/2.5d
                </span>
              </div>
            </section>

            {/* Right: Interactive Year / Month / Day Sudarshana Dasha Progression Card */}
            <div className="xl:col-span-5 space-y-5">
              <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                    Sudarshana Dasha Progression
                  </h3>
                  <p className="text-xs text-[#9DA6B5] mt-0.5">
                    Active Year, Month, and Day progressed houses for{' '}
                    <span className="font-mono text-[#EAE4D7]">{transitDate}</span>
                    {sudarshana.isPreBirth
                      ? ' (clamped to Birth Year 1)'
                      : ` (Age ${sudarshana.ageYears.toFixed(2)} solar years)`}
                    .
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      prog: sudarshana.yearProgression,
                      title: `Year Progression (Year #${sudarshana.yearProgression.runningNumber})`,
                      rate: '1 Sign / Solar Year',
                      accent: 'border-l-[#D4A853]',
                      titleTone: 'text-[#F2D184]',
                      focusKey: 'year' as const,
                    },
                    {
                      prog: sudarshana.monthProgression,
                      title: `Month Progression (Month #${sudarshana.monthProgression.runningNumber} of 12)`,
                      rate: '1 Sign / Month (~30.4d)',
                      accent: 'border-l-[#38BDF8]',
                      titleTone: 'text-[#38BDF8]',
                      focusKey: 'month' as const,
                    },
                    {
                      prog: sudarshana.dayProgression,
                      title: `Day Progression (Slice #${sudarshana.dayProgression.runningNumber} of 12)`,
                      rate: '1 Sign / ~2.54 Days',
                      accent: 'border-l-[#10B981]',
                      titleTone: 'text-[#6EE7B7]',
                      focusKey: 'day' as const,
                    },
                  ].map((item) => (
                    <div
                      key={item.focusKey}
                      onMouseEnter={() =>
                        setHoveredSudarshanaHouse(item.prog.activeHouse)
                      }
                      onMouseLeave={() => setHoveredSudarshanaHouse(null)}
                      onClick={() => setSudarshanaFocus(item.focusKey)}
                      className={`bg-[#0D1119] border border-[#1E2736] border-l-2 ${item.accent} rounded-md p-3.5 space-y-2 cursor-pointer hover:border-[#2E3A4E] transition-colors`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-semibold ${item.titleTone}`}>
                          {item.title}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#F5EFE3]">
                          House {item.prog.activeHouse}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#8D97A7] flex flex-wrap justify-between gap-1">
                        <span>{item.prog.spanLabel}</span>
                        <span>{item.rate}</span>
                      </div>
                      <div className="pt-1.5 border-t border-[#1A2230] grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-[10px] uppercase text-[#7D889B]">
                            {sudarshana.innerRingLabel}
                          </div>
                          <div className="text-[#EAE4D7] font-medium">
                            {item.prog.lagnaSignName}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-[#7D889B]">
                            Moon Ring
                          </div>
                          <div className="text-[#EAE4D7] font-medium">
                            {item.prog.moonSignName}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-[#7D889B]">
                            Sun Ring
                          </div>
                          <div className="text-[#EAE4D7] font-medium">
                            {item.prog.sunSignName}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 12-House 3-Ring Alignment Reference Table */}
              <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-sm font-semibold text-[#F5EFE3]">
                    3-Ring House Alignment (H1–H12)
                  </h3>
                  <span className="font-mono text-[11px] text-[#D4A853]">
                    {sudarshana.basisCode}
                  </span>
                </div>
                <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                        <th className="sticky left-0 z-10 bg-[#0D1119] py-2 pl-2.5 pr-2 font-medium">
                          House
                        </th>
                        <th className="py-2 px-2 font-medium">{sudarshana.innerRingLabel}</th>
                        <th className="py-2 px-2 font-medium">Moon Ring</th>
                        <th className="py-2 pl-2 pr-2.5 font-medium">Sun Ring</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2230]">
                      {Array.from({ length: 12 }, (_, i) => {
                        const h = i + 1;
                        const lSec = sudarshana.lagnaRing[i];
                        const mSec = sudarshana.moonRing[i];
                        const sSec = sudarshana.sunRing[i];
                        const isActiveY =
                          sudarshana.yearProgression.activeHouse === h;
                        const isActiveM =
                          sudarshana.monthProgression.activeHouse === h;
                        const isActiveD =
                          sudarshana.dayProgression.activeHouse === h;
                        return (
                          <tr
                            key={h}
                            onMouseEnter={() => setHoveredSudarshanaHouse(h)}
                            onMouseLeave={() => setHoveredSudarshanaHouse(null)}
                            className={
                              isActiveY
                                ? 'bg-[#D4A853]/12'
                                : isActiveM
                                  ? 'bg-[#38BDF8]/10'
                                  : isActiveD
                                    ? 'bg-[#10B981]/10'
                                    : 'hover:bg-[#151C28]'
                            }
                          >
                            <td className="sticky left-0 z-10 bg-[#11161F] py-1.5 pl-2.5 pr-2 font-mono tabular-nums whitespace-nowrap text-[#F2D184]">
                              H{h}
                              {isActiveY && (
                                <span className="ml-1 text-[10px] text-[#F2D184]">
                                  Y
                                </span>
                              )}
                              {isActiveM && (
                                <span className="ml-1 text-[10px] text-[#38BDF8]">
                                  M
                                </span>
                              )}
                              {isActiveD && (
                                <span className="ml-1 text-[10px] text-[#6EE7B7]">
                                  D
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 whitespace-nowrap text-[#C8CFD9]">
                              {lSec.signAbbr}{' '}
                              <span className="font-mono text-[#F5EFE3]">
                                {lSec.planets.map((p) => p.abbr).join(' ')}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 whitespace-nowrap text-[#C8CFD9]">
                              {mSec.signAbbr}{' '}
                              <span className="font-mono text-[#F5EFE3]">
                                {mSec.planets.map((p) => p.abbr).join(' ')}
                              </span>
                            </td>
                            <td className="py-1.5 pl-2 pr-2.5 whitespace-nowrap text-[#C8CFD9]">
                              {sSec.signAbbr}{' '}
                              <span className="font-mono text-[#F5EFE3]">
                                {sSec.planets.map((p) => p.abbr).join(' ')}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>

          {/* Compact 12 Bhava Arudhas (AL–UL) Reference Table near Sudarshana */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-serif text-sm font-semibold text-[#F5EFE3]">
                  12 Bhava Arudha Positions (AL / A1 – UL / A12)
                </h4>
                <p className="text-[11px] text-[#8D97A7]">
                  BPHS Arudha Padas with 1st/7th exception (+10 shift) and sign occupants
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#F2D184]">
                AL: {detailedArudhas[0].arudhaSignName} · UL:{' '}
                {detailedArudhas[11].arudhaSignName}
              </span>
            </div>
            <div className="overflow-x-auto overscroll-x-contain rounded-md border border-[#1E2736]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1119] border-b border-[#1E2736] text-[10px] uppercase tracking-wider text-[#7D889B]">
                    <th className="py-2 pl-3 pr-2 font-medium">Pada</th>
                    <th className="py-2 px-2 font-medium">House Sign</th>
                    <th className="py-2 px-2 font-medium">Lord → Sign</th>
                    <th className="py-2 px-2 font-medium">Arudha Sign</th>
                    <th className="py-2 pl-2 pr-3 font-medium text-right">
                      Occupants
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2230]">
                  {detailedArudhas.map((row) => (
                    <tr
                      key={row.house}
                      title={row.exceptionNote}
                      className={
                        row.isPrimaryPada
                          ? 'bg-[#D4A853]/[0.06] hover:bg-[#D4A853]/10'
                          : 'hover:bg-[#151C28]'
                      }
                    >
                      <td className="py-1.5 pl-3 pr-2 whitespace-nowrap font-mono">
                        <span
                          className={
                            row.isPrimaryPada
                              ? 'text-[#F2D184] font-semibold'
                              : 'text-[#D4A853] font-semibold'
                          }
                        >
                          {row.code}
                        </span>
                        <span className="text-[#7D889B] ml-1.5 text-[10.5px]">
                          H{row.house}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 whitespace-nowrap text-[#C8CFD9]">
                        {row.houseSignName}
                      </td>
                      <td className="py-1.5 px-2 whitespace-nowrap text-[#9DA6B5]">
                        <strong className="text-[#EAE4D7] font-medium">
                          {row.lord}
                        </strong>{' '}
                        in {row.lordSignAbbr} (H{row.lordHouseFromLagna})
                      </td>
                      <td className="py-1.5 px-2 whitespace-nowrap">
                        <span
                          className={
                            row.isPrimaryPada
                              ? 'text-[#F2D184] font-medium'
                              : 'text-[#F5EFE3]'
                          }
                        >
                          {row.arudhaSignName}
                        </span>{' '}
                        <span className="font-mono text-[10.5px] text-[#7D889B]">
                          (H{row.arudhaHouseFromLagna})
                        </span>
                        {row.exceptionApplied && (
                          <span className="ml-1 font-mono text-[10px] text-amber-300">
                            +10
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 pl-2 pr-3 text-right font-mono text-[11px] whitespace-nowrap text-[#C8CFD9]">
                        {row.occupants.length === 0
                          ? '—'
                          : row.occupants
                              .map((o) => `${o.abbr}${o.isRetrograde ? '®' : ''}`)
                              .join(' ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
