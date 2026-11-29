import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  BhaveshaSummary,
  UchchadiInfo,
  computeBhavamshadiMap,
} from '../engine/kundaleeAnalysis';
import {
  ChartCalculationResult,
  PlanetId,
  RASHI_NAMES,
  formatDMS,
} from '../engine/suryaSiddhanta';
import {
  CharaKarakaScheme,
  computeCharaKarakas,
  computeVargaSign,
} from '../engine/vargas';

interface PlanetaryTableProps {
  chart: ChartCalculationResult;
  uchchadi: Record<PlanetId, UchchadiInfo>;
  bhavesha: BhaveshaSummary;
  karakaScheme: CharaKarakaScheme;
  onChangeKarakaScheme: (scheme: CharaKarakaScheme) => void;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

function getUchchadiColorClass(info: UchchadiInfo): string {
  if (info.isCombust) {
    return 'text-amber-300 font-semibold';
  }
  if (info.baseCode >= 8) return 'text-emerald-300 font-semibold'; // Exalted / Moolatrikona
  if (info.baseCode === 7) return 'text-[#F2D184] font-semibold'; // Own Sign
  if (info.baseCode >= 5) return 'text-teal-300'; // Great Friend / Friend
  if (info.baseCode === 4) return 'text-[#C8D0DC]'; // Neutral
  if (info.baseCode === 3) return 'text-amber-300/90'; // Enemy
  return 'text-rose-400 font-semibold'; // Great Enemy / Debilitated
}

function getUchchadiShortLabel(info: UchchadiInfo): string {
  if (info.isCombust) return 'Asta';
  switch (info.baseCode) {
    case 9:
      return 'Uchc';
    case 8:
      return 'Mool';
    case 7:
      return 'Swak';
    case 6:
      return 'AdhM';
    case 5:
      return 'Mitr';
    case 4:
      return 'Sama';
    case 3:
      return 'Shat';
    case 2:
      return 'AdhS';
    case 1:
      return 'Neec';
    default:
      return info.sanskritLabel.slice(0, 4);
  }
}

export const PlanetaryTable: React.FC<PlanetaryTableProps> = ({
  chart,
  uchchadi,
  bhavesha,
  karakaScheme,
  onChangeKarakaScheme,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const karakaResult = computeCharaKarakas(chart.planets, karakaScheme);
  const { byPlanet: karakasByPlanet, tieInfo } = karakaResult;
  const ascD9 = computeVargaSign(chart.ascendant.longitude, 'D9');
  const bhavamshadiMap = useMemo(() => computeBhavamshadiMap(chart), [chart]);

  return (
    <section
      id="planetary-table"
      className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden"
    >
      {/* Header bar */}
      <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
            Planetary Longitudes, Uchchadi &amp; Bhavesha
          </h2>
          <p className="text-xs text-[#8994A7] mt-0.5">
            True Sidereal Spashta Graha · Uchchadi Sanketa (1–9, +10 Asta) · Sripati Bhava-Madhya Lordship
          </p>
        </div>

        {/* 7-Karaka vs 8-Karaka Segmented Control */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#8994A7] hidden sm:inline">Jaimini Scheme</span>
          <div
            className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
            role="group"
            aria-label="Chara Karaka scheme"
          >
            <button
              type="button"
              onClick={() => onChangeKarakaScheme('7')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                karakaScheme === '7'
                  ? 'bg-[#D4A853] text-[#0B0E14]'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
              }`}
            >
              7-Karaka
            </button>
            <button
              type="button"
              onClick={() => onChangeKarakaScheme('8')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                karakaScheme === '8'
                  ? 'bg-[#D4A853] text-[#0B0E14]'
                  : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
              }`}
            >
              8-Karaka (with PiK)
            </button>
          </div>
        </div>
      </div>

      {/* BPHS 7-Karaka 1-Arcminute Tie-Breaker Notice */}
      {tieInfo.hasTie && tieInfo.summary && (
        <div
          role="status"
          className="px-5 py-2.5 bg-[#D4A853]/10 border-b border-[#D4A853]/30 text-xs text-[#EBD094]"
        >
          <strong className="font-semibold text-[#F5D996]">BPHS Karaka Tie-Breaker Active:</strong>{' '}
          {tieInfo.summary}
        </div>
      )}

      {/* Skipped Sign / Zero-House Classical Lord Warning (Kundalee Bhava-Madhya Rule) */}
      {bhavesha.zeroHouseLords.length > 0 && (
        <div
          role="alert"
          className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/30 text-xs text-amber-200 flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold text-amber-300">
              Bhava-Madhya Lordship Warning (0 Houses Owned):
            </strong>{' '}
            {bhavesha.zeroHouseLords.join(', ')} own no Sripati Bhava Madhya cusps because{' '}
            {bhavesha.skippedSigns.map((s) => s.signName).join(', ')}{' '}
            {bhavesha.skippedSigns.length === 1 ? 'is intercepted (skipped)' : 'are intercepted (skipped)'}
            {bhavesha.duplicatedSigns.length > 0 && (
              <>
                {' '}while{' '}
                {bhavesha.duplicatedSigns
                  .map((d) => `${d.signName} spans H${d.houses.join(', H')}`)
                  .join('; ')}
              </>
            )}
            .
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="overflow-x-auto overscroll-x-contain">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1F2735] bg-[#0D1118] text-[11px] font-medium text-[#7F8B9E]">
              <th className="py-2.5 pl-4 sm:pl-5 pr-3 whitespace-nowrap sticky left-0 z-10 bg-[#0D1118] border-r border-[#1C2432]">
                Body
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">Rashi</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Deg in Sign</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Sidereal 360°</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Nakshatra</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Motion</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Bhava</th>
              <th
                className="py-2.5 px-3 whitespace-nowrap"
                title="Normalized Sripati Bhavamshadi (0°-30° scale where Bhava Madhya = 15° 00' 00&quot;; Sandhi flagged within 3° of 0° or 30°)"
              >
                Bhavamshadi
              </th>
              <th
                className="py-2.5 px-3 whitespace-nowrap"
                title="True Sripati Bhava-Madhya houses owned by each planet (may be 0, 1, 2, or 3+)"
              >
                Bhavesha
              </th>
              <th
                className="py-2.5 px-3 whitespace-nowrap text-center"
                title="Vinay Jha Uchchadi Sanketa: 9 Exalted, 8 Moolatrikona, 7 Own, 6 Great Friend, 5 Friend, 4 Neutral, 3 Enemy, 2 Great Enemy, 1 Debilitated; +10 if Combust (Asta)"
              >
                Uchchadi
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">D9</th>
              <th className="py-2.5 pl-3 pr-5 whitespace-nowrap text-right">Karaka</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A212E] text-sm">
            {/* Ascendant (Lagna) Row */}
            <tr className="bg-[#D4A853]/[0.03] hover:bg-[#D4A853]/[0.07] transition-colors group">
              <td className="py-2.5 pl-4 sm:pl-5 pr-3 whitespace-nowrap sticky left-0 z-10 bg-[#151A22] group-hover:bg-[#1C212A] border-r border-[#1C2432] transition-colors">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-xs font-semibold text-[#D4A853] w-6">
                    Asc
                  </span>
                  <span className="font-medium text-[#F2ECE0]">Lagna</span>
                  <span className="text-xs text-[#788498] hidden sm:inline">Udaya</span>
                </div>
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap text-[#EAE4D7]">
                <span>{chart.ascendant.signName}</span>
                <span className="text-xs text-[#737F93] ml-1.5 font-mono tabular-nums">
                  ({chart.ascendant.signIndex + 1})
                </span>
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[13px] text-[#F2ECE0]">
                {formatDMS(chart.ascendant.degreeInSign)}
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs text-[#8E99AC]">
                {formatDMS(chart.ascendant.longitude)}
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap text-[13px] text-[#D7D2C6]">
                {chart.ascendant.nakshatraName}
                <span className="text-[#7E899B] mx-1.5">·</span>
                <span className="font-mono tabular-nums text-xs text-[#9DA6B5]">
                  P{chart.ascendant.pada}
                </span>
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap text-xs text-[#737F93] font-mono">
                —
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs text-[#D4A853]">
                H1
              </td>
              <td
                className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs text-[#D4A853]"
                title="Lagna defines the 1st Bhava Madhya (exact 15° 00' 00&quot; center)"
              >
                15° 00&apos; 00&quot;
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap font-mono text-xs text-[#6E7A8D]">
                —
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap text-center font-mono text-xs text-[#6E7A8D]">
                —
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap text-xs text-[#C6CDD9]">
                {RASHI_NAMES[ascD9.signIndex].en}
              </td>
              <td className="py-2.5 pl-3 pr-5 whitespace-nowrap text-right text-xs text-[#6E7A8D] font-mono">
                —
              </td>
            </tr>

            {/* Nine Navagrahas */}
            {chart.planets.map((p) => {
              const karaka = karakasByPlanet[p.id];
              const d9 = computeVargaSign(p.longitude, 'D9');
              const rashiHouse =
                ((p.signIndex - chart.ascendant.signIndex + 12) % 12) + 1;
              const bhavaShifted = p.bhavaHouse !== rashiHouse;
              const isHovered = hoveredPlanet === p.id;
              const isNode = p.id === 'Rahu' || p.id === 'Ketu';

              const uch = uchchadi[p.id];
              const bhav = bhavamshadiMap[p.id];
              const owned = bhavesha.ownedHouses[p.id];
              const isZeroHouseClassical = !isNode && owned.length === 0;
              const isMultiOwned = owned.length >= 3;

              return (
                <tr
                  key={p.id}
                  onMouseEnter={() => onHoverPlanet(p.id)}
                  onMouseLeave={() => onHoverPlanet(null)}
                  className={`transition-colors cursor-default group ${
                    isHovered ? 'bg-[#D4A853]/[0.10]' : 'hover:bg-[#171E2B]'
                  }`}
                >
                  <td
                    className={`py-2.5 pl-4 sm:pl-5 pr-3 whitespace-nowrap sticky left-0 z-10 border-r border-[#1C2432] transition-colors ${
                      isHovered
                        ? 'bg-[#21201C]'
                        : 'bg-[#11161F] group-hover:bg-[#171E2B]'
                    }`}
                  >
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-mono text-xs font-semibold w-6 ${
                          p.isRetrograde ? 'text-[#E07A5F]' : 'text-[#D4A853]'
                        }`}
                      >
                        {p.abbr}
                      </span>
                      <span className="font-medium text-[#EAE4D7]">{p.id}</span>
                      <span className="text-xs text-[#788498] hidden sm:inline">
                        {p.sanskritName}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#EAE4D7]">
                    <span>{p.signName}</span>
                    <span className="text-xs text-[#737F93] ml-1.5 font-mono tabular-nums">
                      ({p.signIndex + 1})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[13px] text-[#F2ECE0]">
                    {formatDMS(p.degreeInSign)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs text-[#8E99AC]">
                    {formatDMS(p.longitude)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[13px] text-[#D7D2C6]">
                    {p.nakshatraName}
                    <span className="text-[#7E899B] mx-1.5">·</span>
                    <span className="font-mono tabular-nums text-xs text-[#9DA6B5]">
                      P{p.pada}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs">
                    {p.isRetrograde ? (
                      <span className="text-[#E07A5F]">
                        Vakri (R){' '}
                        <span className="text-[#B87663]">
                          {p.dailyMotion.toFixed(2)}°/d
                        </span>
                      </span>
                    ) : (
                      <span className="text-[#9AA5B8]">
                        {isNode ? 'Mean' : 'Direct'}{' '}
                        <span className="text-[#707C91]">
                          +{p.dailyMotion.toFixed(2)}°/d
                        </span>
                      </span>
                    )}
                  </td>
                  <td
                    className={`py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs ${
                      bhavaShifted ? 'text-[#E8C574] font-medium' : 'text-[#9DA6B5]'
                    }`}
                    title={
                      bhavaShifted
                        ? `Sripati Bhava H${p.bhavaHouse} (shifted from Rashi H${rashiHouse})`
                        : `Sripati Bhava H${p.bhavaHouse} (matches Rashi house)`
                    }
                  >
                    H{p.bhavaHouse}
                    {bhavaShifted && <span className="ml-0.5 text-[#D4A853]">*</span>}
                  </td>

                  {/* Normalized Bhavamshadi (15° Bhava Madhya Center + Sandhi indicator) */}
                  <td
                    className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs"
                    title={bhav.tooltip}
                  >
                    <span
                      className={
                        bhav.isSandhi ? 'text-amber-300 font-medium' : 'text-[#C8D0DC]'
                      }
                    >
                      {bhav.formatted}
                    </span>
                    {bhav.isSandhi && (
                      <span className="ml-1.5 text-[10px] font-sans font-medium uppercase tracking-wider text-amber-400">
                        Sandhi
                      </span>
                    )}
                  </td>

                  {/* True Bhava-Madhya Lordship (Bhavesha — including Rahu Aquarius & Ketu Scorpio co-lordship) */}
                  <td
                    className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs"
                    title={
                      isNode
                        ? owned.length > 0
                          ? `${p.id} co-rules Sripati Bhava Madhya cusp(s) in ${
                              p.id === 'Rahu' ? 'Aquarius (Kumbha)' : 'Scorpio (Vrishchika)'
                            }: ${owned.map((h) => `H${h}`).join(', ')}`
                          : `${p.id === 'Rahu' ? 'Aquarius (Kumbha)' : 'Scorpio (Vrishchika)'} does not fall on any Sripati Bhava Madhya cusp`
                        : isZeroHouseClassical
                          ? `${p.id} owns 0 Sripati Bhava Madhya cusps (sign intercepted/skipped)`
                          : `${p.id} rules Sripati Bhava Madhya cusp(s): ${owned.map((h) => `H${h}`).join(', ')}`
                    }
                  >
                    {isZeroHouseClassical ? (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        <AlertTriangle className="w-3 h-3 text-amber-400" />
                        0 (Skipped)
                      </span>
                    ) : owned.length === 0 ? (
                      <span className="text-[#566175]">—</span>
                    ) : (
                      <span
                        className={
                          isMultiOwned
                            ? 'text-[#F2D184] font-semibold'
                            : isNode
                              ? 'text-[#A8B4C8]'
                              : 'text-[#C8D0DC]'
                        }
                      >
                        {owned.join(', ')}
                      </span>
                    )}
                  </td>

                  {/* Vinay Jha Uchchadi Sanketa (1-9 + 10 Asta) */}
                  <td
                    className="py-2.5 px-3 whitespace-nowrap text-center font-mono tabular-nums text-xs"
                    title={uch.tooltip}
                  >
                    <span className={getUchchadiColorClass(uch)}>
                      {uch.code}
                    </span>
                    <span className="ml-1 text-[10px] font-sans text-[#7F8B9E]">
                      {getUchchadiShortLabel(uch)}
                    </span>
                  </td>

                  <td className="py-2.5 px-3 whitespace-nowrap text-xs text-[#C6CDD9]">
                    {RASHI_NAMES[d9.signIndex].en}
                  </td>
                  <td className="py-2.5 pl-3 pr-5 whitespace-nowrap text-right font-mono text-xs">
                    {karaka ? (
                      <span
                        title={`${karaka.title} (${formatDMS(karaka.effectiveDegree)})${
                          karaka.isTied
                            ? ' — Joint Karaka (< 1\' tie)'
                            : karaka.isReplacementRahu
                              ? ' — BPHS Replacement Karaka'
                              : ''
                        }`}
                        className={
                          karaka.code === 'AK' || karaka.isReplacementRahu
                            ? 'text-[#D4A853] font-semibold'
                            : karaka.isTied
                              ? 'text-[#E8C574]'
                              : 'text-[#D5CFC2]'
                        }
                      >
                        {karaka.code}
                        {karaka.isTied && (
                          <span className="text-[10px] text-[#E07A5F] ml-1">Tie</span>
                        )}
                        {karaka.isReplacementRahu && (
                          <span className="text-[10px] text-[#D4A853] ml-1">BPHS</span>
                        )}
                      </span>
                    ) : (
                      <span className="text-[#566175]">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Compact Uchchadi Code Key */}
      <div className="px-5 py-2.5 border-t border-[#1A212E] bg-[#0D1118]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7D889B]">
        <span>
          Uchchadi Key: <strong className="font-mono text-emerald-300">9</strong> Uchcha ·{' '}
          <strong className="font-mono text-emerald-300">8</strong> Moolatrikona ·{' '}
          <strong className="font-mono text-[#F2D184]">7</strong> Own ·{' '}
          <strong className="font-mono text-teal-300">6</strong> Gr.Friend ·{' '}
          <strong className="font-mono text-teal-300">5</strong> Friend ·{' '}
          <strong className="font-mono text-[#C8D0DC]">4</strong> Neutral ·{' '}
          <strong className="font-mono text-amber-300">3</strong> Enemy ·{' '}
          <strong className="font-mono text-rose-400">2</strong> Gr.Enemy ·{' '}
          <strong className="font-mono text-rose-400">1</strong> Neecha ·{' '}
          <strong className="font-mono text-amber-300">+10</strong> Asta (Combust)
        </span>
        <span className="text-[#697588]">Hover any code for full Surya Siddhanta orb details</span>
      </div>
    </section>
  );
};
