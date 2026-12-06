import React, { useMemo, useState } from 'react';
import {
  AdvancedKundaleeResult,
  DEVATA_VARGA_IDS,
  DevataVargaId,
} from '../engine/advancedKundalee';
import {
  ArgalaNetStatus,
  ArgalaReferenceKey,
  computeArgalaForReference,
  computeBadhakaAndRajayoga,
} from '../engine/argalaRajayogaEngine';
import { AprakashGrahaPosition, UchchadiInfo } from '../engine/kundaleeAnalysis';
import {
  computeDetailedArudhaPositions,
  computeGrahaRashmi,
} from '../engine/natalReferenceEngine';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  formatDMS,
} from '../engine/suryaSiddhanta';

interface DeepAnalysisPanelProps {
  chart: ChartCalculationResult;
  advanced: AdvancedKundaleeResult;
  aprakashGrahas: AprakashGrahaPosition[];
  uchchadi?: Record<PlanetId, UchchadiInfo>;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

const PRIMARY_DEVATA_VARGAS: ReadonlySet<DevataVargaId> = new Set([
  'D9',
  'D10',
  'D60',
]);

const HOUSE_REF_KEYS: ReadonlyArray<ArgalaReferenceKey> = [
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'H7',
  'H8',
  'H9',
  'H10',
  'H11',
  'H12',
];

const PLANET_REF_KEYS: ReadonlyArray<PlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

function getArgalaStatusTextClass(status: ArgalaNetStatus): string {
  switch (status) {
    case 'Unobstructed':
    case 'Prevailing':
      return 'text-emerald-400 font-semibold';
    case 'Viparita Argala':
      return 'text-[#F2D184] font-semibold';
    case 'Obstructed':
      return 'text-rose-400 font-medium';
    case 'Balanced':
      return 'text-amber-300 font-medium';
    case 'Inactive':
    default:
      return 'text-[#6E7A8D]';
  }
}

export const DeepAnalysisPanel: React.FC<DeepAnalysisPanelProps> = ({
  chart,
  advanced,
  aprakashGrahas,
  uchchadi,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const { devataRows, vargottamaPushkara, sambandh } = advanced;
  const highlightedBodies = vargottamaPushkara.filter((v) => v.hasAnyHighlight);
  const { gulika, pranapada } = chart.specialLagnas;
  const [argalaRef, setArgalaRef] = useState<ArgalaReferenceKey>('H1');

  const detailedArudhas = useMemo(
    () => computeDetailedArudhaPositions(chart),
    [chart]
  );
  const grahaRashmi = useMemo(
    () => computeGrahaRashmi(chart, uchchadi),
    [chart, uchchadi]
  );
  const argalaAnalysis = useMemo(
    () => computeArgalaForReference(chart, argalaRef),
    [chart, argalaRef]
  );
  const badhakaRajayoga = useMemo(
    () => computeBadhakaAndRajayoga(chart),
    [chart]
  );

  const hoverBody = (id: 'Lagna' | PlanetId | null) => {
    if (!id || id === 'Lagna') {
      onHoverPlanet(null);
    } else {
      onHoverPlanet(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Vargottama & Pushkara Tracker + Aprakash Grahas & Special Lagnas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Vargottama & Pushkara Tracker (6 cols) */}
        <section className="xl:col-span-6 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex items-baseline justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
                Vargottama &amp; Pushkara Tracker
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                D1 = D9 Vargottama · 24 Pushkara Navamshas · 12 Pushkara Bhagas (±1°)
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#D4A853] shrink-0">
              {highlightedBodies.length} active
            </span>
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] text-[#7F8B9E]">
                  <th className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A212E] whitespace-nowrap">
                    Body
                  </th>
                  <th className="py-2 px-2 whitespace-nowrap">D1 Sign &amp; Deg</th>
                  <th className="py-2 px-2 whitespace-nowrap">D9</th>
                  <th className="py-2 pl-2 pr-4 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A212E]">
                {vargottamaPushkara.map((item) => {
                  const isHovered =
                    item.bodyId !== 'Lagna' && hoveredPlanet === item.bodyId;
                  return (
                    <tr
                      key={item.bodyId}
                      onMouseEnter={() => hoverBody(item.bodyId)}
                      onMouseLeave={() => hoverBody(null)}
                      className={`transition-colors group ${
                        isHovered
                          ? 'bg-[#D4A853]/12'
                          : item.hasAnyHighlight
                            ? 'bg-[#D4A853]/[0.04] hover:bg-[#171E2B]'
                            : 'hover:bg-[#171E2B]/60'
                      }`}
                    >
                      <td
                        className={`py-2 pl-4 pr-2 whitespace-nowrap sticky left-0 z-10 border-r border-[#1A212E] transition-colors ${
                          isHovered
                            ? 'bg-[#21201C]'
                            : item.hasAnyHighlight
                              ? 'bg-[#161B23] group-hover:bg-[#171E2B]'
                              : 'bg-[#11161F] group-hover:bg-[#171E2B]'
                        }`}
                      >
                        <span className="font-mono text-[11px] font-semibold text-[#D4A853] mr-2">
                          {item.abbr}
                        </span>
                        <span className="text-[#EAE4D7] font-medium">{item.label}</span>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap font-mono tabular-nums text-[#C8D0DC]">
                        {item.signName.slice(0, 3)} {formatDMS(item.degreeInSign)}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-[#9DA6B5]">
                        {item.d9SignName.slice(0, 3)}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap">
                        {item.hasAnyHighlight ? (
                          <div className="inline-flex items-center justify-end gap-2.5 font-medium text-[11px]">
                            {item.isVargottama && (
                              <span
                                className="text-[#F2D184]"
                                title="Same sign in D1 Rashi and D9 Navamsha"
                              >
                                Vargottama
                              </span>
                            )}
                            {item.isPushkaraNavamsha && (
                              <span
                                className="text-emerald-300"
                                title="Occupies one of the 24 nourishing Pushkara Navamshas"
                              >
                                Pushkara D9
                              </span>
                            )}
                            {item.isPushkaraBhaga && (
                              <span
                                className="text-teal-300"
                                title={`Within ${item.pushkaraBhagaOrbDeg.toFixed(2)}° of ${item.signName} Pushkara Bhaga (${item.pushkaraBhagaTargetDeg}°)`}
                              >
                                Pushkara Bhaga ({item.pushkaraBhagaTargetDeg}°)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#556075] font-mono">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Special Lagnas (Gulika & Pranapada) + 5 Aprakash Grahas (6 cols) */}
        <section className="xl:col-span-6 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634]">
            <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
              Aprakash Grahas &amp; Special Lagnas
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              BPHS mathematical Upagrahas from Sidereal Sun · Gulika &amp; Pranapada Lagnas
            </p>
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] text-[#7F8B9E]">
                  <th className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A212E] whitespace-nowrap">
                    Point
                  </th>
                  <th className="py-2 px-2 whitespace-nowrap">Rashi &amp; Deg</th>
                  <th className="py-2 px-2 whitespace-nowrap">Nakshatra</th>
                  <th className="py-2 px-2 text-center whitespace-nowrap">Bhava</th>
                  <th className="py-2 pl-2 pr-4 text-right whitespace-nowrap">Formula / Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A212E]">
                {/* Special Lagnas */}
                {[gulika, pranapada].map((sl) => (
                  <tr key={sl.id} className="bg-[#D4A853]/[0.04] hover:bg-[#171E2B] group">
                    <td className="py-2.5 pl-4 pr-2 whitespace-nowrap sticky left-0 z-10 bg-[#161B23] group-hover:bg-[#171E2B] border-r border-[#1A212E] transition-colors">
                      <div className="font-medium text-[#F2D184]">{sl.name}</div>
                      <div className="text-[10.5px] text-[#7E899B]">{sl.sanskritName}</div>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap font-mono tabular-nums text-[#EAE4D7]">
                      {sl.signName} {formatDMS(sl.degreeInSign)}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap text-[#C8D0DC]">
                      {sl.nakshatraName}{' '}
                      <span className="font-mono text-[#8994A7]">P{sl.pada}</span>
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#D4A853]">
                      H{sl.bhavaHouse}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right text-[11px] text-[#8E99AC] whitespace-nowrap">
                      {sl.detailNote}
                    </td>
                  </tr>
                ))}

                {/* 5 Aprakash Grahas */}
                {aprakashGrahas.map((ag) => (
                  <tr key={ag.id} className="hover:bg-[#171E2B] group">
                    <td className="py-2 pl-4 pr-2 whitespace-nowrap sticky left-0 z-10 bg-[#11161F] group-hover:bg-[#171E2B] border-r border-[#1A212E] transition-colors">
                      <div className="font-medium text-[#EAE4D7]">{ag.name}</div>
                      <div className="text-[10.5px] text-[#788498]">{ag.sanskritName}</div>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap font-mono tabular-nums text-[#D7D2C6]">
                      {ag.signName} {formatDMS(ag.degreeInSign)}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap text-[#B8C2D2]">
                      {ag.nakshatraName}{' '}
                      <span className="font-mono text-[#7E899B]">P{ag.pada}</span>
                    </td>
                    <td className="py-2 px-2 text-center font-mono tabular-nums text-[#9DA6B5]">
                      H{ag.bhavaHouse}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-right font-mono text-[11px] text-[#828EA2] whitespace-nowrap">
                      {ag.formula}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Row 2: 12 Bhava Arudha Positions (Show → Arudha positions) & Graha Rashmi (Show → Rays) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 12 Bhava Arudhas Table (6 cols) */}
        <section className="xl:col-span-6 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
                12 Bhava Arudha Positions (AL / A1 – UL / A12)
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                BPHS sign-distance projection with classical 1st/7th exception (+10 shift) &amp; occupants
              </p>
            </div>
            <span className="text-[11px] text-[#F2D184] font-mono">
              AL: {detailedArudhas[0].arudhaSignAbbr} (H{detailedArudhas[0].arudhaHouseFromLagna}) · UL:{' '}
              {detailedArudhas[11].arudhaSignAbbr} (H{detailedArudhas[11].arudhaHouseFromLagna})
            </span>
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] text-[#7F8B9E]">
                  <th className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A212E] whitespace-nowrap">
                    Pada / House
                  </th>
                  <th className="py-2 px-2 whitespace-nowrap">Sign</th>
                  <th className="py-2 px-2 whitespace-nowrap">Lord</th>
                  <th className="py-2 px-2 whitespace-nowrap">Lord&apos;s Sign</th>
                  <th className="py-2 px-2 whitespace-nowrap">Arudha Sign</th>
                  <th className="py-2 pl-2 pr-4 whitespace-nowrap text-right">
                    Occupants
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A212E]">
                {detailedArudhas.map((row) => {
                  const isLordHovered = hoveredPlanet === row.lord;
                  return (
                    <tr
                      key={row.house}
                      title={row.exceptionNote}
                      onMouseEnter={() => onHoverPlanet(row.lord)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className={`transition-colors group ${
                        isLordHovered
                          ? 'bg-[#D4A853]/12'
                          : row.isPrimaryPada
                            ? 'bg-[#D4A853]/[0.06] hover:bg-[#D4A853]/10'
                            : 'hover:bg-[#171E2B]/70'
                      }`}
                    >
                      <td
                        className={`py-2 pl-4 pr-2 whitespace-nowrap sticky left-0 z-10 border-r border-[#1A212E] transition-colors ${
                          isLordHovered
                            ? 'bg-[#21201C]'
                            : row.isPrimaryPada
                              ? 'bg-[#171C24]'
                              : 'bg-[#11161F] group-hover:bg-[#171E2B]'
                        }`}
                      >
                        <span
                          className={`font-mono font-semibold mr-2 ${
                            row.isPrimaryPada ? 'text-[#F2D184]' : 'text-[#D4A853]'
                          }`}
                        >
                          {row.code}
                        </span>
                        <span className="text-[#9DA6B5] font-mono text-[11px]">
                          H{row.house}
                        </span>
                        {row.house === 12 && (
                          <span className="ml-1.5 text-[10px] font-mono text-[#F2D184] uppercase">
                            Upapada
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-[#C8D0DC]">
                        {row.houseSignName}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-[#EAE4D7] font-medium">
                        {row.lord}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-[#9DA6B5]">
                        {row.lordSignName}{' '}
                        <span className="font-mono text-[10.5px] text-[#7D889B]">
                          (H{row.lordHouseFromLagna})
                        </span>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            row.isPrimaryPada ? 'text-[#F2D184]' : 'text-[#F2ECE0]'
                          }`}
                        >
                          {row.arudhaSignName}
                        </span>{' '}
                        <span className="font-mono text-[10.5px] text-[#8D97A7]">
                          (H{row.arudhaHouseFromLagna})
                        </span>
                        {row.exceptionApplied && (
                          <span
                            className="ml-1.5 text-[10px] font-mono text-amber-300"
                            title={row.exceptionNote}
                          >
                            +10
                          </span>
                        )}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap font-mono">
                        {row.occupants.length === 0 ? (
                          <span className="text-[#556075]">—</span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1">
                            {row.occupants.map((occ) => (
                              <span
                                key={occ.id}
                                onMouseEnter={(e) => {
                                  e.stopPropagation();
                                  onHoverPlanet(occ.id);
                                }}
                                onMouseLeave={() => onHoverPlanet(null)}
                                className={`px-1.5 py-0.5 rounded text-[10.5px] border ${
                                  hoveredPlanet === occ.id
                                    ? 'bg-[#D4A853]/25 border-[#D4A853]/60 text-[#F2D184]'
                                    : 'bg-[#0D1118] border-[#252F40] text-[#D8DFEB]'
                                }`}
                              >
                                {occ.abbr}
                                {occ.isRetrograde ? '®' : ''}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Graha Rashmi Table (Show → Rays — Phalit.exe RASHMI, 6 cols) */}
        <section className="xl:col-span-6 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
                Graha Rashmi (Phalit.exe RASHMI)
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Ishta · Kashta (60 − Ishta) · Shubharashmi (×7.5, max 60) · Uchchabala × Rashmiphal-Sanskaar
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#F2D184] shrink-0">
              Total Rashmiphala: {grahaRashmi.totalRashmiphala.toFixed(2)}
            </span>
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] text-[#7F8B9E]">
                  <th className="py-2 pl-4 pr-2 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A212E] whitespace-nowrap">
                    Graha
                  </th>
                  <th className="py-2 px-2 text-right whitespace-nowrap">
                    Ishta
                  </th>
                  <th className="py-2 px-2 text-right whitespace-nowrap">
                    Kashta
                  </th>
                  <th
                    className="py-2 px-2 text-right whitespace-nowrap"
                    title="Shubharashmi scaled × 7.5 (max 60)"
                  >
                    Shubharashmi
                  </th>
                  <th
                    className="py-2 px-2 text-right whitespace-nowrap"
                    title="Uchchabala (max 60 Virupas)"
                  >
                    Uchchabala
                  </th>
                  <th className="py-2 px-2 whitespace-nowrap">Sanskaara</th>
                  <th
                    className="py-2 pl-2 pr-4 text-right whitespace-nowrap"
                    title="Uchchabala × Sanskaara"
                  >
                    Rashmiphala
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A212E]">
                {grahaRashmi.rows.map((r) => {
                  const isHovered = hoveredPlanet === r.planetId;
                  const isZeroedCombust = r.sanskaara === 0;
                  return (
                    <tr
                      key={r.planetId}
                      onMouseEnter={() => onHoverPlanet(r.planetId)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className={`transition-colors group ${
                        isHovered ? 'bg-[#D4A853]/12' : 'hover:bg-[#171E2B]/70'
                      }`}
                    >
                      <td
                        className={`py-2 pl-4 pr-2 whitespace-nowrap sticky left-0 z-10 border-r border-[#1A212E] transition-colors ${
                          isHovered
                            ? 'bg-[#21201C]'
                            : 'bg-[#11161F] group-hover:bg-[#171E2B]'
                        }`}
                      >
                        <span className="font-mono text-[11px] font-semibold text-[#D4A853] mr-1.5">
                          {r.abbr}
                        </span>
                        <span className="text-[#EAE4D7] font-medium">
                          {r.planetId}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-emerald-300/90">
                        {r.ishta.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-[#9DA6B5]">
                        {r.kashta.toFixed(2)}
                      </td>
                      <td
                        className="py-2 px-2 text-right font-mono tabular-nums text-[#C8D0DC]"
                        title={`Raw Shubharashmi: ${r.shubharashmiRays.toFixed(2)} / 8 rays (× 7.5 = ${r.shubharashmi.toFixed(2)})`}
                      >
                        {r.shubharashmi.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-[#EAE4D7]">
                        {r.uchchabala.toFixed(2)}
                      </td>
                      <td
                        className="py-2 px-2 whitespace-nowrap text-[11px]"
                        title={
                          r.isCombustExempt
                            ? `${r.sanskaaraLabel} (×${r.sanskaara}) — Combust ${r.planetId} exempt from zeroing`
                            : `${r.sanskaaraLabel} (×${r.sanskaara})`
                        }
                      >
                        <span
                          className={`font-mono tabular-nums mr-1 ${
                            isZeroedCombust
                              ? 'text-rose-400 font-semibold'
                              : r.sanskaara > 1
                                ? 'text-emerald-300'
                                : r.sanskaara < 1
                                  ? 'text-amber-300'
                                  : 'text-[#C8D0DC]'
                          }`}
                        >
                          ×{r.sanskaara}
                        </span>
                        <span className="text-[#8994A7]">
                          {r.sanskaaraLabel}
                          {r.isCombustExempt ? ' · Asta*' : ''}
                        </span>
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right font-mono tabular-nums font-semibold">
                        <span
                          className={
                            isZeroedCombust
                              ? 'text-rose-400'
                              : r.rashmiphala >= 60
                                ? 'text-emerald-300'
                                : 'text-[#F2D184]'
                          }
                        >
                          {r.rashmiphala.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#0D1118] border-t border-[#222B3A]">
                  <td className="py-2.5 pl-4 pr-2 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A212E] font-semibold text-[#F2ECE0] whitespace-nowrap">
                    Total (Sun–Sat)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-300/90">
                    {grahaRashmi.totalIshta.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#9DA6B5]">
                    {grahaRashmi.totalKashta.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#C8D0DC]">
                    {grahaRashmi.totalShubharashmi.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#EAE4D7]">
                    {grahaRashmi.totalUchchabala.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2 text-[10.5px] text-[#7D889B] whitespace-nowrap">
                    *Me/Ve exempt
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums font-semibold text-[#F2D184]">
                    {grahaRashmi.totalRashmiphala.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>

      {/* Row 2B: Argala & Virodhargala Calculator + Badhaka & Kendresh–Trikonesh Rajayoga */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 1. Argala & Virodhargala Calculator (6 cols) */}
        <section className="xl:col-span-6 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
                Argala &amp; Virodhargala Calculator
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Reference:{' '}
                <span className="text-[#F2D184] font-medium">
                  {argalaAnalysis.referenceLabel}
                </span>{' '}
                · {argalaAnalysis.prevailingCount} prevailing ·{' '}
                {argalaAnalysis.obstructedCount} obstructed
              </p>
            </div>
            <span className="text-[11px] text-[#7E899B] font-mono whitespace-nowrap">
              BPHS Ch. 31
            </span>
          </div>

          {/* Reference House (H1–H12) & Graha (Su–Ke) Selector */}
          <div className="px-4 py-3 border-b border-[#1A2230] bg-[#0D1118] space-y-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] text-[#7D889B] mr-1.5 w-11 shrink-0">
                House
              </span>
              {HOUSE_REF_KEYS.map((hk) => {
                const active = argalaRef === hk;
                return (
                  <button
                    key={hk}
                    type="button"
                    onClick={() => setArgalaRef(hk)}
                    className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/50 font-semibold'
                        : 'text-[#8D98AB] hover:text-[#EAE4D7] border border-transparent hover:bg-[#171E2B]'
                    }`}
                  >
                    {hk}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] text-[#7D889B] mr-1.5 w-11 shrink-0">
                Graha
              </span>
              {PLANET_REF_KEYS.map((pid) => {
                const active = argalaRef === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setArgalaRef(pid)}
                    onMouseEnter={() => onHoverPlanet(pid)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className={`px-2 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#D4A853]/20 text-[#F2D184] border border-[#D4A853]/50 font-semibold'
                        : 'text-[#8D98AB] hover:text-[#EAE4D7] border border-transparent hover:bg-[#171E2B]'
                    }`}
                  >
                    {PLANET_META[pid].abbr}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] text-[#7F8B9E]">
                  <th className="py-2 pl-4 pr-2 whitespace-nowrap">Argala Pair</th>
                  <th className="py-2 px-2 whitespace-nowrap">Argala House</th>
                  <th className="py-2 px-2 whitespace-nowrap">Virodhargala</th>
                  <th className="py-2 px-2 text-center whitespace-nowrap">Count</th>
                  <th className="py-2 pl-2 pr-4 text-right whitespace-nowrap">Net Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A212E]">
                {argalaAnalysis.pairs.map((pair) => (
                  <tr key={pair.id} className="hover:bg-[#171E2B]/60">
                    <td className="py-2.5 pl-4 pr-2 align-top whitespace-nowrap">
                      <div className="font-medium text-[#EAE4D7]">{pair.name}</div>
                      <div className="text-[10.5px] font-mono tabular-nums text-[#7E899B] mt-0.5">
                        {pair.argalaOffset}th vs {pair.virodhaOffset}th
                        {pair.polarityLabel !== '—' ? ` · ${pair.polarityLabel}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 align-top">
                      <div className="text-[10.5px] font-mono text-[#8D98AB] mb-0.5">
                        H{pair.argalaHouseFromLagna} · {pair.argalaSignAbbr}
                      </div>
                      {pair.argalaPlanets.length === 0 ? (
                        <span className="text-[#626E82]">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-[11px]">
                          {pair.argalaPlanets.map((occ) => (
                            <span
                              key={occ.id}
                              onMouseEnter={() => onHoverPlanet(occ.id)}
                              onMouseLeave={() => onHoverPlanet(null)}
                              title={`${occ.id} (${occ.nature})`}
                              className={`cursor-default ${
                                hoveredPlanet === occ.id
                                  ? 'text-[#F5D384] font-semibold'
                                  : occ.nature === 'Benefic'
                                    ? 'text-emerald-300'
                                    : 'text-rose-300'
                              }`}
                            >
                              {occ.abbr}
                              {occ.isRetrograde ? '(R)' : ''}
                              <span className="text-[9.5px] opacity-75 ml-0.5">
                                {occ.nature === 'Benefic' ? 'B' : 'M'}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2 align-top">
                      <div className="text-[10.5px] font-mono text-[#8D98AB] mb-0.5">
                        H{pair.virodhaHouseFromLagna} · {pair.virodhaSignAbbr}
                      </div>
                      {pair.virodhaPlanets.length === 0 ? (
                        <span className="text-[#626E82]">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-[11px]">
                          {pair.virodhaPlanets.map((occ) => (
                            <span
                              key={occ.id}
                              onMouseEnter={() => onHoverPlanet(occ.id)}
                              onMouseLeave={() => onHoverPlanet(null)}
                              title={`${occ.id} (${occ.nature})`}
                              className={`cursor-default ${
                                hoveredPlanet === occ.id
                                  ? 'text-[#F5D384] font-semibold'
                                  : occ.nature === 'Benefic'
                                    ? 'text-emerald-300'
                                    : 'text-rose-300'
                              }`}
                            >
                              {occ.abbr}
                              {occ.isRetrograde ? '(R)' : ''}
                              <span className="text-[9.5px] opacity-75 ml-0.5">
                                {occ.nature === 'Benefic' ? 'B' : 'M'}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2 align-top text-center font-mono tabular-nums text-[#C8D0DC] whitespace-nowrap">
                      {pair.argalaCount} : {pair.virodhaCount}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 align-top text-right whitespace-nowrap">
                      <div className={getArgalaStatusTextClass(pair.status)}>
                        {pair.status}
                      </div>
                      {pair.isViparitaArgala && (
                        <div className="text-[10px] text-amber-300 mt-0.5">
                          3+ Malefics in 3rd
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 border-t border-[#1A2230] bg-[#0D1118] text-[11px] text-[#7D889B]">
            <span className="text-emerald-300 font-mono">B</span> Natural Benefic ·{' '}
            <span className="text-rose-300 font-mono">M</span> Natural Malefic · Viparita Argala triggers when 3+ malefics occupy the 3rd from reference.
          </div>
        </section>

        {/* 2. Badhaka & Kendresh–Trikonesh Rajayoga Card (6 cols) */}
        <section className="xl:col-span-6 bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
                Badhaka &amp; Kendresh–Trikonesh Rajayoga
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Lagna Modality Obstruction Lord (Badhakesh) · Yogakaraka &amp; Kendra–Trikona Connections
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#D4A853] shrink-0">
              {badhakaRajayoga.rajayoga.connections.length} Rajayogas
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-5">
            {/* Badhaka Sthana & Badhakesh Readout */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#1C2432] pb-1.5">
                <h3 className="text-xs font-semibold text-[#EAE4D7]">
                  Badhaka Sthana &amp; Badhakesh
                </h3>
                <span className="text-[11px] text-[#8D98AB] font-mono">
                  {badhakaRajayoga.badhaka.lagnaSignName} ({badhakaRajayoga.badhaka.modality}) → H
                  {badhakaRajayoga.badhaka.badhakaHouse}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-[#0D1118] border border-[#1E2634] rounded-md px-3 py-2.5">
                  <div className="text-[10.5px] text-[#7E899B]">Badhaka House</div>
                  <div className="font-mono tabular-nums text-[#F2ECE0] font-semibold mt-0.5">
                    H{badhakaRajayoga.badhaka.badhakaHouse} ·{' '}
                    {badhakaRajayoga.badhaka.badhakaSignName}
                  </div>
                  <div className="text-[10.5px] text-[#8D98AB] mt-0.5">
                    {badhakaRajayoga.badhaka.modality === 'Movable'
                      ? 'Movable Lagna (11th)'
                      : badhakaRajayoga.badhaka.modality === 'Fixed'
                        ? 'Fixed Lagna (9th)'
                        : 'Dual Lagna (7th)'}
                  </div>
                </div>

                <div
                  className="bg-[#0D1118] border border-[#1E2634] rounded-md px-3 py-2.5 cursor-default"
                  onMouseEnter={() =>
                    onHoverPlanet(badhakaRajayoga.badhaka.badhakesh)
                  }
                  onMouseLeave={() => onHoverPlanet(null)}
                >
                  <div className="text-[10.5px] text-[#7E899B]">Badhakesh</div>
                  <div className="font-semibold text-amber-300 mt-0.5">
                    {badhakaRajayoga.badhaka.badhakesh}
                    {badhakaRajayoga.badhaka.badhakeshIsRetrograde ? ' (R)' : ''}
                  </div>
                  <div className="text-[10.5px] font-mono tabular-nums text-[#9DA6B5] mt-0.5">
                    In {badhakaRajayoga.badhaka.badhakeshPlacedSignName} · Bhava H
                    {badhakaRajayoga.badhaka.badhakeshPlacedBhavaHouse}
                  </div>
                </div>

                <div className="bg-[#0D1118] border border-[#1E2634] rounded-md px-3 py-2.5">
                  <div className="text-[10.5px] text-[#7E899B]">
                    Badhaka Occupants
                  </div>
                  <div className="font-mono text-[#EAE4D7] font-medium mt-0.5">
                    {badhakaRajayoga.badhaka.occupantsInRashi.length === 0 ? (
                      <span className="text-[#6E7A8D]">None (Unoccupied)</span>
                    ) : (
                      badhakaRajayoga.badhaka.occupantsInRashi.map((occ, idx) => (
                        <span
                          key={occ.id}
                          onMouseEnter={() => onHoverPlanet(occ.id)}
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={`cursor-default ${
                            hoveredPlanet === occ.id
                              ? 'text-[#F5D384]'
                              : 'text-rose-300'
                          }`}
                        >
                          {idx > 0 ? ', ' : ''}
                          {occ.abbr}
                          {occ.isRetrograde ? '(R)' : ''}
                        </span>
                      ))
                    )}
                  </div>
                  <div className="text-[10.5px] text-[#7E899B] mt-0.5">
                    Bhava H{badhakaRajayoga.badhaka.badhakaHouse}:{' '}
                    {badhakaRajayoga.badhaka.occupantsInBhava.length === 0
                      ? 'None'
                      : badhakaRajayoga.badhaka.occupantsInBhava
                          .map((o) => o.abbr)
                          .join(', ')}
                  </div>
                </div>
              </div>
            </div>

            {/* Kendresh–Trikonesh Rajayoga & Yogakaraka */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1C2432] pb-1.5">
                <h3 className="text-xs font-semibold text-[#EAE4D7]">
                  Kendresh–Trikonesh Rajayoga
                </h3>
                <div className="text-[11px] font-mono text-[#8D98AB]">
                  {badhakaRajayoga.rajayoga.yogakarakas.length > 0 ? (
                    <span className="text-emerald-400 font-semibold">
                      Yogakaraka:{' '}
                      {badhakaRajayoga.rajayoga.yogakarakas
                        .map(
                          (y) =>
                            `${y.lord} (K${y.kendraHouses.join('/')}+T${y.trikonaHouses.join('/')})`
                        )
                        .join(', ')}
                    </span>
                  ) : (
                    <span>
                      No single Yogakaraka · Lagna Lord {badhakaRajayoga.rajayoga.lagnaLord} (K1/T1)
                    </span>
                  )}
                </div>
              </div>

              {/* Kendra & Trikona Lord Lineup */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11.5px]">
                <div className="bg-[#0D1118] border border-[#1E2634] rounded-md px-3 py-2">
                  <span className="text-[#7E899B] mr-1.5">Kendra Lords:</span>
                  <span className="font-mono text-[#EAE4D7]">
                    {badhakaRajayoga.rajayoga.kendraLords
                      .map((k) => `H${k.house} ${k.abbr}`)
                      .join(' · ')}
                  </span>
                </div>
                <div className="bg-[#0D1118] border border-[#1E2634] rounded-md px-3 py-2">
                  <span className="text-[#7E899B] mr-1.5">Trikona Lords:</span>
                  <span className="font-mono text-[#EAE4D7]">
                    {badhakaRajayoga.rajayoga.trikonaLords
                      .map((t) => `H${t.house} ${t.abbr}`)
                      .join(' · ')}
                  </span>
                </div>
              </div>

              {/* Active Kendra–Trikona Connections */}
              {badhakaRajayoga.rajayoga.connections.length === 0 ? (
                <div className="text-xs text-[#7D889B] bg-[#0D1118] border border-[#1E2634] rounded-md px-3.5 py-3">
                  No direct Kendra–Trikona lord Conjunction, Mutual Sphuta Drishti, or Parivartana detected in D1.
                </div>
              ) : (
                <div className="divide-y divide-[#1A212E] border border-[#1E2634] rounded-md bg-[#0D1118]">
                  {badhakaRajayoga.rajayoga.connections.map((conn) => (
                    <div
                      key={`${conn.planetA}-${conn.planetB}`}
                      onMouseEnter={() => onHoverPlanet(conn.planetA)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className="px-3.5 py-2.5 text-xs flex flex-wrap items-baseline justify-between gap-2 hover:bg-[#151C28]/70 transition-colors"
                    >
                      <div>
                        <span className="font-semibold text-[#F2D184]">
                          {conn.planetA}
                        </span>{' '}
                        <span className="font-mono text-[10.5px] text-[#8D98AB]">
                          ({conn.rolesA})
                        </span>
                        <span className="mx-1.5 text-[#6E7A8D]">↔</span>
                        <span className="font-semibold text-[#F2D184]">
                          {conn.planetB}
                        </span>{' '}
                        <span className="font-mono text-[10.5px] text-[#8D98AB]">
                          ({conn.rolesB})
                        </span>
                        <div className="text-[11px] text-[#9DA6B5] mt-0.5">
                          {conn.detail}
                        </div>
                      </div>
                      <span className="font-mono text-[10.5px] text-emerald-300 whitespace-nowrap">
                        {conn.connections.join(' + ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: 4-Type Sambandh Matrix (Parivartana, Bhavesha-Drishti, Yuti, Mutual Full Drishti) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2634]">
          <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
            4-Type Sambandh Matrix
          </h2>
          <p className="text-xs text-[#8994A7] mt-0.5">
            Classical Kundalee planetary connections: Sign Exchange, Bhavesha-Drishti (&gt;30 Virupas), Sripati Bhava Yuti &amp; Mutual Drishti
          </p>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Parivartana */}
          <div className="bg-[#0D1118] border border-[#1E2634] rounded-md p-3.5">
            <div className="flex items-baseline justify-between border-b border-[#1A212E] pb-2 mb-2.5">
              <h3 className="text-xs font-semibold text-[#F2D184] uppercase tracking-wider">
                1. Parivartana (Sign Exchange)
              </h3>
              <span className="font-mono text-[11px] text-[#7E899B]">
                {sambandh.parivartana.length}
              </span>
            </div>
            {sambandh.parivartana.length === 0 ? (
              <p className="text-xs text-[#6F7B8F]">No mutual sign exchanges present.</p>
            ) : (
              <ul className="divide-y divide-[#171E2B] text-xs">
                {sambandh.parivartana.map((pv) => (
                  <li
                    key={`${pv.planetA}-${pv.planetB}`}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-[#EAE4D7]">
                      <strong className="text-[#D4A853] font-medium">{pv.planetA}</strong> ({pv.signA.slice(0, 3)}, H{pv.houseA}) ⇄{' '}
                      <strong className="text-[#D4A853] font-medium">{pv.planetB}</strong> ({pv.signB.slice(0, 3)}, H{pv.houseB})
                    </span>
                    <span
                      className={
                        pv.category === 'Maha Yoga'
                          ? 'text-emerald-300 text-[11px]'
                          : 'text-amber-300 text-[11px]'
                      }
                    >
                      {pv.category}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 2. Bhavesha-Drishti */}
          <div className="bg-[#0D1118] border border-[#1E2634] rounded-md p-3.5">
            <div className="flex items-baseline justify-between border-b border-[#1A212E] pb-2 mb-2.5">
              <h3 className="text-xs font-semibold text-[#F2D184] uppercase tracking-wider">
                2. Bhavesha-Drishti (&gt;30 Virupas)
              </h3>
              <span className="font-mono text-[11px] text-[#7E899B]">
                {sambandh.bhaveshaDrishti.length}
              </span>
            </div>
            {sambandh.bhaveshaDrishti.length === 0 ? (
              <p className="text-xs text-[#6F7B8F]">
                No sign lord aspects an occupant of its own sign above 30 Virupas.
              </p>
            ) : (
              <ul className="divide-y divide-[#171E2B] text-xs">
                {sambandh.bhaveshaDrishti.map((bd) => (
                  <li
                    key={`${bd.lord}-${bd.occupant}-${bd.isCoLord ? 'co' : 'p'}`}
                    onMouseEnter={() => onHoverPlanet(bd.lord)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-[#EAE4D7]">
                      <strong className="text-[#D4A853] font-medium">{bd.lord}</strong>
                      {bd.isCoLord && (
                        <span className="text-[10px] text-[#8994A7] ml-1">(co-lord)</span>
                      )}{' '}
                      → <strong className="text-[#F2ECE0] font-medium">{bd.occupant}</strong>{' '}
                      <span className="text-[#7E899B]">in {bd.signName}</span>
                    </span>
                    <span className="font-mono tabular-nums text-emerald-300 shrink-0">
                      {bd.virupas.toFixed(1)} V
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 3. Yuti (Same Sripati Bhava) */}
          <div className="bg-[#0D1118] border border-[#1E2634] rounded-md p-3.5">
            <div className="flex items-baseline justify-between border-b border-[#1A212E] pb-2 mb-2.5">
              <h3 className="text-xs font-semibold text-[#F2D184] uppercase tracking-wider">
                3. Yuti (Same Sripati Bhava)
              </h3>
              <span className="font-mono text-[11px] text-[#7E899B]">
                {sambandh.yuti.length}
              </span>
            </div>
            {sambandh.yuti.length === 0 ? (
              <p className="text-xs text-[#6F7B8F]">
                No planets share the same Sripati Bhava house.
              </p>
            ) : (
              <ul className="divide-y divide-[#171E2B] text-xs">
                {sambandh.yuti.map((y) => (
                  <li
                    key={`${y.bhavaHouse}-${y.planetA}-${y.planetB}`}
                    onMouseEnter={() => onHoverPlanet(y.planetA)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-[#EAE4D7]">
                      <span className="font-mono text-[#D4A853] mr-2">H{y.bhavaHouse}</span>
                      <strong className="font-medium">{y.planetA}</strong> +{' '}
                      <strong className="font-medium">{y.planetB}</strong>
                      {!y.sameRashi && (
                        <span className="text-[10.5px] text-amber-300/90 ml-1.5">
                          (cross-sign)
                        </span>
                      )}
                    </span>
                    <span className="font-mono tabular-nums text-[#9DA6B5] shrink-0">
                      Δ {y.separationDeg.toFixed(2)}°
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 4. Mutual Full Drishti */}
          <div className="bg-[#0D1118] border border-[#1E2634] rounded-md p-3.5">
            <div className="flex items-baseline justify-between border-b border-[#1A212E] pb-2 mb-2.5">
              <h3 className="text-xs font-semibold text-[#F2D184] uppercase tracking-wider">
                4. Mutual Drishti (&gt;30 Virupas Each)
              </h3>
              <span className="font-mono text-[11px] text-[#7E899B]">
                {sambandh.mutualDrishti.length}
              </span>
            </div>
            {sambandh.mutualDrishti.length === 0 ? (
              <p className="text-xs text-[#6F7B8F]">
                No mutual planetary aspects exceeding 30 Virupas each.
              </p>
            ) : (
              <ul className="divide-y divide-[#171E2B] text-xs">
                {sambandh.mutualDrishti.map((md) => (
                  <li
                    key={`${md.planetA}-${md.planetB}`}
                    onMouseEnter={() => onHoverPlanet(md.planetA)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-[#EAE4D7]">
                      <strong className="text-[#D4A853] font-medium">{md.planetA}</strong> ⇄{' '}
                      <strong className="text-[#D4A853] font-medium">{md.planetB}</strong>
                      {md.isFullMutual && (
                        <span className="ml-1.5 text-[10.5px] text-emerald-300">
                          Full
                        </span>
                      )}
                    </span>
                    <span className="font-mono tabular-nums text-[#C8D0DC] shrink-0">
                      {md.virupasAToB.toFixed(0)}V / {md.virupasBToA.toFixed(0)}V
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Row 4: Complete Shodashvarga Presiding Devatas Table (D2..D60) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
              Shodashvarga Presiding Devatas (D2–D60)
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Brihat Parashara Hora Shastra Ch. 6 divisional deities across all 15 higher Vargas, including all 60 Shashtiamsha (D60) deities
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#8994A7]">
            <span>
              D60: <strong className="text-emerald-300 font-medium">Shubha</strong> ·{' '}
              <strong className="text-rose-300 font-medium">Krura</strong>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] text-[#7F8B9E]">
                <th className="py-2.5 pl-4 pr-3 sticky left-0 bg-[#0D1118] z-10 border-r border-[#1C2432] whitespace-nowrap">
                  Body
                </th>
                {DEVATA_VARGA_IDS.map((vId) => (
                  <th
                    key={vId}
                    className={`py-2.5 px-2.5 font-mono whitespace-nowrap ${
                      PRIMARY_DEVATA_VARGAS.has(vId)
                        ? 'text-[#D4A853]'
                        : 'text-[#7F8B9E]'
                    }`}
                  >
                    {vId}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A212E]">
              {devataRows.map((row) => {
                const isHovered =
                  row.bodyId !== 'Lagna' && hoveredPlanet === row.bodyId;
                return (
                  <tr
                    key={row.bodyId}
                    onMouseEnter={() => hoverBody(row.bodyId)}
                    onMouseLeave={() => hoverBody(null)}
                    className={`transition-colors group ${
                      isHovered
                        ? 'bg-[#D4A853]/12'
                        : row.bodyId === 'Lagna'
                          ? 'bg-[#D4A853]/[0.03] hover:bg-[#171E2B]'
                          : 'hover:bg-[#171E2B]'
                    }`}
                  >
                    <td
                      className={`py-2 pl-4 pr-3 sticky left-0 z-10 border-r border-[#1C2432] whitespace-nowrap transition-colors ${
                        isHovered
                          ? 'bg-[#21201C]'
                          : row.bodyId === 'Lagna'
                            ? 'bg-[#151A22] group-hover:bg-[#171E2B]'
                            : 'bg-[#11161F] group-hover:bg-[#171E2B]'
                      }`}
                    >
                      <span className="font-mono text-[11px] font-semibold text-[#D4A853] mr-1.5">
                        {row.abbr}
                      </span>
                      <span className="text-[#EAE4D7] font-medium">{row.label}</span>
                    </td>
                    {DEVATA_VARGA_IDS.map((vId) => {
                      const cell = row.devatas[vId];
                      const isD60 = vId === 'D60';
                      const textClass = isD60
                        ? cell.nature === 'Benefic'
                          ? 'text-emerald-300 font-medium'
                          : 'text-rose-300 font-medium'
                        : PRIMARY_DEVATA_VARGAS.has(vId)
                          ? 'text-[#EAE4D7]'
                          : 'text-[#B5BFCF]';

                      return (
                        <td
                          key={vId}
                          title={`${row.label} ${vId}: ${cell.deity} (${cell.signName}, Part #${cell.partNumber}${
                            cell.nature ? ` · ${cell.nature}` : ''
                          })`}
                          className={`py-2 px-2.5 whitespace-nowrap ${textClass}`}
                        >
                          <span>{cell.deity}</span>
                          <span className="ml-1 font-mono text-[10px] text-[#667286]">
                            {cell.signAbbr}
                          </span>
                        </td>
                      );
                    })}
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
