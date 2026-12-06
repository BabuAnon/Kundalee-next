/**
 * Parashari Ashtakavarga Engine (BPHS Ch. 66–72)
 * - Exact Bhinnashtakavarga (BAV) for all 7 classical planets (Sun–Saturn), totaling 337 Bindus
 * - Sarvashtakavarga (SAV) 12-sign totals
 * - Trikona Shodhana (elemental triad reduction)
 * - Ekadhipatya Shodhana (dual-lordship reduction)
 *
 * 100% deterministic client-side TypeScript (Zero external/AI APIs).
 */

import { ClassicalPlanetId } from './kundaleeAnalysis';
import { ChartCalculationResult, RASHI_NAMES } from './suryaSiddhanta';
import { computeDivisionalPosition } from './vargaEngine';

export type AshtakavargaContributor = ClassicalPlanetId | 'Lagna';

export const ASHTAKAVARGA_PLANETS: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export const ASHTAKAVARGA_CONTRIBUTORS: ReadonlyArray<AshtakavargaContributor> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Lagna',
];

/**
 * Exact BPHS Bhinnashtakavarga benefic house offsets (1-indexed from contributor's sign)
 * Totals: Sun 48 + Moon 49 + Mars 39 + Mercury 54 + Jupiter 56 + Venus 52 + Saturn 39 = 337 Bindus.
 */
export const BPHS_BAV_HOUSES: Record<
  ClassicalPlanetId,
  Record<AshtakavargaContributor, ReadonlyArray<number>>
> = {
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  Mars: {
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  Mercury: {
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Venus: {
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

export const EXPECTED_BAV_TOTALS: Record<ClassicalPlanetId, number> = {
  Sun: 48,
  Moon: 49,
  Mars: 39,
  Mercury: 54,
  Jupiter: 56,
  Venus: 52,
  Saturn: 39,
};

export type AshtakavargaReductionMode = 'raw' | 'trikona' | 'ekadhipatya';

export interface AshtakavargaTableSet {
  /** Planet -> 12-element array indexed by Rashi (0 = Aries .. 11 = Pisces) */
  bav: Record<ClassicalPlanetId, number[]>;
  /** Planet -> sum of Bindus across all 12 signs */
  bavTotals: Record<ClassicalPlanetId, number>;
  /** 12-element Sarvashtakavarga array indexed by Rashi (0..11) */
  sav: number[];
  /** Grand total of SAV across all 12 signs (337 for raw) */
  savTotal: number;
}

export interface HouseAshtakavargaSummary {
  houseNumber: number; // 1..12 from Natal Lagna
  signIndex: number;
  signName: string;
  signAbbr: string;
  sav: number;
  trikonaSav: number;
  ekadhipatyaSav: number;
}

export interface AshtakavargaResult {
  /** Divisional chart number (1 = D1 Rashi .. 60 = D60 Shashtiamsha) */
  division: number;
  raw: AshtakavargaTableSet;
  trikona: AshtakavargaTableSet;
  ekadhipatya: AshtakavargaTableSet;
  lagnaSignIndex: number;
  /** Sign index (0..11) of each classical planet in this Varga */
  planetSigns: Record<ClassicalPlanetId, number>;
  /** Houses 1..12 starting from Varga Lagna sign */
  houses: HouseAshtakavargaSummary[];
}

const ELEMENTAL_TRIADS: ReadonlyArray<[number, number, number]> = [
  [0, 4, 8], // Fire: Aries, Leo, Sagittarius
  [1, 5, 9], // Earth: Taurus, Virgo, Capricorn
  [2, 6, 10], // Air: Gemini, Libra, Aquarius
  [3, 7, 11], // Water: Cancer, Scorpio, Pisces
];

const DUAL_SIGN_PAIRS: ReadonlyArray<[number, number]> = [
  [0, 7], // Mars: Aries & Scorpio
  [1, 6], // Venus: Taurus & Libra
  [2, 5], // Mercury: Gemini & Virgo
  [8, 11], // Jupiter: Sagittarius & Pisces
  [9, 10], // Saturn: Capricorn & Aquarius
];

function applyTrikonaShodhana(bavRow: number[]): number[] {
  const out = [...bavRow];
  for (const [s1, s2, s3] of ELEMENTAL_TRIADS) {
    const a = out[s1];
    const b = out[s2];
    const c = out[s3];
    if (a === 0 || b === 0 || c === 0) {
      continue;
    }
    if (a === b && b === c) {
      out[s1] = 0;
      out[s2] = 0;
      out[s3] = 0;
    } else {
      const m = Math.min(a, b, c);
      out[s1] = a - m;
      out[s2] = b - m;
      out[s3] = c - m;
    }
  }
  return out;
}

function applyEkadhipatyaShodhana(
  trikonaRow: number[],
  occupiedSigns: Set<number>
): number[] {
  const out = [...trikonaRow];
  for (const [s1, s2] of DUAL_SIGN_PAIRS) {
    const v1 = out[s1];
    const v2 = out[s2];
    if (v1 === 0 || v2 === 0) continue;

    const occ1 = occupiedSigns.has(s1);
    const occ2 = occupiedSigns.has(s2);

    if (occ1 && occ2) {
      // Both occupied: no reduction
      continue;
    }

    if (!occ1 && !occ2) {
      // Both unoccupied
      if (v1 === v2) {
        out[s1] = 0;
        out[s2] = 0;
      } else {
        const smaller = Math.min(v1, v2);
        out[s1] = smaller;
        out[s2] = smaller;
      }
      continue;
    }

    // Exactly one occupied, one unoccupied
    const occSign = occ1 ? s1 : s2;
    const unoccSign = occ1 ? s2 : s1;
    const vOcc = out[occSign];
    const vUnocc = out[unoccSign];

    if (vUnocc <= vOcc) {
      out[unoccSign] = 0;
    } else {
      out[unoccSign] = vOcc;
    }
  }
  return out;
}

function buildTableSet(
  bav: Record<ClassicalPlanetId, number[]>
): AshtakavargaTableSet {
  const bavTotals = {} as Record<ClassicalPlanetId, number>;
  const sav = new Array<number>(12).fill(0);

  for (const p of ASHTAKAVARGA_PLANETS) {
    const row = bav[p];
    let rowSum = 0;
    for (let s = 0; s < 12; s++) {
      rowSum += row[s];
      sav[s] += row[s];
    }
    bavTotals[p] = rowSum;
  }

  const savTotal = sav.reduce((acc, v) => acc + v, 0);
  return { bav, bavTotals, sav, savTotal };
}

/**
 * Compute Parashari Ashtakavarga (BAV, SAV, Trikona & Ekadhipatya Shodhana)
 * for any divisional chart D1..D60 using Vinay Jha's locked Ancient + Arsha Varga signs.
 */
export function computeDivisionalAshtakavarga(
  chart: ChartCalculationResult,
  division: number
): AshtakavargaResult {
  const safeDiv = Math.max(1, Math.min(60, Math.round(division)));
  const resolveSign = (lon: number, d1Sign: number): number =>
    safeDiv === 1 ? d1Sign : computeDivisionalPosition(lon, safeDiv).vargaSign;

  const lagnaSignIndex = resolveSign(
    chart.ascendant.longitude,
    chart.ascendant.signIndex
  );

  const contributorSign: Record<AshtakavargaContributor, number> = {
    Sun: 0,
    Moon: 0,
    Mars: 0,
    Mercury: 0,
    Jupiter: 0,
    Venus: 0,
    Saturn: 0,
    Lagna: lagnaSignIndex,
  };

  const planetSigns = {} as Record<ClassicalPlanetId, number>;
  const occupiedSigns = new Set<number>();

  for (const p of chart.planets) {
    if (
      p.id === 'Sun' ||
      p.id === 'Moon' ||
      p.id === 'Mars' ||
      p.id === 'Mercury' ||
      p.id === 'Jupiter' ||
      p.id === 'Venus' ||
      p.id === 'Saturn'
    ) {
      const s = resolveSign(p.longitude, p.signIndex);
      contributorSign[p.id] = s;
      planetSigns[p.id] = s;
      occupiedSigns.add(s);
    }
  }

  const rawBav = {} as Record<ClassicalPlanetId, number[]>;
  const trikonaBav = {} as Record<ClassicalPlanetId, number[]>;
  const ekadhipatyaBav = {} as Record<ClassicalPlanetId, number[]>;

  for (const planet of ASHTAKAVARGA_PLANETS) {
    const counts = new Array<number>(12).fill(0);
    const rules = BPHS_BAV_HOUSES[planet];

    for (const contributor of ASHTAKAVARGA_CONTRIBUTORS) {
      const originSign = contributorSign[contributor];
      const beneficHouses = rules[contributor];
      for (const h of beneficHouses) {
        const targetSign = (originSign + (h - 1)) % 12;
        counts[targetSign] += 1;
      }
    }

    rawBav[planet] = counts;
    const tri = applyTrikonaShodhana(counts);
    trikonaBav[planet] = tri;
    ekadhipatyaBav[planet] = applyEkadhipatyaShodhana(tri, occupiedSigns);
  }

  const raw = buildTableSet(rawBav);
  const trikona = buildTableSet(trikonaBav);
  const ekadhipatya = buildTableSet(ekadhipatyaBav);

  const houses: HouseAshtakavargaSummary[] = [];
  for (let h = 1; h <= 12; h++) {
    const signIndex = (lagnaSignIndex + (h - 1)) % 12;
    houses.push({
      houseNumber: h,
      signIndex,
      signName: RASHI_NAMES[signIndex].en,
      signAbbr: RASHI_NAMES[signIndex].abbr,
      sav: raw.sav[signIndex],
      trikonaSav: trikona.sav[signIndex],
      ekadhipatyaSav: ekadhipatya.sav[signIndex],
    });
  }

  return {
    division: safeDiv,
    raw,
    trikona,
    ekadhipatya,
    lagnaSignIndex,
    planetSigns,
    houses,
  };
}

export function computeAshtakavarga(
  chart: ChartCalculationResult
): AshtakavargaResult {
  return computeDivisionalAshtakavarga(chart, 1);
}
