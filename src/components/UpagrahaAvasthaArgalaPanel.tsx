import React, { useMemo, useState } from 'react';
import {
  ArgalaNetStatus,
  ArgalaPairAnalysis,
  ArgalaReferencePoint,
  BaladiAvastha,
  DeeptadiAvastha,
  JagradadiAvastha,
  LajjitadiState,
  ShayanadiSubCode,
  V07bAnalysisBundle,
  computeArgalaAnalysis,
} from '../engine/v07bEngine';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  formatDMS,
} from '../engine/suryaSiddhanta';

interface UpagrahaAvasthaArgalaPanelProps {
  chart: ChartCalculationResult;
  v07b: V07bAnalysisBundle;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (id: PlanetId | null) => void;
}

type SubTabId = 'upagrahas' | 'avasthas' | 'argala' | 'ayu';

const SUB_TABS: ReadonlyArray<{ id: SubTabId; label: string; note: string }> = [
  { id: 'upagrahas', label: 'Upagrahas & Gulika', note: 'A11_Gulik · Mandi · Pranapada' },
  { id: 'avasthas', label: 'Planetary Avasthas', note: 'Baladi · Lajjitadi · Shayanadi' },
  { id: 'argala', label: 'Argala & Virodhargala', note: '12-House Intervention Matrix' },
  { id: 'ayu', label: 'Classical Ayu', note: 'Pindayu · Nisargayu · Amsayu' },
];

function getBaladiBadgeStyle(state: BaladiAvastha): string {
  switch (state) {
    case 'Yuva':
      return 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300';
    case 'Kumara':
      return 'bg-teal-500/12 border-teal-500/30 text-teal-300';
    case 'Bala':
      return 'bg-[#D4A853]/14 border-[#D4A853]/35 text-[#F2D184]';
    case 'Vriddha':
      return 'bg-amber-500/12 border-amber-500/30 text-amber-300';
    case 'Mrita':
      return 'bg-rose-500/14 border-rose-500/35 text-rose-300';
  }
}

function getJagradadiBadgeStyle(state: JagradadiAvastha): string {
  switch (state) {
    case 'Jagrat':
      return 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300';
    case 'Swapna':
      return 'bg-[#D4A853]/12 border-[#D4A853]/30 text-[#F2D184]';
    case 'Sushupta':
      return 'bg-rose-500/14 border-rose-500/35 text-rose-300';
  }
}

function getDeeptadiBadgeStyle(state: DeeptadiAvastha): string {
  switch (state) {
    case 'Deepta':
    case 'Swastha':
      return 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300';
    case 'Pramudita':
    case 'Shaanta':
      return 'bg-teal-500/12 border-teal-500/30 text-teal-300';
    case 'Deena':
      return 'bg-[#1C2434] border-[#2C374D] text-[#C8D0DC]';
    case 'Duhkhita':
    case 'Vikala':
      return 'bg-amber-500/12 border-amber-500/30 text-amber-300';
    case 'Khala':
    case 'Kopee':
      return 'bg-rose-500/14 border-rose-500/35 text-rose-300';
  }
}

function getLajjitadiBadgeStyle(state: LajjitadiState): string {
  switch (state) {
    case 'Garvita':
      return 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300';
    case 'Mudita':
      return 'bg-teal-500/12 border-teal-500/30 text-teal-300';
    case 'Lajjita':
    case 'Trishita':
      return 'bg-amber-500/12 border-amber-500/30 text-amber-300';
    case 'Kshudhita':
    case 'Kshobhita':
      return 'bg-rose-500/14 border-rose-500/35 text-rose-300';
  }
}

function getShayanadiSubStyle(code: ShayanadiSubCode): string {
  switch (code) {
    case 'C':
      return 'bg-emerald-500/14 border-emerald-500/35 text-emerald-300 font-semibold';
    case 'D':
      return 'bg-[#D4A853]/14 border-[#D4A853]/35 text-[#F2D184] font-medium';
    case 'V':
      return 'bg-[#171E2B] border-[#263144] text-[#9DA6B5]';
    case '—':
      return 'bg-transparent border-transparent text-[#556074]';
  }
}

function getArgalaStatusStyle(status: ArgalaNetStatus): string {
  switch (status) {
    case 'Shubha Unobstructed':
      return 'text-emerald-300 bg-emerald-500/12 border-emerald-500/30';
    case 'Papa Unobstructed':
      return 'text-rose-300 bg-rose-500/12 border-rose-500/30';
    case 'Mixed Unobstructed':
      return 'text-[#F2D184] bg-[#D4A853]/12 border-[#D4A853]/30';
    case 'Neutralized':
      return 'text-amber-300 bg-amber-500/10 border-amber-500/25';
    case 'Obstructed':
      return 'text-[#8994A7] bg-[#171E2B] border-[#263144]';
    case 'None':
      return 'text-[#5D697E] border-transparent';
  }
}

function getArgalaShortLabel(status: ArgalaNetStatus): string {
  switch (status) {
    case 'Shubha Unobstructed':
      return 'Shubha Open';
    case 'Papa Unobstructed':
      return 'Papa Open';
    case 'Mixed Unobstructed':
      return 'Mixed Open';
    case 'Neutralized':
      return 'Balanced';
    case 'Obstructed':
      return 'Obstructed';
    case 'None':
      return '—';
  }
}

const ArgalaPairCell: React.FC<{
  pair: ArgalaPairAnalysis;
  onHoverPlanet: (id: PlanetId | null) => void;
}> = ({ pair, onHoverPlanet }) => {
  const hasAny =
    pair.shubhaArgala.length > 0 ||
    pair.papaArgala.length > 0 ||
    pair.virodhaPlanets.length > 0;

  if (!hasAny) {
    return <span className="text-[#4F5A6E] font-mono text-[11px]">—</span>;
  }

  return (
    <div className="space-y-1 min-w-[148px]">
      <div className="flex flex-wrap items-center gap-1 font-mono text-[10.5px]">
        <span className="text-[#6F7C91]">{pair.argalaSignAbbr}:</span>
        {pair.shubhaArgala.map((p) => (
          <span
            key={p}
            onMouseEnter={() => onHoverPlanet(p)}
            onMouseLeave={() => onHoverPlanet(null)}
            className="text-emerald-300 font-semibold cursor-default"
            title={`Shubha Argala by ${p}`}
          >
            {PLANET_META[p].abbr}
          </span>
        ))}
        {pair.papaArgala.map((p) => (
          <span
            key={p}
            onMouseEnter={() => onHoverPlanet(p)}
            onMouseLeave={() => onHoverPlanet(null)}
            className="text-rose-300 font-semibold cursor-default"
            title={`Papa Argala by ${p}`}
          >
            {PLANET_META[p].abbr}
          </span>
        ))}
        {pair.shubhaArgala.length === 0 && pair.papaArgala.length === 0 && (
          <span className="text-[#59657A]">None</span>
        )}
      </div>

      {pair.virodhaPlanets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 font-mono text-[10px] text-[#8E99AC]">
          <span className="text-[#657287]">vs {pair.virodhaSignAbbr}:</span>
          {pair.virodhaPlanets.map((p) => (
            <span
              key={p}
              onMouseEnter={() => onHoverPlanet(p)}
              onMouseLeave={() => onHoverPlanet(null)}
              className="cursor-default text-[#C8D0DC]"
              title={`Virodhargala by ${p}`}
            >
              {PLANET_META[p].abbr}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1">
        {pair.netStatus !== 'None' && (
          <span
            className={`inline-block px-1.5 py-0.5 text-[9.5px] font-medium rounded border ${getArgalaStatusStyle(
              pair.netStatus
            )}`}
          >
            {getArgalaShortLabel(pair.netStatus)}
          </span>
        )}
        {pair.hasVipareetaArgala && (
          <span
            className="inline-block px-1 py-0.5 text-[9px] font-mono rounded border bg-amber-500/12 border-amber-500/35 text-amber-300"
            title="3+ malefics in 3rd house create Vipareeta Argala"
          >
            Vipareeta
          </span>
        )}
        {pair.hasKetuReverseNote && (
          <span
            className="inline-block px-1 py-0.5 text-[9px] font-mono rounded border bg-[#1B2333] border-[#2E3A52] text-[#D4A853]"
            title="Ketu participates — counts in reverse zodiacal order"
          >
            Ke↺
          </span>
        )}
      </div>
    </div>
  );
};

export const UpagrahaAvasthaArgalaPanel: React.FC<UpagrahaAvasthaArgalaPanelProps> = ({
  chart,
  v07b,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTabId>('upagrahas');
  const [argalaRef, setArgalaRef] = useState<ArgalaReferencePoint>('lagna');

  const argala = useMemo(
    () => computeArgalaAnalysis(chart, argalaRef),
    [chart, argalaRef]
  );

  const { upagrahas, avasthas, lajjitadi, shayanadi, ayu } = v07b;

  return (
    <div className="space-y-6">
      {/* 4-Card Sub-Navigation Switcher */}
      <div
        role="tablist"
        aria-label="Upagraha, Avastha, Argala and Ayu sections"
        className="bg-[#11161F] border border-[#222B3A] rounded-lg p-1.5 grid grid-cols-2 lg:grid-cols-4 gap-1.5"
      >
        {SUB_TABS.map((tab) => {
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

      {/* 1. GULIKA, MANDI, PRANAPADA & UPAGRAHAS (A11_Gulik) */}
      {activeSubTab === 'upagrahas' && (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                Gulika, Mandi, Pranapada &amp; Upagrahas (A11_Gulik)
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Exact rising-time Lagna solutions for Saturn&apos;s Yamardha, 1/8th-part Upagrahas &amp; Dhuma-family Aprakash Grahas
              </p>
            </div>
            <div className="font-mono tabular-nums text-[11px] text-[#9DA6B5]">
              {upagrahas.weekdayName} · {upagrahas.isDayBirth ? 'Daytime' : 'Nighttime'} Birth
            </div>
          </div>

          {/* Dinamana / Ratrimana / Gulika Ghatis Strip */}
          <div className="px-5 py-2.5 bg-[#0D1118] border-b border-[#1C2432] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono tabular-nums text-[#9DA6B5]">
            <span>
              Dinamana:{' '}
              <strong className="text-[#EAE4D7]">
                {upagrahas.dinamanaGhatis.toFixed(2)} Gh
              </strong>
            </span>
            <span>
              Ratrimana:{' '}
              <strong className="text-[#EAE4D7]">
                {upagrahas.ratrimanaGhatis.toFixed(2)} Gh
              </strong>
            </span>
            <span>
              1/8th Span:{' '}
              <strong className="text-[#EAE4D7]">
                {upagrahas.portionGhatis.toFixed(2)} Gh
              </strong>
            </span>
            <span>
              Gulika:{' '}
              <strong className="text-[#F2D184]">
                {upagrahas.gulikaGhatis.toFixed(2)} Gh
              </strong>
            </span>
            <span>
              Mandi:{' '}
              <strong className="text-[#F2D184]">
                {upagrahas.mandiGhatis.toFixed(2)} Gh
              </strong>
            </span>
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                  <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[145px]">
                    Upagraha / Lagna
                  </th>
                  <th className="py-2.5 px-3 font-medium">Class</th>
                  <th className="py-2.5 px-3 font-medium">Longitude</th>
                  <th className="py-2.5 px-3 font-medium">Sign &amp; Degree</th>
                  <th className="py-2.5 px-3 font-medium">Nakshatra (Pada)</th>
                  <th className="py-2.5 px-2.5 text-center font-medium">Rashi H</th>
                  <th className="py-2.5 px-2.5 text-center font-medium">Bhava H</th>
                  <th className="py-2.5 pl-3 pr-4 font-medium">Derivation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171E2B]">
                {upagrahas.points.map((pt) => {
                  const groupLabel =
                    pt.group === 'special'
                      ? 'Special'
                      : pt.group === 'time'
                        ? '1/8th Time'
                        : 'Dhuma Family';
                  const groupColor =
                    pt.group === 'special'
                      ? 'text-[#F2D184]'
                      : pt.group === 'time'
                        ? 'text-teal-300'
                        : 'text-amber-300';

                  return (
                    <tr key={pt.id} className="hover:bg-[#151C28] transition-colors">
                      <td className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#11161F] border-r border-[#1A2230]">
                        <div className="font-medium text-[#F5EFE3]">{pt.name}</div>
                        <div className="text-[10px] text-[#7D889B]">
                          {pt.rulingPlanet}
                        </div>
                      </td>
                      <td className={`py-2.5 px-3 text-[11px] font-medium whitespace-nowrap ${groupColor}`}>
                        {groupLabel}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[#D8D2C5] whitespace-nowrap">
                        {formatDMS(pt.longitude)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="text-[#F2ECE0] font-medium">
                          {pt.signName}
                        </span>{' '}
                        <span className="font-mono tabular-nums text-[#9DA6B5]">
                          {formatDMS(pt.degreeInSign)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="text-[#EAE4D7]">{pt.nakshatraName}</span>{' '}
                        <span className="font-mono text-[11px] text-[#D4A853]">
                          P{pt.pada}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono tabular-nums text-[#C8D0DC]">
                        H{pt.rashiHouse}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono tabular-nums text-[#F2D184]">
                        H{pt.bhavaHouse}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-[11px] text-[#8994A7] whitespace-nowrap">
                        {pt.formulaNote}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 2. PLANETARY AVASTHAS (A31_Avasthaadi, modAvasthaLajjitadi & modAvasthaShayana) */}
      {activeSubTab === 'avasthas' && (
        <div className="space-y-6">
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1E2634]">
              <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                Planetary Avasthas (A31_Avasthaadi)
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Baladi (6° age bands, reversed in even signs), Jagradadi (alertness by dignity), and Deeptadi (9 mood states)
              </p>
            </div>

            <div className="overflow-x-auto overscroll-x-contain">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                    <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[130px]">
                      Graha
                    </th>
                    <th className="py-2.5 px-3 font-medium">Sign &amp; Degree</th>
                    <th className="py-2.5 px-3 font-medium">Dignity</th>
                    <th className="py-2.5 px-3 font-medium">Baladi (Age)</th>
                    <th className="py-2.5 px-3 font-medium">Jagradadi (State)</th>
                    <th className="py-2.5 pl-3 pr-4 font-medium">Deeptadi (Mood)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171E2B]">
                  {avasthas.map((row) => {
                    const isHovered = hoveredPlanet === row.planetId;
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
                          <span className="font-mono font-semibold text-[#D4A853] mr-2">
                            {row.abbr}
                          </span>
                          <span className="font-medium text-[#F5EFE3]">
                            {row.planetId}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="text-[#EAE4D7]">{row.signName}</span>{' '}
                          <span className="font-mono tabular-nums text-[#9DA6B5]">
                            {formatDMS(row.degreeInSign)}
                          </span>
                          <span className="ml-1.5 text-[10px] text-[#6F7C91]">
                            ({row.isOddSign ? 'Odd' : 'Even'})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#C8D0DC]">
                          {row.dignityLabel}
                          {row.isCombust && (
                            <span className="ml-1.5 font-mono text-[10px] text-rose-300">
                              [Asta]
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border ${getBaladiBadgeStyle(
                              row.baladi
                            )}`}
                          >
                            {row.baladi}
                          </span>
                          <div className="text-[10px] text-[#7D889B] mt-0.5">
                            {row.baladiStrengthNote}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border ${getJagradadiBadgeStyle(
                              row.jagradadi
                            )}`}
                          >
                            {row.jagradadi}
                          </span>
                          <div className="text-[10px] text-[#7D889B] mt-0.5">
                            {row.jagradadiNote}
                          </div>
                        </td>
                        <td className="py-2.5 pl-3 pr-4">
                          <div className="flex flex-wrap gap-1">
                            {row.deeptadiStates.map((state) => (
                              <span
                                key={state}
                                className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border ${getDeeptadiBadgeStyle(
                                  state
                                )}`}
                              >
                                {state}
                              </span>
                            ))}
                          </div>
                          <div className="text-[10px] text-[#7D889B] mt-1">
                            {row.deeptadiNote}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Lajjitadi Avasthas (modAvasthaLajjitadi) */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1E2634]">
              <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                Lajjitadi Avasthas (modAvasthaLajjitadi)
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Six D1 emotional &amp; situational states (Lajjita, Garvita, Kshudhita, Trishita, Mudita, Kshobhita) via exact 60-Virupa Sphuta Drishti, Panchadha Maitri &amp; Sripati Bhava co-occupancy
              </p>
            </div>

            <div className="overflow-x-auto overscroll-x-contain">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                    <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[130px]">
                      Graha
                    </th>
                    <th className="py-2.5 px-3 font-medium">D1 Sign · Bhava</th>
                    <th className="py-2.5 pl-3 pr-4 font-medium">Active Lajjitadi States</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171E2B]">
                  {lajjitadi.map((row) => {
                    const isHovered = hoveredPlanet === row.planetId;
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
                          <span className="font-mono font-semibold text-[#D4A853] mr-2">
                            {row.abbr}
                          </span>
                          <span className="font-medium text-[#F5EFE3]">
                            {row.planetId}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#C8D0DC]">
                          {row.signName}{' '}
                          <span className="font-mono text-[#D4A853] ml-1">
                            H{row.bhavaHouse}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 pr-4">
                          {row.entries.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {row.entries.map((entry, idx) => (
                                <span
                                  key={`${entry.state}-${idx}`}
                                  className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border ${getLajjitadiBadgeStyle(
                                    entry.state
                                  )}`}
                                >
                                  {entry.label}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="font-mono text-[#556074]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Shayanadi Avasthas (modAvasthaShayana — 12 States & 5 Svaranka V/D/C Columns) */}
          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                  Shayanadi Avasthas &amp; Cheshta Substates (modAvasthaShayana)
                </h2>
                <p className="text-xs text-[#8994A7] mt-0.5">
                  12 classical BPHS states from Nakshatra × Planet × D9 + Moon Nakshatra + Ishtakala Ghatis + Lagna, plus 5-column Svaranka (S = 1..5) V/D/C matrix
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#9DA6B5]">
                <span>
                  <strong className="text-emerald-300">C</strong> = Cheshta (Full)
                </span>
                <span>
                  <strong className="text-[#F2D184]">D</strong> = Drishti (Moderate)
                </span>
                <span>
                  <strong className="text-[#C8D0DC]">V</strong> = Viceshta (Minimal)
                </span>
              </div>
            </div>

            <div className="overflow-x-auto overscroll-x-contain">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                    <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[130px]">
                      Graha
                    </th>
                    <th className="py-2.5 px-3 font-medium">Shayanadi State (A)</th>
                    <th className="py-2.5 px-2.5 text-center font-mono">Nak · D9</th>
                    <th className="py-2.5 px-2.5 text-center font-mono">S1</th>
                    <th className="py-2.5 px-2.5 text-center font-mono">S2</th>
                    <th className="py-2.5 px-2.5 text-center font-mono">S3</th>
                    <th className="py-2.5 px-2.5 text-center font-mono">S4</th>
                    <th className="py-2.5 pl-2.5 pr-4 text-center font-mono">S5</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171E2B]">
                  {shayanadi.map((row) => {
                    const isHovered = hoveredPlanet === row.planetId;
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
                          <span className="font-mono font-semibold text-[#D4A853] mr-2">
                            {row.abbr}
                          </span>
                          <span className="font-medium text-[#F5EFE3]">
                            {row.planetId}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-semibold text-[#F2D184]">
                            {row.stateName}
                          </span>
                          <span className="font-mono text-[10.5px] text-[#7D889B] ml-1.5">
                            (#{row.stateIndex})
                          </span>
                          <div className="text-[10px] text-[#8994A7] mt-0.5">
                            {row.stateMeaning}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-mono tabular-nums text-[#9DA6B5] whitespace-nowrap">
                          N{row.nakshatraNumber} · D9:{row.d9SignNumber}
                        </td>
                        {row.cheshtaSubstates.map((code, idx) => (
                          <td
                            key={idx}
                            className={`py-2.5 text-center font-mono ${
                              idx === 4 ? 'pl-2.5 pr-4' : 'px-2.5'
                            }`}
                          >
                            <span
                              className={`inline-block w-7 py-0.5 text-[11px] rounded border ${getShayanadiSubStyle(
                                code
                              )}`}
                            >
                              {code}
                            </span>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* 3. 12-HOUSE ARGALA & VIRODHARGALA (frmArgala) */}
      {activeSubTab === 'argala' && (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                12-House Argala &amp; Virodhargala Matrix (frmArgala)
              </h2>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Primary Argala (2nd/12th, 4th/10th, 11th/3rd) &amp; Secondary Argala (5th/9th) counted from{' '}
                <span className="text-[#F2D184]">{argala.referenceLabel}</span>
              </p>
            </div>

            <div
              className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
              role="group"
              aria-label="Argala reference point"
            >
              {(
                [
                  { id: 'lagna', label: 'Lagna' },
                  { id: 'moon', label: 'Moon' },
                  { id: 'arudha', label: 'Arudha Lagna' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setArgalaRef(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                    argalaRef === opt.id
                      ? 'bg-[#D4A853] text-[#0B0E14]'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                  <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[135px]">
                    House · Sign
                  </th>
                  <th className="py-2.5 px-3 font-medium">2nd vs 12th (Dhana)</th>
                  <th className="py-2.5 px-3 font-medium">4th vs 10th (Sukha)</th>
                  <th className="py-2.5 px-3 font-medium">11th vs 3rd (Labha)</th>
                  <th className="py-2.5 px-3 font-medium">5th vs 9th (Secondary)</th>
                  <th className="py-2.5 pl-3 pr-4 text-right font-medium">Net Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171E2B]">
                {argala.rows.map((row) => (
                  <tr key={row.house} className="hover:bg-[#151C28] transition-colors">
                    <td className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#11161F] border-r border-[#1A2230]">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono font-semibold text-[#D4A853]">
                          H{row.house}
                        </span>
                        <span className="font-medium text-[#F5EFE3]">
                          {row.signName}
                        </span>
                      </div>
                      {row.occupants.length > 0 && (
                        <div className="text-[10px] font-mono text-[#8994A7] mt-0.5">
                          {row.occupants
                            .map((p) => PLANET_META[p].abbr)
                            .join(' ')}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <ArgalaPairCell
                        pair={row.dhana2_12}
                        onHoverPlanet={onHoverPlanet}
                      />
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <ArgalaPairCell
                        pair={row.sukha4_10}
                        onHoverPlanet={onHoverPlanet}
                      />
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <ArgalaPairCell
                        pair={row.labha11_3}
                        onHoverPlanet={onHoverPlanet}
                      />
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <ArgalaPairCell
                        pair={row.putra5_9}
                        onHoverPlanet={onHoverPlanet}
                      />
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums whitespace-nowrap align-top">
                      <span className="text-emerald-300">
                        +{row.unobstructedShubhaCount}S
                      </span>
                      <span className="text-[#59657A] mx-1">/</span>
                      <span className="text-rose-300">
                        {row.unobstructedPapaCount}P
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 bg-[#0D1118] border-t border-[#1C2432] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8994A7]">
            <span>{argala.ketuReverseNote}</span>
            <span className="font-mono text-[10.5px]">
              <span className="text-emerald-300">Emerald</span> = Shubha ·{' '}
              <span className="text-rose-300">Rose</span> = Papa
            </span>
          </div>
        </section>
      )}

      {/* 4. CLASSICAL AYU MODULE (A10_Aayu) */}
      {activeSubTab === 'ayu' && (
        <div className="space-y-4">
          {/* 3 Summary Totals */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Pindayu (Sun-Dominant)
              </div>
              <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#F2D184]">
                {ayu.pindayuTotal.toFixed(2)}{' '}
                <span className="text-xs font-sans font-normal text-[#8994A7]">
                  years
                </span>
              </div>
              <div className="text-[10.5px] text-[#7D889B] mt-0.5 font-mono">
                Pre-Krurodaya: {ayu.pindayuBeforeKrurodaya.toFixed(2)} yrs
              </div>
            </div>

            <div className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Nisargayu (Moon-Dominant)
              </div>
              <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#F2ECE0]">
                {ayu.nisargayuTotal.toFixed(2)}{' '}
                <span className="text-xs font-sans font-normal text-[#8994A7]">
                  years
                </span>
              </div>
              <div className="text-[10.5px] text-[#7D889B] mt-0.5">
                Natural fixed spans (120-yr baseline)
              </div>
            </div>

            <div className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-[#7D889B]">
                Amsayu (Lagna-Dominant)
              </div>
              <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-teal-300">
                {ayu.amsayuTotal.toFixed(2)}{' '}
                <span className="text-xs font-sans font-normal text-[#8994A7]">
                  years
                </span>
              </div>
              <div className="text-[10.5px] text-[#7D889B] mt-0.5 font-mono">
                Pre-Krurodaya: {ayu.amsayuBeforeKrurodaya.toFixed(2)} yrs
              </div>
            </div>
          </div>

          <section className="bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#F2ECE0] tracking-wide">
                  Classical Ayurdaya Breakdown (A10_Aayu)
                </h2>
                <p className="text-xs text-[#8994A7] mt-0.5">
                  {ayu.dominantMethodHint} · {ayu.krurodayaNote}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto overscroll-x-contain">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                    <th className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] min-w-[125px]">
                      Body
                    </th>
                    <th className="py-2.5 px-3 text-right">Pinda Raw</th>
                    <th className="py-2.5 px-3 text-right text-[#F2D184]">
                      Pinda Final
                    </th>
                    <th className="py-2.5 px-3 text-right">Nisarga Raw</th>
                    <th className="py-2.5 px-3 text-right text-[#EAE4D7]">
                      Nisarga Final
                    </th>
                    <th className="py-2.5 px-3 text-right">Amsa Raw</th>
                    <th className="py-2.5 px-2 text-center">Bharana</th>
                    <th className="py-2.5 px-3 text-right text-teal-300">
                      Amsa Final
                    </th>
                    <th className="py-2.5 pl-3 pr-4">Haranas Applied</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171E2B] font-mono tabular-nums">
                  {ayu.rows.map((r) => {
                    const isPlanet = r.bodyId !== 'Lagna';
                    return (
                      <tr
                        key={r.bodyId}
                        onMouseEnter={() =>
                          isPlanet && onHoverPlanet(r.bodyId as PlanetId)
                        }
                        onMouseLeave={() => onHoverPlanet(null)}
                        className="hover:bg-[#151C28]"
                      >
                        <td className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#11161F] border-r border-[#1A2230] font-sans font-medium text-[#F5EFE3]">
                          <span className="font-mono text-[#D4A853] mr-1.5">
                            {r.abbr}
                          </span>
                          {r.bodyId}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#9DA6B5]">
                          {r.pindayuRaw.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-[#F2D184]">
                          {r.pindayuFinal.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#9DA6B5]">
                          {r.nisargayuRaw.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-[#EAE4D7]">
                          {r.nisargayuFinal.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#9DA6B5]">
                          {r.amsayuRaw.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 text-center text-[#C8D0DC]">
                          {r.amsayuMultiplier > 1 ? `×${r.amsayuMultiplier}` : '×1'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-teal-300">
                          {r.amsayuFinal.toFixed(2)}
                        </td>
                        <td className="py-2.5 pl-3 pr-4 font-sans text-[11px] text-[#9DA6B5] whitespace-nowrap">
                          {r.haranasApplied.length > 0
                            ? r.haranasApplied.join(' · ')
                            : 'None'}
                        </td>
                      </tr>
                    );
                  })}

                  <tr className="bg-[#0D1118] border-t-2 border-[#2A3548] font-semibold">
                    <td className="py-2.5 pl-4 pr-3 sticky left-0 z-10 bg-[#0D1118] border-r border-[#1A2230] font-sans text-[#F5EFE3]">
                      Total (Net)
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#7D889B]">—</td>
                    <td className="py-2.5 px-3 text-right text-[#F2D184]">
                      {ayu.pindayuTotal.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#7D889B]">—</td>
                    <td className="py-2.5 px-3 text-right text-[#EAE4D7]">
                      {ayu.nisargayuTotal.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#7D889B]">—</td>
                    <td className="py-2.5 px-2 text-center text-[#7D889B]">—</td>
                    <td className="py-2.5 px-3 text-right text-teal-300">
                      {ayu.amsayuTotal.toFixed(2)}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 font-sans text-[11px] text-[#8994A7]">
                      {ayu.krurodayaApplied
                        ? `Krurodaya −${ayu.krurodayaReductionYears.toFixed(2)} yrs`
                        : 'No Krurodaya reduction'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 bg-[#0D1118] border-t border-[#1C2432] text-[11px] text-[#7D889B]">
              {ayu.referenceNote}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
