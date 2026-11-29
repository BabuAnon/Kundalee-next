import React, { useState } from 'react';
import {
  BhaveshaSummary,
  DrishtiCell,
  DrishtiMatrixData,
  FRIENDSHIP_LABELS,
  FriendshipLevel,
} from '../engine/kundaleeAnalysis';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
} from '../engine/suryaSiddhanta';

interface DrishtiMatrixCardProps {
  chart: ChartCalculationResult;
  bhavesha: BhaveshaSummary;
  drishti: DrishtiMatrixData;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

type MatrixTab = 'planets' | 'bhavas';

function getMaitriTextClass(level: FriendshipLevel, isStrong: boolean): string {
  switch (level) {
    case 'Adhimitra':
      return isStrong ? 'text-emerald-300 font-semibold' : 'text-emerald-400/80';
    case 'Mitra':
      return isStrong ? 'text-teal-200 font-semibold' : 'text-teal-300/80';
    case 'Sama':
      return isStrong ? 'text-[#F2ECE0] font-semibold' : 'text-[#A8B2C4]';
    case 'Shatru':
      return isStrong ? 'text-amber-300 font-semibold' : 'text-amber-400/80';
    case 'Adhishatru':
      return isStrong ? 'text-rose-300 font-semibold' : 'text-rose-400/80';
    case 'Self':
      return isStrong ? 'text-[#F2D184] font-semibold' : 'text-[#D4A853]/80';
  }
}

function getMaitriBgClass(level: FriendshipLevel, isStrong: boolean): string {
  if (!isStrong) return '';
  switch (level) {
    case 'Adhimitra':
      return 'bg-emerald-500/12';
    case 'Mitra':
      return 'bg-teal-500/10';
    case 'Sama':
      return 'bg-[#EAE4D7]/[0.06]';
    case 'Shatru':
      return 'bg-amber-500/12';
    case 'Adhishatru':
      return 'bg-rose-500/12';
    case 'Self':
      return 'bg-[#D4A853]/12';
  }
}

export const DrishtiMatrixCard: React.FC<DrishtiMatrixCardProps> = ({
  chart,
  bhavesha,
  drishti,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [tab, setTab] = useState<MatrixTab>('bhavas');

  const renderValueCell = (cell: DrishtiCell, tooltip: string, isSelfDash = false) => {
    if (isSelfDash) {
      return (
        <td className="py-2 px-2 text-center font-mono text-[11px] text-[#455063]">
          —
        </td>
      );
    }

    const isStrong = cell.virupas > 30;
    const isZero = cell.rounded === 0;
    const textClass = isZero
      ? 'text-[#4B5669]'
      : getMaitriTextClass(cell.friendship, isStrong);
    const bgClass = isZero ? '' : getMaitriBgClass(cell.friendship, isStrong);

    return (
      <td
        title={tooltip}
        className={`py-2 px-2 text-center font-mono tabular-nums text-xs transition-colors ${bgClass} ${textClass}`}
      >
        {isZero ? '0' : cell.rounded}
      </td>
    );
  };

  return (
    <section
      id="drishti-matrix"
      className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
            Drishti &amp; Maitri Matrix
          </h2>
          <p className="text-xs text-[#8994A7] mt-0.5">
            Parashari Sphuta Drishti (0–60 Virupas) · Color-coded by Panchadha Maitri · Bold &gt; 30 Virupas
          </p>
        </div>

        <div
          className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
          role="group"
          aria-label="Drishti matrix target"
        >
          <button
            type="button"
            onClick={() => setTab('bhavas')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              tab === 'bhavas'
                ? 'bg-[#D4A853] text-[#0B0E14]'
                : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
            }`}
          >
            Sripati Bhava Cusps (9×12)
          </button>
          <button
            type="button"
            onClick={() => setTab('planets')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              tab === 'planets'
                ? 'bg-[#D4A853] text-[#0B0E14]'
                : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
            }`}
          >
            Graha to Graha (9×9)
          </button>
        </div>
      </div>

      {/* Scrollable Matrix */}
      <div className="overflow-x-auto overscroll-x-contain">
        {tab === 'bhavas' ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1F2735] bg-[#0D1118] text-[11px] font-medium text-[#7F8B9E]">
                <th className="py-2.5 pl-4 sm:pl-5 pr-3 whitespace-nowrap sticky left-0 bg-[#0D1118] z-10 border-r border-[#1C2432]">
                  Aspecting ↓ / Bhava →
                </th>
                {chart.bhavaCusps.map((c) => {
                  const lord = bhavesha.houseLord[c.house];
                  return (
                    <th
                      key={c.house}
                      className="py-2 px-2 text-center whitespace-nowrap font-mono"
                      title={`Bhava H${c.house} Madhya in ${c.signName} (Bhavesha: ${lord})`}
                    >
                      <div className="text-[#EAE4D7]">H{c.house}</div>
                      <div className="text-[10px] font-normal text-[#737F93]">
                        {PLANET_META[lord].abbr}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A212E]">
              {chart.planets.map((src) => {
                const isHovered = hoveredPlanet === src.id;
                return (
                  <tr
                    key={src.id}
                    onMouseEnter={() => onHoverPlanet(src.id)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className={`group ${
                      isHovered ? 'bg-[#D4A853]/[0.08]' : 'hover:bg-[#151C28]'
                    }`}
                  >
                    <th
                      className={`py-2 pl-4 sm:pl-5 pr-3 whitespace-nowrap text-xs font-medium text-[#EAE4D7] sticky left-0 z-10 border-r border-[#1C2432] transition-colors ${
                        isHovered
                          ? 'bg-[#21201C]'
                          : 'bg-[#11161F] group-hover:bg-[#151C28]'
                      }`}
                    >
                      <span className="font-mono text-[#D4A853] font-semibold mr-2">
                        {src.abbr}
                      </span>
                      <span>{src.id}</span>
                    </th>
                    {chart.bhavaCusps.map((c) => {
                      const cell = drishti.grahaToBhava[src.id][c.house];
                      const lord = bhavesha.houseLord[c.house];
                      const tooltip = `${src.id} → Bhava H${c.house} (${c.signName}, Lord ${lord}): ${cell.virupas.toFixed(1)} Virupas · ${FRIENDSHIP_LABELS[cell.friendship]}`;
                      return (
                        <React.Fragment key={c.house}>
                          {renderValueCell(cell, tooltip)}
                        </React.Fragment>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1F2735] bg-[#0D1118] text-[11px] font-medium text-[#7F8B9E]">
                <th className="py-2.5 pl-4 sm:pl-5 pr-3 whitespace-nowrap sticky left-0 bg-[#0D1118] z-10 border-r border-[#1C2432]">
                  Aspecting ↓ / Target →
                </th>
                {chart.planets.map((dst) => (
                  <th
                    key={dst.id}
                    className="py-2.5 px-2.5 text-center whitespace-nowrap font-mono text-[#EAE4D7]"
                    title={`${dst.id} (${dst.sanskritName}) in ${dst.signName}`}
                  >
                    {dst.abbr}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A212E]">
              {chart.planets.map((src) => {
                const isHovered = hoveredPlanet === src.id;
                return (
                  <tr
                    key={src.id}
                    onMouseEnter={() => onHoverPlanet(src.id)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className={`group ${
                      isHovered ? 'bg-[#D4A853]/[0.08]' : 'hover:bg-[#151C28]'
                    }`}
                  >
                    <th
                      className={`py-2 pl-4 sm:pl-5 pr-3 whitespace-nowrap text-xs font-medium text-[#EAE4D7] sticky left-0 z-10 border-r border-[#1C2432] transition-colors ${
                        isHovered
                          ? 'bg-[#21201C]'
                          : 'bg-[#11161F] group-hover:bg-[#151C28]'
                      }`}
                    >
                      <span className="font-mono text-[#D4A853] font-semibold mr-2">
                        {src.abbr}
                      </span>
                      <span>{src.id}</span>
                    </th>
                    {chart.planets.map((dst) => {
                      const cell = drishti.grahaToGraha[src.id][dst.id];
                      const tooltip =
                        src.id === dst.id
                          ? src.id
                          : `${src.id} → ${dst.id}: ${cell.virupas.toFixed(1)} Virupas · ${FRIENDSHIP_LABELS[cell.friendship]}`;
                      return (
                        <React.Fragment key={dst.id}>
                          {renderValueCell(cell, tooltip, src.id === dst.id)}
                        </React.Fragment>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Panchadha Maitri Color Legend */}
      <div className="px-5 py-3 border-t border-[#1C2432] bg-[#0D1118]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7E899B]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-emerald-400 font-medium">Adhimitra (Great Friend)</span>
          <span aria-hidden="true">·</span>
          <span className="text-teal-300 font-medium">Mitra (Friend)</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#D5CFC2]">Sama (Neutral)</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-400 font-medium">Shatru (Enemy)</span>
          <span aria-hidden="true">·</span>
          <span className="text-rose-400 font-medium">Adhishatru (Great Enemy)</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#D4A853]">Own House</span>
        </div>
        <span className="font-mono">Hover any cell for exact Virupas &amp; Maitri</span>
      </div>
    </section>
  );
};
