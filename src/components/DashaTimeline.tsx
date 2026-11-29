import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Crosshair } from 'lucide-react';
import {
  DASHA_YEAR_OPTIONS,
  DashaYearType,
  VimshottariResult,
  computePranaDashas,
  computeSookshmaDashas,
  findActiveDashaAtJD,
  formatDaysHoursDuration,
  formatShortDuration,
  formatYearsToYMD,
} from '../engine/dasha';
import {
  PlanetId,
  dateToJulianDayUT,
  formatDMS,
} from '../engine/suryaSiddhanta';
import { VARGA_DEFINITIONS, VargaId } from '../engine/vargas';

interface DashaTimelineProps {
  dasha: VimshottariResult;
  dashaVarga: VargaId;
  onChangeDashaVarga: (varga: VargaId) => void;
  yearType: DashaYearType;
  onChangeYearType: (type: DashaYearType) => void;
}

const PLANET_BAR_SHADES: Record<string, string> = {
  Sun: 'bg-[#C98A3D]',
  Moon: 'bg-[#8EA4BF]',
  Mars: 'bg-[#B85A4A]',
  Mercury: 'bg-[#5E937C]',
  Jupiter: 'bg-[#D4A853]',
  Venus: 'bg-[#B99574]',
  Saturn: 'bg-[#5A6C88]',
  Rahu: 'bg-[#6F7B90]',
  Ketu: 'bg-[#8F7A5B]',
};

const QUICK_DASHA_VARGAS: VargaId[] = ['D1', 'D9', 'D10'];

export const DashaTimeline: React.FC<DashaTimelineProps> = ({
  dasha,
  dashaVarga,
  onChangeDashaVarga,
  yearType,
  onChangeYearType,
}) => {
  const todayJD = useMemo(() => {
    const now = new Date();
    return dateToJulianDayUT(
      now.getUTCFullYear(),
      now.getUTCMonth() + 1,
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds(),
      0
    );
  }, []);

  const activePointer = useMemo(
    () => findActiveDashaAtJD(dasha, todayJD),
    [dasha, todayJD]
  );

  const [expandedMdIndex, setExpandedMdIndex] = useState<number | null>(
    activePointer?.mahadashaIndex ?? 0
  );
  const [expandedAdKey, setExpandedAdKey] = useState<string | null>(
    activePointer
      ? `${activePointer.mahadashaIndex}-${activePointer.antardashaLord}`
      : null
  );
  const [expandedPdKey, setExpandedPdKey] = useState<string | null>(
    activePointer
      ? `${activePointer.mahadashaIndex}-${activePointer.antardashaLord}-${activePointer.pratyantardashaLord}`
      : null
  );
  const [expandedSdKey, setExpandedSdKey] = useState<string | null>(null);
  const activePranaRowRef = useRef<HTMLTableRowElement | null>(null);
  const activePdRowRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    if (activePointer) {
      setExpandedMdIndex(activePointer.mahadashaIndex);
      setExpandedAdKey(`${activePointer.mahadashaIndex}-${activePointer.antardashaLord}`);
      setExpandedPdKey(
        `${activePointer.mahadashaIndex}-${activePointer.antardashaLord}-${activePointer.pratyantardashaLord}`
      );
      setExpandedSdKey(null);
    } else {
      setExpandedMdIndex(0);
      setExpandedAdKey(null);
      setExpandedPdKey(null);
      setExpandedSdKey(null);
    }
  }, [activePointer, dasha.birthLord, dasha.birthNakshatra, dashaVarga]);

  const totalDisplayedYears = useMemo(
    () => dasha.mahadashas.reduce((acc, m) => acc + m.effectiveYears, 0),
    [dasha.mahadashas]
  );

  const currentVargaDef = useMemo(
    () => VARGA_DEFINITIONS.find((v) => v.id === dashaVarga) ?? VARGA_DEFINITIONS[0],
    [dashaVarga]
  );

  const toggleMahadasha = (idx: number) => {
    setExpandedMdIndex((prev) => (prev === idx ? null : idx));
  };

  const toggleAntardasha = (mdIndex: number, adLord: PlanetId) => {
    const key = `${mdIndex}-${adLord}`;
    setExpandedAdKey((prev) => (prev === key ? null : key));
    setExpandedPdKey(null);
    setExpandedSdKey(null);
  };

  const togglePratyantardasha = (mdIndex: number, adLord: PlanetId, pdLord: PlanetId) => {
    const key = `${mdIndex}-${adLord}-${pdLord}`;
    setExpandedPdKey((prev) => (prev === key ? null : key));
    setExpandedSdKey(null);
  };

  const toggleSookshma = (
    mdIndex: number,
    adLord: PlanetId,
    pdLord: PlanetId,
    sdLord: PlanetId
  ) => {
    const key = `${mdIndex}-${adLord}-${pdLord}-${sdLord}`;
    setExpandedSdKey((prev) => (prev === key ? null : key));
  };

  const handleJumpToToday = () => {
    if (!activePointer) return;
    setExpandedMdIndex(activePointer.mahadashaIndex);
    setExpandedAdKey(
      `${activePointer.mahadashaIndex}-${activePointer.antardashaLord}`
    );
    setExpandedPdKey(
      `${activePointer.mahadashaIndex}-${activePointer.antardashaLord}-${activePointer.pratyantardashaLord}`
    );
    setExpandedSdKey(
      `${activePointer.mahadashaIndex}-${activePointer.antardashaLord}-${activePointer.pratyantardashaLord}-${activePointer.sookshmaLord}`
    );
    window.setTimeout(() => {
      (activePranaRowRef.current ?? activePdRowRef.current)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
  };

  return (
    <section
      id="vimshottari-dasha"
      className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden"
    >
      {/* Header, Divisional Varga Selector & Year-Length Toggle */}
      <div className="px-5 py-4 border-b border-[#1E2634] flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
              Vimshottari Dasha
              {dashaVarga !== 'D1' && (
                <span className="ml-2 font-mono text-sm font-medium text-[#D4A853]">
                  ({dashaVarga} {currentVargaDef.name})
                </span>
              )}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8994A7] mt-1">
              <span>
                {dashaVarga} Moon:{' '}
                <span className="font-mono tabular-nums text-[#C8D0DC]">
                  {formatDMS(dasha.effectiveMoonLongitude)}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Nakshatra:{' '}
                <strong className="text-[#EAE4D7] font-medium">
                  {dasha.birthNakshatra}
                </strong>{' '}
                (P{dasha.birthPada})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Balance:{' '}
                <span className="font-mono tabular-nums text-[#D4A853]">
                  {dasha.birthLord} {dasha.balanceLabel}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                1y = {dasha.yearLengthDays.toFixed(3)}d
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Jump to Current Dasha (Today) Button */}
            <button
              type="button"
              onClick={handleJumpToToday}
              disabled={!activePointer}
              title={
                activePointer
                  ? `Expand all 5 levels to active ${activePointer.mahadasha.lord} → ${activePointer.antardasha.lord} → ${activePointer.pratyantardasha.lord} → ${activePointer.sookshma.lord} → ${activePointer.prana.lord}`
                  : 'Today falls outside this chart’s 120-year Vimshottari span'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                activePointer
                  ? 'bg-[#171E2B] border-[#D4A853]/50 text-[#F2D184] hover:bg-[#D4A853]/15'
                  : 'bg-[#0D1118] border-[#1F2735] text-[#5B667A] cursor-not-allowed'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              Jump to Current Dasha (Today)
            </button>

            {/* Year Length Selector */}
            <div
              className="inline-flex flex-wrap items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Vimshottari Dasha year length"
            >
              {(['tithi360', 'savana360', 'solar365'] as DashaYearType[]).map((key) => {
                const opt = DASHA_YEAR_OPTIONS[key];
                const active = yearType === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeYearType(key)}
                    title={opt.note}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#D4A853] text-[#0B0E14]'
                        : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Divisional Vimshottari Base Chart Selector (D1–D60) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#1A212E]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[#7F8B9E]">
              Divisional Moon Base:
            </span>
            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Quick divisional Vimshottari charts"
            >
              {QUICK_DASHA_VARGAS.map((vid) => {
                const active = dashaVarga === vid;
                return (
                  <button
                    key={vid}
                    type="button"
                    onClick={() => onChangeDashaVarga(vid)}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#D4A853] text-[#0B0E14]'
                        : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                    }`}
                  >
                    {vid}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Select any Shodashvarga chart for Divisional Vimshottari Dasha"
              value={dashaVarga}
              onChange={(e) => onChangeDashaVarga(e.target.value as VargaId)}
              className="bg-[#0B0E14] border border-[#232C3C] rounded-md px-2.5 py-1 text-xs text-[#EAE4D7] focus:outline-none focus:border-[#D4A853]"
            >
              {VARGA_DEFINITIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.name} ({v.domain})
                </option>
              ))}
            </select>
          </div>

          <span className="text-[11px] text-[#707C91]">
            5-Level Precision: MD → AD → PD → Sookshma (SD) → Prana (PrD)
          </span>
        </div>
      </div>

      {/* Active 5-Level Dasha Today Readout Strip */}
      {activePointer && (
        <div className="px-5 py-2.5 border-b border-[#1C2432] bg-[#D4A853]/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[#9DA6B5]">Active Now (5-Level):</span>
            <span className="font-mono font-semibold text-[#F5D384]">
              {activePointer.mahadasha.abbr} → {activePointer.antardasha.abbr} →{' '}
              {activePointer.pratyantardasha.abbr} → {activePointer.sookshma.abbr} →{' '}
              {activePointer.prana.abbr}
            </span>
            <span className="text-[#8994A7] hidden md:inline">
              ({activePointer.mahadasha.lord} / {activePointer.antardasha.lord} /{' '}
              {activePointer.pratyantardasha.lord} / {activePointer.sookshma.lord} /{' '}
              {activePointer.prana.lord})
            </span>
          </div>
          <span className="font-mono tabular-nums text-[11px] text-[#C8D0DC]">
            Prana: {activePointer.prana.startDateTime} → {activePointer.prana.endDateTime}
          </span>
        </div>
      )}

      {/* Visual Proportional 120-Year Timeline Bar */}
      <div className="px-5 pt-4 pb-3 border-b border-[#1C2432] bg-[#0D1118]/70">
        <div className="flex items-center justify-between text-[11px] text-[#7E899B] mb-2">
          <span>
            Click any Mahadasha, Antardasha, Pratyantardasha, or Sookshma row to drill down to Prana
          </span>
          <span className="font-mono tabular-nums">
            {dasha.mahadashas[0]?.startDate} —{' '}
            {dasha.mahadashas[dasha.mahadashas.length - 1]?.endDate}
          </span>
        </div>
        <div className="flex w-full h-7 rounded overflow-hidden border border-[#232C3C] gap-px bg-[#0B0E14]">
          {dasha.mahadashas.map((m) => {
            const pct = (m.effectiveYears / totalDisplayedYears) * 100;
            const isSelected = expandedMdIndex === m.index;
            const isCurrent = todayJD >= m.startJD && todayJD < m.endJD;
            const shade = PLANET_BAR_SHADES[m.lord] ?? 'bg-[#64748B]';

            return (
              <button
                key={`${m.index}-${m.lord}`}
                type="button"
                onClick={() => toggleMahadasha(m.index)}
                style={{ width: `${pct}%` }}
                title={`${m.lord} Mahadasha: ${m.startDate} to ${m.endDate}`}
                className={`relative h-full flex items-center justify-center text-[11px] font-mono font-semibold transition-opacity focus:outline-none ${shade} ${
                  isSelected
                    ? 'opacity-100 text-[#0B0E14] ring-1 ring-inset ring-[#F5EFE3]'
                    : isCurrent
                      ? 'opacity-90 text-[#0B0E14]'
                      : 'opacity-55 hover:opacity-85 text-[#0B0E14]'
                }`}
              >
                {pct >= 4.5 && <span className="truncate px-0.5">{m.abbr}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive 5-Level Accordion: MD -> AD -> PD -> Sookshma -> Prana */}
      <div className="divide-y divide-[#1A212E]">
        {dasha.mahadashas.map((m) => {
          const isMdExpanded = expandedMdIndex === m.index;
          const isCurrentMahadasha = todayJD >= m.startJD && todayJD < m.endJD;

          return (
            <div key={`${m.index}-${m.lord}`}>
              <button
                type="button"
                onClick={() => toggleMahadasha(m.index)}
                aria-expanded={isMdExpanded}
                className={`w-full px-5 py-3 flex items-center justify-between gap-4 text-left transition-colors ${
                  isMdExpanded ? 'bg-[#171E2B]' : 'hover:bg-[#141B26]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isMdExpanded ? (
                    <ChevronDown className="w-4 h-4 text-[#D4A853] shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#6B778B] shrink-0" />
                  )}
                  <span className="font-mono text-xs font-semibold text-[#D4A853] w-6 shrink-0">
                    {m.abbr}
                  </span>
                  <div className="min-w-0 flex items-baseline gap-2 flex-wrap">
                    <span className="text-sm font-medium text-[#F2ECE0]">
                      {m.lord} Mahadasha
                    </span>
                    <span className="text-xs text-[#7B879B]">{m.sanskritName}</span>
                    {isCurrentMahadasha && (
                      <span className="text-xs font-medium text-[#D4A853]">
                        · Current
                      </span>
                    )}
                    {m.isBirthDasha && (
                      <span className="text-xs text-[#8994A7]">· Birth Balance</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-5 shrink-0">
                  <span className="hidden sm:inline font-mono tabular-nums text-xs text-[#8994A7]">
                    {m.isBirthDasha
                      ? `${formatYearsToYMD(m.effectiveYears)} / ${m.fullYears}y`
                      : `${m.fullYears}y`}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-[#D5CFC2]">
                    {m.startDate} <span className="text-[#5E6A7D] mx-1">→</span>{' '}
                    {m.endDate}
                  </span>
                </div>
              </button>

              {/* Level 2: Antardasha */}
              {isMdExpanded && (
                <div className="bg-[#0C1017] border-t border-[#1C2432] px-5 py-3">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#1A212E] text-[11px] font-medium text-[#707C91]">
                          <th className="py-1.5 pr-3">Antardasha (Bhukti)</th>
                          <th className="py-1.5 px-3">Start Date</th>
                          <th className="py-1.5 px-3">End Date</th>
                          <th className="py-1.5 pl-3 text-right">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#151C27] text-xs">
                        {m.antardashas
                          .filter((ad) => !ad.elapsedBeforeBirth)
                          .map((ad) => {
                            const adKey = `${m.index}-${ad.lord}`;
                            const isAdExpanded = expandedAdKey === adKey;
                            const isCurrentAd =
                              todayJD >= ad.displayStartJD && todayJD < ad.endJD;

                            return (
                              <React.Fragment key={adKey}>
                                <tr
                                  onClick={() => toggleAntardasha(m.index, ad.lord)}
                                  className={`cursor-pointer transition-colors ${
                                    isCurrentAd
                                      ? 'bg-[#D4A853]/12 text-[#F5EFE3]'
                                      : isAdExpanded
                                        ? 'bg-[#151C29] text-[#EAE4D7]'
                                        : 'text-[#C8D0DC] hover:bg-[#131924]'
                                  }`}
                                >
                                  <td className="py-2 pr-3 whitespace-nowrap">
                                    <div className="inline-flex items-center gap-2">
                                      {isAdExpanded ? (
                                        <ChevronDown className="w-3.5 h-3.5 text-[#D4A853] shrink-0" />
                                      ) : (
                                        <ChevronRight className="w-3.5 h-3.5 text-[#5E6A7D] shrink-0" />
                                      )}
                                      <span className="font-mono text-[#D4A853] font-medium">
                                        {m.abbr}-{ad.abbr}
                                      </span>
                                      <span className="font-medium text-[#EAE4D7]">
                                        {ad.lord}
                                      </span>
                                      <span className="text-[#737F93]">
                                        {ad.sanskritName}
                                      </span>
                                      {isCurrentAd && (
                                        <span className="text-[#D4A853] font-medium">
                                          · Active
                                        </span>
                                      )}
                                      {ad.spansBirth && (
                                        <span className="text-[#8490A3]">
                                          · At Birth
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-2 px-3 whitespace-nowrap font-mono tabular-nums text-[#D5CFC2]">
                                    {ad.startDate}
                                  </td>
                                  <td className="py-2 px-3 whitespace-nowrap font-mono tabular-nums text-[#D5CFC2]">
                                    {ad.endDate}
                                  </td>
                                  <td className="py-2 pl-3 whitespace-nowrap text-right font-mono tabular-nums text-[#8E99AC]">
                                    {formatYearsToYMD(ad.durationYears)}
                                  </td>
                                </tr>

                                {/* Level 3: Pratyantardasha (PD) */}
                                {isAdExpanded && (
                                  <tr>
                                    <td colSpan={4} className="p-0 bg-[#090C11]">
                                      <div className="pl-6 pr-3 py-2.5 border-y border-[#1B2331]">
                                        <div className="text-[11px] font-medium text-[#7B879B] mb-1.5">
                                          Pratyantardasha (PD) · {m.lord} / {ad.lord} — click any row for Sookshma (SD)
                                        </div>
                                        <table className="w-full text-left border-collapse">
                                          <tbody className="divide-y divide-[#131924] text-[11px]">
                                            {ad.pratyantardashas
                                              .filter((pd) => !pd.elapsedBeforeBirth)
                                              .map((pd) => {
                                                const pdKey = `${adKey}-${pd.lord}`;
                                                const isPdExpanded = expandedPdKey === pdKey;
                                                const isCurrentPd =
                                                  todayJD >= pd.displayStartJD &&
                                                  todayJD < pd.endJD;

                                                const sookshmas = isPdExpanded
                                                  ? computeSookshmaDashas(
                                                      pd,
                                                      dasha.birthJDUT,
                                                      dasha.utcOffsetHours,
                                                      dasha.yearLengthDays
                                                    )
                                                  : [];

                                                return (
                                                  <React.Fragment key={pdKey}>
                                                    <tr
                                                      ref={
                                                        isCurrentPd ? activePdRowRef : null
                                                      }
                                                      onClick={() =>
                                                        togglePratyantardasha(
                                                          m.index,
                                                          ad.lord,
                                                          pd.lord
                                                        )
                                                      }
                                                      className={`cursor-pointer transition-colors ${
                                                        isCurrentPd
                                                          ? 'bg-[#D4A853]/18 text-[#F7F1E4]'
                                                          : isPdExpanded
                                                            ? 'bg-[#141B27] text-[#EAE4D7]'
                                                            : 'text-[#A8B2C3] hover:bg-[#111722]'
                                                      }`}
                                                    >
                                                      <td className="py-1.5 pr-3 whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1.5">
                                                          {isPdExpanded ? (
                                                            <ChevronDown className="w-3 h-3 text-[#D4A853] shrink-0" />
                                                          ) : (
                                                            <ChevronRight className="w-3 h-3 text-[#5A6578] shrink-0" />
                                                          )}
                                                          <span className="font-mono text-[#D4A853]">
                                                            {m.abbr}-{ad.abbr}-{pd.abbr}
                                                          </span>
                                                          <span className="font-medium text-[#E5DFD3] ml-1">
                                                            {pd.lord}
                                                          </span>
                                                          <span className="text-[#6E7A8D] ml-1">
                                                            {pd.sanskritName}
                                                          </span>
                                                          {isCurrentPd && (
                                                            <span className="ml-1.5 text-[#F5D384] font-semibold">
                                                              · Today
                                                            </span>
                                                          )}
                                                          {pd.spansBirth && (
                                                            <span className="ml-1.5 text-[#7F8B9E]">
                                                              · At Birth
                                                            </span>
                                                          )}
                                                        </div>
                                                      </td>
                                                      <td className="py-1.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#C8D0DC]">
                                                        {pd.startDate}
                                                      </td>
                                                      <td className="py-1.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#C8D0DC]">
                                                        {pd.endDate}
                                                      </td>
                                                      <td className="py-1.5 pl-3 whitespace-nowrap text-right font-mono tabular-nums text-[#8490A3]">
                                                        {formatShortDuration(pd.durationYears)}
                                                      </td>
                                                    </tr>

                                                    {/* Level 4: Sookshma Dasha (SD) */}
                                                    {isPdExpanded && (
                                                      <tr>
                                                        <td
                                                          colSpan={4}
                                                          className="p-0 bg-[#070A0F]"
                                                        >
                                                          <div className="pl-6 pr-2.5 py-2 border-y border-[#1A2230]">
                                                            <div className="text-[10px] font-medium text-[#758195] mb-1">
                                                              Sookshma Dasha (SD) · {m.abbr}/{ad.abbr}/{pd.abbr} — click any row for Prana (PrD)
                                                            </div>
                                                            <table className="w-full text-left border-collapse">
                                                              <tbody className="divide-y divide-[#121822] text-[11px]">
                                                                {sookshmas
                                                                  .filter(
                                                                    (sd) =>
                                                                      !sd.elapsedBeforeBirth
                                                                  )
                                                                  .map((sd) => {
                                                                    const sdKey = `${pdKey}-${sd.lord}`;
                                                                    const isSdExpanded =
                                                                      expandedSdKey === sdKey;
                                                                    const isCurrentSd =
                                                                      todayJD >=
                                                                        sd.displayStartJD &&
                                                                      todayJD < sd.endJD;

                                                                    const pranas = isSdExpanded
                                                                      ? computePranaDashas(
                                                                          sd,
                                                                          dasha.birthJDUT,
                                                                          dasha.utcOffsetHours,
                                                                          dasha.yearLengthDays,
                                                                          m.isBirthDasha
                                                                        )
                                                                      : [];

                                                                    return (
                                                                      <React.Fragment key={sdKey}>
                                                                        <tr
                                                                          onClick={() =>
                                                                            toggleSookshma(
                                                                              m.index,
                                                                              ad.lord,
                                                                              pd.lord,
                                                                              sd.lord
                                                                            )
                                                                          }
                                                                          className={`cursor-pointer transition-colors ${
                                                                            isCurrentSd
                                                                              ? 'bg-[#D4A853]/16 text-[#F5EFE3]'
                                                                              : isSdExpanded
                                                                                ? 'bg-[#121924] text-[#EAE4D7]'
                                                                                : 'text-[#9AA5B8] hover:bg-[#101620]'
                                                                          }`}
                                                                        >
                                                                          <td className="py-1.5 pr-3 whitespace-nowrap">
                                                                            <div className="inline-flex items-center gap-1.5">
                                                                              {isSdExpanded ? (
                                                                                <ChevronDown className="w-3 h-3 text-[#D4A853] shrink-0" />
                                                                              ) : (
                                                                                <ChevronRight className="w-3 h-3 text-[#556072] shrink-0" />
                                                                              )}
                                                                              <span className="font-mono text-[#D4A853]">
                                                                                {m.abbr}-{ad.abbr}-
                                                                                {pd.abbr}-{sd.abbr}
                                                                              </span>
                                                                              <span className="font-medium text-[#DFD9CD] ml-1">
                                                                                {sd.lord}
                                                                              </span>
                                                                              {isCurrentSd && (
                                                                                <span className="ml-1 text-[#F5D384] font-semibold">
                                                                                  · Active
                                                                                </span>
                                                                              )}
                                                                            </div>
                                                                          </td>
                                                                          <td className="py-1.5 px-2.5 whitespace-nowrap font-mono tabular-nums text-[10.5px] text-[#BFC8D6]">
                                                                            {sd.startDateTime}
                                                                          </td>
                                                                          <td className="py-1.5 px-2.5 whitespace-nowrap font-mono tabular-nums text-[10.5px] text-[#BFC8D6]">
                                                                            {sd.endDateTime}
                                                                          </td>
                                                                          <td className="py-1.5 pl-2.5 whitespace-nowrap text-right font-mono tabular-nums text-[10.5px] text-[#7F8B9E]">
                                                                            {formatDaysHoursDuration(
                                                                              sd.durationDays
                                                                            )}
                                                                          </td>
                                                                        </tr>

                                                                        {/* Level 5: Prana Dasha (PrD) */}
                                                                        {isSdExpanded && (
                                                                          <tr>
                                                                            <td
                                                                              colSpan={4}
                                                                              className="p-0 bg-[#05070B]"
                                                                            >
                                                                              <div className="pl-6 pr-2 py-2 border-y border-[#17202E]">
                                                                                <div className="text-[10px] font-medium text-[#6C788C] mb-1">
                                                                                  Prana Dasha (PrD · Level 5) · {m.abbr}/{ad.abbr}/{pd.abbr}/{sd.abbr}
                                                                                </div>
                                                                                <table className="w-full text-left border-collapse">
                                                                                  <tbody className="divide-y divide-[#101620] text-[10.5px]">
                                                                                    {pranas
                                                                                      .filter(
                                                                                        (pr) =>
                                                                                          !pr.elapsedBeforeBirth
                                                                                      )
                                                                                      .map((pr) => {
                                                                                        const isCurrentPr =
                                                                                          todayJD >=
                                                                                            pr.displayStartJD &&
                                                                                          todayJD <
                                                                                            pr.endJD;

                                                                                        return (
                                                                                          <tr
                                                                                            key={`${sdKey}-${pr.lord}`}
                                                                                            ref={
                                                                                              isCurrentPr
                                                                                                ? activePranaRowRef
                                                                                                : null
                                                                                            }
                                                                                            className={
                                                                                              isCurrentPr
                                                                                                ? 'bg-[#D4A853]/22 text-[#FAF4E8]'
                                                                                                : 'text-[#8E99AC] hover:bg-[#0E141E]'
                                                                                            }
                                                                                          >
                                                                                            <td className="py-1 pr-3 whitespace-nowrap">
                                                                                              <span className="font-mono text-[#D4A853] mr-1.5">
                                                                                                {m.abbr}-{ad.abbr}-{pd.abbr}-{sd.abbr}-{pr.abbr}
                                                                                              </span>
                                                                                              <span className="font-medium text-[#DFD9CD]">
                                                                                                {pr.lord}
                                                                                              </span>
                                                                                              {isCurrentPr && (
                                                                                                <span className="ml-1.5 text-[#F5D384] font-semibold">
                                                                                                  · Now
                                                                                                </span>
                                                                                              )}
                                                                                            </td>
                                                                                            <td className="py-1 px-2 whitespace-nowrap font-mono tabular-nums text-[#B5BFCE]">
                                                                                              {pr.startDateTime}
                                                                                            </td>
                                                                                            <td className="py-1 px-2 whitespace-nowrap font-mono tabular-nums text-[#B5BFCE]">
                                                                                              {pr.endDateTime}
                                                                                            </td>
                                                                                            <td className="py-1 pl-2 whitespace-nowrap text-right font-mono tabular-nums text-[#788498]">
                                                                                              {formatDaysHoursDuration(
                                                                                                pr.durationDays
                                                                                              )}
                                                                                            </td>
                                                                                          </tr>
                                                                                        );
                                                                                      })}
                                                                                  </tbody>
                                                                                </table>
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
                                                        </td>
                                                      </tr>
                                                    )}
                                                  </React.Fragment>
                                                );
                                              })}
                                          </tbody>
                                        </table>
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
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
