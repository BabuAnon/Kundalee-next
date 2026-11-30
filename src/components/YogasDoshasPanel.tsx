import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ShieldAlert, Sparkles, XCircle } from 'lucide-react';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
} from '../engine/suryaSiddhanta';
import {
  YogaCategory,
  YogaDetectionResult,
  YogaStatus,
} from '../engine/yogaEngine';

interface YogasDoshasPanelProps {
  chart: ChartCalculationResult;
  yogaResult: YogaDetectionResult;
  hoveredPlanet: PlanetId | null;
  onHoverPlanet: (planet: PlanetId | null) => void;
}

const CATEGORIES: ReadonlyArray<'All' | YogaCategory> = [
  'All',
  'Mahapurusha',
  'Raja & Dhana',
  'Lunar & Solar',
  'Neechabhanga',
  'Doshas',
];

const PLANET_DOT_COLOR: Record<PlanetId, string> = {
  Sun: '#F59E0B',
  Moon: '#E2E8F0',
  Mars: '#EF4444',
  Mercury: '#10B981',
  Jupiter: '#FBBF24',
  Venus: '#F472B6',
  Saturn: '#60A5FA',
  Rahu: '#A78BFA',
  Ketu: '#FB923C',
};

function getStatusBadge(status: YogaStatus): {
  classes: string;
  label: string;
} {
  switch (status) {
    case 'Strong':
      return {
        classes: 'text-[#F2D184] bg-[#D4A853]/16 border-[#D4A853]/45',
        label: 'Strong',
      };
    case 'Active':
      return {
        classes: 'text-[#93C5FD] bg-[#3B82F6]/12 border-[#3B82F6]/35',
        label: 'Active',
      };
    case 'Cancelled':
      return {
        classes: 'text-[#A7F3D0] bg-[#10B981]/12 border-[#10B981]/35',
        label: 'Cancelled',
      };
  }
}

function getCategoryAccent(category: YogaCategory): string {
  switch (category) {
    case 'Mahapurusha':
      return 'text-[#F2D184]';
    case 'Raja & Dhana':
      return 'text-[#93C5FD]';
    case 'Lunar & Solar':
      return 'text-[#C4B5FD]';
    case 'Neechabhanga':
      return 'text-[#6EE7B7]';
    case 'Doshas':
      return 'text-[#FCA5A5]';
  }
}

export const YogasDoshasPanel: React.FC<YogasDoshasPanelProps> = ({
  chart,
  yogaResult,
  hoveredPlanet,
  onHoverPlanet,
}) => {
  const [activeCategory, setActiveCategory] = useState<'All' | YogaCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | YogaStatus>('All');

  const filteredYogas = useMemo(() => {
    return yogaResult.yogas.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      return true;
    });
  }, [yogaResult.yogas, activeCategory, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Header & Summary Strip */}
      <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4A853]" aria-hidden="true" />
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#F5EFE3]">
                Parashari Yogas &amp; Doshas (A62)
              </h2>
            </div>
            <p className="text-xs text-[#9DA6B5] mt-0.5">
              Deterministic classical detection on D1 {chart.ascendant.signName} Lagna with D9 Navamsha cross-checks (Vargottama &amp; Neechabhanga).
            </p>
          </div>

          {/* Status Summary Counters */}
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
            <span className="px-2.5 py-1 rounded-md bg-[#0D1119] border border-[#242E3F] text-[#EAE4D7]">
              Total: <strong>{yogaResult.totalDetected}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#D4A853]/12 border border-[#D4A853]/35 text-[#F2D184]">
              Strong: <strong>{yogaResult.countsByStatus.Strong}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#3B82F6]/10 border border-[#3B82F6]/30 text-[#93C5FD]">
              Active: <strong>{yogaResult.countsByStatus.Active}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#10B981]/10 border border-[#10B981]/30 text-[#A7F3D0]">
              Cancelled: <strong>{yogaResult.countsByStatus.Cancelled}</strong>
            </span>
          </div>
        </div>

        {/* Category Filter Buttons & Status Toggle */}
        <div className="pt-3 border-t border-[#1D2533] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Yoga categories">
            {CATEGORIES.map((cat) => {
              const count =
                cat === 'All'
                  ? yogaResult.totalDetected
                  : yogaResult.countsByCategory[cat];
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#D4A853] text-[#0B0E14] border-[#D4A853]'
                      : 'bg-[#0D1119] text-[#C8CFD9] border-[#242E3F] hover:border-[#D4A853]/50 hover:text-[#F5EFE3]'
                  }`}
                >
                  {cat}{' '}
                  <span
                    className={`ml-1 font-mono tabular-nums text-[11px] ${
                      active ? 'text-[#0B0E14]/80' : 'text-[#7D889B]'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex rounded-md border border-[#283244] bg-[#0D1119] p-0.5 text-xs">
            {(['All', 'Strong', 'Active', 'Cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  statusFilter === st
                    ? 'bg-[#1D2533] text-[#F5EFE3] font-medium'
                    : 'text-[#8D97A7] hover:text-[#EAE4D7]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Yoga & Dosha Cards */}
      {filteredYogas.length === 0 ? (
        <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-8 text-center">
          <p className="text-sm text-[#9DA6B5]">
            No classical yogas or doshas match{' '}
            <strong className="text-[#EAE4D7]">{activeCategory}</strong>
            {statusFilter !== 'All' ? ` (${statusFilter})` : ''} in this natal chart.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredYogas.map((yoga) => {
            const badge = getStatusBadge(yoga.status);
            const isHighlighted =
              hoveredPlanet !== null && yoga.planets.includes(hoveredPlanet);
            const uniqueHouses = Array.from(new Set(yoga.houses)).sort((a, b) => a - b);

            return (
              <article
                key={yoga.id}
                onMouseEnter={() => {
                  if (yoga.planets.length === 1) onHoverPlanet(yoga.planets[0]);
                }}
                onMouseLeave={() => {
                  if (yoga.planets.length === 1) onHoverPlanet(null);
                }}
                className={`bg-[#11161F] border rounded-lg p-4 space-y-2.5 transition-colors ${
                  isHighlighted
                    ? 'border-[#D4A853]/70 bg-[#151C28]'
                    : 'border-[#222B3A] hover:border-[#2E3A4E]'
                }`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] uppercase tracking-wider font-mono font-semibold ${getCategoryAccent(
                          yoga.category
                        )}`}
                      >
                        {yoga.category}
                      </span>
                      {yoga.sanskrit && (
                        <span className="text-[11px] text-[#6E7A8E]">· {yoga.sanskrit}</span>
                      )}
                    </div>
                    <h3 className="font-serif text-base font-semibold text-[#F5EFE3] mt-0.5 leading-snug">
                      {yoga.name}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-mono uppercase tracking-wide shrink-0 ${badge.classes}`}
                  >
                    {yoga.status === 'Strong' && <Award className="w-3 h-3" aria-hidden="true" />}
                    {yoga.status === 'Active' &&
                      (yoga.category === 'Doshas' ? (
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      ))}
                    {yoga.status === 'Cancelled' && (
                      <XCircle className="w-3 h-3" aria-hidden="true" />
                    )}
                    {badge.label}
                  </span>
                </div>

                {/* 1-Line Classical Trigger Explanation */}
                <p className="text-xs text-[#C8CFD9] leading-relaxed">{yoga.trigger}</p>

                {/* Involved Planets & Houses Footer */}
                <div className="pt-2 border-t border-[#1B2331] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {yoga.planets.map((pId) => (
                      <button
                        key={pId}
                        type="button"
                        onMouseEnter={() => onHoverPlanet(pId)}
                        onMouseLeave={() => onHoverPlanet(null)}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono transition-colors ${
                          hoveredPlanet === pId
                            ? 'bg-[#D4A853]/20 border-[#D4A853]/60 text-[#F5EFE3]'
                            : 'bg-[#0D1119] border-[#222B3A] text-[#C8CFD9] hover:border-[#3A465C]'
                        }`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: PLANET_DOT_COLOR[pId] }}
                        />
                        {PLANET_META[pId].abbr}
                      </button>
                    ))}
                  </div>
                  <div className="font-mono tabular-nums text-[#8D97A7]">
                    Houses: <span className="text-[#EAE4D7]">{uniqueHouses.map((h) => `H${h}`).join(', ')}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
