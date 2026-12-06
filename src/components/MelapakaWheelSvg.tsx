import React, { useMemo } from 'react';
import {
  MelapakaWheelSegment,
  PADA_TABLE_108,
  PadaInfo,
  ScoreBand,
} from '../engine/melapakaEngine';
import { NAKSHATRA_LIST, PLANET_META, RASHI_NAMES } from '../engine/suryaSiddhanta';
import { RASHI_LORDS } from '../engine/kundaleeAnalysis';

interface MelapakaWheelSvgProps {
  segments: ReadonlyArray<MelapakaWheelSegment>;
  nativePada: PadaInfo;
  nativeExactLon?: number;
  selectedPadaIndex: number;
  hoveredPadaIndex: number | null;
  activeScore: number;
  activeBand: ScoreBand;
  showDevanagari: boolean;
  onHoverPada: (padaIndex: number | null) => void;
  onSelectPada: (padaIndex: number) => void;
}

const CX = 410;
const CY = 410;

const R_HUB = 104;
const R_RASHI_OUT = 182;
const R_NAK_OUT = 294;
const R_PADA_OUT = 372;
const R_RIM_OUT = 392;

const FONT_MONO =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';
const FONT_SANS =
  'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

/** Convert counter-clockwise zodiac degree (0° = 3 o'clock) to SVG (x, y) */
function polarToXY(deg: number, radius: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY - radius * Math.sin(rad),
  };
}

/** Counter-clockwise annular wedge path from startDeg to endDeg */
function annularSectorPath(
  startDeg: number,
  endDeg: number,
  rIn: number,
  rOut: number
): string {
  const p1 = polarToXY(startDeg, rOut);
  const p2 = polarToXY(endDeg, rOut);
  const p3 = polarToXY(endDeg, rIn);
  const p4 = polarToXY(startDeg, rIn);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 ${largeArc} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 ${largeArc} 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

/** Radial label rotation so text always reads upright (never upside down) */
function radialTextTransform(deg: number, radius: number): {
  x: number;
  y: number;
  rotate: number;
  isLeftHalf: boolean;
} {
  const pt = polarToXY(deg, radius);
  const norm = ((deg % 360) + 360) % 360;
  const isLeftHalf = norm > 90 && norm < 270;
  // In SVG, +rotation is clockwise; zodiac angle increases counter-clockwise -> -norm
  const rotate = isLeftHalf ? 180 - norm : -norm;
  return { x: pt.x, y: pt.y, rotate, isLeftHalf };
}

/** Tangential label rotation for inner Rashi labels */
function tangentialTextTransform(deg: number, radius: number): {
  x: number;
  y: number;
  rotate: number;
} {
  const pt = polarToXY(deg, radius);
  const norm = ((deg % 360) + 360) % 360;
  // Tangent upright on top half (0..180) vs flipped on bottom half (180..360)
  const isBottomHalf = norm > 180 && norm < 360;
  const rotate = isBottomHalf ? 270 - norm : 90 - norm;
  return { x: pt.x, y: pt.y, rotate };
}

function getBandColors(
  band: ScoreBand,
  isActive: boolean,
  isSelected: boolean
): { fill: string; text: string; stroke: string } {
  if (band === 'strong') {
    return {
      fill: isActive ? '#10B981' : isSelected ? '#059669' : '#0E3F31',
      text: isActive || isSelected ? '#041E16' : '#A7F3D0',
      stroke: isActive ? '#6EE7B7' : '#185A46',
    };
  }
  if (band === 'moderate') {
    return {
      fill: isActive ? '#E5A235' : isSelected ? '#B9781A' : '#3E2D13',
      text: isActive || isSelected ? '#171004' : '#FDE68A',
      stroke: isActive ? '#FCD34D' : '#5D441B',
    };
  }
  return {
    fill: isActive ? '#E11D48' : isSelected ? '#BE123C' : '#3E1520',
    text: isActive || isSelected ? '#FFF1F2' : '#FDA4AF',
    stroke: isActive ? '#FDA4AF' : '#5F1F30',
  };
}

export const MelapakaWheelSvg: React.FC<MelapakaWheelSvgProps> = ({
  segments,
  nativePada,
  nativeExactLon,
  selectedPadaIndex,
  hoveredPadaIndex,
  activeScore,
  activeBand,
  showDevanagari,
  onHoverPada,
  onSelectPada,
}) => {
  const activePadaIndex = hoveredPadaIndex ?? selectedPadaIndex;
  const activePada = PADA_TABLE_108[activePadaIndex];
  const nativeAngle = nativeExactLon ?? nativePada.midDeg;

  const rashiSectors = useMemo(
    () =>
      RASHI_NAMES.map((rashi, idx) => {
        const startDeg = idx * 30;
        const endDeg = startDeg + 30;
        const midDeg = startDeg + 15;
        const lord = RASHI_LORDS[idx];
        return {
          idx,
          rashi,
          lordAbbr: PLANET_META[lord].abbr,
          startDeg,
          endDeg,
          midDeg,
          path: annularSectorPath(startDeg, endDeg, R_HUB, R_RASHI_OUT),
        };
      }),
    []
  );

  const nakshatraSectors = useMemo(
    () =>
      NAKSHATRA_LIST.map((nak, idx) => {
        const span = 360 / 27;
        const startDeg = idx * span;
        const endDeg = startDeg + span;
        const midDeg = startDeg + span / 2;
        return {
          idx,
          number: idx + 1,
          name: nak.name,
          startDeg,
          endDeg,
          midDeg,
          path: annularSectorPath(startDeg, endDeg, R_RASHI_OUT, R_NAK_OUT),
        };
      }),
    []
  );

  const padaPaths = useMemo(
    () =>
      PADA_TABLE_108.map((p) =>
        annularSectorPath(p.startDeg, p.endDeg, R_NAK_OUT, R_PADA_OUT)
      ),
    []
  );

  const nativePointerStart = polarToXY(nativeAngle, R_HUB + 2);
  const nativePointerTip = polarToXY(nativeAngle, R_PADA_OUT + 10);
  const nativeBadgePos = polarToXY(nativeAngle, R_RIM_OUT - 3);

  const targetAngle = activePada.midDeg;
  const targetTip = polarToXY(targetAngle, R_PADA_OUT + 6);
  const targetHubPt = polarToXY(targetAngle, R_HUB + 2);

  const hubAccent =
    activeBand === 'strong'
      ? '#34D399'
      : activeBand === 'moderate'
        ? '#F2C166'
        : '#FB7185';

  return (
    <div className="w-full flex flex-col items-center">
      <svg
        viewBox="0 0 820 820"
        className="w-full max-w-[740px] h-auto select-none"
        role="img"
        aria-label="Interactive 360-degree Melapaka Chakra Ashtakoota matching wheel"
        onMouseLeave={() => onHoverPada(null)}
      >
        <defs>
          <radialGradient id="melapakaHubBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#161D2B" />
            <stop offset="100%" stopColor="#0C1018" />
          </radialGradient>
        </defs>

        {/* Subtle outer astronomical degree ring */}
        <circle
          cx={CX}
          cy={CY}
          r={R_RIM_OUT}
          fill="#0B0E14"
          stroke="#263042"
          strokeWidth="1.2"
        />

        {/* Cardinal 0°/90°/180°/270° reference ticks on outer rim */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
          const pIn = polarToXY(deg, R_PADA_OUT);
          const pOut = polarToXY(deg, R_RIM_OUT);
          return (
            <line
              key={deg}
              x1={pIn.x}
              y1={pIn.y}
              x2={pOut.x}
              y2={pOut.y}
              stroke={deg % 90 === 0 ? '#D4A853' : '#2C374A'}
              strokeOpacity={deg % 90 === 0 ? 0.6 : 0.7}
              strokeWidth={deg % 90 === 0 ? 1.4 : 0.9}
            />
          );
        })}

        {/* ================= RING 1 (INNER): 12 RASHIS ================= */}
        <g aria-label="12 Rashis ring">
          {rashiSectors.map((r) => {
            const isNativeSign = r.idx === nativePada.signIndex;
            const isTargetSign = r.idx === activePada.signIndex;
            const nameTf = tangentialTextTransform(r.midDeg, 152);
            const subTf = tangentialTextTransform(r.midDeg, 130);

            return (
              <g key={r.idx}>
                <path
                  d={r.path}
                  fill={
                    isNativeSign && isTargetSign
                      ? '#2A2519'
                      : isNativeSign
                        ? '#231F16'
                        : isTargetSign
                          ? '#182436'
                          : r.idx % 2 === 0
                            ? '#111620'
                            : '#141A26'
                  }
                  stroke={
                    isNativeSign
                      ? '#D4A853'
                      : isTargetSign
                        ? '#60A5FA'
                        : '#273142'
                  }
                  strokeWidth={isNativeSign || isTargetSign ? 1.4 : 0.9}
                />
                <text
                  x={nameTf.x}
                  y={nameTf.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${nameTf.rotate.toFixed(2)} ${nameTf.x.toFixed(2)} ${nameTf.y.toFixed(2)})`}
                  fill={
                    isNativeSign
                      ? '#F5D384'
                      : isTargetSign
                        ? '#BFDBFE'
                        : '#DCE2EC'
                  }
                  fontSize="11.5"
                  fontWeight={isNativeSign || isTargetSign ? '600' : '500'}
                  fontFamily={FONT_SANS}
                >
                  {r.rashi.en}
                </text>
                <text
                  x={subTf.x}
                  y={subTf.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${subTf.rotate.toFixed(2)} ${subTf.x.toFixed(2)} ${subTf.y.toFixed(2)})`}
                  fill="#7D889B"
                  fontSize="9.5"
                  fontFamily={FONT_MONO}
                >
                  {r.idx + 1} · {r.lordAbbr}
                </text>
              </g>
            );
          })}
        </g>

        {/* ================= RING 2 (MIDDLE): 27 NAKSHATRAS ================= */}
        <g aria-label="27 Nakshatras ring">
          {nakshatraSectors.map((n) => {
            const isNativeNak = n.idx === nativePada.nakshatraIndex;
            const isTargetNak = n.idx === activePada.nakshatraIndex;
            const tf = radialTextTransform(n.midDeg, 240);

            return (
              <g key={n.idx}>
                <path
                  d={n.path}
                  fill={
                    isNativeNak
                      ? '#282214'
                      : isTargetNak
                        ? '#172336'
                        : n.idx % 2 === 0
                          ? '#0E131C'
                          : '#121824'
                  }
                  stroke={
                    isNativeNak
                      ? '#D4A853'
                      : isTargetNak
                        ? '#60A5FA'
                        : '#232C3C'
                  }
                  strokeWidth={isNativeNak || isTargetNak ? 1.3 : 0.8}
                />
                <text
                  x={tf.x}
                  y={tf.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${tf.rotate.toFixed(2)} ${tf.x.toFixed(2)} ${tf.y.toFixed(2)})`}
                  fill={
                    isNativeNak
                      ? '#F2D184'
                      : isTargetNak
                        ? '#DBEAFE'
                        : '#B8C1D1'
                  }
                  fontSize="9.5"
                  fontWeight={isNativeNak || isTargetNak ? '600' : '400'}
                  fontFamily={FONT_SANS}
                >
                  {n.number} {n.name}
                </text>
              </g>
            );
          })}
        </g>

        {/* ================= RING 3 (OUTER): 108 PADA SYLLABLES ================= */}
        <g aria-label="108 Nakshatra Pada syllables ring">
          {segments.map((seg, idx) => {
            const isNative = idx === nativePada.padaIndex;
            const isHovered = idx === hoveredPadaIndex;
            const isSelected = idx === selectedPadaIndex;
            const isActive = isHovered || (hoveredPadaIndex === null && isSelected);
            const colors = getBandColors(seg.band, isActive, isSelected);
            const label = showDevanagari ? seg.pada.devanagari : seg.pada.syllable;
            const tf = radialTextTransform(seg.pada.midDeg, 334);

            return (
              <g
                key={idx}
                className="cursor-pointer"
                onMouseEnter={() => onHoverPada(idx)}
                onClick={() => onSelectPada(idx)}
                role="button"
                tabIndex={0}
                aria-label={`${seg.pada.nakshatraName} Pada ${seg.pada.pada} (${seg.pada.syllable}): ${seg.score} of 36`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPada(idx);
                  }
                }}
              >
                <path
                  d={padaPaths[idx]}
                  fill={colors.fill}
                  stroke={
                    isNative
                      ? '#F5D384'
                      : isActive
                        ? '#FFFFFF'
                        : colors.stroke
                  }
                  strokeWidth={isNative || isActive ? 1.8 : 0.65}
                />
                <text
                  x={tf.x}
                  y={tf.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${tf.rotate.toFixed(2)} ${tf.x.toFixed(2)} ${tf.y.toFixed(2)})`}
                  fill={colors.text}
                  fontSize={showDevanagari ? '9.2' : '8.8'}
                  fontWeight={isActive || isNative || isSelected ? '700' : '500'}
                  fontFamily={showDevanagari ? FONT_SANS : FONT_MONO}
                  pointerEvents="none"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </g>

        {/* Bold 30° Rashi boundaries extending cleanly across all 3 rings */}
        {rashiSectors.map((r) => {
          const pIn = polarToXY(r.startDeg, R_HUB);
          const pOut = polarToXY(r.startDeg, R_PADA_OUT);
          return (
            <line
              key={`rashi-div-${r.idx}`}
              x1={pIn.x}
              y1={pIn.y}
              x2={pOut.x}
              y2={pOut.y}
              stroke="#3B485E"
              strokeWidth="1.25"
              pointerEvents="none"
            />
          );
        })}

        {/* Crisp concentric ring borders */}
        <circle
          cx={CX}
          cy={CY}
          r={R_RASHI_OUT}
          fill="none"
          stroke="#364256"
          strokeWidth="1.25"
          pointerEvents="none"
        />
        <circle
          cx={CX}
          cy={CY}
          r={R_NAK_OUT}
          fill="none"
          stroke="#364256"
          strokeWidth="1.25"
          pointerEvents="none"
        />
        <circle
          cx={CX}
          cy={CY}
          r={R_PADA_OUT}
          fill="none"
          stroke="#364256"
          strokeWidth="1.35"
          pointerEvents="none"
        />

        {/* Active Target / Partner Pointer (dashed luminous indicator when different from native) */}
        {activePadaIndex !== nativePada.padaIndex && (
          <g pointerEvents="none">
            <line
              x1={targetHubPt.x}
              y1={targetHubPt.y}
              x2={targetTip.x}
              y2={targetTip.y}
              stroke={hubAccent}
              strokeWidth="1.6"
              strokeDasharray="4 3"
              strokeOpacity="0.9"
            />
            <circle
              cx={targetTip.x}
              cy={targetTip.y}
              r="4.5"
              fill={hubAccent}
              stroke="#0B0E14"
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* Active Native Moon Radial Pointer */}
        <g pointerEvents="none">
          <line
            x1={nativePointerStart.x}
            y1={nativePointerStart.y}
            x2={nativePointerTip.x}
            y2={nativePointerTip.y}
            stroke="#F5D384"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle
            cx={nativePointerTip.x}
            cy={nativePointerTip.y}
            r="5.5"
            fill="#F5D384"
            stroke="#0B0E14"
            strokeWidth="1.5"
          />
          <circle
            cx={nativeBadgePos.x}
            cy={nativeBadgePos.y}
            r="3"
            fill="#D4A853"
          />
        </g>

        {/* ================= CENTER HUB MEDALLION ================= */}
        <g pointerEvents="none">
          <circle
            cx={CX}
            cy={CY}
            r={R_HUB}
            fill="url(#melapakaHubBg)"
            stroke="#D4A853"
            strokeOpacity="0.65"
            strokeWidth="1.6"
          />
          <circle
            cx={CX}
            cy={CY}
            r={R_HUB - 5}
            fill="none"
            stroke="#242E3F"
            strokeWidth="0.8"
          />

          <text
            x={CX}
            y={CY - 58}
            textAnchor="middle"
            fill="#9DA6B5"
            fontSize="9.5"
            fontFamily={FONT_SANS}
            letterSpacing="0.06em"
          >
            NATIVE MOON
          </text>
          <text
            x={CX}
            y={CY - 35}
            textAnchor="middle"
            fill="#F5D384"
            fontSize="18"
            fontWeight="700"
            fontFamily={FONT_MONO}
          >
            {nativePada.syllable} ({nativePada.devanagari})
          </text>
          <text
            x={CX}
            y={CY - 15}
            textAnchor="middle"
            fill="#EAE4D7"
            fontSize="11"
            fontWeight="500"
            fontFamily={FONT_SANS}
          >
            {nativePada.nakshatraName} P{nativePada.pada}
          </text>
          <text
            x={CX}
            y={CY + 1}
            textAnchor="middle"
            fill="#8D98AB"
            fontSize="10"
            fontFamily={FONT_SANS}
          >
            {nativePada.signName} · {nativePada.nadi}
          </text>

          <line
            x1={CX - 56}
            y1={CY + 15}
            x2={CX + 56}
            y2={CY + 15}
            stroke="#263144"
            strokeWidth="1"
          />

          <text
            x={CX}
            y={CY + 34}
            textAnchor="middle"
            fill="#9DA6B5"
            fontSize="9.5"
            fontFamily={FONT_SANS}
          >
            vs {activePada.nakshatraName} P{activePada.pada} ({activePada.syllable})
          </text>
          <text
            x={CX}
            y={CY + 60}
            textAnchor="middle"
            fill={hubAccent}
            fontSize="24"
            fontWeight="700"
            fontFamily={FONT_MONO}
          >
            {Number.isInteger(activeScore) ? activeScore : activeScore.toFixed(1)}
            <tspan fontSize="12" fill="#7D889B" fontWeight="400">
              {' '}
              / 36
            </tspan>
          </text>
        </g>
      </svg>
    </div>
  );
};
