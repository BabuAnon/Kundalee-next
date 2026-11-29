import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, ShieldCheck } from 'lucide-react';
import { AshtakavargaResult } from '../engine/ashtakavarga';
import { computeGochar } from '../engine/gochar';
import {
  ChartCalculationResult,
  PRESET_LABELS,
  PlanetId,
  SuryaSiddhantaConfig,
  formatDMS,
} from '../engine/suryaSiddhanta';

interface GocharPanelProps {
  natalChart: ChartCalculationResult;
  ashtakavarga: AshtakavargaResult;
  config: SuryaSiddhantaConfig;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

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

export const GocharPanel: React.FC<GocharPanelProps> = ({
  natalChart,
  ashtakavarga,
  config,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const initialNow = useMemo(() => getCurrentLocalDateTimeStrings(), []);
  const [transitDate, setTransitDate] = useState<string>(initialNow.date);
  const [transitTime, setTransitTime] = useState<string>(initialNow.time);

  const gochar = useMemo(
    () =>
      computeGochar(
        natalChart,
        ashtakavarga,
        transitDate,
        transitTime,
        config
      ),
    [natalChart, ashtakavarga, transitDate, transitTime, config]
  );

  const handleSetNow = () => {
    const now = getCurrentLocalDateTimeStrings();
    setTransitDate(now.date);
    setTransitTime(now.time);
  };

  const handleStep = (unit: 'day' | 'month' | 'year', delta: number) => {
    setTransitDate((prev) => stepDateString(prev, unit, delta));
  };

  const { sadeSati } = gochar;
  const isPeakSadeSati = sadeSati.phase === 'sadesati_peak';
  const utcLabel = `UTC${natalChart.input.utcOffset >= 0 ? `+${natalChart.input.utcOffset}` : natalChart.input.utcOffset}`;

  return (
    <div className="space-y-6">
      {/* Shani Sade Sati & Dhaiya Automatic Status Banner */}
      <div
        role="status"
        className={`rounded-lg border px-5 py-3.5 flex flex-wrap items-start justify-between gap-3 ${
          sadeSati.isActive
            ? isPeakSadeSati
              ? 'bg-rose-500/10 border-rose-500/35 text-rose-200'
              : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
            : 'bg-[#11161F] border-[#222B3A] text-[#C8D0DC]'
        }`}
      >
        <div className="flex items-start gap-3">
          {sadeSati.isActive ? (
            <AlertTriangle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isPeakSadeSati ? 'text-rose-400' : 'text-amber-400'
              }`}
            />
          ) : (
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          )}
          <div>
            <div
              className={`text-sm font-semibold ${
                sadeSati.isActive
                  ? isPeakSadeSati
                    ? 'text-rose-200'
                    : 'text-amber-200'
                  : 'text-[#F2ECE0]'
              }`}
            >
              {sadeSati.title}
            </div>
            <p className="text-xs opacity-90 mt-0.5">{sadeSati.description}</p>
          </div>
        </div>
        <div className="font-mono tabular-nums text-xs opacity-85 whitespace-nowrap">
          Natal Moon: {gochar.natalMoonSignName} · Transit Saturn: H{sadeSati.saturnHouseFromMoon}
        </div>
      </div>

      {/* Main Gochar Card */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
        {/* Header & Transit Date/Time Controls */}
        <div className="px-5 py-4 border-b border-[#1E2634] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                Gochar (Transits), Vedha &amp; Ashtakavarga
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                {PRESET_LABELS[config.preset]} · Chandra Lagna ({gochar.natalMoonSignName}) &amp; Janma Lagna ({gochar.natalLagnaSignName}) · {utcLabel}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSetNow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#171E2B] border border-[#D4A853]/50 text-[#F2D184] rounded-md hover:bg-[#D4A853]/15 transition-colors whitespace-nowrap shrink-0"
            >
              <Clock className="w-3.5 h-3.5" />
              Now
            </button>
          </div>

          {/* Date, Time & Stepper Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1A212E]">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs text-[#8994A7]" htmlFor="gochar-date-input">
                Transit Date
              </label>
              <input
                id="gochar-date-input"
                type="date"
                value={transitDate}
                onChange={(e) => {
                  if (e.target.value) setTransitDate(e.target.value);
                }}
                className="bg-[#0B0E14] border border-[#252F40] rounded-md px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
              />
              <label className="text-xs text-[#8994A7] ml-1" htmlFor="gochar-time-input">
                Time
              </label>
              <input
                id="gochar-time-input"
                type="time"
                step="1"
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
                className="bg-[#0B0E14] border border-[#252F40] rounded-md px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
              />
            </div>

            {/* Steppers: +/- 1y, 1m, 1d */}
            <div
              className="inline-flex flex-wrap items-center gap-1"
              role="group"
              aria-label="Step transit date"
            >
              {(
                [
                  { label: '-1y', unit: 'year', delta: -1 },
                  { label: '-1m', unit: 'month', delta: -1 },
                  { label: '-1d', unit: 'day', delta: -1 },
                  { label: '+1d', unit: 'day', delta: 1 },
                  { label: '+1m', unit: 'month', delta: 1 },
                  { label: '+1y', unit: 'year', delta: 1 },
                ] as const
              ).map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => handleStep(step.unit, step.delta)}
                  className="px-2.5 py-1.5 text-xs font-mono font-medium bg-[#0B0E14] border border-[#232C3C] text-[#C8D0DC] rounded hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap"
                >
                  {step.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Gochar Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0D1118] border-b border-[#1F2735] text-[11px] font-medium text-[#7F8B9E]">
                <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">Graha</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Transit Sign &amp; Deg</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Nakshatra</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Motion</th>
                <th
                  className="py-2.5 px-3 whitespace-nowrap text-center"
                  title="House counted from Natal Moon sign (Chandra Lagna)"
                >
                  From Moon
                </th>
                <th
                  className="py-2.5 px-3 whitespace-nowrap text-center"
                  title="House counted from Natal Ascendant sign (Janma Lagna)"
                >
                  From Lagna
                </th>
                <th className="py-2.5 px-3 whitespace-nowrap">Gochar &amp; Vedha Status</th>
                <th
                  className="py-2.5 px-3 whitespace-nowrap text-center"
                  title="Natal Bhinnashtakavarga Bindu score (0–8) in transiting sign"
                >
                  BAV
                </th>
                <th
                  className="py-2.5 pl-3 pr-5 whitespace-nowrap text-right"
                  title="Natal Sarvashtakavarga total Bindus in transiting sign"
                >
                  SAV
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A212E] text-sm">
              {gochar.rows.map((row) => {
                const p = row.planet;
                const isHovered = hoveredPlanet === p.id;
                const isNode = p.id === 'Rahu' || p.id === 'Ketu';

                const statusClass =
                  row.status === 'benefic'
                    ? 'text-emerald-300 font-medium'
                    : row.status === 'vedha'
                      ? 'text-amber-300 font-medium'
                      : 'text-rose-300/90';

                const bavClass =
                  row.bavBindus === null
                    ? 'text-[#566175]'
                    : row.bavBindus >= 5
                      ? 'text-emerald-300 font-semibold'
                      : row.bavBindus === 4
                        ? 'text-[#EAE4D7]'
                        : 'text-rose-300';

                const savClass =
                  row.savScore >= 28
                    ? 'text-emerald-300 font-semibold'
                    : row.savScore <= 24
                      ? 'text-rose-300 font-semibold'
                      : 'text-[#E8C574]';

                return (
                  <tr
                    key={p.id}
                    onMouseEnter={() => onHoverPlanet(p.id)}
                    onMouseLeave={() => onHoverPlanet(null)}
                    className={`transition-colors cursor-default ${
                      isHovered ? 'bg-[#D4A853]/[0.10]' : 'hover:bg-[#171E2B]'
                    }`}
                  >
                    <td className="py-2.5 pl-5 pr-3 whitespace-nowrap">
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`font-mono text-xs font-semibold w-6 ${
                            p.isRetrograde ? 'text-[#E07A5F]' : 'text-[#D4A853]'
                          }`}
                        >
                          {p.abbr}
                        </span>
                        <span className="font-medium text-[#EAE4D7]">{p.id}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="text-[#EAE4D7]">{p.signName}</span>
                      <span className="ml-2 font-mono tabular-nums text-xs text-[#B6C0D0]">
                        {formatDMS(p.degreeInSign)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-xs text-[#D5CFC2]">
                      {p.nakshatraName}{' '}
                      <span className="font-mono text-[#8994A7]">P{p.pada}</span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-xs">
                      {p.isRetrograde ? (
                        <span className="text-[#E07A5F]">Vakri (R)</span>
                      ) : (
                        <span className="text-[#9AA5B8]">
                          {isNode ? 'Mean' : 'Direct'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-center font-mono tabular-nums text-xs text-[#F2D184] font-medium">
                      H{row.houseFromMoon}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-center font-mono tabular-nums text-xs text-[#9DA6B5]">
                      H{row.houseFromLagna}
                    </td>
                    <td
                      className="py-2.5 px-3 whitespace-nowrap text-xs"
                      title={
                        row.vedhaHouse !== null
                          ? row.vedhaBlockers.length > 0
                            ? `Benefic house H${row.houseFromMoon} obstructed by ${row.vedhaBlockers.join(', ')} in Vedha house H${row.vedhaHouse} from Moon`
                            : row.exemptPlanetsInVedhaHouse.length > 0
                              ? `Benefic house H${row.houseFromMoon} — ${row.exemptPlanetsInVedhaHouse.join(', ')} in H${row.vedhaHouse} is classically exempt from causing Vedha`
                              : `Unobstructed benefic house H${row.houseFromMoon} (Vedha house H${row.vedhaHouse} is empty)`
                          : `House H${row.houseFromMoon} from Natal Moon is a non-benefic transit house for ${p.id}`
                      }
                    >
                      <span className={statusClass}>{row.statusLabel}</span>
                      {row.vedhaHouse !== null && (
                        <span className="ml-1.5 font-mono text-[10.5px] text-[#707C91]">
                          (V:H{row.vedhaHouse})
                        </span>
                      )}
                    </td>
                    <td className={`py-2.5 px-3 whitespace-nowrap text-center font-mono tabular-nums text-xs ${bavClass}`}>
                      {row.bavBindus !== null ? `${row.bavBindus}/8` : '—'}
                    </td>
                    <td className={`py-2.5 pl-3 pr-5 whitespace-nowrap text-right font-mono tabular-nums text-xs ${savClass}`}>
                      {row.savScore}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Quiet Gochar & Vedha Key */}
        <div className="px-5 py-2.5 border-t border-[#1A212E] bg-[#0D1118]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7D889B]">
          <span>
            Vedha Rules: <strong className="text-emerald-300 font-medium">Benefic</strong> unobstructed ·{' '}
            <strong className="text-amber-300 font-medium">Vedha</strong> obstructed by transit in Vedha house (V:H#) ·{' '}
            <strong className="text-rose-300 font-medium">Challenging</strong> non-benefic transit
          </span>
          <span className="text-[#697588]">
            Mutual Vedha exemptions enforced: Sun ↔ Saturn, Moon ↔ Mercury
          </span>
        </div>
      </section>
    </div>
  );
};
