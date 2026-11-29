import React from 'react';
import {
  AdvancedKundaleeResult,
  DEVATA_VARGA_IDS,
  DevataVargaId,
} from '../engine/advancedKundalee';
import { AprakashGrahaPosition } from '../engine/kundaleeAnalysis';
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
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

const PRIMARY_DEVATA_VARGAS: ReadonlySet<DevataVargaId> = new Set([
  'D9',
  'D10',
  'D60',
]);

export const DeepAnalysisPanel: React.FC<DeepAnalysisPanelProps> = ({
  chart,
  advanced,
  aprakashGrahas,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const { devataRows, vargottamaPushkara, sambandh, arudhaPadas } = advanced;
  const highlightedBodies = vargottamaPushkara.filter((v) => v.hasAnyHighlight);
  const { gulika, pranapada } = chart.specialLagnas;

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

      {/* Row 2: Arudha Padas (A1–A12, AL & UL) */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2634] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#F2ECE0] tracking-wide">
              Arudha Padas (A1–A12, AL &amp; UL)
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              BPHS / Jaimini Bhava Padas with classical 1st/7th exception (+10 shift) &amp; dual-lordship resolution
            </p>
          </div>
          <span className="text-[11px] text-[#7D889B] font-mono">
            AL = {arudhaPadas[0].arudhaSignName} (H{arudhaPadas[0].arudhaHouseFromLagna}) · UL ={' '}
            {arudhaPadas[11].arudhaSignName} (H{arudhaPadas[11].arudhaHouseFromLagna})
          </span>
        </div>

        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {arudhaPadas.map((ap) => {
            const isKeyPada = ap.house === 1 || ap.house === 12;
            return (
              <div
                key={ap.house}
                title={ap.note}
                onMouseEnter={() => onHoverPlanet(ap.lord)}
                onMouseLeave={() => onHoverPlanet(null)}
                className={`p-3 rounded-md border transition-colors ${
                  isKeyPada
                    ? 'bg-[#D4A853]/[0.07] border-[#D4A853]/40'
                    : 'bg-[#0D1118] border-[#1E2634] hover:border-[#2E3A4F]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-1">
                  <span
                    className={`font-mono text-xs font-semibold ${
                      isKeyPada ? 'text-[#F2D184]' : 'text-[#D4A853]'
                    }`}
                  >
                    {ap.code}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#7D889B]">
                    H{ap.arudhaHouseFromLagna}
                  </span>
                </div>
                <div className="text-sm font-medium text-[#F2ECE0] mt-1 truncate">
                  {ap.arudhaSignName}
                </div>
                <div className="text-[10.5px] text-[#7E899B] truncate mt-0.5">
                  {ap.name}
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-[#1A212E] flex items-center justify-between text-[10px] text-[#8A95A8]">
                  <span>
                    Lord: <strong className="text-[#C8D0DC] font-medium">{PLANET_META[ap.lord].abbr}</strong>
                  </span>
                  {ap.exceptionApplied && (
                    <span className="text-amber-300 font-mono" title={ap.note}>
                      +10 exc.
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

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
