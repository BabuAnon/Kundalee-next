import React, { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  BhaganaBijaConfig,
  CLASSICAL_BHAGANAS,
  CalculationPreset,
  ChartCalculationResult,
  MAHAYUGA_CIVIL_DAYS,
  SuryaSiddhantaConfig,
  createPresetConfig,
  estimateBijaArcminShift,
  formatDMS,
} from '../engine/suryaSiddhanta';

interface BijaInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SuryaSiddhantaConfig;
  onChangeConfig: (next: SuryaSiddhantaConfig) => void;
  chart: ChartCalculationResult;
}

const BHAGANA_ROWS: ReadonlyArray<{
  key: keyof BhaganaBijaConfig;
  label: string;
  note: string;
}> = [
  { key: 'sun', label: 'Sun (Surya)', note: 'Mean solar revolutions' },
  { key: 'moon', label: 'Moon (Chandra)', note: 'Mean lunar revolutions' },
  { key: 'mars', label: 'Mars (Mangala)', note: 'Mean heliocentric rev.' },
  { key: 'mercury', label: 'Mercury (Shighrochcha)', note: 'Conjunction revolutions' },
  { key: 'jupiter', label: 'Jupiter (Guru)', note: 'Mean heliocentric rev.' },
  { key: 'venus', label: 'Venus (Shighrochcha)', note: 'Conjunction revolutions' },
  { key: 'saturn', label: 'Saturn (Shani)', note: 'Mean heliocentric rev.' },
  { key: 'moonApogee', label: "Moon's Apogee (Chandrochcha)", note: 'Starts at 90° at Kali epoch' },
  { key: 'rahu', label: 'Rahu (Ascending Node)', note: 'Retrograde; starts at 180°' },
];

export const BijaInspectorModal: React.FC<BijaInspectorModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  chart,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const applyPreset = (preset: CalculationPreset) => {
    onChangeConfig(createPresetConfig(preset));
  };

  const updateBija = (key: keyof BhaganaBijaConfig, rawVal: string) => {
    const val = parseFloat(rawVal);
    onChangeConfig({
      ...config,
      bhaganaBija: {
        ...config.bhaganaBija,
        [key]: Number.isFinite(val) ? val : 0,
      },
    });
  };

  const updateArcminOffset = (key: keyof BhaganaBijaConfig, rawVal: string) => {
    const val = parseFloat(rawVal);
    onChangeConfig({
      ...config,
      arcminOffsets: {
        ...config.arcminOffsets,
        [key]: Number.isFinite(val) ? val : 0,
      },
    });
  };

  const updateAyanamsha = (
    key: keyof SuryaSiddhantaConfig['ayanamsha'],
    rawVal: string
  ) => {
    const val = parseFloat(rawVal);
    onChangeConfig({
      ...config,
      ayanamsha: {
        ...config.ayanamsha,
        [key]: Number.isFinite(val) ? val : 0,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bija-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#11161F] border border-[#2A3548] rounded-lg shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1F2735] flex items-center justify-between gap-4 bg-[#0D1118]">
          <div>
            <h2
              id="bija-modal-title"
              className="font-serif text-2xl font-semibold text-[#F2ECE0]"
            >
              Advanced Constants &amp; Bija Inspector
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Live Surya Siddhanta Bhagana Bija offsets, Bhujantara equation of time, and Ayanamsha libration parameters
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-2 text-[#8E99AC] hover:text-[#F2ECE0] hover:bg-[#1B2230] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Preset Controls & Live Astronomical Summary */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#1E2634]">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex flex-wrap items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
                role="group"
                aria-label="Calculation preset"
              >
                <button
                  type="button"
                  onClick={() => applyPreset('classical')}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    config.preset === 'classical'
                      ? 'bg-[#D4A853] text-[#0B0E14]'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                  }`}
                >
                  Classical SSS
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('makaranda')}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    config.preset === 'makaranda'
                      ? 'bg-[#D4A853] text-[#0B0E14]'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                  }`}
                >
                  Makaranda Bija
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('vinayjha')}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    config.preset === 'vinayjha'
                      ? 'bg-[#D4A853] text-[#0B0E14]'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7]'
                  }`}
                >
                  Vinay Jha (Kundalee)
                </button>
              </div>

              <button
                type="button"
                onClick={() => applyPreset(config.preset)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#C5CCD8] bg-[#161D29] border border-[#283346] rounded-md hover:border-[#D4A853]/60 hover:text-[#F2ECE0] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Preset
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9DA6B5] font-mono tabular-nums">
              <span>
                Ahargana: <strong className="text-[#EAE4D7]">{chart.ahargana.toFixed(4)}</strong>
              </span>
              <span className="text-[#4B5669]">·</span>
              <span>
                Live Ayanamsha: <strong className="text-[#D4A853]">{formatDMS(chart.ayanamsha)}</strong> ({chart.ayanamsha.toFixed(4)}°)
              </span>
            </div>
          </div>

          {/* Ch. 2 v. 46 Bhujantara Correction Control */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-md bg-[#0D1118] border border-[#1F2735]">
            <div>
              <div className="text-sm font-semibold text-[#EAE4D7]">
                Bhujantara Correction (Surya Siddhanta Ch. 2 v. 46)
              </div>
              <p className="text-xs text-[#8994A7] mt-0.5">
                Applies the Sun&apos;s Manda equation of time (Manda Phala / 360°) to planetary mean motions. Enabled by default in Makaranda Bija mode.
              </p>
            </div>
            <label className="inline-flex items-center gap-3 cursor-pointer shrink-0">
              <span className="font-mono tabular-nums text-xs text-[#D4A853]">
                {config.applyBhujantara
                  ? `${chart.bhujantaraMinutes >= 0 ? '+' : ''}${chart.bhujantaraMinutes.toFixed(2)} min`
                  : 'Off'}
              </span>
              <input
                type="checkbox"
                checked={config.applyBhujantara}
                onChange={(e) =>
                  onChangeConfig({ ...config, applyBhujantara: e.target.checked })
                }
                className="h-4 w-4 accent-[#D4A853] rounded cursor-pointer"
              />
            </label>
          </div>

          {/* Section 1: Ayanamsha & Ecliptic Parameters */}
          <div>
            <h3 className="text-sm font-semibold text-[#EAE4D7] mb-3">
              Ayanamsha Libration &amp; Ecliptic Parameters (Chapter 3 vv. 9–10)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] text-[#8994A7] mb-1">
                  Zero-Ayanamsha Kali Yr
                </label>
                <input
                  type="number"
                  step="1"
                  value={config.ayanamsha.zeroKaliYear}
                  onChange={(e) => updateAyanamsha('zeroKaliYear', e.target.value)}
                  className="w-full bg-[#0B0E14] border border-[#252F40] rounded px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                />
                <span className="text-[10px] text-[#687488] mt-0.5 block">
                  Default 3600 (499 CE)
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-[#8994A7] mb-1">
                  Max Libration (°)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={config.ayanamsha.maxAmplitudeDeg}
                  onChange={(e) => updateAyanamsha('maxAmplitudeDeg', e.target.value)}
                  className="w-full bg-[#0B0E14] border border-[#252F40] rounded px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                />
                <span className="text-[10px] text-[#687488] mt-0.5 block">
                  Default ±27.0°
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-[#8994A7] mb-1">
                  Cycles / Mahayuga
                </label>
                <input
                  type="number"
                  step="1"
                  value={config.ayanamsha.cyclesPerMahayuga}
                  onChange={(e) => updateAyanamsha('cyclesPerMahayuga', e.target.value)}
                  className="w-full bg-[#0B0E14] border border-[#252F40] rounded px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                />
                <span className="text-[10px] text-[#687488] mt-0.5 block">
                  600 = 54&quot;/year
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-[#8994A7] mb-1">
                  Ayanamsha Fine Offset (&apos;)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={config.ayanamsha.manualOffsetArcmin}
                  onChange={(e) => updateAyanamsha('manualOffsetArcmin', e.target.value)}
                  className="w-full bg-[#0B0E14] border border-[#252F40] rounded px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                />
                <span className="text-[10px] text-[#687488] mt-0.5 block">
                  Arcminutes (+ / -)
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-[#8994A7] mb-1">
                  Obliquity of Ecliptic (°)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={config.ayanamsha.obliquityDeg}
                  onChange={(e) => updateAyanamsha('obliquityDeg', e.target.value)}
                  className="w-full bg-[#0B0E14] border border-[#252F40] rounded px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                />
                <span className="text-[10px] text-[#687488] mt-0.5 block">
                  SSS standard 24.00°
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Bhagana & Bija Corrections Table */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-[#EAE4D7]">
                Bhagana &amp; Bija Corrections (Mahayuga = {MAHAYUGA_CIVIL_DAYS.toLocaleString()} Civil Days)
              </h3>
              <span className="text-xs text-[#7E899B]">
                All edits recalculate charts, Shodashvarga, and Dashas live
              </span>
            </div>

            <div className="overflow-x-auto border border-[#1E2634] rounded-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] font-medium text-[#7F8B9E]">
                    <th className="py-2.5 pl-4 pr-3">Astronomical Element</th>
                    <th className="py-2.5 px-3 text-right">Classical Bhagana</th>
                    <th className="py-2.5 px-3 text-right">Bija (Rev/MY)</th>
                    <th className="py-2.5 px-3 text-right">Fine Offset (&apos;)</th>
                    <th className="py-2.5 px-3 text-right">Effective Bhagana</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Live Shift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A212E] text-xs">
                  {BHAGANA_ROWS.map((row) => {
                    const base = CLASSICAL_BHAGANAS[row.key];
                    const bija = config.bhaganaBija[row.key];
                    const arcmin = config.arcminOffsets[row.key];
                    const effective = base + bija;
                    const shiftArcmin =
                      estimateBijaArcminShift(chart.ahargana, bija) + arcmin;

                    return (
                      <tr key={row.key} className="hover:bg-[#161D29]/70">
                        <td className="py-2 pl-4 pr-3">
                          <div className="font-medium text-[#EAE4D7]">{row.label}</div>
                          <div className="text-[11px] text-[#6E7A8D]">{row.note}</div>
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#9DA6B5]">
                          {base.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            step="0.01"
                            value={bija}
                            onChange={(e) => updateBija(row.key, e.target.value)}
                            aria-label={`${row.label} Bija revolutions per Mahayuga`}
                            className="w-20 text-right bg-[#0B0E14] border border-[#252F40] rounded px-2 py-1 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            step="0.5"
                            value={arcmin}
                            onChange={(e) => updateArcminOffset(row.key, e.target.value)}
                            aria-label={`${row.label} fine arcminute offset`}
                            className="w-20 text-right bg-[#0B0E14] border border-[#252F40] rounded px-2 py-1 font-mono tabular-nums text-xs text-[#F2ECE0] focus:outline-none focus:border-[#D4A853]"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#D5CFC2]">
                          {effective.toLocaleString()}
                        </td>
                        <td
                          className={`py-2 pl-3 pr-4 text-right font-mono tabular-nums ${
                            Math.abs(shiftArcmin) > 0.01
                              ? 'text-[#D4A853]'
                              : 'text-[#626E82]'
                          }`}
                        >
                          {shiftArcmin >= 0 ? '+' : ''}
                          {(shiftArcmin / 60).toFixed(2)}°
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#1F2735] bg-[#0D1118] flex items-center justify-between gap-4">
          <span className="text-xs text-[#7D889B]">
            Parameters are saved automatically to your browser&apos;s local storage.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium bg-[#D4A853] text-[#0B0E14] rounded-md hover:bg-[#E4BB6B] transition-colors whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
