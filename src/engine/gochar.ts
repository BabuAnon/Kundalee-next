/**
 * Classical Gochar (Transits), Exact Vedha, BAV/SAV Transit Scoring & Shani Sade Sati / Dhaiya Engine
 * Uses the active Surya Siddhanta preset and configuration for 100% deterministic parity.
 */

import { AshtakavargaResult } from './ashtakavarga';
import { ClassicalPlanetId } from './kundaleeAnalysis';
import {
  BirthInput,
  ChartCalculationResult,
  PlanetId,
  PlanetPosition,
  SuryaSiddhantaConfig,
  calculateBirthChart,
} from './suryaSiddhanta';

/**
 * Exact classical Gochar benefic houses from Natal Moon mapped to their Vedha (obstruction) house
 * (Phaladeepika Ch. 26 / BPHS).
 */
export const GOCHAR_VEDHA_MAP: Record<PlanetId, Record<number, number>> = {
  Sun: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Mars: { 3: 12, 6: 9, 11: 5 },
  Mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  Saturn: { 3: 12, 6: 9, 11: 5 },
  Rahu: { 3: 12, 6: 9, 11: 5 },
  Ketu: { 3: 12, 6: 9, 11: 5 },
};

/** Classical mutual Vedha exemptions: Sun <-> Saturn and Moon <-> Mercury */
export function isVedhaExemptPair(planet: PlanetId, blocker: PlanetId): boolean {
  return (
    (planet === 'Sun' && blocker === 'Saturn') ||
    (planet === 'Saturn' && blocker === 'Sun') ||
    (planet === 'Moon' && blocker === 'Mercury') ||
    (planet === 'Mercury' && blocker === 'Moon')
  );
}

export type GocharStatus = 'benefic' | 'vedha' | 'malefic';

export interface GocharPlanetRow {
  planet: PlanetPosition;
  houseFromMoon: number; // 1..12
  houseFromLagna: number; // 1..12
  isNaturallyBeneficHouse: boolean;
  vedhaHouse: number | null;
  vedhaBlockers: PlanetId[];
  exemptPlanetsInVedhaHouse: PlanetId[];
  status: GocharStatus;
  statusLabel: string;
  /** Natal Bhinnashtakavarga Bindu score (0..8) in transiting sign; null for Rahu/Ketu */
  bavBindus: number | null;
  /** Natal Sarvashtakavarga score in transiting sign */
  savScore: number;
}

export type SadeSatiPhase =
  | 'sadesati_rising'
  | 'sadesati_peak'
  | 'sadesati_setting'
  | 'kantaka_dhaiya'
  | 'ashtama_dhaiya'
  | 'none';

export interface SadeSatiStatus {
  phase: SadeSatiPhase;
  isActive: boolean;
  saturnSignName: string;
  saturnHouseFromMoon: number;
  natalMoonSignName: string;
  title: string;
  description: string;
}

export interface GocharResult {
  transitChart: ChartCalculationResult;
  natalMoonSignIndex: number;
  natalMoonSignName: string;
  natalLagnaSignIndex: number;
  natalLagnaSignName: string;
  rows: GocharPlanetRow[];
  sadeSati: SadeSatiStatus;
}

function isClassicalPlanet(id: PlanetId): id is ClassicalPlanetId {
  return id !== 'Rahu' && id !== 'Ketu';
}

export function computeGochar(
  natalChart: ChartCalculationResult,
  ashtakavarga: AshtakavargaResult,
  transitDate: string,
  transitTime: string,
  config: SuryaSiddhantaConfig
): GocharResult {
  const transitInput: BirthInput = {
    name: `Gochar ${transitDate}`,
    date: transitDate,
    time: transitTime,
    utcOffset: natalChart.input.utcOffset,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    locationName: natalChart.input.locationName,
  };

  const transitChart = calculateBirthChart(transitInput, config);
  const natalMoon = natalChart.planets[1];
  const natalMoonSignIndex = natalMoon.signIndex;
  const natalLagnaSignIndex = natalChart.ascendant.signIndex;

  // Map each house from Natal Moon (1..12) to all transiting planets occupying it
  const planetsInMoonHouse: Record<number, PlanetId[]> = {};
  for (let h = 1; h <= 12; h++) planetsInMoonHouse[h] = [];

  for (const tp of transitChart.planets) {
    const hMoon = ((tp.signIndex - natalMoonSignIndex + 12) % 12) + 1;
    planetsInMoonHouse[hMoon].push(tp.id);
  }

  const rows: GocharPlanetRow[] = transitChart.planets.map((tp) => {
    const houseFromMoon = ((tp.signIndex - natalMoonSignIndex + 12) % 12) + 1;
    const houseFromLagna = ((tp.signIndex - natalLagnaSignIndex + 12) % 12) + 1;

    const vedhaTable = GOCHAR_VEDHA_MAP[tp.id];
    const isNaturallyBeneficHouse = Object.prototype.hasOwnProperty.call(
      vedhaTable,
      houseFromMoon
    );
    const vedhaHouse = isNaturallyBeneficHouse ? vedhaTable[houseFromMoon] : null;

    const vedhaBlockers: PlanetId[] = [];
    const exemptPlanetsInVedhaHouse: PlanetId[] = [];

    if (vedhaHouse !== null) {
      const occupants = planetsInMoonHouse[vedhaHouse];
      for (const other of occupants) {
        if (other === tp.id) continue;
        if (isVedhaExemptPair(tp.id, other)) {
          exemptPlanetsInVedhaHouse.push(other);
        } else {
          vedhaBlockers.push(other);
        }
      }
    }

    let status: GocharStatus;
    let statusLabel: string;
    if (!isNaturallyBeneficHouse) {
      status = 'malefic';
      statusLabel = 'Challenging';
    } else if (vedhaBlockers.length > 0) {
      status = 'vedha';
      statusLabel = `Vedha by ${vedhaBlockers.join(', ')}`;
    } else {
      status = 'benefic';
      statusLabel =
        exemptPlanetsInVedhaHouse.length > 0
          ? `Benefic (${exemptPlanetsInVedhaHouse.join(', ')} exempt)`
          : 'Benefic';
    }

    const bavBindus = isClassicalPlanet(tp.id)
      ? ashtakavarga.raw.bav[tp.id][tp.signIndex]
      : null;
    const savScore = ashtakavarga.raw.sav[tp.signIndex];

    return {
      planet: tp,
      houseFromMoon,
      houseFromLagna,
      isNaturallyBeneficHouse,
      vedhaHouse,
      vedhaBlockers,
      exemptPlanetsInVedhaHouse,
      status,
      statusLabel,
      bavBindus,
      savScore,
    };
  });

  // Shani Sade Sati & Dhaiya Detection
  const transitSaturn = transitChart.planets.find((p) => p.id === 'Saturn')!;
  const satHouse = ((transitSaturn.signIndex - natalMoonSignIndex + 12) % 12) + 1;

  let sadeSati: SadeSatiStatus;
  if (satHouse === 12) {
    sadeSati = {
      phase: 'sadesati_rising',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName: natalMoon.signName,
      title: 'Shani Sade Sati Active — Rising Phase (1st Dhaiya)',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 12th house from Natal Moon (${natalMoon.signName}).`,
    };
  } else if (satHouse === 1) {
    sadeSati = {
      phase: 'sadesati_peak',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName: natalMoon.signName,
      title: 'Shani Sade Sati Active — Peak Phase (2nd Dhaiya · Janma Shani)',
      description: `Transit Saturn in ${transitSaturn.signName} transits directly over Natal Moon (${natalMoon.signName}, 1st house).`,
    };
  } else if (satHouse === 2) {
    sadeSati = {
      phase: 'sadesati_setting',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName: natalMoon.signName,
      title: 'Shani Sade Sati Active — Setting Phase (3rd Dhaiya)',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 2nd house from Natal Moon (${natalMoon.signName}).`,
    };
  } else if (satHouse === 4) {
    sadeSati = {
      phase: 'kantaka_dhaiya',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName: natalMoon.signName,
      title: 'Kantaka Shani (4th House Dhaiya · Ardhashtama) Active',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 4th house from Natal Moon (${natalMoon.signName}).`,
    };
  } else if (satHouse === 8) {
    sadeSati = {
      phase: 'ashtama_dhaiya',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName: natalMoon.signName,
      title: 'Ashtama Shani (8th House Dhaiya) Active',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 8th house from Natal Moon (${natalMoon.signName}).`,
    };
  } else {
    sadeSati = {
      phase: 'none',
      isActive: false,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName: natalMoon.signName,
      title: 'No Active Sade Sati or Dhaiya',
      description: `Transit Saturn in ${transitSaturn.signName} occupies house ${satHouse} from Natal Moon (${natalMoon.signName}).`,
    };
  }

  return {
    transitChart,
    natalMoonSignIndex,
    natalMoonSignName: natalMoon.signName,
    natalLagnaSignIndex,
    natalLagnaSignName: natalChart.ascendant.signName,
    rows,
    sadeSati,
  };
}
