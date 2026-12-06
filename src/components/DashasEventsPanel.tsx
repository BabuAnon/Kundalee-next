import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronRight, Crosshair } from 'lucide-react';
import {
  KcdGatiInfo,
  TARA_SHIFT_OPTIONS,
  computeMultiDashaBundle,
  computeVimshottariPranas,
  computeVimshottariSookshmas,
  evaluateEventDateSnapshot,
  formatDurationYMD,
  formatIsoDate,
  formatSubDaysDuration,
  getTodayIsoDate,
} from '../engine/dashaEngine';
import {
  ChartCalculationResult,
  PlanetId,
  formatDMS,
} from '../engine/suryaSiddhanta';
import { computeKharaAnd64thNavamsha } from '../engine/natalReferenceEngine';
import { VARGA_DEFINITIONS, VargaId } from '../engine/vargas';
import { DacSelection, DashaAarambhaModal } from './DashaAarambhaModal';

interface DashasEventsPanelProps {
  chart: ChartCalculationResult;
  taraShift: number;
  onChangeTaraShift: (shift: number) => void;
  kcdVarga: VargaId;
  onChangeKcdVarga: (varga: VargaId) => void;
  eventDate: string;
  onChangeEventDate: (isoDate: string) => void;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

type DashaSubTab = 'vimshottari' | 'kalachakra' | 'ashtottari' | 'yogini' | 'chara';

const DASHA_SUB_TABS: ReadonlyArray<{ id: DashaSubTab; label: string; note: string }> = [
  { id: 'vimshottari', label: 'Vimshottari (120y)', note: 'True Tithi · 5 Levels · DAC' },
  { id: 'kalachakra', label: 'Kalachakra (A74)', note: 'True Tithi · D1..D60 · Deha/Jeeva' },
  { id: 'ashtottari', label: 'Ashtottari (108y)', note: 'True Tithi · 28-Star Abhijit' },
  { id: 'yogini', label: 'Yogini (36y)', note: 'True Tithi · 8-Yogini Cycle' },
  { id: 'chara', label: 'Jaimini Chara', note: 'Surya Solar · modCharaJha (144y)' },
];

const QUICK_KCD_VARGAS: ReadonlyArray<VargaId> = ['D1', 'D9', 'D10', 'D60'];

function getGatiBadgeClasses(gati: KcdGatiInfo): string {
  if (gati.name === 'Arambha') {
    return 'bg-[#1A2230] border-[#2C374A] text-[#9DA6B5]';
  }
  if (gati.polarity === 'Shubha') {
    return 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300';
  }
  if (gati.polarity === 'Ashubha') {
    if (gati.name === 'Simhavalokana') {
      return 'bg-rose-500/16 border-rose-500/40 text-rose-300';
    }
    return 'bg-amber-500/14 border-amber-500/35 text-amber-300';
  }
  return 'bg-[#1A2230] border-[#2C374A] text-[#CBD3DF]';
}

export const DashasEventsPanel: React.FC<DashasEventsPanelProps> = ({
  chart,
  taraShift,
  onChangeTaraShift,
  kcdVarga,
  onChangeKcdVarga,
  eventDate,
  onChangeEventDate,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<DashaSubTab>('vimshottari');

  // Compute all 5 Dasha systems deterministically (locked Phalit.exe v9.6.3 clocks)
  const bundle = useMemo(
    () => computeMultiDashaBundle(chart, taraShift, kcdVarga),
    [chart, taraShift, kcdVarga]
  );

  // Khara Drekkana (22nd Drekkana) & 64th Navamsha (locked Ancient D9)
  const khara64 = useMemo(() => computeKharaAnd64thNavamsha(chart), [chart]);

  // Synchronized 5-system snapshot for selected Event Date
  const snapshot = useMemo(
    () => evaluateEventDateSnapshot(bundle, eventDate, chart.input.utcOffset),
    [bundle, eventDate, chart.input.utcOffset]
  );

  const birthIsoDate = useMemo(
    () => formatIsoDate(chart.julianDayUT, chart.input.utcOffset),
    [chart.julianDayUT, chart.input.utcOffset]
  );

  // Interactive tree expansion states
  const [vimMdIdx, setVimMdIdx] = useState<number | null>(null);
  const [vimAdKey, setVimAdKey] = useState<string | null>(null);
  const [vimPdKey, setVimPdKey] = useState<string | null>(null);
  const [vimSdKey, setVimSdKey] = useState<string | null>(null);
  const [dacSelection, setDacSelection] = useState<DacSelection | null>(null);

  const [kcdMdIdx, setKcdMdIdx] = useState<number | null>(null);

  const [ashMdIdx, setAshMdIdx] = useState<number | null>(null);
  const [ashAdKey, setAshAdKey] = useState<string | null>(null);

  const [yogMdIdx, setYogMdIdx] = useState<number | null>(null);
  const [yogAdKey, setYogAdKey] = useState<string | null>(null);

  const [charaMdIdx, setCharaMdIdx] = useState<number | null>(null);

  // Auto-align open accordions with the selected Event Date whenever chart/date/options change
  useEffect(() => {
    if (snapshot.vimshottari) {
      setVimMdIdx(snapshot.vimshottari.mdIndex);
      setVimAdKey(`${snapshot.vimshottari.mdIndex}-${snapshot.vimshottari.ad.lord}`);
      setVimPdKey(
        `${snapshot.vimshottari.mdIndex}-${snapshot.vimshottari.ad.lord}-${snapshot.vimshottari.pd.lord}`
      );
      setVimSdKey(null);
    } else {
      setVimMdIdx(0);
      setVimAdKey(null);
      setVimPdKey(null);
      setVimSdKey(null);
    }

    setKcdMdIdx(snapshot.kalachakra ? snapshot.kalachakra.mdIndex : 0);

    if (snapshot.ashtottari) {
      setAshMdIdx(snapshot.ashtottari.mdIndex);
      setAshAdKey(`${snapshot.ashtottari.mdIndex}-${snapshot.ashtottari.ad.lord}`);
    } else {
      setAshMdIdx(0);
      setAshAdKey(null);
    }

    if (snapshot.yogini) {
      setYogMdIdx(snapshot.yogini.mdIndex);
      setYogAdKey(`${snapshot.yogini.mdIndex}-${snapshot.yogini.ad.yogini}`);
    } else {
      setYogMdIdx(0);
      setYogAdKey(null);
    }

    setCharaMdIdx(snapshot.chara ? snapshot.chara.mdIndex : 0);
  }, [snapshot]);

  const presetTaraOptions = useMemo(
    () => TARA_SHIFT_OPTIONS.filter((o) => o.isPreset),
    []
  );

  const handleJumpToSystem = (tab: DashaSubTab) => {
    setActiveSubTab(tab);
  };

  return (
    <div className="space-y-6">
      {/* Top Control Bar: Locked Phalit.exe Clocks + Event Date Analyzer */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#F5EFE3]">
              Dashas &amp; Event Workbench
            </h2>
            <p className="text-xs text-[#8E98A8]">
              Locked Phalit.exe v9.6.3 clocks · Nakshatra Dashas on Exact True Tithi (modTrueTithi) · Chara Dasha on Surya Siddhanta Solar Year
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3">
            {/* Locked Dasha Clock Summary */}
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-[#8E98A8]">
                Locked Dasha Clocks
              </div>
              <div className="inline-flex flex-wrap items-center gap-2 bg-[#0B0E14] border border-[#222B3A] rounded-md px-3 py-1.5 text-xs font-mono">
                <span className="text-[#F2D184]">Nakshatra: True Tithi</span>
                <span className="text-[#4F5A6E]" aria-hidden="true">·</span>
                <span className="text-[#CBD3DF]">Chara: Surya Solar</span>
              </div>
            </div>

            {/* Event Date Analyzer Picker */}
            <div className="space-y-1">
              <label
                htmlFor="event-date-analyzer"
                className="text-[11px] font-medium text-[#8E98A8] flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-[#D4A853]" />
                Event Date Analyzer
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="event-date-analyzer"
                  type="date"
                  value={eventDate}
                  onChange={(e) => {
                    if (e.target.value) onChangeEventDate(e.target.value);
                  }}
                  className="bg-[#0B0E14] border border-[#2C374A] focus:border-[#D4A853] focus:outline-none rounded-md px-3 py-1.5 text-xs font-mono tabular-nums text-[#F5EFE3]"
                />
                <button
                  type="button"
                  onClick={() => onChangeEventDate(getTodayIsoDate())}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#171E2B] border border-[#2C374A] text-[#EAE4D7] hover:border-[#D4A853]/60 transition-colors whitespace-nowrap shrink-0"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => onChangeEventDate(birthIsoDate)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#171E2B] border border-[#2C374A] text-[#9DA6B5] hover:text-[#EAE4D7] hover:border-[#D4A853]/60 transition-colors whitespace-nowrap shrink-0"
                >
                  Birth
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Synchronized 5-Row Event Date Summary Card */}
        <div className="border-t border-[#1D2533] pt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#CBD3DF]">
              <Crosshair className="w-3.5 h-3.5 text-[#D4A853]" />
              <span className="font-medium text-[#F5EFE3]">
                Active Periods on{' '}
                <span className="font-mono tabular-nums text-[#F2D184]">
                  {snapshot.isoDate}
                </span>
              </span>
              <span className="text-[#4F5A6E]" aria-hidden="true">·</span>
              {snapshot.isBeforeBirth ? (
                <span className="text-amber-300">
                  Date precedes birth ({birthIsoDate})
                </span>
              ) : (
                <span className="font-mono tabular-nums text-[#9DA6B5]">
                  Age {snapshot.ageYears?.toFixed(2)} yrs
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#7D889B]">
              True Tithi (360/yr) · Solar (365.2588d)
            </div>
          </div>

          <div className="overflow-x-auto overscroll-x-contain border border-[#1E2635] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0E131B] border-b border-[#1E2635] text-[11px] text-[#8E98A8]">
                  <th className="sticky left-0 z-10 bg-[#0E131B] py-2.5 px-3 font-medium whitespace-nowrap">
                    Dasha System
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                    Mahadasha (MD)
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                    Antardasha (AD)
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                    Pratyantar / Detail
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                    Active Span
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2230]">
                {/* Row 1: Vimshottari */}
                <tr className="hover:bg-[#151C28]/80 transition-colors">
                  <td className="sticky left-0 z-10 bg-[#11161F] py-2.5 px-3 font-medium text-[#F5EFE3] whitespace-nowrap">
                    Vimshottari
                    <span className="ml-1.5 text-[10.5px] text-[#8E98A8] font-normal">
                      {bundle.vimshottari.taraShift === 1
                        ? 'Janma'
                        : `Tara ${bundle.vimshottari.taraShift} (${bundle.vimshottari.taraShiftName})`}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-[#F2D184]">
                    {snapshot.vimshottari ? snapshot.vimshottari.md.lord : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#EAE4D7]">
                    {snapshot.vimshottari ? snapshot.vimshottari.ad.lord : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#CBD3DF]">
                    {snapshot.vimshottari ? (
                      <span>
                        {snapshot.vimshottari.pd.lord}
                        <span className="text-[#7D889B] mx-1">/</span>
                        <span className="text-[#9DA6B5]">
                          SD: {snapshot.vimshottari.sd.lord}
                        </span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#9DA6B5]">
                    {snapshot.vimshottari
                      ? `${snapshot.vimshottari.pd.startDate} → ${snapshot.vimshottari.pd.endDate}`
                      : 'Outside range'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleJumpToSystem('vimshottari')}
                      className="text-[11px] font-medium text-[#D4A853] hover:text-[#F2D184] transition-colors"
                    >
                      Open →
                    </button>
                  </td>
                </tr>

                {/* Row 2: Kalachakra (A74) */}
                <tr className="hover:bg-[#151C28]/80 transition-colors">
                  <td className="sticky left-0 z-10 bg-[#11161F] py-2.5 px-3 font-medium text-[#F5EFE3] whitespace-nowrap">
                    Kalachakra
                    <span className="ml-1.5 text-[10.5px] text-[#8E98A8] font-mono">
                      {bundle.kalachakra.vargaId} · {bundle.kalachakra.direction}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-[#F2D184]">
                    {snapshot.kalachakra ? snapshot.kalachakra.md.signName : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#EAE4D7]">
                    {snapshot.kalachakra ? snapshot.kalachakra.ad.signName : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {snapshot.kalachakra ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded border text-[10.5px] font-medium ${getGatiBadgeClasses(
                          snapshot.kalachakra.md.gati
                        )}`}
                      >
                        {snapshot.kalachakra.md.gati.label} · {snapshot.kalachakra.md.gati.polarity}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#9DA6B5]">
                    {snapshot.kalachakra
                      ? `${snapshot.kalachakra.ad.startDate} → ${snapshot.kalachakra.ad.endDate}`
                      : 'Outside range'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleJumpToSystem('kalachakra')}
                      className="text-[11px] font-medium text-[#D4A853] hover:text-[#F2D184] transition-colors"
                    >
                      Open →
                    </button>
                  </td>
                </tr>

                {/* Row 3: Ashtottari */}
                <tr className="hover:bg-[#151C28]/80 transition-colors">
                  <td className="sticky left-0 z-10 bg-[#11161F] py-2.5 px-3 font-medium text-[#F5EFE3] whitespace-nowrap">
                    Ashtottari
                    <span
                      className={`ml-1.5 text-[10.5px] font-normal ${
                        bundle.ashtottari.applicability.isApplicable
                          ? 'text-emerald-300'
                          : 'text-[#8E98A8]'
                      }`}
                    >
                      {bundle.ashtottari.applicability.isApplicable ? 'Applicable' : 'Ref'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-[#F2D184]">
                    {snapshot.ashtottari ? snapshot.ashtottari.md.lord : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#EAE4D7]">
                    {snapshot.ashtottari ? snapshot.ashtottari.ad.lord : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#CBD3DF]">
                    {snapshot.ashtottari ? snapshot.ashtottari.pd.lord : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#9DA6B5]">
                    {snapshot.ashtottari
                      ? `${snapshot.ashtottari.pd.startDate} → ${snapshot.ashtottari.pd.endDate}`
                      : 'Outside range'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleJumpToSystem('ashtottari')}
                      className="text-[11px] font-medium text-[#D4A853] hover:text-[#F2D184] transition-colors"
                    >
                      Open →
                    </button>
                  </td>
                </tr>

                {/* Row 4: Yogini */}
                <tr className="hover:bg-[#151C28]/80 transition-colors">
                  <td className="sticky left-0 z-10 bg-[#11161F] py-2.5 px-3 font-medium text-[#F5EFE3] whitespace-nowrap">
                    Yogini (36y)
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-[#F2D184]">
                    {snapshot.yogini
                      ? `${snapshot.yogini.md.yogini} (${snapshot.yogini.md.lord})`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#EAE4D7]">
                    {snapshot.yogini
                      ? `${snapshot.yogini.ad.yogini} (${snapshot.yogini.ad.lord})`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#CBD3DF]">
                    {snapshot.yogini
                      ? `${snapshot.yogini.pd.yogini} (${snapshot.yogini.pd.lord})`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#9DA6B5]">
                    {snapshot.yogini
                      ? `${snapshot.yogini.pd.startDate} → ${snapshot.yogini.pd.endDate}`
                      : 'Outside range'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleJumpToSystem('yogini')}
                      className="text-[11px] font-medium text-[#D4A853] hover:text-[#F2D184] transition-colors"
                    >
                      Open →
                    </button>
                  </td>
                </tr>

                {/* Row 5: Jaimini Chara */}
                <tr className="hover:bg-[#151C28]/80 transition-colors">
                  <td className="sticky left-0 z-10 bg-[#11161F] py-2.5 px-3 font-medium text-[#F5EFE3] whitespace-nowrap">
                    Jaimini Chara
                    <span className="ml-1.5 text-[10.5px] text-[#8E98A8] font-normal">
                      {bundle.chara.sequenceDirection}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-[#F2D184]">
                    {snapshot.chara ? snapshot.chara.md.signName : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#EAE4D7]">
                    {snapshot.chara ? snapshot.chara.ad.signName : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#CBD3DF]">
                    {snapshot.chara
                      ? `Lord: ${snapshot.chara.md.activeLord} (${snapshot.chara.md.years}y)`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#9DA6B5]">
                    {snapshot.chara
                      ? `${snapshot.chara.ad.startDate} → ${snapshot.chara.ad.endDate}`
                      : 'Outside range'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleJumpToSystem('chara')}
                      className="text-[11px] font-medium text-[#D4A853] hover:text-[#F2D184] transition-colors"
                    >
                      Open →
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Sub-Tab Selector for the 5 Classical Dasha Systems */}
      <div
        role="tablist"
        aria-label="Dasha systems"
        className="bg-[#11161F] border border-[#222B3A] rounded-lg p-1.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5"
      >
        {DASHA_SUB_TABS.map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3 py-2 rounded-md text-left transition-colors ${
                active
                  ? 'bg-[#D4A853]/16 border border-[#D4A853]/45 text-[#F5EFE3]'
                  : 'border border-transparent text-[#9DA6B5] hover:bg-[#171E2B] hover:text-[#EAE4D7]'
              }`}
            >
              <div
                className={`text-xs font-semibold truncate ${
                  active ? 'text-[#F2D184]' : 'text-[#EAE4D7]'
                }`}
              >
                {tab.label}
              </div>
              <div className="text-[10.5px] text-[#7D889B] truncate mt-0.5">
                {tab.note}
              </div>
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: VIMSHOTTARI DASHA (A23 + LOMOSHA TARA-SHIFT + 4 LEVELS) */}
      {/* ================================================================= */}
      {activeSubTab === 'vimshottari' && (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1D2533] pb-4">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                Vimshottari Dasha (120 Years)
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9DA6B5]">
                <span>
                  Janma Star:{' '}
                  <strong className="text-[#EAE4D7] font-medium">
                    {bundle.vimshottari.birthNakshatra} Pada {bundle.vimshottari.birthPada}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Start Lord:{' '}
                  <strong className="text-[#F2D184] font-medium">
                    {bundle.vimshottari.startLord}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Balance: {bundle.vimshottari.balanceLabel}
                </span>
              </div>
              {/* Compact Khara Drekkana (22nd Drekkana) & 64th Navamsha Reference Bar */}
              <div className="pt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                <span
                  title={khara64.kharaDrekkanaFromLagna.detail}
                  onMouseEnter={() => onHoverPlanet(khara64.kharaDrekkanaFromLagna.lord)}
                  onMouseLeave={() => onHoverPlanet(null)}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0B0E14] border border-[#242E3F] text-[#C8CFD9]"
                >
                  <span className="text-[#8E98A8]">22nd Drekkana (Lagna):</span>
                  <strong className="font-mono text-[#F2D184]">
                    {khara64.kharaDrekkanaFromLagna.targetSignName}
                  </strong>
                  <span className="text-[#9DA6B5]">
                    ({khara64.kharaDrekkanaFromLagna.lord})
                  </span>
                </span>
                <span
                  title={khara64.kharaDrekkanaFromMoon.detail}
                  onMouseEnter={() => onHoverPlanet(khara64.kharaDrekkanaFromMoon.lord)}
                  onMouseLeave={() => onHoverPlanet(null)}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0B0E14] border border-[#242E3F] text-[#C8CFD9]"
                >
                  <span className="text-[#8E98A8]">22nd D3 (Moon):</span>
                  <strong className="font-mono text-[#EAE4D7]">
                    {khara64.kharaDrekkanaFromMoon.targetSignName}
                  </strong>
                  <span className="text-[#9DA6B5]">
                    ({khara64.kharaDrekkanaFromMoon.lord})
                  </span>
                </span>
                <span
                  title={khara64.navamsha64FromMoon.detail}
                  onMouseEnter={() => onHoverPlanet(khara64.navamsha64FromMoon.lord)}
                  onMouseLeave={() => onHoverPlanet(null)}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0B0E14] border border-amber-500/30 text-[#C8CFD9]"
                >
                  <span className="text-[#8E98A8]">64th D9 (Moon):</span>
                  <strong className="font-mono text-amber-300">
                    {khara64.navamsha64FromMoon.targetSignName}
                  </strong>
                  <span className="text-[#9DA6B5]">
                    ({khara64.navamsha64FromMoon.lord})
                  </span>
                </span>
                <span
                  title={khara64.navamsha64FromLagna.detail}
                  onMouseEnter={() => onHoverPlanet(khara64.navamsha64FromLagna.lord)}
                  onMouseLeave={() => onHoverPlanet(null)}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0B0E14] border border-[#242E3F] text-[#C8CFD9]"
                >
                  <span className="text-[#8E98A8]">64th D9 (Lagna):</span>
                  <strong className="font-mono text-[#EAE4D7]">
                    {khara64.navamsha64FromLagna.targetSignName}
                  </strong>
                  <span className="text-[#9DA6B5]">
                    ({khara64.navamsha64FromLagna.lord})
                  </span>
                </span>
              </div>
            </div>

            {/* Lomasha / Tara-Shift Selector (1..9 + Quick Presets) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[#8E98A8]">
                Lomasha Tara-Shift:
              </span>
              <div className="inline-flex items-center bg-[#0B0E14] border border-[#222B3A] rounded-md p-0.5 gap-0.5">
                {presetTaraOptions.map((opt) => {
                  const active = taraShift === opt.shift;
                  return (
                    <button
                      key={opt.shift}
                      type="button"
                      onClick={() => onChangeTaraShift(opt.shift)}
                      className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#D4A853] text-[#0B0E14] font-semibold'
                          : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                      }`}
                    >
                      {opt.shift} {opt.name}
                    </button>
                  );
                })}
              </div>
              <select
                aria-label="All Tara-Shift values 1 to 9"
                value={taraShift}
                onChange={(e) => onChangeTaraShift(Number(e.target.value))}
                className="bg-[#0B0E14] border border-[#2C374A] rounded-md px-2.5 py-1.5 text-xs text-[#EAE4D7] focus:border-[#D4A853] focus:outline-none"
              >
                {TARA_SHIFT_OPTIONS.map((opt) => (
                  <option key={opt.shift} value={opt.shift}>
                    {opt.sanskrit}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto overscroll-x-contain border border-[#1E2635] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0E131B] border-b border-[#1E2635] text-[11px] text-[#8E98A8]">
                  <th className="sticky left-0 z-10 bg-[#0E131B] py-2.5 px-3 font-medium whitespace-nowrap">
                    Period Hierarchy (MD → AD → PD → SD → PrD)
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Start Date</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">End Date</th>
                  <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Duration</th>
                  <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Status &amp; DAC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2230]">
                {bundle.vimshottari.mahadashas.map((md) => {
                  const isMdExpanded = vimMdIdx === md.index;
                  const isMdActive = snapshot.vimshottari?.mdIndex === md.index;
                  return (
                    <React.Fragment key={`vim-md-${md.index}`}>
                      <tr
                        onClick={() => setVimMdIdx(isMdExpanded ? null : md.index)}
                        onMouseEnter={() => onHoverPlanet(md.lord)}
                        onMouseLeave={() => onHoverPlanet(null)}
                        className={`cursor-pointer transition-colors ${
                          isMdActive
                            ? 'bg-[#D4A853]/12 hover:bg-[#D4A853]/18'
                            : hoveredPlanet === md.lord
                            ? 'bg-[#192232]'
                            : 'hover:bg-[#151C28]'
                        }`}
                      >
                        <td
                          className={`sticky left-0 z-10 py-2.5 px-3 font-semibold whitespace-nowrap ${
                            isMdActive ? 'bg-[#1F1D1A] text-[#F2D184]' : 'bg-[#11161F] text-[#F5EFE3]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isMdExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#D4A853]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[#6B778B]" />
                            )}
                            {md.lord} MD
                            {md.isBirthMD && (
                              <span className="text-[10px] font-normal text-[#8E98A8]">
                                (Balance)
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.startDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.endDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#9DA6B5] whitespace-nowrap">
                          {md.isBirthMD
                            ? `${formatDurationYMD(md.effectiveYears)} / ${md.fullYears}y`
                            : `${md.fullYears}y`}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <span className="inline-flex items-center justify-end gap-2">
                            {isMdActive ? (
                              <span className="text-[11px] font-semibold text-[#F2D184]">
                                Active MD
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#6B778B]">
                                {isMdExpanded ? 'Expanded' : 'AD'}
                              </span>
                            )}
                            <button
                              type="button"
                              title={`Cast Dashaa Aarambha Chakra for ${md.lord} MD onset`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setDacSelection({
                                  dashaChain: `${md.abbr} (${md.lord})`,
                                  levelCode: 'MD',
                                  levelLabel: 'Mahadasha Onset',
                                  onsetJDUT: md.startJD,
                                  endDate: md.endDate,
                                  isBirthClipped: md.isBirthMD,
                                });
                              }}
                              className="px-1.5 py-0.5 rounded border border-[#D4A853]/40 bg-[#D4A853]/10 text-[10px] font-mono font-semibold text-[#F2D184] hover:bg-[#D4A853]/25 hover:border-[#D4A853]/70 transition-colors whitespace-nowrap"
                            >
                              DAC
                            </button>
                          </span>
                        </td>
                      </tr>

                      {/* Antardashas */}
                      {isMdExpanded &&
                        md.antardashas
                          .filter((ad) => !ad.elapsedBeforeBirth)
                          .map((ad) => {
                            const adKey = `${md.index}-${ad.lord}`;
                            const isAdExpanded = vimAdKey === adKey;
                            const isAdActive =
                              isMdActive && snapshot.vimshottari?.ad.lord === ad.lord;
                            return (
                              <React.Fragment key={`vim-ad-${adKey}`}>
                                <tr
                                  onClick={() => {
                                    setVimAdKey(isAdExpanded ? null : adKey);
                                    setVimPdKey(null);
                                    setVimSdKey(null);
                                  }}
                                  className={`cursor-pointer transition-colors ${
                                    isAdActive
                                      ? 'bg-[#D4A853]/10 hover:bg-[#D4A853]/15'
                                      : 'bg-[#0D1119] hover:bg-[#141B27]'
                                  }`}
                                >
                                  <td
                                    className={`sticky left-0 z-10 py-2 pl-8 pr-3 whitespace-nowrap ${
                                      isAdActive
                                        ? 'bg-[#1C1B18] text-[#F2D184] font-medium'
                                        : 'bg-[#0D1119] text-[#EAE4D7]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5">
                                      {isAdExpanded ? (
                                        <ChevronDown className="w-3 h-3 text-[#D4A853]" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-[#6B778B]" />
                                      )}
                                      {md.abbr}–{ad.lord} AD
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.startDate}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.endDate}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-right text-[#8E98A8] whitespace-nowrap">
                                    {ad.spansBirth
                                      ? `${formatDurationYMD(ad.effectiveYears)} / ${formatDurationYMD(ad.durationYears)}`
                                      : formatDurationYMD(ad.durationYears)}
                                  </td>
                                  <td className="py-2 px-3 text-right whitespace-nowrap">
                                    <span className="inline-flex items-center justify-end gap-2">
                                      {isAdActive ? (
                                        <span className="text-[10.5px] font-medium text-[#F2D184]">
                                          Active AD
                                        </span>
                                      ) : (
                                        <span className="text-[10.5px] text-[#6B778B]">
                                          {isAdExpanded ? 'Hide PD' : 'PD'}
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        title={`Cast Dashaa Aarambha Chakra for ${md.abbr} → ${ad.abbr} AD onset`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setDacSelection({
                                            dashaChain: `${md.abbr} → ${ad.abbr}`,
                                            levelCode: 'AD',
                                            levelLabel: 'Antardasha Onset',
                                            onsetJDUT: ad.displayStartJD,
                                            endDate: ad.endDate,
                                            isBirthClipped: ad.spansBirth,
                                          });
                                        }}
                                        className="px-1.5 py-0.5 rounded border border-[#D4A853]/35 bg-[#D4A853]/10 text-[10px] font-mono font-semibold text-[#F2D184] hover:bg-[#D4A853]/25 hover:border-[#D4A853]/65 transition-colors whitespace-nowrap"
                                      >
                                        DAC
                                      </button>
                                    </span>
                                  </td>
                                </tr>

                                {/* Pratyantardashas */}
                                {isAdExpanded &&
                                  ad.pratyantardashas
                                    .filter((pd) => !pd.elapsedBeforeBirth)
                                    .map((pd) => {
                                      const pdKey = `${adKey}-${pd.lord}`;
                                      const isPdExpanded = vimPdKey === pdKey;
                                      const isPdActive =
                                        isAdActive && snapshot.vimshottari?.pd.lord === pd.lord;
                                      const sookshmas = isPdExpanded
                                        ? computeVimshottariSookshmas(
                                            pd,
                                            bundle.vimshottari.birthJDUT,
                                            bundle.vimshottari.utcOffsetHours,
                                            bundle.vimshottari.yearLengthDays
                                          ).filter((sd) => !sd.elapsedBeforeBirth)
                                        : [];

                                      return (
                                        <React.Fragment key={`vim-pd-${pdKey}`}>
                                          <tr
                                            onClick={() => {
                                              setVimPdKey(isPdExpanded ? null : pdKey);
                                              setVimSdKey(null);
                                            }}
                                            className={`cursor-pointer transition-colors ${
                                              isPdActive
                                                ? 'bg-[#D4A853]/12 hover:bg-[#D4A853]/16'
                                                : 'bg-[#0A0E15] hover:bg-[#121824]'
                                            }`}
                                          >
                                            <td
                                              className={`sticky left-0 z-10 py-1.5 pl-14 pr-3 whitespace-nowrap ${
                                                isPdActive
                                                  ? 'bg-[#191916] text-[#F2D184] font-medium'
                                                  : 'bg-[#0A0E15] text-[#CBD3DF]'
                                              }`}
                                            >
                                              <span className="inline-flex items-center gap-1.5">
                                                {isPdExpanded ? (
                                                  <ChevronDown className="w-3 h-3 text-[#D4A853]" />
                                                ) : (
                                                  <ChevronRight className="w-3 h-3 text-[#5C667A]" />
                                                )}
                                                {md.abbr}–{ad.abbr}–{pd.lord} PD
                                              </span>
                                            </td>
                                            <td className="py-1.5 px-3 font-mono tabular-nums text-[#8E98A8] whitespace-nowrap">
                                              {pd.startDate}
                                            </td>
                                            <td className="py-1.5 px-3 font-mono tabular-nums text-[#8E98A8] whitespace-nowrap">
                                              {pd.endDate}
                                            </td>
                                            <td className="py-1.5 px-3 font-mono tabular-nums text-right text-[#7D889B] whitespace-nowrap">
                                              {formatSubDaysDuration(pd.durationDays)}
                                            </td>
                                            <td className="py-1.5 px-3 text-right whitespace-nowrap">
                                              <span className="inline-flex items-center justify-end gap-2">
                                                {isPdActive ? (
                                                  <span className="text-[10.5px] font-medium text-[#F2D184]">
                                                    Active PD
                                                  </span>
                                                ) : (
                                                  <span className="text-[10.5px] text-[#5C667A]">
                                                    {isPdExpanded ? 'Hide SD' : 'SD'}
                                                  </span>
                                                )}
                                                <button
                                                  type="button"
                                                  title={`Cast Dashaa Aarambha Chakra for ${md.abbr} → ${ad.abbr} → ${pd.abbr} PD onset`}
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setDacSelection({
                                                      dashaChain: `${md.abbr} → ${ad.abbr} → ${pd.abbr}`,
                                                      levelCode: 'PD',
                                                      levelLabel: 'Pratyantardasha Onset',
                                                      onsetJDUT: pd.displayStartJD,
                                                      endDate: pd.endDate,
                                                      isBirthClipped: pd.spansBirth,
                                                    });
                                                  }}
                                                  className="px-1.5 py-0.5 rounded border border-[#D4A853]/30 bg-[#D4A853]/8 text-[10px] font-mono font-semibold text-[#F2D184] hover:bg-[#D4A853]/22 hover:border-[#D4A853]/60 transition-colors whitespace-nowrap"
                                                >
                                                  DAC
                                                </button>
                                              </span>
                                            </td>
                                          </tr>

                                          {/* 4th Level: Sookshma Dasha (SD) */}
                                          {isPdExpanded &&
                                            sookshmas.map((sd) => {
                                              const sdKey = `${pdKey}-${sd.lord}`;
                                              const isSdExpanded = vimSdKey === sdKey;
                                              const isSdActive =
                                                isPdActive &&
                                                snapshot.vimshottari?.sd.lord === sd.lord;
                                              const pranas = isSdExpanded
                                                ? computeVimshottariPranas(
                                                    sd,
                                                    bundle.vimshottari.birthJDUT,
                                                    bundle.vimshottari.utcOffsetHours,
                                                    bundle.vimshottari.yearLengthDays
                                                  ).filter((prd) => !prd.elapsedBeforeBirth)
                                                : [];

                                              return (
                                                <React.Fragment key={`vim-sd-${sdKey}`}>
                                                  <tr
                                                    onClick={() =>
                                                      setVimSdKey(isSdExpanded ? null : sdKey)
                                                    }
                                                    className={`cursor-pointer transition-colors ${
                                                      isSdActive
                                                        ? 'bg-emerald-500/12 hover:bg-emerald-500/16'
                                                        : 'bg-[#080B11] hover:bg-[#101622]'
                                                    }`}
                                                  >
                                                    <td
                                                      className={`sticky left-0 z-10 py-1.5 pl-20 pr-3 whitespace-nowrap ${
                                                        isSdActive
                                                          ? 'bg-[#0F1F1B] text-emerald-300 font-medium'
                                                          : 'bg-[#080B11] text-[#9DA6B5]'
                                                      }`}
                                                    >
                                                      <span className="inline-flex items-center gap-1.5">
                                                        {isSdExpanded ? (
                                                          <ChevronDown className="w-3 h-3 text-[#D4A853]" />
                                                        ) : (
                                                          <ChevronRight className="w-3 h-3 text-[#4F5A6E]" />
                                                        )}
                                                        {md.abbr}–{ad.abbr}–{pd.abbr}–{sd.lord} SD
                                                      </span>
                                                    </td>
                                                    <td className="py-1.5 px-3 font-mono tabular-nums text-[#7D889B] whitespace-nowrap">
                                                      {sd.startDate}
                                                    </td>
                                                    <td className="py-1.5 px-3 font-mono tabular-nums text-[#7D889B] whitespace-nowrap">
                                                      {sd.endDate}
                                                    </td>
                                                    <td className="py-1.5 px-3 font-mono tabular-nums text-right text-[#6B778B] whitespace-nowrap">
                                                      {formatSubDaysDuration(sd.durationDays)}
                                                    </td>
                                                    <td className="py-1.5 px-3 text-right whitespace-nowrap">
                                                      <span className="inline-flex items-center justify-end gap-2">
                                                        {isSdActive ? (
                                                          <span className="text-[10.5px] font-semibold text-emerald-300">
                                                            Active SD
                                                          </span>
                                                        ) : (
                                                          <span className="text-[10.5px] text-[#4F5A6E]">
                                                            {isSdExpanded ? 'Hide PrD' : 'PrD'}
                                                          </span>
                                                        )}
                                                        <button
                                                          type="button"
                                                          title={`Cast Dashaa Aarambha Chakra for ${md.abbr} → ${ad.abbr} → ${pd.abbr} → ${sd.abbr} SD onset`}
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            setDacSelection({
                                                              dashaChain: `${md.abbr} → ${ad.abbr} → ${pd.abbr} → ${sd.abbr}`,
                                                              levelCode: 'SD',
                                                              levelLabel: 'Sookshma Dasha Onset',
                                                              onsetJDUT: sd.displayStartJD,
                                                              endDate: sd.endDate,
                                                              isBirthClipped: sd.spansBirth,
                                                            });
                                                          }}
                                                          className="px-1.5 py-0.5 rounded border border-[#D4A853]/30 bg-[#D4A853]/8 text-[10px] font-mono font-semibold text-[#F2D184] hover:bg-[#D4A853]/22 hover:border-[#D4A853]/60 transition-colors whitespace-nowrap"
                                                        >
                                                          DAC
                                                        </button>
                                                      </span>
                                                    </td>
                                                  </tr>

                                                  {/* 5th Level: Prana Dasha (PrD) */}
                                                  {isSdExpanded &&
                                                    pranas.map((prd) => (
                                                      <tr
                                                        key={`vim-prd-${sdKey}-${prd.lord}`}
                                                        className="bg-[#06090E] hover:bg-[#0D131D] transition-colors"
                                                      >
                                                        <td className="sticky left-0 z-10 py-1 pl-24 pr-3 whitespace-nowrap bg-[#06090E] text-[#8E98A8] text-[11px]">
                                                          {md.abbr}–{ad.abbr}–{pd.abbr}–{sd.abbr}–{prd.lord} PrD
                                                        </td>
                                                        <td className="py-1 px-3 font-mono tabular-nums text-[11px] text-[#6B778B] whitespace-nowrap">
                                                          {prd.startDate}
                                                        </td>
                                                        <td className="py-1 px-3 font-mono tabular-nums text-[11px] text-[#6B778B] whitespace-nowrap">
                                                          {prd.endDate}
                                                        </td>
                                                        <td className="py-1 px-3 font-mono tabular-nums text-[11px] text-right text-[#5C667A] whitespace-nowrap">
                                                          {formatSubDaysDuration(prd.durationDays)}
                                                        </td>
                                                        <td className="py-1 px-3 text-right whitespace-nowrap">
                                                          <span className="inline-flex items-center justify-end gap-2">
                                                            <span className="text-[10px] text-[#455063]">
                                                              Prana
                                                            </span>
                                                            <button
                                                              type="button"
                                                              title={`Cast Dashaa Aarambha Chakra for ${md.abbr} → ${ad.abbr} → ${pd.abbr} → ${sd.abbr} → ${prd.abbr} PrD onset`}
                                                              onClick={(e) => {
                                                                e.stopPropagation();
                                                                setDacSelection({
                                                                  dashaChain: `${md.abbr} → ${ad.abbr} → ${pd.abbr} → ${sd.abbr} → ${prd.abbr}`,
                                                                  levelCode: 'PrD',
                                                                  levelLabel: 'Prana Dasha Onset',
                                                                  onsetJDUT: prd.displayStartJD,
                                                                  endDate: prd.endDate,
                                                                  isBirthClipped: prd.spansBirth,
                                                                });
                                                              }}
                                                              className="px-1.5 py-0.5 rounded border border-[#D4A853]/25 bg-[#D4A853]/8 text-[10px] font-mono font-semibold text-[#F2D184] hover:bg-[#D4A853]/22 hover:border-[#D4A853]/60 transition-colors whitespace-nowrap"
                                                            >
                                                              DAC
                                                            </button>
                                                          </span>
                                                        </td>
                                                      </tr>
                                                    ))}
                                                </React.Fragment>
                                              );
                                            })}
                                        </React.Fragment>
                                      );
                                    })}
                              </React.Fragment>
                            );
                          })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: KALACHAKRA DASHA (A74_KCDmodule + VARGA D1..D60 + GATI) */}
      {/* ================================================================= */}
      {activeSubTab === 'kalachakra' && (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1D2533] pb-4">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                Kalachakra Dasha (A74_KCDmodule)
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9DA6B5]">
                <span>
                  {bundle.kalachakra.vargaId} Moon:{' '}
                  <strong className="text-[#EAE4D7] font-medium">
                    {bundle.kalachakra.birthNakshatra} Pada {bundle.kalachakra.birthPada}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Group {bundle.kalachakra.nakshatraGroup} ({bundle.kalachakra.direction})
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Pada Elapsed {(bundle.kalachakra.padaElapsedFraction * 100).toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Varga Selector (D1..D60) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[#8E98A8]">
                Moon Varga:
              </span>
              <div className="inline-flex items-center bg-[#0B0E14] border border-[#222B3A] rounded-md p-0.5 gap-0.5">
                {QUICK_KCD_VARGAS.map((vid) => {
                  const active = kcdVarga === vid;
                  return (
                    <button
                      key={vid}
                      type="button"
                      onClick={() => onChangeKcdVarga(vid)}
                      className={`px-2 py-1 rounded text-[11px] font-mono font-medium transition-colors ${
                        active
                          ? 'bg-[#D4A853] text-[#0B0E14] font-semibold'
                          : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                      }`}
                    >
                      {vid}
                    </button>
                  );
                })}
              </div>
              <select
                aria-label="Select Shodashvarga for Kalachakra Dasha"
                value={kcdVarga}
                onChange={(e) => onChangeKcdVarga(e.target.value as VargaId)}
                className="bg-[#0B0E14] border border-[#2C374A] rounded-md px-2.5 py-1.5 text-xs text-[#EAE4D7] focus:border-[#D4A853] focus:outline-none"
              >
                {VARGA_DEFINITIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} · {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* KCD Core Parameters: Paramayu / Direction / Deha / Jeeva */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#0D121A] border border-[#1E2635] rounded-md p-3">
              <div className="text-[11px] text-[#8E98A8]">Paramayu (Cycle Span)</div>
              <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-[#F2D184]">
                {bundle.kalachakra.paramayuSolarYears.toFixed(2)}y{' '}
                <span className="text-xs font-normal text-[#9DA6B5]">
                  ({bundle.kalachakra.paramayuYears}y raw)
                </span>
              </div>
              <div className="text-[10.5px] font-mono tabular-nums text-[#7D889B] mt-0.5">
                True Tithi · Balance: {formatDurationYMD(bundle.kalachakra.birthBalanceTotalYears)}
              </div>
            </div>
            <div className="bg-[#0D121A] border border-[#1E2635] rounded-md p-3">
              <div className="text-[11px] text-[#8E98A8]">Chakra Direction</div>
              <div className="mt-1 text-lg font-semibold text-[#F5EFE3]">
                {bundle.kalachakra.direction}
              </div>
              <div className="text-[10.5px] text-[#7D889B] mt-0.5">
                A74 Group {bundle.kalachakra.nakshatraGroup} · Seq #{bundle.kalachakra.seqIndex}
              </div>
            </div>
            <div className="bg-[#0D121A] border border-[#1E2635] rounded-md p-3">
              <div className="text-[11px] text-[#8E98A8]">Deha Rashi (Body)</div>
              <div className="mt-1 text-lg font-semibold text-emerald-300">
                {bundle.kalachakra.dehaSignName}
              </div>
              <div className="text-[10.5px] text-[#7D889B] mt-0.5">
                Physical vitality anchor
              </div>
            </div>
            <div className="bg-[#0D121A] border border-[#1E2635] rounded-md p-3">
              <div className="text-[11px] text-[#8E98A8]">Jeeva Rashi (Life-Force)</div>
              <div className="mt-1 text-lg font-semibold text-[#F2D184]">
                {bundle.kalachakra.jeevaSignName}
              </div>
              <div className="text-[10.5px] text-[#7D889B] mt-0.5">
                Mental &amp; vital anchor
              </div>
            </div>
          </div>

          <div className="overflow-x-auto overscroll-x-contain border border-[#1E2635] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0E131B] border-b border-[#1E2635] text-[11px] text-[#8E98A8]">
                  <th className="sticky left-0 z-10 bg-[#0E131B] py-2.5 px-3 font-medium whitespace-nowrap">
                    Rashi Period (MD → AD)
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Gati (Jump)</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Start Date</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">End Date</th>
                  <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2230]">
                {bundle.kalachakra.mahadashas.map((md) => {
                  const isExpanded = kcdMdIdx === md.index;
                  const isMdActive = snapshot.kalachakra?.mdIndex === md.index;
                  const isDeha = md.signIndex === bundle.kalachakra.dehaSignIndex && md.cycle === 1;
                  const isJeeva = md.signIndex === bundle.kalachakra.jeevaSignIndex && md.cycle === 1;

                  return (
                    <React.Fragment key={`kcd-md-${md.index}`}>
                      <tr
                        onClick={() => setKcdMdIdx(isExpanded ? null : md.index)}
                        className={`cursor-pointer transition-colors ${
                          isMdActive
                            ? 'bg-[#D4A853]/12 hover:bg-[#D4A853]/18'
                            : 'hover:bg-[#151C28]'
                        }`}
                      >
                        <td
                          className={`sticky left-0 z-10 py-2.5 px-3 font-semibold whitespace-nowrap ${
                            isMdActive ? 'bg-[#1F1D1A] text-[#F2D184]' : 'bg-[#11161F] text-[#F5EFE3]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#D4A853]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[#6B778B]" />
                            )}
                            {md.signName}
                            <span className="text-[10.5px] font-normal text-[#8E98A8]">
                              ({md.signSanskrit})
                            </span>
                            {isDeha && (
                              <span className="text-[10px] font-medium text-emerald-300">
                                · Deha
                              </span>
                            )}
                            {isJeeva && (
                              <span className="text-[10px] font-medium text-[#F2D184]">
                                · Jeeva
                              </span>
                            )}
                            {md.cycle === 2 && (
                              <span className="text-[10px] font-normal text-[#6B778B]">
                                · Next Cycle
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border text-[10.5px] font-medium ${getGatiBadgeClasses(
                              md.gati
                            )}`}
                          >
                            {md.gati.label}
                            {md.gati.polarity !== 'Neutral' ? ` · ${md.gati.polarity}` : ''}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.startDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.endDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#9DA6B5] whitespace-nowrap">
                          {md.spansBirth
                            ? `${formatDurationYMD(md.effectiveYears)} / ${md.fullYears}y`
                            : `${md.fullYears}y`}
                        </td>
                      </tr>

                      {isExpanded &&
                        md.antardashas
                          .filter((ad) => !ad.elapsedBeforeBirth)
                          .map((ad, adPos) => {
                            const isAdActive =
                              isMdActive &&
                              snapshot.kalachakra?.ad.startJD === ad.startJD;
                            return (
                              <tr
                                key={`kcd-ad-${md.index}-${adPos}`}
                                className={
                                  isAdActive
                                    ? 'bg-emerald-500/12'
                                    : 'bg-[#0D1119] hover:bg-[#141B27]'
                                }
                              >
                                <td
                                  className={`sticky left-0 z-10 py-2 pl-9 pr-3 whitespace-nowrap ${
                                    isAdActive
                                      ? 'bg-[#0F1F1B] text-emerald-300 font-medium'
                                      : 'bg-[#0D1119] text-[#EAE4D7]'
                                  }`}
                                >
                                  {md.signName} → {ad.signName} AD
                                </td>
                                <td className="py-2 px-3 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] ${getGatiBadgeClasses(
                                      ad.gati
                                    )}`}
                                  >
                                    {ad.gati.label}
                                  </span>
                                </td>
                                <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                  {ad.startDate}
                                </td>
                                <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                  {ad.endDate}
                                </td>
                                <td className="py-2 px-3 font-mono tabular-nums text-right text-[#8E98A8] whitespace-nowrap">
                                  {ad.spansBirth
                                    ? `${formatDurationYMD(ad.effectiveYears)} / ${formatDurationYMD(ad.durationYears)}`
                                    : formatDurationYMD(ad.durationYears)}
                                </td>
                              </tr>
                            );
                          })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: ASHTOTTARI DASHA (108 YEARS — 28-STAR ABHIJIT)         */}
      {/* ================================================================= */}
      {activeSubTab === 'ashtottari' && (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1D2533] pb-4">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                Ashtottari Dasha (108 Years · 28-Star Abhijit Scheme)
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9DA6B5]">
                <span>
                  28-Star Segment:{' '}
                  <strong className="text-[#EAE4D7] font-medium">
                    {bundle.ashtottari.nakshatra28Name}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Start Lord:{' '}
                  <strong className="text-[#F2D184] font-medium">
                    {bundle.ashtottari.startLord}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Balance: {bundle.ashtottari.balanceLabel}
                </span>
              </div>
            </div>

            <div
              className={`px-3 py-2 rounded-md border text-xs ${
                bundle.ashtottari.applicability.isApplicable
                  ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
                  : 'bg-[#171E2B] border-[#2C374A] text-[#CBD3DF]'
              }`}
            >
              <div className="font-semibold">
                {bundle.ashtottari.applicability.label}
              </div>
              <div className="text-[11px] opacity-85 mt-0.5">
                {bundle.ashtottari.applicability.detail}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto overscroll-x-contain border border-[#1E2635] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0E131B] border-b border-[#1E2635] text-[11px] text-[#8E98A8]">
                  <th className="sticky left-0 z-10 bg-[#0E131B] py-2.5 px-3 font-medium whitespace-nowrap">
                    Period Hierarchy (MD → AD → PD)
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Start Date</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">End Date</th>
                  <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Duration</th>
                  <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2230]">
                {bundle.ashtottari.mahadashas.map((md) => {
                  const isMdExpanded = ashMdIdx === md.index;
                  const isMdActive = snapshot.ashtottari?.mdIndex === md.index;
                  return (
                    <React.Fragment key={`ash-md-${md.index}`}>
                      <tr
                        onClick={() => setAshMdIdx(isMdExpanded ? null : md.index)}
                        onMouseEnter={() => onHoverPlanet(md.lord)}
                        onMouseLeave={() => onHoverPlanet(null)}
                        className={`cursor-pointer transition-colors ${
                          isMdActive
                            ? 'bg-[#D4A853]/12 hover:bg-[#D4A853]/18'
                            : 'hover:bg-[#151C28]'
                        }`}
                      >
                        <td
                          className={`sticky left-0 z-10 py-2.5 px-3 font-semibold whitespace-nowrap ${
                            isMdActive ? 'bg-[#1F1D1A] text-[#F2D184]' : 'bg-[#11161F] text-[#F5EFE3]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isMdExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#D4A853]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[#6B778B]" />
                            )}
                            {md.lord} MD
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.startDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.endDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#9DA6B5] whitespace-nowrap">
                          {md.isBirthMD
                            ? `${formatDurationYMD(md.effectiveYears)} / ${md.fullYears}y`
                            : `${md.fullYears}y`}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {isMdActive ? (
                            <span className="text-[11px] font-semibold text-[#F2D184]">
                              Active MD
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#6B778B]">
                              {isMdExpanded ? 'Expanded' : 'Click for AD'}
                            </span>
                          )}
                        </td>
                      </tr>

                      {isMdExpanded &&
                        md.antardashas
                          .filter((ad) => !ad.elapsedBeforeBirth)
                          .map((ad) => {
                            const adKey = `${md.index}-${ad.lord}`;
                            const isAdExpanded = ashAdKey === adKey;
                            const isAdActive =
                              isMdActive && snapshot.ashtottari?.ad.lord === ad.lord;
                            return (
                              <React.Fragment key={`ash-ad-${adKey}`}>
                                <tr
                                  onClick={() => setAshAdKey(isAdExpanded ? null : adKey)}
                                  className={`cursor-pointer transition-colors ${
                                    isAdActive
                                      ? 'bg-[#D4A853]/10 hover:bg-[#D4A853]/15'
                                      : 'bg-[#0D1119] hover:bg-[#141B27]'
                                  }`}
                                >
                                  <td
                                    className={`sticky left-0 z-10 py-2 pl-8 pr-3 whitespace-nowrap ${
                                      isAdActive
                                        ? 'bg-[#1C1B18] text-[#F2D184] font-medium'
                                        : 'bg-[#0D1119] text-[#EAE4D7]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5">
                                      {isAdExpanded ? (
                                        <ChevronDown className="w-3 h-3 text-[#D4A853]" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-[#6B778B]" />
                                      )}
                                      {md.abbr}–{ad.lord} AD
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.startDate}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.endDate}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-right text-[#8E98A8] whitespace-nowrap">
                                    {formatDurationYMD(ad.durationYears)}
                                  </td>
                                  <td className="py-2 px-3 text-right whitespace-nowrap">
                                    {isAdActive ? (
                                      <span className="text-[10.5px] font-medium text-[#F2D184]">
                                        Active AD
                                      </span>
                                    ) : (
                                      <span className="text-[10.5px] text-[#6B778B]">
                                        {isAdExpanded ? 'Hide PD' : 'Click for PD'}
                                      </span>
                                    )}
                                  </td>
                                </tr>

                                {isAdExpanded &&
                                  ad.pratyantardashas
                                    .filter((pd) => !pd.elapsedBeforeBirth)
                                    .map((pd) => {
                                      const isPdActive =
                                        isAdActive && snapshot.ashtottari?.pd.lord === pd.lord;
                                      return (
                                        <tr
                                          key={`ash-pd-${adKey}-${pd.lord}`}
                                          className={
                                            isPdActive
                                              ? 'bg-emerald-500/12'
                                              : 'bg-[#0A0E15]'
                                          }
                                        >
                                          <td
                                            className={`sticky left-0 z-10 py-1.5 pl-14 pr-3 whitespace-nowrap ${
                                              isPdActive
                                                ? 'bg-[#0F1F1B] text-emerald-300 font-medium'
                                                : 'bg-[#0A0E15] text-[#CBD3DF]'
                                            }`}
                                          >
                                            {md.abbr}–{ad.abbr}–{pd.lord} PD
                                          </td>
                                          <td className="py-1.5 px-3 font-mono tabular-nums text-[#8E98A8] whitespace-nowrap">
                                            {pd.startDate}
                                          </td>
                                          <td className="py-1.5 px-3 font-mono tabular-nums text-[#8E98A8] whitespace-nowrap">
                                            {pd.endDate}
                                          </td>
                                          <td className="py-1.5 px-3 font-mono tabular-nums text-right text-[#7D889B] whitespace-nowrap">
                                            {formatSubDaysDuration(pd.durationDays)}
                                          </td>
                                          <td className="py-1.5 px-3 text-right whitespace-nowrap">
                                            {isPdActive ? (
                                              <span className="text-[10.5px] font-semibold text-emerald-300">
                                                Active PD
                                              </span>
                                            ) : (
                                              <span className="text-[10.5px] text-[#4F5A6E]">
                                                Pratyantar
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                              </React.Fragment>
                            );
                          })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 4: YOGINI DASHA (36 YEARS — 8-YOGINI CYCLE)               */}
      {/* ================================================================= */}
      {activeSubTab === 'yogini' && (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1D2533] pb-4">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                Yogini Dasha (36-Year Cycle)
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9DA6B5]">
                <span>
                  Janma Star:{' '}
                  <strong className="text-[#EAE4D7] font-medium">
                    {bundle.yogini.birthNakshatra}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Starting Yogini:{' '}
                  <strong className="text-[#F2D184] font-medium">
                    {bundle.yogini.startYogini} ({bundle.yogini.startLord})
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Balance: {bundle.yogini.balanceLabel}
                </span>
              </div>
            </div>
            <div className="text-[11px] text-[#7D889B]">
              Showing 4 complete 36-year cycles (~144y)
            </div>
          </div>

          <div className="overflow-x-auto overscroll-x-contain border border-[#1E2635] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0E131B] border-b border-[#1E2635] text-[11px] text-[#8E98A8]">
                  <th className="sticky left-0 z-10 bg-[#0E131B] py-2.5 px-3 font-medium whitespace-nowrap">
                    Yogini Period (MD → AD → PD)
                  </th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Planetary Lord</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Start Date</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">End Date</th>
                  <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2230]">
                {bundle.yogini.mahadashas.map((md) => {
                  const isMdExpanded = yogMdIdx === md.index;
                  const isMdActive = snapshot.yogini?.mdIndex === md.index;
                  return (
                    <React.Fragment key={`yog-md-${md.index}`}>
                      <tr
                        onClick={() => setYogMdIdx(isMdExpanded ? null : md.index)}
                        onMouseEnter={() => onHoverPlanet(md.lord)}
                        onMouseLeave={() => onHoverPlanet(null)}
                        className={`cursor-pointer transition-colors ${
                          isMdActive
                            ? 'bg-[#D4A853]/12 hover:bg-[#D4A853]/18'
                            : 'hover:bg-[#151C28]'
                        }`}
                      >
                        <td
                          className={`sticky left-0 z-10 py-2.5 px-3 font-semibold whitespace-nowrap ${
                            isMdActive ? 'bg-[#1F1D1A] text-[#F2D184]' : 'bg-[#11161F] text-[#F5EFE3]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isMdExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#D4A853]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[#6B778B]" />
                            )}
                            {md.yogini}
                            <span className="text-[10px] font-normal text-[#7D889B]">
                              C{md.cycle}
                            </span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border text-[10.5px] font-medium ${
                              md.nature === 'Shubha'
                                ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
                                : 'bg-amber-500/12 border-amber-500/30 text-amber-300'
                            }`}
                          >
                            {md.lord} · {md.nature}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.startDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                          {md.endDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#9DA6B5] whitespace-nowrap">
                          {md.isBirthMD
                            ? `${formatDurationYMD(md.effectiveYears)} / ${md.fullYears}y`
                            : `${md.fullYears}y`}
                        </td>
                      </tr>

                      {isMdExpanded &&
                        md.antardashas
                          .filter((ad) => !ad.elapsedBeforeBirth)
                          .map((ad) => {
                            const adKey = `${md.index}-${ad.yogini}`;
                            const isAdExpanded = yogAdKey === adKey;
                            const isAdActive =
                              isMdActive && snapshot.yogini?.ad.yogini === ad.yogini;
                            return (
                              <React.Fragment key={`yog-ad-${adKey}`}>
                                <tr
                                  onClick={() => setYogAdKey(isAdExpanded ? null : adKey)}
                                  className={`cursor-pointer transition-colors ${
                                    isAdActive
                                      ? 'bg-[#D4A853]/10 hover:bg-[#D4A853]/15'
                                      : 'bg-[#0D1119] hover:bg-[#141B27]'
                                  }`}
                                >
                                  <td
                                    className={`sticky left-0 z-10 py-2 pl-8 pr-3 whitespace-nowrap ${
                                      isAdActive
                                        ? 'bg-[#1C1B18] text-[#F2D184] font-medium'
                                        : 'bg-[#0D1119] text-[#EAE4D7]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5">
                                      {isAdExpanded ? (
                                        <ChevronDown className="w-3 h-3 text-[#D4A853]" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-[#6B778B]" />
                                      )}
                                      {md.yogini} → {ad.yogini} AD
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-[#9DA6B5] whitespace-nowrap">
                                    {ad.lord}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.startDate}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.endDate}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums text-right text-[#8E98A8] whitespace-nowrap">
                                    {formatSubDaysDuration(ad.durationDays)}
                                  </td>
                                </tr>

                                {isAdExpanded &&
                                  ad.pratyantardashas
                                    .filter((pd) => !pd.elapsedBeforeBirth)
                                    .map((pd) => {
                                      const isPdActive =
                                        isAdActive && snapshot.yogini?.pd.yogini === pd.yogini;
                                      return (
                                        <tr
                                          key={`yog-pd-${adKey}-${pd.yogini}`}
                                          className={
                                            isPdActive
                                              ? 'bg-emerald-500/12'
                                              : 'bg-[#0A0E15]'
                                          }
                                        >
                                          <td
                                            className={`sticky left-0 z-10 py-1.5 pl-14 pr-3 whitespace-nowrap ${
                                              isPdActive
                                                ? 'bg-[#0F1F1B] text-emerald-300 font-medium'
                                                : 'bg-[#0A0E15] text-[#CBD3DF]'
                                            }`}
                                          >
                                            {pd.yogini} PD
                                          </td>
                                          <td className="py-1.5 px-3 text-[#8E98A8] whitespace-nowrap">
                                            {pd.lord}
                                          </td>
                                          <td className="py-1.5 px-3 font-mono tabular-nums text-[#8E98A8] whitespace-nowrap">
                                            {pd.startDate}
                                          </td>
                                          <td className="py-1.5 px-3 font-mono tabular-nums text-[#8E98A8] whitespace-nowrap">
                                            {pd.endDate}
                                          </td>
                                          <td className="py-1.5 px-3 font-mono tabular-nums text-right text-[#7D889B] whitespace-nowrap">
                                            {formatSubDaysDuration(pd.durationDays)}
                                          </td>
                                        </tr>
                                      );
                                    })}
                              </React.Fragment>
                            );
                          })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 5: JAIMINI CHARA DASHA (7 KARAKAS + K.N. RAO SIGN DASHA)  */}
      {/* ================================================================= */}
      {activeSubTab === 'chara' && (
        <div className="space-y-5">
          {/* Compact 7-Karaka Table (AK..DK) */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                7 Jaimini Chara Karakas (AK–DK)
              </h3>
              <span className="text-xs text-[#8E98A8]">
                7 Classical Planets ranked by longitude within sign (excluding Rahu/Ketu)
              </span>
            </div>

            <div className="overflow-x-auto overscroll-x-contain border border-[#1E2635] rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0E131B] border-b border-[#1E2635] text-[11px] text-[#8E98A8]">
                    <th className="sticky left-0 z-10 bg-[#0E131B] py-2 px-3 font-medium whitespace-nowrap">
                      Karaka
                    </th>
                    <th className="py-2 px-3 font-medium whitespace-nowrap">Planet</th>
                    <th className="py-2 px-3 font-medium whitespace-nowrap">Rashi (Sign)</th>
                    <th className="py-2 px-3 font-medium whitespace-nowrap">Degree in Sign</th>
                    <th className="py-2 px-3 font-medium text-right whitespace-nowrap">House</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2230]">
                  {bundle.chara.karakas.map((k) => (
                    <tr
                      key={k.code}
                      onMouseEnter={() => onHoverPlanet(k.planetId)}
                      onMouseLeave={() => onHoverPlanet(null)}
                      className={`transition-colors ${
                        hoveredPlanet === k.planetId
                          ? 'bg-[#192232]'
                          : 'hover:bg-[#151C28]'
                      }`}
                    >
                      <td className="sticky left-0 z-10 bg-[#11161F] py-2 px-3 whitespace-nowrap">
                        <span className="font-mono font-semibold text-[#F2D184]">
                          {k.code}
                        </span>
                        <span className="ml-2 text-[#9DA6B5]">{k.title}</span>
                      </td>
                      <td className="py-2 px-3 font-medium text-[#F5EFE3] whitespace-nowrap">
                        {k.planetId}
                      </td>
                      <td className="py-2 px-3 text-[#CBD3DF] whitespace-nowrap">
                        {k.signName}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                        {formatDMS(k.degreeInSign)}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-right text-[#9DA6B5] whitespace-nowrap">
                        H{k.rashiHouse}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 12-Sign Chara Dasha MD -> AD Drilldown */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1D2533] pb-4">
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-semibold text-[#F5EFE3]">
                  Jaimini Chara Dasha (Vinay Jha · modCharaJha)
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9DA6B5]">
                  <span>
                    Lagna:{' '}
                    <strong className="text-[#EAE4D7] font-medium">
                      {bundle.chara.lagnaSignName}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    9th Cusp:{' '}
                    <strong className="text-[#F2D184] font-medium">
                      {bundle.chara.ninthSignName}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Progression:{' '}
                    <strong className="text-[#EAE4D7] font-medium">
                      {bundle.chara.sequenceDirection}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    2-Cycle Span:{' '}
                    <strong className="text-[#EAE4D7] font-mono tabular-nums font-medium">
                      {bundle.chara.totalCycleYears}y
                    </strong>
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-start lg:items-end gap-1.5">
                <div className="inline-flex items-center gap-2 bg-[#0B0E14] border border-[#222B3A] rounded-md px-3 py-1.5 text-xs font-mono text-[#F2D184]">
                  <span>Locked · modCharaJha</span>
                  <span className="text-[#4F5A6E]" aria-hidden="true">·</span>
                  <span className="text-[#9DA6B5]">Surya Solar (365.2588d)</span>
                </div>
                <div className="text-[11px] text-[#7D889B]">
                  144y 2-cycle (Y &amp; 12−Y) · Narayana 5-step AD · ±1 only on Sco/Aqu
                </div>
              </div>
            </div>

            <div className="overflow-x-auto overscroll-x-contain border border-[#1E2635] rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0E131B] border-b border-[#1E2635] text-[11px] text-[#8E98A8]">
                    <th className="sticky left-0 z-10 bg-[#0E131B] py-2.5 px-3 font-medium whitespace-nowrap">
                      Rashi Period (MD → AD)
                    </th>
                    <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                      Active Lord &amp; Rule
                    </th>
                    <th className="py-2.5 px-3 font-medium whitespace-nowrap">Start Date</th>
                    <th className="py-2.5 px-3 font-medium whitespace-nowrap">End Date</th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Years</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2230]">
                  {bundle.chara.mahadashas.map((md) => {
                    const isExpanded = charaMdIdx === md.index;
                    const isMdActive = snapshot.chara?.mdIndex === md.index;
                    return (
                      <React.Fragment key={`chara-md-${md.index}`}>
                        <tr
                          onClick={() => setCharaMdIdx(isExpanded ? null : md.index)}
                          onMouseEnter={() => onHoverPlanet(md.activeLord)}
                          onMouseLeave={() => onHoverPlanet(null)}
                          className={`cursor-pointer transition-colors ${
                            isMdActive
                              ? 'bg-[#D4A853]/12 hover:bg-[#D4A853]/18'
                              : 'hover:bg-[#151C28]'
                          }`}
                        >
                          <td
                            className={`sticky left-0 z-10 py-2.5 px-3 font-semibold whitespace-nowrap ${
                              isMdActive
                                ? 'bg-[#1F1D1A] text-[#F2D184]'
                                : 'bg-[#11161F] text-[#F5EFE3]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-[#D4A853]" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-[#6B778B]" />
                              )}
                              {md.signName}
                              <span className="text-[10px] font-normal text-[#7D889B]">
                                C{md.cycle}
                              </span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-[#CBD3DF]">
                            <span className="font-medium text-[#EAE4D7]">
                              {md.activeLord}
                            </span>
                            <span className="text-[#7D889B] ml-1.5">
                              in {md.lordSignName} ({md.countDirection})
                            </span>
                            {md.dignityNote && (
                              <span
                                className={`ml-1.5 text-[10.5px] font-medium ${
                                  md.dignityModifier > 0
                                    ? 'text-emerald-300'
                                    : md.dignityModifier < 0
                                    ? 'text-amber-300'
                                    : 'text-[#F2D184]'
                                }`}
                              >
                                · {md.dignityNote}
                              </span>
                            )}
                            {(md.signIndex === 7 || md.signIndex === 10) && (
                              <span className="block text-[10px] text-[#7D889B]">
                                {md.lordNote}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                            {md.startDate}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#CBD3DF] whitespace-nowrap">
                            {md.endDate}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#F2D184] font-semibold whitespace-nowrap">
                            {md.years}y
                          </td>
                        </tr>

                        {isExpanded && md.antardashas.length > 0 && (
                          <>
                            {md.adRuleNote && (
                              <tr className="bg-[#0B1018]">
                                <td
                                  colSpan={5}
                                  className="py-1.5 px-9 text-[11px] text-[#9DA6B5]"
                                >
                                  Narayana AD Start: <span className="text-[#F2D184] font-medium">{md.adStartSignName}</span> — {md.adRuleNote}
                                </td>
                              </tr>
                            )}
                            {md.antardashas.map((ad, adPos) => {
                              const isAdActive =
                                isMdActive && snapshot.chara?.ad.signIndex === ad.signIndex;
                              return (
                                <tr
                                  key={`chara-ad-${md.index}-${adPos}`}
                                  className={
                                    isAdActive
                                      ? 'bg-emerald-500/12'
                                      : 'bg-[#0D1119] hover:bg-[#141B27]'
                                  }
                                >
                                  <td
                                    className={`sticky left-0 z-10 py-1.5 pl-9 pr-3 whitespace-nowrap ${
                                      isAdActive
                                        ? 'bg-[#0F1F1B] text-emerald-300 font-medium'
                                        : 'bg-[#0D1119] text-[#EAE4D7]'
                                    }`}
                                  >
                                    {md.signName} → {ad.signName} AD
                                  </td>
                                  <td className="py-1.5 px-3 text-[#7D889B] whitespace-nowrap">
                                    Sub-period {adPos + 1} / 12
                                  </td>
                                  <td className="py-1.5 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.startDate}
                                  </td>
                                  <td className="py-1.5 px-3 font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                                    {ad.endDate}
                                  </td>
                                  <td className="py-1.5 px-3 font-mono tabular-nums text-right text-[#8E98A8] whitespace-nowrap">
                                    {formatDurationYMD(ad.durationYears)}
                                  </td>
                                </tr>
                              );
                            })}
                          </>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Dashaa Aarambha Chakra (DAC) Modal — casts exact onset chart without mutating natal chart */}
      <DashaAarambhaModal
        selection={dacSelection}
        natalChart={chart}
        onClose={() => setDacSelection(null)}
      />
    </div>
  );
};
