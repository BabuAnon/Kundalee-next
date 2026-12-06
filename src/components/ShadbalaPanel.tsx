import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  BalaAnalysisResult,
  BhavaBalaMode,
  PlanetShadbalaRow,
  SubalTier,
} from '../engine/balaEngine';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  formatDM,
} from '../engine/suryaSiddhanta';

interface ShadbalaPanelProps {
  chart: ChartCalculationResult;
  bala: BalaAnalysisResult;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

type ShadbalaTableMode = 'standard' | 'shodashvargiya';
type BhavaSortMode = 'house' | 'rank';

const HOUSE_KEYWORDS: ReadonlyArray<string> = [
  'Tanu · Self',
  'Dhana · Wealth',
  'Sahaja · Courage',
  'Sukha · Home',
  'Putra · Intellect',
  'Ari · Obstacles',
  'Yuvati · Partner',
  'Randhra · Longevity',
  'Dharma · Fortune',
  'Karma · Career',
  'Labha · Gains',
  'Vyaya · Liberation',
];

function formatNum(val: number, digits = 1): string {
  return val.toFixed(digits);
}

function formatSigned(val: number, digits = 1): string {
  if (Math.abs(val) < 0.05) return (0).toFixed(digits);
  return `${val > 0 ? '+' : ''}${val.toFixed(digits)}`;
}

function getSubalTierStyle(tier: SubalTier): {
  text: string;
  bg: string;
  border: string;
} {
  switch (tier) {
    case 'Atibali':
      return {
        text: 'text-emerald-300',
        bg: 'bg-emerald-500/14',
        border: 'border-emerald-500/35',
      };
    case 'Bali':
      return {
        text: 'text-teal-300',
        bg: 'bg-teal-500/12',
        border: 'border-teal-500/30',
      };
    case 'Madhyamabali':
      return {
        text: 'text-[#F2D184]',
        bg: 'bg-[#D4A853]/12',
        border: 'border-[#D4A853]/30',
      };
    case 'Alpabali':
      return {
        text: 'text-amber-300',
        bg: 'bg-amber-500/12',
        border: 'border-amber-500/30',
      };
    case 'Nirbala':
      return {
        text: 'text-rose-300',
        bg: 'bg-rose-500/14',
        border: 'border-rose-500/35',
      };
  }
}

function getAshtagatiColor(name: PlanetShadbalaRow['ashtagati']['name']): string {
  switch (name) {
    case 'Vakra':
      return 'text-[#E07A5F] font-semibold';
    case 'Anuvakra':
      return 'text-amber-300';
    case 'Shighratara':
      return 'text-emerald-300';
    case 'Shighra':
    case 'Madhya':
      return 'text-[#D8D2C5]';
    case 'Kutila':
      return 'text-amber-200';
    case 'Manda':
    case 'Mandatara':
      return 'text-[#8E99AC]';
  }
}

function getVargaDignityColor(dignity: string): string {
  if (dignity === 'Moolatrikona') return 'text-[#F2D184] font-semibold';
  if (dignity === 'Own') return 'text-emerald-300 font-semibold';
  if (dignity === 'Adhimitra' || dignity === 'Mitra') return 'text-teal-300';
  if (dignity === 'Sama') return 'text-[#9DA6B5]';
  return 'text-rose-300/90';
}

export const ShadbalaPanel: React.FC<ShadbalaPanelProps> = ({
  chart,
  bala,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [tableMode, setTableMode] = useState<ShadbalaTableMode>('standard');
  const [showFullBreakdown, setShowFullBreakdown] = useState<boolean>(false);
  const [expandedPlanet, setExpandedPlanet] = useState<PlanetId | null>(null);
  const [bhavaMode, setBhavaMode] = useState<BhavaBalaMode>('vinayjha');
  const [bhavaSort, setBhavaSort] = useState<BhavaSortMode>('house');
  const [finalBalaSort, setFinalBalaSort] = useState<'rank' | 'planet'>('rank');

  const sortedFinalBala =
    finalBalaSort === 'planet'
      ? bala.finalBala
      : [...bala.finalBala].sort((a, b) => a.rank - b.rank);

  const isAdjusted = tableMode === 'shodashvargiya';
  const isVinayJhaBhava = bhavaMode === 'vinayjha';

  const activeStrongestBhava = isVinayJhaBhava
    ? bala.strongestBhava
    : bala.strongestBhavaClassical;
  const activeWeakestBhava = isVinayJhaBhava
    ? bala.weakestBhava
    : bala.weakestBhavaClassical;

  const sortedBhavas =
    bhavaSort === 'house'
      ? bala.bhavas
      : [...bala.bhavas].sort((a, b) =>
          isVinayJhaBhava
            ? a.rank - b.rank
            : a.classicalRank - b.classicalRank
        );

  const bhavaTotals = bala.bhavas.map((b) =>
    isVinayJhaBhava ? b.totalVirupas : b.classicalTotalVirupas
  );
  const maxBhavaVirupas = Math.max(1, ...bhavaTotals);
  const minBhavaVirupas = Math.min(0, ...bhavaTotals);
  const bhavaSpan = Math.max(1, maxBhavaVirupas - minBhavaVirupas);

  const toggleExpandPlanet = (pid: PlanetId) => {
    setExpandedPlanet((prev) => (prev === pid ? null : pid));
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Strength Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div
          onMouseEnter={() => onHoverPlanet(bala.strongestPlanet.planetId)}
          onMouseLeave={() => onHoverPlanet(null)}
          className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3"
        >
          <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
            Strongest Graha
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-serif text-lg font-semibold text-[#F5EFE3]">
              {bala.strongestPlanet.planetId}
            </span>
            <span className="font-mono tabular-nums text-sm font-semibold text-emerald-300">
              {formatNum(bala.strongestPlanet.totalVirupas, 1)} V
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#8994A7] font-mono tabular-nums">
            <span>{formatNum(bala.strongestPlanet.totalRupas, 2)} Rupas</span>
            <span>
              {formatNum(bala.strongestPlanet.subalPercent, 1)}% ·{' '}
              {bala.strongestPlanet.subalTier}
            </span>
          </div>
        </div>

        <div
          onMouseEnter={() => onHoverPlanet(bala.weakestPlanet.planetId)}
          onMouseLeave={() => onHoverPlanet(null)}
          className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3"
        >
          <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
            Weakest Graha
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-serif text-lg font-semibold text-[#F5EFE3]">
              {bala.weakestPlanet.planetId}
            </span>
            <span className="font-mono tabular-nums text-sm font-semibold text-rose-300">
              {formatNum(bala.weakestPlanet.totalVirupas, 1)} V
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#8994A7] font-mono tabular-nums">
            <span>{formatNum(bala.weakestPlanet.totalRupas, 2)} Rupas</span>
            <span>
              {formatNum(bala.weakestPlanet.subalPercent, 1)}% ·{' '}
              {bala.weakestPlanet.subalTier}
            </span>
          </div>
        </div>

        <div className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3">
          <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
            Strongest Bhava (Rank #1)
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-serif text-lg font-semibold text-[#F5EFE3]">
              H{activeStrongestBhava.house} · {activeStrongestBhava.signName}
            </span>
            <span className="font-mono tabular-nums text-sm font-semibold text-emerald-300">
              {isVinayJhaBhava
                ? activeStrongestBhava.totalVirupas
                : activeStrongestBhava.classicalTotalVirupas}{' '}
              V
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#8994A7] font-mono tabular-nums">
            <span>Lord: {activeStrongestBhava.lord}</span>
            <span>
              {formatNum(
                isVinayJhaBhava
                  ? activeStrongestBhava.totalRupas
                  : activeStrongestBhava.classicalTotalRupas,
                2
              )}{' '}
              Rupas
            </span>
          </div>
        </div>

        <div className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3">
          <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
            Weakest Bhava (Rank #12)
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-serif text-lg font-semibold text-[#F5EFE3]">
              H{activeWeakestBhava.house} · {activeWeakestBhava.signName}
            </span>
            <span className="font-mono tabular-nums text-sm font-semibold text-rose-300">
              {isVinayJhaBhava
                ? activeWeakestBhava.totalVirupas
                : activeWeakestBhava.classicalTotalVirupas}{' '}
              V
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#8994A7] font-mono tabular-nums">
            <span>Lord: {activeWeakestBhava.lord}</span>
            <span>
              {formatNum(
                isVinayJhaBhava
                  ? activeWeakestBhava.totalRupas
                  : activeWeakestBhava.classicalTotalRupas,
                2
              )}{' '}
              Rupas
            </span>
          </div>
        </div>
      </section>

      {/* Main 7-Planet Shadbala Table */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
              Shadbala, Ashtagati &amp; Ishta–Kashta Phala
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              {isAdjusted
                ? 'Vinay Jha Shodashvargiya-adjusted Shadbala (replaces 7-Varga Saptavargaja with 16-Varga equivalent across D1–D60)'
                : 'Exact Vinay Jha Kundalee (A04 · A07 · A08 · A38) six-fold strength in Virupas & Rupas · Click any row to inspect Sthana & Kala Virupas'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Standard vs Shodashvargiya Adjusted Toggle */}
            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Shadbala calculation basis"
            >
              <button
                type="button"
                onClick={() => setTableMode('standard')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  !isAdjusted
                    ? 'bg-[#D4A853] text-[#0B0E14]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                Standard (7-Varga)
              </button>
              <button
                type="button"
                onClick={() => setTableMode('shodashvargiya')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  isAdjusted
                    ? 'bg-[#D4A853] text-[#0B0E14]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                Shodashvargiya (16-Varga)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowFullBreakdown((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                showFullBreakdown
                  ? 'bg-[#D4A853]/16 border-[#D4A853]/45 text-[#F2D184]'
                  : 'bg-[#171E2B] border-[#2C374A] text-[#C8D0DC] hover:border-[#D4A853]/50'
              }`}
            >
              {showFullBreakdown
                ? 'Hide Sthana & Kala Matrix'
                : 'Sthana & Kala Breakdown'}
            </button>
          </div>
        </div>

        {/* Main 7-Planet Shadbala Grid */}
        <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                <th className="py-2.5 pl-4 pr-3 font-medium sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[140px]">
                  Graha
                </th>
                <th className="py-2.5 px-2.5 text-right font-medium">Sthana</th>
                <th className="py-2.5 px-2.5 text-right font-medium">Dig</th>
                <th className="py-2.5 px-2.5 text-right font-medium">Kala</th>
                <th className="py-2.5 px-2.5 text-right font-medium">Cheshta</th>
                <th className="py-2.5 px-2.5 text-right font-medium">Naisarg.</th>
                <th className="py-2.5 px-2.5 text-right font-medium">Drik</th>
                {isAdjusted && (
                  <th
                    className="py-2.5 px-2.5 text-right font-medium text-[#D4A853]"
                    title="(Shodashvargaja × 7/16) − Saptavargaja"
                  >
                    16V Δ
                  </th>
                )}
                <th className="py-2.5 px-3 text-right font-medium text-[#EAE4D7]">
                  {isAdjusted ? 'Adj. Total' : 'Total (V / R)'}
                </th>
                <th className="py-2.5 px-3 text-left font-medium">Subal % · Tier</th>
                <th className="py-2.5 px-2.5 text-right font-medium">Ayana</th>
                <th className="py-2.5 px-3 text-left font-medium">
                  Ashtagati (Gati)
                </th>
                <th className="py-2.5 pl-2.5 pr-4 text-right font-medium">
                  Ishta / Kashta
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171E2B]">
              {bala.planets.map((row) => {
                const isHovered = hoveredPlanet === row.planetId;
                const isExpanded = expandedPlanet === row.planetId;
                const activeTotal = isAdjusted
                  ? row.adjustedTotalVirupas
                  : row.totalVirupas;
                const activeRupas = isAdjusted
                  ? row.adjustedTotalRupas
                  : row.totalRupas;
                const activeSubal = isAdjusted
                  ? row.adjustedSubalPercent
                  : row.subalPercent;
                const activeTier = isAdjusted
                  ? row.adjustedSubalTier
                  : row.subalTier;
                const activeRank = isAdjusted ? row.adjustedRank : row.rank;
                const tierStyle = getSubalTierStyle(activeTier);
                const colSpan = isAdjusted ? 13 : 12;

                return (
                  <React.Fragment key={row.planetId}>
                    <tr
                      onClick={() => toggleExpandPlanet(row.planetId)}
                      onMouseEnter={() => onHoverPlanet(row.planetId)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className={`cursor-pointer transition-colors ${
                        isHovered || isExpanded
                          ? 'bg-[#18202E]'
                          : 'hover:bg-[#151C28]'
                      }`}
                    >
                      {/* Sticky Planet Column */}
                      <td
                        className={`py-2.5 pl-4 pr-3 sticky left-0 z-10 border-r border-[#1A2230] transition-colors ${
                          isHovered || isExpanded
                            ? 'bg-[#18202E]'
                            : 'bg-[#11161F]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[#6F7C91] shrink-0">
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#D4A853]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#D4A853] w-5 shrink-0">
                            {row.abbr}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-[#F2ECE0]">
                                {row.planetId}
                              </span>
                              {row.isRetrograde && (
                                <span className="font-mono text-[10px] text-[#E07A5F]">
                                  (R)
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#7D889B] font-mono tabular-nums">
                              Rank #{activeRank} · H{row.bhavaHouse}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#D8D2C5]">
                        {formatNum(row.sthana.total, 1)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#D8D2C5]">
                        {formatNum(row.dig, 1)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#D8D2C5]">
                        {formatNum(row.kala.total, 1)}
                      </td>
                      <td
                        className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#D8D2C5]"
                        title={
                          row.planetId === 'Sun'
                            ? `2 × Ayana (${row.kala.ayanaBase}) = ${row.kala.ayana}`
                            : row.planetId === 'Moon'
                              ? `Undoubled Paksha (e / 3 = ${formatNum(row.cheshtaRaw, 1)})`
                              : `Motion ${formatNum(row.cheshtaRaw, 1)} + Ayana ${row.kala.ayanaBase}`
                        }
                      >
                        {formatNum(row.cheshta, 1)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#A6B0C2]">
                        {formatNum(row.naisargika, 2)}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                          row.drik > 0.05
                            ? 'text-emerald-300'
                            : row.drik < -0.05
                              ? 'text-rose-300'
                              : 'text-[#8E99AC]'
                        }`}
                      >
                        {formatSigned(row.drik, 1)}
                      </td>

                      {isAdjusted && (
                        <td
                          className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                            row.sthana.varga16Delta > 0.05
                              ? 'text-emerald-300'
                              : row.sthana.varga16Delta < -0.05
                                ? 'text-rose-300'
                                : 'text-[#8E99AC]'
                          }`}
                        >
                          {formatSigned(row.sthana.varga16Delta, 1)}
                        </td>
                      )}

                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#F5EFE3]">
                          {formatNum(activeTotal, 1)}
                        </div>
                        <div className="text-[10px] text-[#8994A7]">
                          {formatNum(activeRupas, 2)} R
                        </div>
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono tabular-nums font-semibold text-[#EAE4D7] w-12">
                            {formatNum(activeSubal, 1)}%
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded border ${tierStyle.bg} ${tierStyle.border} ${tierStyle.text}`}
                          >
                            {activeTier}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#6F7C91] font-mono tabular-nums mt-0.5">
                          Min {row.minRequiredVirupas} V
                        </div>
                      </td>

                      <td
                        className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-[#C8D0DC]"
                        title={
                          row.planetId === 'Sun'
                            ? `Raw Ayana ${row.kala.ayanaBase} · Sun Cheshta = 2 × ${row.kala.ayanaBase} = ${row.cheshta}`
                            : `Ayana Bala ${row.kala.ayanaBase}`
                        }
                      >
                        {formatNum(row.kala.ayanaBase, 0)}
                        {row.planetId === 'Sun' && (
                          <span className="text-[10px] text-[#D4A853] ml-1">
                            2×
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-baseline gap-1.5">
                          <span className={getAshtagatiColor(row.ashtagati.name)}>
                            {row.ashtagati.name}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-[#9DA6B5]">
                            ({row.ashtagati.gatibala})
                          </span>
                        </div>
                        <div className="text-[10px] text-[#6F7C91] font-mono tabular-nums">
                          {row.ashtagati.shighraKendra !== null
                            ? `SK ${formatNum(row.ashtagati.shighraKendra, 1)}°`
                            : 'Luminary'}
                        </div>
                      </td>

                      <td className="py-2.5 pl-2.5 pr-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="text-emerald-300">
                          {formatNum(row.ishtaPhala, 1)}
                        </span>
                        <span className="text-[#5F6C80] mx-1">/</span>
                        <span className="text-rose-300">
                          {formatNum(row.kashtaPhala, 1)}
                        </span>
                      </td>
                    </tr>

                    {/* Expandable Per-Planet Virupa Inspector Drawer */}
                    {isExpanded && (
                      <tr className="bg-[#0C1018]">
                        <td colSpan={colSpan} className="p-4 border-t border-[#1D2636]">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Sthana Sub-Components */}
                            <div className="bg-[#11161F] border border-[#1E2634] rounded-md p-3.5">
                              <div className="flex items-baseline justify-between mb-2.5 pb-1.5 border-b border-[#1A2230]">
                                <span className="text-xs font-semibold text-[#F2D184]">
                                  {row.planetId} · Sthana Bala Breakdown (A04)
                                </span>
                                <span className="font-mono tabular-nums text-xs text-[#EAE4D7]">
                                  Total: {formatNum(row.sthana.total, 2)} V
                                </span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Uchcha</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.sthana.uchcha, 2)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">
                                    Saptavargaja (7V)
                                  </div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.sthana.saptavargaja, 2)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">
                                    Shodashvargaja (16V)
                                  </div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.sthana.shodashvargaja, 2)}
                                    <span className="text-[10px] text-[#8994A7] ml-1">
                                      (Δ {formatSigned(row.sthana.varga16Delta, 1)})
                                    </span>
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Ojayugma</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.sthana.ojayugma, 1)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">
                                    Kendradi (H{row.bhavaHouse})
                                  </div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.sthana.kendradi, 1)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Drekkana</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.sthana.drekkana, 1)}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Kala Sub-Components */}
                            <div className="bg-[#11161F] border border-[#1E2634] rounded-md p-3.5">
                              <div className="flex items-baseline justify-between mb-2.5 pb-1.5 border-b border-[#1A2230]">
                                <span className="text-xs font-semibold text-[#F2D184]">
                                  {row.planetId} · Kala Bala Breakdown (A04 · A08)
                                </span>
                                <span className="font-mono tabular-nums text-xs text-[#EAE4D7]">
                                  Total: {formatNum(row.kala.total, 2)} V
                                </span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Natonnata</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.kala.natonnata, 2)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Paksha</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.kala.paksha, 2)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Tribhaga</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.kala.tribhaga, 1)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">
                                    {row.planetId === 'Moon'
                                      ? 'Ayana (in Kala)'
                                      : 'Ayana (in Cheshta)'}
                                  </div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {row.planetId === 'Moon' ? (
                                      formatNum(row.kala.ayanaInKala, 0)
                                    ) : (
                                      <span className="text-[#8994A7]">
                                        0{' '}
                                        <span className="text-[10px] text-[#D4A853]">
                                          ({formatNum(row.kala.ayana, 0)} → Che)
                                        </span>
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Abda (Yr)</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.kala.abda, 0)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Masa (Mo)</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.kala.masa, 0)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Vara (Day)</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.kala.vara, 0)}
                                  </div>
                                </div>
                                <div className="bg-[#0D1118] px-2.5 py-1.5 rounded border border-[#1B2331]">
                                  <div className="text-[#7D889B] font-sans">Hora (Hr)</div>
                                  <div className="text-[#F2ECE0] font-semibold mt-0.5">
                                    {formatNum(row.kala.hora, 0)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 16-Varga Shodashvargaja Dignity Strip */}
                          <div className="mt-3 bg-[#11161F] border border-[#1E2634] rounded-md p-3">
                            <div className="text-[11px] font-medium text-[#9DA6B5] mb-2">
                              Shodashvargaja Dignity Across All 16 Vargas (D1–D60)
                            </div>
                            <div className="grid grid-cols-4 sm:grid-cols-8 xl:grid-cols-16 gap-1.5 text-[10.5px] font-mono tabular-nums">
                              {row.sthana.vargaDetails.map((vd) => (
                                <div
                                  key={vd.vargaId}
                                  title={`${vd.vargaId}: ${vd.signName} (Lord ${vd.signLord}) · ${vd.dignity} = ${vd.virupas} Virupas`}
                                  className="bg-[#0D1118] border border-[#1C2432] rounded px-1.5 py-1 text-center"
                                >
                                  <div className="text-[#7D889B] text-[9.5px]">
                                    {vd.vargaId}
                                  </div>
                                  <div className={getVargaDignityColor(vd.dignity)}>
                                    {vd.virupas}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Active Kala Lords Context Strip */}
        <div className="px-5 py-3 bg-[#0D1118] border-t border-[#1C2432] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#8994A7]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
            <span>
              Abda (15):{' '}
              <strong className="text-[#EAE4D7]">{bala.kalaLords.abdaLord}</strong>
            </span>
            <span>
              Masa (30):{' '}
              <strong className="text-[#EAE4D7]">{bala.kalaLords.masaLord}</strong>
            </span>
            <span>
              Vara (45):{' '}
              <strong className="text-[#EAE4D7]">{bala.kalaLords.varaLord}</strong>
            </span>
            <span>
              Hora #{bala.kalaLords.horaIndex} (60):{' '}
              <strong className="text-[#EAE4D7]">{bala.kalaLords.horaLord}</strong>
            </span>
            <span>
              Tribhaga (60):{' '}
              <strong className="text-[#EAE4D7]">
                {bala.kalaLords.tribhagaLord}
              </strong>{' '}
              + Jupiter
            </span>
          </div>
          <div className="font-mono text-[10.5px] text-[#737F93]">
            {bala.kalaLords.isDaytime ? 'Daytime Birth' : 'Nighttime Birth'}
            {bala.kalaLords.isSandhya ? ' · Sandhya Window' : ''} ·{' '}
            {bala.kalaLords.isWaxingMoon ? 'Shukla (Waxing Moon)' : 'Krishna (Waning Moon)'} ·{' '}
            Mercury {bala.kalaLords.isMercuryBenefic ? 'Benefic' : 'Afflicted'}
          </div>
        </div>
      </section>

      {/* Expandable Full 7-Planet Sthana & Kala Sub-Component Matrix */}
      {showFullBreakdown && (
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Sthana Bala Sub-Components Table */}
          <div className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#1E2634]">
              <h3 className="font-serif text-lg font-semibold text-[#F2ECE0]">
                Sthana Bala Sub-Components (A04_Bal)
              </h3>
              <p className="text-[11px] text-[#8994A7] mt-0.5">
                Positional Virupas · Includes 16-Varga Shodashvargaja &amp; Delta
              </p>
            </div>
            <div className="overflow-x-auto overscroll-x-contain">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                    <th className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230]">
                      Graha
                    </th>
                    <th className="py-2 px-2 text-right">Uchcha</th>
                    <th className="py-2 px-2 text-right">Sapta (7V)</th>
                    <th className="py-2 px-2 text-right">Oja</th>
                    <th className="py-2 px-2 text-right">Kendra</th>
                    <th className="py-2 px-2 text-right">Drek.</th>
                    <th className="py-2 px-2 text-right text-[#EAE4D7]">Sthana</th>
                    <th className="py-2 pl-2 pr-4 text-right text-[#D4A853]">
                      16V / Δ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171E2B] font-mono tabular-nums">
                  {bala.planets.map((row) => (
                    <tr
                      key={row.planetId}
                      onMouseEnter={() => onHoverPlanet(row.planetId)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className="hover:bg-[#151C28]"
                    >
                      <td className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#11161F] border-r border-[#1A2230] font-sans font-medium text-[#F2ECE0]">
                        <span className="font-mono text-[#D4A853] mr-1.5">
                          {row.abbr}
                        </span>
                        {row.planetId}
                      </td>
                      <td className="py-2 px-2 text-right text-[#C8D0DC]">
                        {formatNum(row.sthana.uchcha, 1)}
                      </td>
                      <td className="py-2 px-2 text-right text-[#C8D0DC]">
                        {formatNum(row.sthana.saptavargaja, 1)}
                      </td>
                      <td className="py-2 px-2 text-right text-[#C8D0DC]">
                        {formatNum(row.sthana.ojayugma, 0)}
                      </td>
                      <td className="py-2 px-2 text-right text-[#C8D0DC]">
                        {formatNum(row.sthana.kendradi, 0)}
                      </td>
                      <td className="py-2 px-2 text-right text-[#C8D0DC]">
                        {formatNum(row.sthana.drekkana, 0)}
                      </td>
                      <td className="py-2 px-2 text-right font-semibold text-[#F5EFE3]">
                        {formatNum(row.sthana.total, 1)}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap">
                        <span className="text-[#9DA6B5]">
                          {formatNum(row.sthana.shodashvargaja, 0)}
                        </span>
                        <span
                          className={`ml-1.5 ${
                            row.sthana.varga16Delta >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {formatSigned(row.sthana.varga16Delta, 1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Kala Bala Sub-Components Table */}
          <div className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#1E2634]">
              <h3 className="font-serif text-lg font-semibold text-[#F2ECE0]">
                Kala Bala Sub-Components (A04 · A08)
              </h3>
              <p className="text-[11px] text-[#8994A7] mt-0.5">
                Temporal Virupas · Ayana sits in Kala for Moon and inside Cheshta for Sun &amp; Tara Grahas (A08)
              </p>
            </div>
            <div className="overflow-x-auto overscroll-x-contain">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                    <th className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230]">
                      Graha
                    </th>
                    <th className="py-2 px-2 text-right">Naton.</th>
                    <th className="py-2 px-2 text-right">Paksha</th>
                    <th className="py-2 px-2 text-right">Tribh.</th>
                    <th className="py-2 px-2 text-right">A/M/V/H</th>
                    <th className="py-2 px-2 text-right">Ayana (K)</th>
                    <th className="py-2 pl-2 pr-4 text-right text-[#EAE4D7]">
                      Kala
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171E2B] font-mono tabular-nums">
                  {bala.planets.map((row) => {
                    const amvh =
                      row.kala.abda +
                      row.kala.masa +
                      row.kala.vara +
                      row.kala.hora;
                    return (
                      <tr
                        key={row.planetId}
                        onMouseEnter={() => onHoverPlanet(row.planetId)}
                        onMouseLeave={() => onHoverPlanet(null)}
                        className="hover:bg-[#151C28]"
                      >
                        <td className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#11161F] border-r border-[#1A2230] font-sans font-medium text-[#F2ECE0]">
                          <span className="font-mono text-[#D4A853] mr-1.5">
                            {row.abbr}
                          </span>
                          {row.planetId}
                        </td>
                        <td className="py-2 px-2 text-right text-[#C8D0DC]">
                          {formatNum(row.kala.natonnata, 1)}
                        </td>
                        <td className="py-2 px-2 text-right text-[#C8D0DC]">
                          {formatNum(row.kala.paksha, 1)}
                        </td>
                        <td className="py-2 px-2 text-right text-[#C8D0DC]">
                          {formatNum(row.kala.tribhaga, 0)}
                        </td>
                        <td
                          className="py-2 px-2 text-right text-[#C8D0DC]"
                          title={`Abda ${row.kala.abda} + Masa ${row.kala.masa} + Vara ${row.kala.vara} + Hora ${row.kala.hora}`}
                        >
                          {formatNum(amvh, 0)}
                        </td>
                        <td
                          className={`py-2 px-2 text-right ${
                            row.planetId === 'Moon'
                              ? 'text-[#C8D0DC]'
                              : 'text-[#636F83]'
                          }`}
                          title={
                            row.planetId === 'Moon'
                              ? 'Included in Moon Kala Bala'
                              : `Moved to Cheshta Bala (${row.kala.ayana} V)`
                          }
                        >
                          {row.planetId === 'Moon'
                            ? formatNum(row.kala.ayanaInKala, 0)
                            : '—'}
                        </td>
                        <td className="py-2 pl-2 pr-4 text-right font-semibold text-[#F5EFE3]">
                          {formatNum(row.kala.total, 1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Vinay Jha Shodashvargiya-Adjusted Comparison Card */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#F2ECE0]">
              Vinay Jha Shodashvargiya Practical Shadbala &amp; Subal Comparison
            </h3>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Compares classical 7-Varga Saptavargaja totals against 16-Varga scaled strength:{' '}
              <span className="font-mono text-[#C8D0DC]">
                Δ = (Shodashvargaja × 7/16) − Saptavargaja
              </span>
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#7D889B]">
            Ayanamsha {formatNum(chart.ayanamsha, 4)}°
          </span>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230]">
                  Graha
                </th>
                <th className="py-2.5 px-3 text-right">Standard (V)</th>
                <th className="py-2.5 px-3 text-right">Std Subal %</th>
                <th className="py-2.5 px-3 text-right text-[#D4A853]">16-Varga Δ</th>
                <th className="py-2.5 px-3 text-right text-[#EAE4D7]">
                  Adjusted (V / R)
                </th>
                <th className="py-2.5 px-3 text-left">Adjusted Subal % · Tier</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Rank (Std → Adj)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171E2B] font-mono tabular-nums">
              {bala.planets.map((row) => {
                const adjStyle = getSubalTierStyle(row.adjustedSubalTier);
                const rankShift = row.rank - row.adjustedRank;
                return (
                  <tr
                    key={row.planetId}
                    onMouseEnter={() => onHoverPlanet(row.planetId)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className={`transition-colors ${
                      hoveredPlanet === row.planetId
                        ? 'bg-[#18202E]'
                        : 'hover:bg-[#151C28]'
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#11161F] border-r border-[#1A2230] font-sans font-medium text-[#F2ECE0]">
                      <span className="font-mono text-[#D4A853] mr-1.5">
                        {row.abbr}
                      </span>
                      {row.planetId}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#C8D0DC]">
                      {formatNum(row.totalVirupas, 1)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#A6B0C2]">
                      {formatNum(row.subalPercent, 1)}%
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-semibold ${
                        row.sthana.varga16Delta > 0.05
                          ? 'text-emerald-300'
                          : row.sthana.varga16Delta < -0.05
                            ? 'text-rose-300'
                            : 'text-[#8E99AC]'
                      }`}
                    >
                      {formatSigned(row.sthana.varga16Delta, 1)}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span className="font-semibold text-[#F5EFE3]">
                        {formatNum(row.adjustedTotalVirupas, 1)}
                      </span>
                      <span className="text-[#7D889B] ml-1.5">
                        ({formatNum(row.adjustedTotalRupas, 2)} R)
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="text-[#EAE4D7] font-semibold mr-2">
                        {formatNum(row.adjustedSubalPercent, 1)}%
                      </span>
                      <span
                        className={`font-sans px-1.5 py-0.5 text-[10.5px] font-medium rounded border ${adjStyle.bg} ${adjStyle.border} ${adjStyle.text}`}
                      >
                        {row.adjustedSubalTier}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                      <span className="text-[#9DA6B5]">#{row.rank}</span>
                      <span className="text-[#5F6C80] mx-1">→</span>
                      <span className="text-[#F2ECE0] font-semibold">
                        #{row.adjustedRank}
                      </span>
                      {rankShift !== 0 && (
                        <span
                          className={`ml-1.5 text-[10px] ${
                            rankShift > 0 ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          ({rankShift > 0 ? `+${rankShift}` : rankShift})
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Vinay Jha Final Bala (modFinalBala — Geometric Uchchadi × Shadbala for All 9 Grahas) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
              Final Bala — Geometric Uchchadi × Shadbala (modFinalBala)
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              All 9 Grahas · Classical 7:{' '}
              <span className="font-mono text-[#C8D0DC]">
                2<sup>e</sup> × (Subal % / 100)
              </span>{' '}
              · Rahu &amp; Ketu:{' '}
              <span className="font-mono text-[#C8D0DC]">
                2<sup>e</sup>
              </span>{' '}
              · Normalized against{' '}
              <span className="font-mono text-[#C8D0DC]">64√2</span>
            </p>
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
            role="group"
            aria-label="Final Bala sort order"
          >
            <button
              type="button"
              onClick={() => setFinalBalaSort('rank')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                finalBalaSort === 'rank'
                  ? 'bg-[#D4A853] text-[#0B0E14]'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
              }`}
            >
              Rank (#1–#9)
            </button>
            <button
              type="button"
              onClick={() => setFinalBalaSort('planet')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                finalBalaSort === 'planet'
                  ? 'bg-[#D4A853] text-[#0B0E14]'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
              }`}
            >
              Graha Order
            </button>
          </div>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[135px]">
                  Graha
                </th>
                <th className="py-2.5 px-2.5 text-center">Rank</th>
                <th className="py-2.5 px-3 text-left">Uchchadi Sanketa</th>
                <th className="py-2.5 px-3 text-right">
                  2<sup>e</sup> Weight
                </th>
                <th className="py-2.5 px-3 text-right">Subal %</th>
                <th className="py-2.5 px-3 text-right text-[#EAE4D7]">Raw Final Bala</th>
                <th className="py-2.5 pl-3 pr-4 text-left min-w-[180px]">
                  Normalized % (64√2 = 100%)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171E2B]">
              {sortedFinalBala.map((row) => {
                const isHovered = hoveredPlanet === row.planetId;
                const barWidth = Math.max(
                  2,
                  Math.min(100, row.normalizedFinalBalaPct)
                );
                const rankBadge =
                  row.rank <= 3
                    ? 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300'
                    : row.rank >= 7
                      ? 'bg-rose-500/14 border-rose-500/35 text-rose-300'
                      : 'bg-[#171E2B] border-[#263144] text-[#C8D0DC]';
                const barColor =
                  row.rank <= 3
                    ? 'bg-emerald-400/80'
                    : row.rank >= 7
                      ? 'bg-rose-400/75'
                      : 'bg-[#D4A853]/80';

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
                      {row.isNode && (
                        <span className="ml-1.5 text-[10px] font-mono text-[#8994A7]">
                          (Node)
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-2.5 text-center font-mono tabular-nums">
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[11px] font-semibold rounded border ${rankBadge}`}
                      >
                        #{row.rank}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-mono font-semibold text-[#F2D184] mr-1.5">
                        {row.uchchadiCode}
                      </span>
                      <span className="text-[#D8D2C5]">{row.dignityLabel}</span>
                      {row.isCombust && (
                        <span className="ml-1.5 font-mono text-[10px] text-rose-300">
                          [Asta]
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#C8D0DC] whitespace-nowrap">
                      <span>{formatNum(row.uchchadiWeight, 2)}</span>
                      <span className="text-[10px] text-[#7D889B] ml-1">
                        (2^{row.exponent})
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#A6B0C2]">
                      {row.subalPercent !== null
                        ? `${formatNum(row.subalPercent, 1)}%`
                        : '—'}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#F5EFE3]">
                      {formatNum(row.rawFinalBala, 2)}
                    </td>

                    <td className="py-2.5 pl-3 pr-4">
                      <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums mb-1">
                        <span className="font-semibold text-[#EAE4D7]">
                          {formatNum(row.normalizedFinalBalaPct, 1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#18202E] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 bg-[#0D1118] border-t border-[#1C2432] text-[11px] text-[#9DA6B5] italic">
          Vinay Jha doctrinal note: &ldquo;Use Shadbala only when two grahas have equal Uchchadi Bala and their influences need a finer comparison.&rdquo;
        </div>
      </section>

      {/* 12-House Bhavabala Table (A12_BhaavBal & Classical Toggle) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
              Bhavabala — 12 Sripati Bhavas (A12_BhaavBal)
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              {isVinayJhaBhava
                ? 'Vinay Jha (A12_BhaavBal): Bhava Digbala + Lord Drishti (÷4) + Bhava Drishti + Occupancy (±60) + Diurnal/Nocturnal/Sandhya (+15)'
                : 'Classical (+Adhipati Shadbala): Bhava Digbala + Full Lord Shadbala + Bhava Drishti + Occupancy (±60) + Diurnal/Nocturnal/Sandhya (+15)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Vinay Jha vs Classical Bhavabala Mode Toggle */}
            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Bhavabala methodology"
            >
              <button
                type="button"
                onClick={() => setBhavaMode('vinayjha')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  isVinayJhaBhava
                    ? 'bg-[#D4A853] text-[#0B0E14]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                Vinay Jha (A12_BhaavBal)
              </button>
              <button
                type="button"
                onClick={() => setBhavaMode('classical')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  !isVinayJhaBhava
                    ? 'bg-[#D4A853] text-[#0B0E14]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                Classical (+Adhipati Shadbala)
              </button>
            </div>

            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Bhavabala sort order"
            >
              <button
                type="button"
                onClick={() => setBhavaSort('house')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  bhavaSort === 'house'
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                House (H1–H12)
              </button>
              <button
                type="button"
                onClick={() => setBhavaSort('rank')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  bhavaSort === 'rank'
                    ? 'bg-[#202939] text-[#F5EFE3]'
                    : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                }`}
              >
                Rank (#1–#12)
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[155px]">
                  Bhava Madhya
                </th>
                <th className="py-2.5 px-2.5 text-center">Rank</th>
                <th className="py-2.5 px-2.5 text-left">Bhavesha</th>
                <th className="py-2.5 px-2.5 text-right">Dig</th>
                <th
                  className="py-2.5 px-2.5 text-right"
                  title={
                    isVinayJhaBhava
                      ? 'Aspect cast by Bhava Madhya sign lord onto Bhava Madhya ÷ 4'
                      : 'Full Shadbala Virupas of Bhava Madhya sign lord'
                  }
                >
                  {isVinayJhaBhava ? 'Lord Drishti' : 'Adhipati'}
                </th>
                <th className="py-2.5 px-2.5 text-right">Drishti</th>
                <th className="py-2.5 px-2.5 text-right">Occupancy</th>
                <th className="py-2.5 px-2.5 text-right">Time</th>
                <th className="py-2.5 pl-3 pr-4 text-left min-w-[190px]">
                  Total Virupas · Strength
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171E2B]">
              {sortedBhavas.map((b) => {
                const isLordHovered = hoveredPlanet === b.lord;
                const activeRank = isVinayJhaBhava ? b.rank : b.classicalRank;
                const activeTotalVirupas = isVinayJhaBhava
                  ? b.totalVirupas
                  : b.classicalTotalVirupas;
                const activeTotalRupas = isVinayJhaBhava
                  ? b.totalRupas
                  : b.classicalTotalRupas;

                const barPercent = Math.max(
                  4,
                  Math.min(
                    100,
                    ((activeTotalVirupas - minBhavaVirupas) / bhavaSpan) * 100
                  )
                );
                const rankClass =
                  activeRank <= 3
                    ? 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300'
                    : activeRank >= 10
                      ? 'bg-rose-500/14 border-rose-500/35 text-rose-300'
                      : 'bg-[#171E2B] border-[#263144] text-[#C8D0DC]';

                const barColor =
                  activeRank <= 3
                    ? 'bg-emerald-400/80'
                    : activeRank >= 10
                      ? 'bg-rose-400/75'
                      : 'bg-[#D4A853]/80';

                return (
                  <tr
                    key={b.house}
                    onMouseEnter={() => onHoverPlanet(b.lord)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className={`transition-colors ${
                      isLordHovered ? 'bg-[#18202E]' : 'hover:bg-[#151C28]'
                    }`}
                  >
                    {/* Sticky Bhava Column */}
                    <td
                      className={`py-2.5 pl-4 pr-3 sticky left-0 z-10 border-r border-[#1A2230] transition-colors ${
                        isLordHovered ? 'bg-[#18202E]' : 'bg-[#11161F]'
                      }`}
                    >
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono font-semibold text-[#D4A853]">
                          H{b.house}
                        </span>
                        <span className="text-[#F2ECE0] font-medium">
                          {b.signName}
                        </span>
                        <span className="font-mono tabular-nums text-[10.5px] text-[#8994A7]">
                          {formatDM(b.degreeInSign)}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#727F94] truncate">
                        {HOUSE_KEYWORDS[b.house - 1]}
                      </div>
                    </td>

                    <td className="py-2.5 px-2.5 text-center font-mono tabular-nums">
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[11px] font-semibold rounded border ${rankClass}`}
                      >
                        #{activeRank}
                      </span>
                    </td>

                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <span className="font-mono text-[#D4A853] mr-1">
                        {PLANET_META[b.lord].abbr}
                      </span>
                      <span className="text-[#D8D2C5]">{b.lord}</span>
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="text-[#D8D2C5]">{formatNum(b.digBala, 1)}</div>
                      <div className="text-[9.5px] font-sans text-[#6F7C91]">
                        {b.signCategory}
                      </div>
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#D8D2C5]">
                      {isVinayJhaBhava
                        ? formatNum(b.lordDrishti, 1)
                        : formatNum(b.adhipatiBala, 1)}
                    </td>

                    <td
                      className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                        b.drishtiBala > 0.05
                          ? 'text-emerald-300'
                          : b.drishtiBala < -0.05
                            ? 'text-rose-300'
                            : 'text-[#8E99AC]'
                      }`}
                    >
                      {formatSigned(b.drishtiBala, 1)}
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      <div
                        className={
                          b.occupancyModifier > 0
                            ? 'text-emerald-300'
                            : b.occupancyModifier < 0
                              ? 'text-rose-300'
                              : 'text-[#6F7C91]'
                        }
                      >
                        {b.occupancyModifier === 0
                          ? '0'
                          : formatSigned(b.occupancyModifier, 0)}
                      </div>
                      {b.occupyingPlanets.length > 0 && (
                        <div className="text-[9.5px] text-[#8994A7]">
                          {b.occupyingPlanets
                            .map((p) => PLANET_META[p].abbr)
                            .join(', ')}
                        </div>
                      )}
                    </td>

                    <td
                      className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                        b.diurnalSandhyaBonus > 0
                          ? 'text-[#F2D184]'
                          : 'text-[#6F7C91]'
                      }`}
                      title={b.diurnalReason ?? 'No diurnal/nocturnal/sandhya bonus'}
                    >
                      {b.diurnalSandhyaBonus > 0 ? '+15' : '0'}
                    </td>

                    <td className="py-2.5 pl-3 pr-4">
                      <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums mb-1">
                        <span className="font-semibold text-[#F5EFE3]">
                          {activeTotalVirupas} V
                        </span>
                        <span className="text-[10.5px] text-[#8994A7]">
                          {formatNum(activeTotalRupas, 2)} R
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#18202E] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${barPercent}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
