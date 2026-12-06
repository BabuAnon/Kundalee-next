import React from 'react';
import {
  ChartCalculationResult,
  PlanetId,
  RASHI_NAMES,
  formatDM,
} from '../engine/suryaSiddhanta';
import { VargaChartData, VargaPlanetPlacement } from '../engine/vargas';

interface VedicChartSvgProps {
  chart: ChartCalculationResult;
  vargaData: VargaChartData;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
  compact?: boolean;
}

const FONT_MONO =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

interface NorthHouseLayout {
  house: number;
  cx: number;
  cy: number;
  signX: number;
  signY: number;
  shape: 'diamond' | 'tri-h' | 'tri-v';
}

const NORTH_HOUSES: ReadonlyArray<NorthHouseLayout> = [
  { house: 1, cx: 220, cy: 112, signX: 220, signY: 196, shape: 'diamond' },
  { house: 2, cx: 116, cy: 48, signX: 116, signY: 98, shape: 'tri-h' },
  { house: 3, cx: 48, cy: 116, signX: 98, signY: 116, shape: 'tri-v' },
  { house: 4, cx: 116, cy: 220, signX: 194, signY: 220, shape: 'diamond' },
  { house: 5, cx: 48, cy: 324, signX: 98, signY: 324, shape: 'tri-v' },
  { house: 6, cx: 116, cy: 392, signX: 116, signY: 344, shape: 'tri-h' },
  { house: 7, cx: 220, cy: 328, signX: 220, signY: 248, shape: 'diamond' },
  { house: 8, cx: 324, cy: 392, signX: 324, signY: 344, shape: 'tri-h' },
  { house: 9, cx: 392, cy: 324, signX: 342, signY: 324, shape: 'tri-v' },
  { house: 10, cx: 324, cy: 220, signX: 246, signY: 220, shape: 'diamond' },
  { house: 11, cx: 392, cy: 116, signX: 342, signY: 116, shape: 'tri-v' },
  { house: 12, cx: 324, cy: 48, signX: 324, signY: 98, shape: 'tri-h' },
];

function getPlanetDisplayLabel(p: VargaPlanetPlacement, showDegrees: boolean): string {
  const retro = p.isRetrograde ? '(R)' : '';
  const shiftMark = p.shiftedFromRashi ? '*' : '';
  if (!showDegrees) {
    return `${p.abbr}${retro}${shiftMark}`;
  }
  return `${p.abbr}${retro}${shiftMark} ${formatDM(p.natalDegreeInSign)}`;
}

function getPlanetFill(p: VargaPlanetPlacement, isHovered: boolean): string {
  if (isHovered) return '#F5D384';
  if (p.shiftedFromRashi) return '#E8C574';
  if (p.isRetrograde) return '#E07A5F';
  return '#EAE4D7';
}

export const VedicChartSvg: React.FC<VedicChartSvgProps> = ({
  chart,
  vargaData,
  hoveredPlanet,
  onHoverPlanet,
  compact = false,
}) => {
  const showDegrees = vargaData.viewId === 'D1' || vargaData.isBhavaChalita;

  return (
    <div className="w-full flex flex-col items-center">
      <svg
        viewBox="0 0 440 440"
        className="w-full max-w-[460px] h-auto select-none"
        role="img"
        aria-label={`Kashi North Indian ${vargaData.code} ${vargaData.name} chart`}
      >
        <rect
          x="12"
          y="12"
          width="416"
          height="416"
          fill="#11161F"
          stroke="#364152"
          strokeWidth="1.5"
        />
        <rect
          x="15"
          y="15"
          width="410"
          height="410"
          fill="none"
          stroke="#D4A853"
          strokeOpacity="0.22"
          strokeWidth="0.75"
        />

        <line x1="12" y1="12" x2="428" y2="428" stroke="#2B3547" strokeWidth="1.2" />
        <line x1="428" y1="12" x2="12" y2="428" stroke="#2B3547" strokeWidth="1.2" />

        <polygon
          points="220,12 12,220 220,428 428,220"
          fill="none"
          stroke="#D4A853"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        <polygon
          points="220,12 116,116 220,220 324,116"
          fill="#D4A853"
          fillOpacity="0.045"
        />

        {NORTH_HOUSES.map((h) => {
          const signIndex = (vargaData.ascendantSignIndex + h.house - 1) % 12;
          // In Sripati Bhava Chalita, display the sign of the Sripati cusp for that house
          const displaySignNum = vargaData.isBhavaChalita
            ? (chart.bhavaCusps[h.house - 1]?.signIndex ?? signIndex) + 1
            : signIndex + 1;

          const planets = vargaData.byHouse[h.house] ?? [];
          const isLagna = h.house === 1;
          const count = planets.length;

          let cols = 1;
          let rowGap = 15;
          let colGap = 54;
          let fontSize = compact ? 9.8 : 10.5;
          let includeDeg = showDegrees;

          if (h.shape === 'diamond') {
            if (count >= 5) {
              cols = 2;
              rowGap = 14;
              colGap = 62;
              fontSize = 9.2;
              includeDeg = showDegrees && count <= 6;
            } else if (count >= 4) {
              cols = 2;
              rowGap = 15;
              colGap = 64;
              fontSize = 9.8;
            }
          } else if (h.shape === 'tri-h') {
            if (count >= 4) {
              cols = 3;
              rowGap = 13;
              colGap = 44;
              fontSize = 9.0;
              includeDeg = false;
            } else if (count >= 2) {
              cols = 2;
              rowGap = 14;
              colGap = 60;
              fontSize = 9.6;
            }
          } else {
            if (count >= 5) {
              cols = 2;
              rowGap = 14;
              colGap = 36;
              fontSize = 9.0;
              includeDeg = false;
            } else {
              cols = 1;
              rowGap = 14.5;
              fontSize = count >= 4 ? 9.3 : 9.8;
            }
          }

          const rows = Math.ceil(count / cols);
          const totalHeight = (rows - 1) * rowGap;
          const baseY =
            isLagna && count > 0
              ? h.cy + 8 - totalHeight / 2
              : h.cy - totalHeight / 2;

          return (
            <g key={h.house}>
              <text
                x={h.signX}
                y={h.signY}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#8B96A8"
                fontSize="10.2"
                fontFamily={FONT_MONO}
                fontWeight="500"
              >
                {vargaData.isBhavaChalita ? `H${h.house}·${displaySignNum}` : displaySignNum}
              </text>

              {isLagna && (
                <text
                  x={h.cx}
                  y={count > 0 ? 52 : 104}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#D4A853"
                  fontSize="10.2"
                  fontFamily={FONT_MONO}
                  fontWeight="600"
                >
                  {showDegrees
                    ? `Asc ${formatDM(vargaData.ascendantNatalDegree)}`
                    : `Asc · ${RASHI_NAMES[signIndex].abbr}`}
                </text>
              )}

              {planets.map((p, idx) => {
                const r = Math.floor(idx / cols);
                const c = idx % cols;
                const itemsInThisRow =
                  r === rows - 1 ? count - r * cols : cols;
                const xOffset = (c - (itemsInThisRow - 1) / 2) * colGap;
                const px = h.cx + xOffset;
                const py = baseY + r * rowGap;
                const isHovered = hoveredPlanet === p.id;

                return (
                  <g
                    key={p.id}
                    onMouseEnter={() => onHoverPlanet(p.id)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className="cursor-pointer"
                  >
                    <title>
                      {p.id} ({p.sanskritName}) — {p.signName} {formatDM(p.natalDegreeInSign)}
                      {p.shiftedFromRashi ? ` · Shifted to Sripati Bhava H${p.houseNumber}` : ''}
                    </title>
                    {isHovered && (
                      <rect
                        x={px - (includeDeg ? 33 : 19)}
                        y={py - 7.5}
                        width={includeDeg ? 66 : 38}
                        height={15}
                        rx="2"
                        fill="#D4A853"
                        fillOpacity="0.18"
                      />
                    )}
                    <text
                      x={px}
                      y={py}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={getPlanetFill(p, isHovered)}
                      fontSize={fontSize}
                      fontFamily={FONT_MONO}
                      fontWeight={isHovered ? '600' : '500'}
                    >
                      {getPlanetDisplayLabel(p, includeDeg)}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
