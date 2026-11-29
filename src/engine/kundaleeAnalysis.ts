/**
 * Classical Kundalee Analytical Engine (v0.3)
 * - Uchchadi Sanketa (1-9 dignity + 10 Asta/Combustion)
 * - Panchadha Maitri (Naisargika + Tatkalika 5-fold friendship)
 * - True Bhava-Madhya Lordship (Bhavesha) with duplicated & skipped sign warnings
 * - Exact Parashari Sphuta Drishti (0-60 Virupas) onto Planets & Sripati Bhava Cusps
 *
 * 100% deterministic client-side TypeScript (Zero external/AI APIs).
 */

import {
  ChartCalculationResult,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  SripatiBhavaCusp,
  findBhavaHouse,
  formatDMS,
  getNakshatraInfo,
  normalize360,
  shortestAngleDiff,
} from './suryaSiddhanta';

export type ClassicalPlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn';

export type FriendshipLevel =
  | 'Self'
  | 'Adhimitra'
  | 'Mitra'
  | 'Sama'
  | 'Shatru'
  | 'Adhishatru';

export const RASHI_LORDS: ReadonlyArray<ClassicalPlanetId> = [
  'Mars', // 0 Aries
  'Venus', // 1 Taurus
  'Mercury', // 2 Gemini
  'Moon', // 3 Cancer
  'Sun', // 4 Leo
  'Mercury', // 5 Virgo
  'Venus', // 6 Libra
  'Mars', // 7 Scorpio
  'Jupiter', // 8 Sagittarius
  'Saturn', // 9 Capricorn
  'Saturn', // 10 Aquarius
  'Jupiter', // 11 Pisces
];

// ---------------------------------------------------------------------------
// 1. Naisargika (Natural), Tatkalika (Temporary) & Panchadha (5-Fold) Maitri
// ---------------------------------------------------------------------------

/** Natural relationship (+1 Friend, 0 Neutral, -1 Enemy) — BPHS Ch. 3 v. 55 */
const NAISARGIKA_TABLE: Record<PlanetId, Record<PlanetId, number>> = {
  Sun: {
    Sun: 0, Moon: 1, Mars: 1, Mercury: 0, Jupiter: 1, Venus: -1, Saturn: -1, Rahu: -1, Ketu: 1,
  },
  Moon: {
    Sun: 1, Moon: 0, Mars: 0, Mercury: 1, Jupiter: 0, Venus: 0, Saturn: 0, Rahu: -1, Ketu: 0,
  },
  Mars: {
    Sun: 1, Moon: 1, Mars: 0, Mercury: -1, Jupiter: 1, Venus: 0, Saturn: 0, Rahu: -1, Ketu: 1,
  },
  Mercury: {
    Sun: 1, Moon: -1, Mars: 0, Mercury: 0, Jupiter: 0, Venus: 1, Saturn: 0, Rahu: 1, Ketu: -1,
  },
  Jupiter: {
    Sun: 1, Moon: 1, Mars: 1, Mercury: -1, Jupiter: 0, Venus: -1, Saturn: 0, Rahu: 0, Ketu: 1,
  },
  Venus: {
    Sun: -1, Moon: -1, Mars: 0, Mercury: 1, Jupiter: 0, Venus: 0, Saturn: 1, Rahu: 1, Ketu: 0,
  },
  Saturn: {
    Sun: -1, Moon: -1, Mars: -1, Mercury: 1, Jupiter: 0, Venus: 1, Saturn: 0, Rahu: 1, Ketu: 0,
  },
  // Rahu behaves like Saturn (Shanivat)
  Rahu: {
    Sun: -1, Moon: -1, Mars: -1, Mercury: 1, Jupiter: 0, Venus: 1, Saturn: 1, Rahu: 0, Ketu: 0,
  },
  // Ketu classical Kundalee / Kujavat node friendship (Venus & Mercury as enemies so Ketu in Libra + Tatkalika friend = Sama/4)
  Ketu: {
    Sun: 1, Moon: 1, Mars: 1, Mercury: -1, Jupiter: 1, Venus: -1, Saturn: 0, Rahu: 0, Ketu: 0,
  },
};

export function getNaisargikaScore(from: PlanetId, to: PlanetId): number {
  return NAISARGIKA_TABLE[from][to];
}

/**
 * Temporary friendship (Tatkalika Maitri):
 * Target in 2nd, 3rd, 4th, 10th, 11th, or 12th sign from aspecting/source planet => +1, else -1.
 */
export function getTatkalikaScore(fromSignIndex: number, toSignIndex: number): number {
  const diff = (toSignIndex - fromSignIndex + 12) % 12;
  if (diff === 1 || diff === 2 || diff === 3 || diff === 9 || diff === 10 || diff === 11) {
    return 1;
  }
  return -1;
}

export function getPanchadhaMaitri(
  from: PlanetId,
  to: PlanetId,
  signMap: Record<PlanetId, number>
): FriendshipLevel {
  if (from === to) return 'Self';
  const total = getNaisargikaScore(from, to) + getTatkalikaScore(signMap[from], signMap[to]);
  if (total >= 2) return 'Adhimitra';
  if (total === 1) return 'Mitra';
  if (total === 0) return 'Sama';
  if (total === -1) return 'Shatru';
  return 'Adhishatru';
}

export const FRIENDSHIP_LABELS: Record<FriendshipLevel, string> = {
  Self: 'Self / Own',
  Adhimitra: 'Great Friend (Adhimitra)',
  Mitra: 'Friend (Mitra)',
  Sama: 'Neutral (Sama)',
  Shatru: 'Enemy (Shatru)',
  Adhishatru: 'Great Enemy (Adhishatru)',
};

// ---------------------------------------------------------------------------
// 2. Combustion (Asta) & Uchchadi Sanketa (1-9 + 10 if Combust)
// ---------------------------------------------------------------------------

export interface UchchadiInfo {
  code: number; // 1..9 (or 11..19 if Combust)
  baseCode: number; // 1..9
  dignityLabel: string;
  sanskritLabel: string;
  isCombust: boolean;
  sunArcDeg: number | null;
  combustOrbDeg: number | null;
  signLord: ClassicalPlanetId;
  friendshipWithLord: FriendshipLevel;
  tooltip: string;
}

/** Surya Siddhanta Chapter 9 combustion angular orbs from the Sun */
function getCombustionOrb(planetId: PlanetId, isRetrograde: boolean): number | null {
  switch (planetId) {
    case 'Moon':
      return 12;
    case 'Mars':
      return 17;
    case 'Mercury':
      return isRetrograde ? 12 : 14;
    case 'Jupiter':
      return 11;
    case 'Venus':
      return isRetrograde ? 8 : 10;
    case 'Saturn':
      return 15;
    default:
      return null; // Sun, Rahu, Ketu are never combust
  }
}

function getBaseDignity(
  planet: PlanetPosition,
  signMap: Record<PlanetId, number>
): {
  baseCode: number;
  dignityLabel: string;
  sanskritLabel: string;
  signLord: ClassicalPlanetId;
  friendshipWithLord: FriendshipLevel;
} {
  const s = planet.signIndex;
  const d = planet.degreeInSign;
  const signLord = RASHI_LORDS[s];
  const friendship = getPanchadhaMaitri(planet.id, signLord, signMap);

  // Check exact BPHS Exaltation (9), Moolatrikona (8), Swakshetra (7), Debilitation (1)
  switch (planet.id) {
    case 'Sun':
      if (s === 0) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 4 && d < 20) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 4) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 6) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Moon':
      if (s === 1 && d <= 3) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 1) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: friendship };
      if (s === 3) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 7) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Mars':
      if (s === 9) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 0 && d < 12) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 0 || s === 7) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 3) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Mercury':
      if (s === 5 && d <= 15) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: 'Self' };
      if (s === 5 && d <= 20) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 5 || s === 2) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 11) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Jupiter':
      if (s === 3) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 8 && d < 10) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 8 || s === 11) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 9) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Venus':
      if (s === 11) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 6 && d < 15) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 6 || s === 1) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 5) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Saturn':
      if (s === 6) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 10 && d < 20) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 10 || s === 9) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 0) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Rahu':
      if (s === 1) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 2) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: friendship };
      if (s === 10) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: friendship };
      if (s === 7) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Ketu':
      if (s === 7) return { baseCode: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 8) return { baseCode: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: friendship };
      if (s === 11) return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: friendship };
      if (s === 1) return { baseCode: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;
  }

  // Otherwise dignity comes from Panchadha Maitri toward sign lord (6..2)
  switch (friendship) {
    case 'Adhimitra':
      return { baseCode: 6, dignityLabel: 'Great Friend', sanskritLabel: 'Adhimitra', signLord, friendshipWithLord: friendship };
    case 'Mitra':
      return { baseCode: 5, dignityLabel: 'Friend', sanskritLabel: 'Mitra', signLord, friendshipWithLord: friendship };
    case 'Sama':
      return { baseCode: 4, dignityLabel: 'Neutral', sanskritLabel: 'Sama', signLord, friendshipWithLord: friendship };
    case 'Shatru':
      return { baseCode: 3, dignityLabel: 'Enemy', sanskritLabel: 'Shatru', signLord, friendshipWithLord: friendship };
    case 'Adhishatru':
      return { baseCode: 2, dignityLabel: 'Great Enemy', sanskritLabel: 'Adhishatru', signLord, friendshipWithLord: friendship };
    default:
      return { baseCode: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
  }
}

export function computeUchchadiMap(
  planets: PlanetPosition[]
): Record<PlanetId, UchchadiInfo> {
  const signMap = {} as Record<PlanetId, number>;
  for (const p of planets) {
    signMap[p.id] = p.signIndex;
  }
  const sunLon = planets.find((p) => p.id === 'Sun')?.longitude ?? 0;

  const result = {} as Record<PlanetId, UchchadiInfo>;
  for (const p of planets) {
    const base = getBaseDignity(p, signMap);
    const orb = getCombustionOrb(p.id, p.isRetrograde);
    const sunArcDeg =
      orb !== null ? Math.abs(shortestAngleDiff(p.longitude, sunLon)) : null;
    const isCombust = orb !== null && sunArcDeg !== null && sunArcDeg <= orb;
    const code = isCombust ? base.baseCode + 10 : base.baseCode;

    const tooltip = isCombust
      ? `${code} — Combust ${base.dignityLabel} (Asta: ${sunArcDeg?.toFixed(2)}° from Sun, orb ${orb}°; ${base.sanskritLabel} in ${p.signName} ruled by ${base.signLord})`
      : `${code} — ${base.dignityLabel} (${base.sanskritLabel} in ${p.signName}, ruled by ${base.signLord})`;

    result[p.id] = {
      code,
      baseCode: base.baseCode,
      dignityLabel: base.dignityLabel,
      sanskritLabel: base.sanskritLabel,
      isCombust,
      sunArcDeg,
      combustOrbDeg: orb,
      signLord: base.signLord,
      friendshipWithLord: base.friendshipWithLord,
      tooltip,
    };
  }

  return result;
}

// ---------------------------------------------------------------------------
// 3. True Bhava-Madhya Lordship (Bhavesha)
// ---------------------------------------------------------------------------

export interface BhaveshaSummary {
  /** House (1..12) -> primary classical ruling planet of that house's Sripati Bhava Madhya sign */
  houseLord: Record<number, ClassicalPlanetId>;
  /** House (1..12) -> optional node co-lord (Rahu for Aquarius / Kumbha, Ketu for Scorpio / Vrishchika) */
  houseCoLord: Record<number, 'Rahu' | 'Ketu' | null>;
  /** Planet -> array of owned Bhava house numbers (includes Rahu for Aquarius and Ketu for Scorpio) */
  ownedHouses: Record<PlanetId, number[]>;
  /** Classical planets (Sun..Saturn) owning 0 houses due to skipped/intercepted signs */
  zeroHouseLords: ClassicalPlanetId[];
  /** Signs that do not appear on any Sripati Bhava Madhya cusp */
  skippedSigns: Array<{ signIndex: number; signName: string; lord: ClassicalPlanetId }>;
  /** Signs that appear on 2+ Sripati Bhava Madhya cusps */
  duplicatedSigns: Array<{ signIndex: number; signName: string; houses: number[]; lord: ClassicalPlanetId }>;
}

const CLASSICAL_SEVEN: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export function computeBhavaMadhyaBhavesha(
  chart: ChartCalculationResult
): BhaveshaSummary {
  const houseLord: Record<number, ClassicalPlanetId> = {};
  const houseCoLord: Record<number, 'Rahu' | 'Ketu' | null> = {};
  const ownedHouses: Record<PlanetId, number[]> = {
    Sun: [],
    Moon: [],
    Mars: [],
    Mercury: [],
    Jupiter: [],
    Venus: [],
    Saturn: [],
    Rahu: [],
    Ketu: [],
  };

  const signToHouses: Record<number, number[]> = {};
  for (let s = 0; s < 12; s++) signToHouses[s] = [];

  for (const cusp of chart.bhavaCusps) {
    const lord = RASHI_LORDS[cusp.signIndex];
    houseLord[cusp.house] = lord;
    ownedHouses[lord].push(cusp.house);
    signToHouses[cusp.signIndex].push(cusp.house);

    // Original Kundalee node co-lordship convention:
    // Rahu co-rules Aquarius (Kumbha, signIndex 10); Ketu co-rules Scorpio (Vrishchika, signIndex 7)
    if (cusp.signIndex === 10) {
      houseCoLord[cusp.house] = 'Rahu';
      ownedHouses.Rahu.push(cusp.house);
    } else if (cusp.signIndex === 7) {
      houseCoLord[cusp.house] = 'Ketu';
      ownedHouses.Ketu.push(cusp.house);
    } else {
      houseCoLord[cusp.house] = null;
    }
  }

  const zeroHouseLords = CLASSICAL_SEVEN.filter((p) => ownedHouses[p].length === 0);

  const skippedSigns: BhaveshaSummary['skippedSigns'] = [];
  const duplicatedSigns: BhaveshaSummary['duplicatedSigns'] = [];

  for (let s = 0; s < 12; s++) {
    const houses = signToHouses[s];
    if (houses.length === 0) {
      skippedSigns.push({
        signIndex: s,
        signName: RASHI_NAMES[s].en,
        lord: RASHI_LORDS[s],
      });
    } else if (houses.length > 1) {
      duplicatedSigns.push({
        signIndex: s,
        signName: RASHI_NAMES[s].en,
        houses,
        lord: RASHI_LORDS[s],
      });
    }
  }

  return {
    houseLord,
    houseCoLord,
    ownedHouses,
    zeroHouseLords,
    skippedSigns,
    duplicatedSigns,
  };
}

// ---------------------------------------------------------------------------
// 4. Exact Parashari Sphuta Drishti (0-60 Virupas / Shashtiamshas — BPHS Ch. 26)
// ---------------------------------------------------------------------------

/**
 * Exact Parashari Sphuta Drishti in Virupas (0 to 60) cast by `aspectingPlanet`
 * at `aspectingLon` onto `targetLon` (forward zodiac arc `diff = target - source`).
 * Includes special full (60 Virupa) aspects for Mars (4th/8th), Jupiter (5th/9th),
 * and Saturn (3rd/10th).
 */
export function computeSphutaDrishtiVirupas(
  aspectingPlanet: PlanetId,
  aspectingLon: number,
  targetLon: number
): number {
  const diff = normalize360(targetLon - aspectingLon);

  // Special full-aspect piecewise curves (BPHS Ch. 26 vv. 2-5)
  if (aspectingPlanet === 'Mars') {
    if (diff < 30 || diff >= 300) return 0;
    if (diff < 60) return (diff - 30) * 0.5; // 0 -> 15
    if (diff < 90) return 15 + (diff - 60) * 1.5; // 15 -> 60 (4th full!)
    if (diff < 120) return 60 - (diff - 90); // 60 -> 30
    if (diff < 150) return 30 - (diff - 120); // 30 -> 0
    if (diff < 180) return (diff - 150) * 2; // 0 -> 60 (7th full)
    if (diff < 210) return 60; // 60 -> 60 (8th full!)
    if (diff < 240) return 60 - (diff - 210); // 60 -> 30
    if (diff < 270) return 30 - (diff - 240) * 0.5; // 30 -> 15
    return 15 - (diff - 270) * 0.5; // 15 -> 0
  }

  if (aspectingPlanet === 'Jupiter') {
    if (diff < 30 || diff >= 300) return 0;
    if (diff < 60) return (diff - 30) * 0.5; // 0 -> 15
    if (diff < 90) return 15 + (diff - 60); // 15 -> 45
    if (diff < 120) return 45 + (diff - 90) * 0.5; // 45 -> 60 (5th full!)
    if (diff < 150) return 60 - (diff - 120) * 2; // 60 -> 0
    if (diff < 180) return (diff - 150) * 2; // 0 -> 60 (7th full)
    if (diff < 210) return 60 - (diff - 180) * 0.5; // 60 -> 45
    if (diff < 240) return 45 + (diff - 210) * 0.5; // 45 -> 60 (9th full!)
    if (diff < 270) return 60 - (diff - 240) * 1.5; // 60 -> 15
    return 15 - (diff - 270) * 0.5; // 15 -> 0
  }

  if (aspectingPlanet === 'Saturn') {
    if (diff < 30 || diff >= 300) return 0;
    if (diff < 60) return (diff - 30) * 2; // 0 -> 60 (3rd full!)
    if (diff < 90) return 60 - (diff - 60) * 0.5; // 60 -> 45
    if (diff < 120) return 45 - (diff - 90) * 0.5; // 45 -> 30
    if (diff < 150) return 30 - (diff - 120); // 30 -> 0
    if (diff < 180) return (diff - 150) * 2; // 0 -> 60 (7th full)
    if (diff < 210) return 60 - (diff - 180) * 0.5; // 60 -> 45
    if (diff < 240) return 45 - (diff - 210) * 0.5; // 45 -> 30
    if (diff < 270) return 30 + (diff - 240); // 30 -> 60 (10th full!)
    return 60 - (diff - 270) * 2; // 60 -> 0
  }

  // Standard Base Parashari Sphuta Drishti (Sun, Moon, Mercury, Venus, Rahu, Ketu)
  if (diff < 30 || diff >= 300) return 0;
  if (diff < 60) return (diff - 30) * 0.5; // 0 -> 15 (3rd = 1/4)
  if (diff < 90) return 15 + (diff - 60); // 15 -> 45 (4th = 3/4)
  if (diff < 120) return 45 - (diff - 90) * 0.5; // 45 -> 30 (5th = 1/2)
  if (diff < 150) return 30 - (diff - 120); // 30 -> 0 (6th = 0)
  if (diff < 180) return (diff - 150) * 2; // 0 -> 60 (7th = Full)
  if (diff < 210) return 60 - (diff - 180) * 0.5; // 60 -> 45 (8th = 3/4)
  if (diff < 240) return 45 - (diff - 210) * 0.5; // 45 -> 30 (9th = 1/2)
  if (diff < 270) return 30 - (diff - 240) * 0.5; // 30 -> 15 (10th = 1/4)
  return 15 - (diff - 270) * 0.5; // 15 -> 0 (11th = 0)
}

export interface DrishtiCell {
  virupas: number; // 0..60
  rounded: number; // Math.round(virupas)
  friendship: FriendshipLevel;
  targetLord?: ClassicalPlanetId;
}

export interface DrishtiMatrixData {
  /** [aspectingPlanet][targetPlanet] */
  grahaToGraha: Record<PlanetId, Record<PlanetId, DrishtiCell>>;
  /** [aspectingPlanet][houseNumber 1..12] */
  grahaToBhava: Record<PlanetId, Record<number, DrishtiCell>>;
}

export function computeDrishtiMatrix(
  chart: ChartCalculationResult,
  bhavesha: BhaveshaSummary
): DrishtiMatrixData {
  const signMap = {} as Record<PlanetId, number>;
  for (const p of chart.planets) {
    signMap[p.id] = p.signIndex;
  }

  const grahaToGraha = {} as Record<PlanetId, Record<PlanetId, DrishtiCell>>;
  const grahaToBhava = {} as Record<PlanetId, Record<number, DrishtiCell>>;

  for (const src of chart.planets) {
    grahaToGraha[src.id] = {} as Record<PlanetId, DrishtiCell>;
    for (const dst of chart.planets) {
      if (src.id === dst.id) {
        grahaToGraha[src.id][dst.id] = {
          virupas: 0,
          rounded: 0,
          friendship: 'Self',
        };
      } else {
        const virupas = computeSphutaDrishtiVirupas(src.id, src.longitude, dst.longitude);
        const friendship = getPanchadhaMaitri(src.id, dst.id, signMap);
        grahaToGraha[src.id][dst.id] = {
          virupas,
          rounded: Math.round(virupas),
          friendship,
        };
      }
    }

    grahaToBhava[src.id] = {} as Record<number, DrishtiCell>;
    for (const cusp of chart.bhavaCusps) {
      const virupas = computeSphutaDrishtiVirupas(src.id, src.longitude, cusp.cusp);
      const targetLord = bhavesha.houseLord[cusp.house];
      const friendship = getPanchadhaMaitri(src.id, targetLord, signMap);
      grahaToBhava[src.id][cusp.house] = {
        virupas,
        rounded: Math.round(virupas),
        friendship,
        targetLord,
      };
    }
  }

  return { grahaToGraha, grahaToBhava };
}

// ---------------------------------------------------------------------------
// 5. Normalized Bhavamshadi (15° Bhava Madhya Center) — Vinay Jha Kundalee
// ---------------------------------------------------------------------------

export interface BhavamshadiInfo {
  bhavaHouse: number;
  normalizedDeg: number; // 0°..30° where Purva Sandhi = 0°, Bhava Madhya = 15°, Uttara Sandhi = 30°
  formatted: string;
  isSandhi: boolean; // Within 3° of Purva Sandhi (0°) or Uttara Sandhi (30°)
  sandhiEdge: 'Purva Sandhi' | 'Uttara Sandhi' | null;
  distanceFromMadhyaDeg: number; // Signed -15°..+15°
  tooltip: string;
}

/**
 * Linearly scales each planet's position inside its unequal Sripati Bhava
 * (Purva Sandhi -> Bhava Madhya -> Uttara Sandhi) onto a 0°-30° scale
 * where Bhava Madhya = 15° 00' 00". Flags planets within 3° of either Sandhi.
 */
export function computeBhavamshadiMap(
  chart: ChartCalculationResult
): Record<PlanetId, BhavamshadiInfo> {
  const result = {} as Record<PlanetId, BhavamshadiInfo>;

  for (const p of chart.planets) {
    const bhava = chart.bhavaCusps[p.bhavaHouse - 1] ?? chart.bhavaCusps[0];
    const firstHalfSpan = normalize360(bhava.cusp - bhava.start);
    const secondHalfSpan = normalize360(bhava.end - bhava.cusp);
    const offsetFromStart = normalize360(p.longitude - bhava.start);

    let normalizedDeg: number;
    if (offsetFromStart <= firstHalfSpan) {
      normalizedDeg = firstHalfSpan > 1e-9 ? (offsetFromStart / firstHalfSpan) * 15 : 15;
    } else {
      const offsetFromCusp = offsetFromStart - firstHalfSpan;
      normalizedDeg =
        secondHalfSpan > 1e-9 ? 15 + (offsetFromCusp / secondHalfSpan) * 15 : 15;
    }
    normalizedDeg = Math.max(0, Math.min(30, normalizedDeg));

    const isPurvaSandhi = normalizedDeg <= 3;
    const isUttaraSandhi = normalizedDeg >= 27;
    const isSandhi = isPurvaSandhi || isUttaraSandhi;
    const sandhiEdge: BhavamshadiInfo['sandhiEdge'] = isPurvaSandhi
      ? 'Purva Sandhi'
      : isUttaraSandhi
        ? 'Uttara Sandhi'
        : null;
    const distanceFromMadhyaDeg = normalizedDeg - 15;
    const formatted = formatDMS(normalizedDeg);

    const tooltip = isSandhi
      ? `H${p.bhavaHouse} Bhavamshadi ${formatted} — ${sandhiEdge} (within 3° of house boundary; Bhava Madhya = 15° 00' 00")`
      : `H${p.bhavaHouse} Bhavamshadi ${formatted} (${distanceFromMadhyaDeg >= 0 ? '+' : ''}${distanceFromMadhyaDeg.toFixed(2)}° from Bhava Madhya 15°)`;

    result[p.id] = {
      bhavaHouse: p.bhavaHouse,
      normalizedDeg,
      formatted,
      isSandhi,
      sandhiEdge,
      distanceFromMadhyaDeg,
      tooltip,
    };
  }

  return result;
}

// ---------------------------------------------------------------------------
// 6. Five Mathematical Aprakash Grahas (Upagrahas) — BPHS Ch. 3 vv. 61-65
// ---------------------------------------------------------------------------

export type AprakashGrahaId =
  | 'Dhooma'
  | 'Vyatipata'
  | 'Parivesha'
  | 'Indrachapa'
  | 'Upaketu';

export interface AprakashGrahaPosition {
  id: AprakashGrahaId;
  name: string;
  sanskritName: string;
  formula: string;
  longitude: number;
  signIndex: number;
  signName: string;
  signSanskrit: string;
  degreeInSign: number;
  nakshatraName: string;
  pada: number;
  rashiHouse: number;
  bhavaHouse: number;
}

export function computeAprakashGrahas(
  sunLongitude: number,
  ascSignIndex: number,
  bhavaCusps: SripatiBhavaCusp[]
): AprakashGrahaPosition[] {
  const dhooma = normalize360(sunLongitude + 133 + 20 / 60);
  const vyatipata = normalize360(360 - dhooma);
  const parivesha = normalize360(vyatipata + 180);
  const indrachapa = normalize360(360 - parivesha);
  const upaketu = normalize360(indrachapa + 16 + 40 / 60);

  const specs: Array<{
    id: AprakashGrahaId;
    name: string;
    sanskritName: string;
    formula: string;
    longitude: number;
  }> = [
    {
      id: 'Dhooma',
      name: 'Dhooma',
      sanskritName: 'Dhooma (Smoke)',
      formula: "Sun + 133° 20'",
      longitude: dhooma,
    },
    {
      id: 'Vyatipata',
      name: 'Vyatipata',
      sanskritName: 'Vyatipata (Calamity)',
      formula: '360° − Dhooma',
      longitude: vyatipata,
    },
    {
      id: 'Parivesha',
      name: 'Parivesha',
      sanskritName: 'Parivesha / Paridhi (Halo)',
      formula: 'Vyatipata + 180°',
      longitude: parivesha,
    },
    {
      id: 'Indrachapa',
      name: 'Indrachapa',
      sanskritName: 'Indrachapa / Kodanda (Bow)',
      formula: '360° − Parivesha',
      longitude: indrachapa,
    },
    {
      id: 'Upaketu',
      name: 'Upaketu',
      sanskritName: 'Upaketu (Sub-Comet)',
      formula: "Indrachapa + 16° 40'",
      longitude: upaketu,
    },
  ];

  return specs.map((spec) => {
    const signIndex = Math.floor(spec.longitude / 30) % 12;
    const nak = getNakshatraInfo(spec.longitude);
    return {
      ...spec,
      signIndex,
      signName: RASHI_NAMES[signIndex].en,
      signSanskrit: RASHI_NAMES[signIndex].sa,
      degreeInSign: spec.longitude % 30,
      nakshatraName: nak.nakshatraName,
      pada: nak.pada,
      rashiHouse: ((signIndex - ascSignIndex + 12) % 12) + 1,
      bhavaHouse: findBhavaHouse(spec.longitude, bhavaCusps),
    };
  });
}
