/**
 * All-60 Divisional Charts (D1–D60), Varga-Level Analytics (A45_ShodashDrishti),
 * and Karakamsha (D9 & D1) Engine — Update v0.9
 *
 * - Exact BPHS rules for all 16 Shodashavargas (D1, D2, D3, D4, D7, D9, D10, D12,
 *   D16, D20, D24, D27, D30, D40, D45, D60).
 * - Vinay Jha's chkVarg toggle for all 44 non-Shodashavarga divisions:
 *   - chkVarg = false: Continuous Harmonic ((lon * D) % 360)
 *   - chkVarg = true:  Odd-Forward / Even-Reverse (drift-free within each sign block)
 * - Varga-level Uchchadi Sanketa (1–9), Varga Panchadha Maitri (7x7), and
 *   exact Parashari Varga Sphuta Drishti Matrix (0–60 Virupas).
 * - D9 Karakamsha & D1 Karakamsha (Swamsha) rotated to the Atmakaraka's Navamsha sign.
 *
 * 100% deterministic client-side TypeScript. Zero AI/external API calls.
 */

import {
  ClassicalPlanetId,
  FriendshipLevel,
  RASHI_LORDS,
  computeSphutaDrishtiVirupas,
  getNaisargikaScore,
  getTatkalikaScore,
} from './kundaleeAnalysis';
import {
  ChartCalculationResult,
  PlanetId,
  RASHI_NAMES,
  normalize360,
} from './suryaSiddhanta';
import {
  ChartViewId,
  D60StartMode,
  VARGA_DEFINITIONS,
  VargaChartData,
  VargaId,
  VargaPlanetPlacement,
  VargaScheme,
  computeVargaSign,
} from './vargas';

export type { D60StartMode, VargaScheme } from './vargas';

export const CLASSICAL_SEVEN_IDS: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export const SHODASHAVARGA_DIVISIONS: ReadonlyArray<number> = [
  1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60,
];

const SHODASHAVARGA_ID_BY_DIV: Record<number, VargaId> = {
  1: 'D1',
  2: 'D2',
  3: 'D3',
  4: 'D4',
  7: 'D7',
  9: 'D9',
  10: 'D10',
  12: 'D12',
  16: 'D16',
  20: 'D20',
  24: 'D24',
  27: 'D27',
  30: 'D30',
  40: 'D40',
  45: 'D45',
  60: 'D60',
};

const EXTRA_VARGA_META: Record<
  number,
  { name: string; sanskrit: string; domain: string }
> = {
  5: {
    name: 'Panchamsha',
    sanskrit: 'Panchamsha',
    domain: 'Fame, Authority & Spiritual Merit',
  },
  6: {
    name: 'Shashthamsha',
    sanskrit: 'Kauluka',
    domain: 'Health, Debts & Resilience',
  },
  8: {
    name: 'Ashtamsha',
    sanskrit: 'Ashtamsha',
    domain: 'Longevity & Sudden Transformations',
  },
  11: {
    name: 'Ekadashamsha',
    sanskrit: 'Rudramsha',
    domain: 'Unearned Gains, Victory & Protection',
  },
  15: {
    name: 'Panchadashamsha',
    sanskrit: 'Panchadashamsha',
    domain: 'Fine Harmonic Subdivision (15th)',
  },
  18: {
    name: 'Ashtadashamsha',
    sanskrit: 'Ashtadashamsha',
    domain: 'Double Navamsha Harmonic (18th)',
  },
  36: {
    name: 'Shattrimshamsha',
    sanskrit: 'Shattrimshamsha',
    domain: 'Quadruple Navamsha Harmonic (36th)',
  },
  48: {
    name: 'Ashtachatvarimshamsha',
    sanskrit: 'Ashtachatvarimshamsha',
    domain: 'Fine Karma Harmonic (48th)',
  },
  54: {
    name: 'Chatushpanchashamsha',
    sanskrit: 'Chatushpanchashamsha',
    domain: 'Sixfold Navamsha Harmonic (54th)',
  },
};

export interface VargaMetaInfo {
  division: number;
  code: string;
  name: string;
  sanskrit: string;
  domain: string;
  isShodashavarga: boolean;
  shodashaId: VargaId | null;
}

export function isShodashavargaDivision(division: number): boolean {
  return division in SHODASHAVARGA_ID_BY_DIV;
}

export function getVargaMeta(division: number): VargaMetaInfo {
  const d = Math.max(1, Math.min(60, Math.round(division)));
  const shodashaId = SHODASHAVARGA_ID_BY_DIV[d] ?? null;
  if (shodashaId) {
    const def = VARGA_DEFINITIONS.find((v) => v.id === shodashaId)!;
    return {
      division: d,
      code: def.id,
      name: def.name,
      sanskrit: def.sanskrit,
      domain: def.domain,
      isShodashavarga: true,
      shodashaId,
    };
  }
  const extra = EXTRA_VARGA_META[d];
  if (extra) {
    return {
      division: d,
      code: `D${d}`,
      name: extra.name,
      sanskrit: extra.sanskrit,
      domain: extra.domain,
      isShodashavarga: false,
      shodashaId: null,
    };
  }
  return {
    division: d,
    code: `D${d}`,
    name: `Division D${d}`,
    sanskrit: `${d}-Amsha`,
    domain: `Harmonic Divisional Chart (1/${d} of Sign = ${(30 / d).toFixed(2)}°)`,
    isShodashavarga: false,
    shodashaId: null,
  };
}

export interface DivisionalPosition {
  division: number;
  vargaSign: number; // 0..11
  vargaSignName: string;
  vargaDegInSign: number; // 0..30
  vargaLon: number; // 0..360
  partIndex: number; // 0..D-1
  ruleUsed:
    | 'BPHS-Shodashavarga'
    | 'SitaramJha-B04'
    | 'Harmonic-Continuous'
    | 'OddForward-EvenReverse';
}

/**
 * Compute the divisional sign, degree-in-sign, and scaled longitude (0..360)
 * for any Varga division D in 1..60.
 */
export function computeDivisionalPosition(
  longitude: number,
  division: number,
  chkVarg: boolean,
  scheme: VargaScheme = 'bphs',
  d60Start: D60StartMode = 'sign'
): DivisionalPosition {
  const D = Math.max(1, Math.min(60, Math.round(division)));
  const norm = normalize360(longitude);
  const shodashaId = SHODASHAVARGA_ID_BY_DIV[D];

  // Exact BPHS or Sitaram Jha (B04) rules for all 16 Shodashavargas
  if (shodashaId) {
    const res = computeVargaSign(norm, shodashaId, scheme, d60Start);
    const vargaDegInSign = Math.max(0, Math.min(29.999999, res.vargaDegree));
    const vargaLon = normalize360(res.signIndex * 30 + vargaDegInSign);
    return {
      division: D,
      vargaSign: res.signIndex,
      vargaSignName: RASHI_NAMES[res.signIndex].en,
      vargaDegInSign,
      vargaLon,
      partIndex: res.partIndex,
      ruleUsed: scheme === 'sitaramjha' ? 'SitaramJha-B04' : 'BPHS-Shodashavarga',
    };
  }

  const sign0 = Math.floor(norm / 30) % 12;
  const degInSign = norm % 30;
  const scaled = (degInSign / 30) * D;
  const partIndex = Math.min(D - 1, Math.floor(scaled));

  // Non-Shodashavarga: Continuous Harmonic (chkVarg = false)
  // OR Odd signs (sign0 % 2 === 0) under Odd-Forward / Even-Reverse (chkVarg = true)
  if (!chkVarg || sign0 % 2 === 0) {
    const vargaLon = normalize360(norm * D);
    const vargaSign = Math.floor(vargaLon / 30) % 12;
    const vargaDegInSign = vargaLon % 30;
    return {
      division: D,
      vargaSign,
      vargaSignName: RASHI_NAMES[vargaSign].en,
      vargaDegInSign,
      vargaLon,
      partIndex,
      ruleUsed: chkVarg ? 'OddForward-EvenReverse' : 'Harmonic-Continuous',
    };
  }

  // Non-Shodashavarga: Even sign (sign0 % 2 === 1) under Odd-Forward / Even-Reverse (drift-free)
  const fracInPart = Math.max(0, Math.min(0.999999, scaled - partIndex));
  const vargaSign = (sign0 * D + (D - 1 - partIndex)) % 12;
  const rawDeg = 30 - fracInPart * 30;
  const vargaDegInSign = rawDeg >= 30 ? 29.999999 : Math.max(0, rawDeg);
  const vargaLon = normalize360(vargaSign * 30 + vargaDegInSign);

  return {
    division: D,
    vargaSign,
    vargaSignName: RASHI_NAMES[vargaSign].en,
    vargaDegInSign,
    vargaLon,
    partIndex,
    ruleUsed: 'OddForward-EvenReverse',
  };
}

// ---------------------------------------------------------------------------
// Varga-Level Uchchadi Sanketa (1–9), Panchadha Maitri & Sphuta Drishti
// ---------------------------------------------------------------------------

export interface VargaUchchadiResult {
  code: number; // 1..9
  dignityLabel: string;
  sanskritLabel: string;
  signLord: ClassicalPlanetId;
  friendshipWithLord: FriendshipLevel;
}

export interface VargaMaitriCell {
  natural: number; // -1, 0, +1
  temporary: number; // -1, +1 (0 for self)
  totalScore: number; // -2..+2
  level: FriendshipLevel;
  shortCode: string; // Self, AM, Mi, Sa, Sh, AS
}

export interface VargaDrishtiCell {
  virupas: number; // 0..60
  rounded: number;
  friendship: FriendshipLevel;
}

export interface VargaBodyRow {
  id: PlanetId;
  abbr: string;
  sanskritName: string;
  isClassical: boolean;
  isRetrograde: boolean;
  isAtmakaraka: boolean;
  natalLongitude: number;
  natalSignIndex: number;
  vargaSign: number;
  vargaSignName: string;
  vargaDegInSign: number;
  vargaLon: number;
  houseNumber: number;
  partIndex: number;
  isVargottama: boolean;
  uchchadi: VargaUchchadiResult;
}

export interface VargaAnalysisResult {
  mode: 'varga' | 'karakamsha_d9' | 'karakamsha_d1';
  division: number;
  chkVarg: boolean;
  meta: VargaMetaInfo;
  title: string;
  subtitle: string;
  ruleBadge: string;
  ascendantSignIndex: number;
  ascendantSignName: string;
  ascendantVargaDeg: number;
  ascendantVargaLon: number;
  atmakaraka: {
    planetId: ClassicalPlanetId;
    degreeInSign: number;
    d1SignIndex: number;
    d1SignName: string;
    d9SignIndex: number;
    d9SignName: string;
  };
  vargaData: VargaChartData;
  bodies: VargaBodyRow[];
  /** 7x7 Varga Panchadha Maitri matrix [from][to] */
  maitriMatrix: Record<ClassicalPlanetId, Record<ClassicalPlanetId, VargaMaitriCell>>;
  /** 7x7 Varga Sphuta Drishti matrix [aspecting][target] */
  drishtiMatrix: Record<ClassicalPlanetId, Record<ClassicalPlanetId, VargaDrishtiCell>>;
  /** Total Drishti Virupas cast and received per classical planet */
  drishtiTotals: Record<ClassicalPlanetId, { cast: number; received: number }>;
}

const MAITRI_SHORT: Record<FriendshipLevel, string> = {
  Self: '—',
  Adhimitra: 'AM',
  Mitra: 'Mi',
  Sama: 'Sa',
  Shatru: 'Sh',
  Adhishatru: 'AS',
};

function computeVargaFriendship(
  from: PlanetId,
  to: PlanetId,
  vargaSignMap: Record<PlanetId, number>
): VargaMaitriCell {
  if (from === to) {
    return {
      natural: 0,
      temporary: 0,
      totalScore: 0,
      level: 'Self',
      shortCode: '—',
    };
  }
  const natural = getNaisargikaScore(from, to);
  const temporary = getTatkalikaScore(vargaSignMap[from], vargaSignMap[to]);
  const totalScore = natural + temporary;
  let level: FriendshipLevel;
  if (totalScore >= 2) level = 'Adhimitra';
  else if (totalScore === 1) level = 'Mitra';
  else if (totalScore === 0) level = 'Sama';
  else if (totalScore === -1) level = 'Shatru';
  else level = 'Adhishatru';

  return {
    natural,
    temporary,
    totalScore,
    level,
    shortCode: MAITRI_SHORT[level],
  };
}

/**
 * Varga-level Uchchadi Sanketa (1–9):
 * 9 = Exalted, 8 = Moolatrikona, 7 = Own, 6 = Great Friend, 5 = Friend,
 * 4 = Neutral, 3 = Enemy, 2 = Great Enemy, 1 = Debilitated.
 */
export function computeVargaUchchadi(
  planetId: PlanetId,
  vargaSign: number,
  vargaDegInSign: number,
  vargaSignMap: Record<PlanetId, number>
): VargaUchchadiResult {
  const s = vargaSign;
  const d = vargaDegInSign;
  const signLord = RASHI_LORDS[s];
  const friendship = computeVargaFriendship(planetId, signLord, vargaSignMap).level;

  switch (planetId) {
    case 'Sun':
      if (s === 0) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 4 && d < 20) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 4) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 6) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Moon':
      if (s === 1 && d <= 3) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 1) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: friendship };
      if (s === 3) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 7) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Mars':
      if (s === 9) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 0 && d < 12) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 0 || s === 7) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 3) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Mercury':
      if (s === 5 && d <= 15) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: 'Self' };
      if (s === 5 && d <= 20) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 5 || s === 2) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 11) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Jupiter':
      if (s === 3) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 8 && d < 10) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 8 || s === 11) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 9) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Venus':
      if (s === 11) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 6 && d < 15) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 6 || s === 1) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 5) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Saturn':
      if (s === 6) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 10 && d < 20) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: 'Self' };
      if (s === 10 || s === 9) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
      if (s === 0) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Rahu':
      if (s === 1) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 2) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: friendship };
      if (s === 10) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: friendship };
      if (s === 7) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;

    case 'Ketu':
      if (s === 7) return { code: 9, dignityLabel: 'Exalted', sanskritLabel: 'Uchcha', signLord, friendshipWithLord: friendship };
      if (s === 8) return { code: 8, dignityLabel: 'Moolatrikona', sanskritLabel: 'Moolatrikona', signLord, friendshipWithLord: friendship };
      if (s === 11) return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: friendship };
      if (s === 1) return { code: 1, dignityLabel: 'Debilitated', sanskritLabel: 'Neecha', signLord, friendshipWithLord: friendship };
      break;
  }

  switch (friendship) {
    case 'Adhimitra':
      return { code: 6, dignityLabel: 'Great Friend', sanskritLabel: 'Adhimitra', signLord, friendshipWithLord: friendship };
    case 'Mitra':
      return { code: 5, dignityLabel: 'Friend', sanskritLabel: 'Mitra', signLord, friendshipWithLord: friendship };
    case 'Sama':
      return { code: 4, dignityLabel: 'Neutral', sanskritLabel: 'Sama', signLord, friendshipWithLord: friendship };
    case 'Shatru':
      return { code: 3, dignityLabel: 'Enemy', sanskritLabel: 'Shatru', signLord, friendshipWithLord: friendship };
    case 'Adhishatru':
      return { code: 2, dignityLabel: 'Great Enemy', sanskritLabel: 'Adhishatru', signLord, friendshipWithLord: friendship };
    default:
      return { code: 7, dignityLabel: 'Own Sign', sanskritLabel: 'Swakshetra', signLord, friendshipWithLord: 'Self' };
  }
}

/**
 * Identify the classical 7-planet Atmakaraka (AK) and its D9 Navamsha sign.
 */
export function findAtmakarakaInfo(
  chart: ChartCalculationResult,
  scheme: VargaScheme = 'bphs'
): {
  planetId: ClassicalPlanetId;
  degreeInSign: number;
  d1SignIndex: number;
  d1SignName: string;
  d9SignIndex: number;
  d9SignName: string;
} {
  let akPlanet = chart.planets[0];
  let bestDeg = -1;
  for (const p of chart.planets) {
    if (CLASSICAL_SEVEN_IDS.includes(p.id as ClassicalPlanetId)) {
      if (p.degreeInSign > bestDeg) {
        bestDeg = p.degreeInSign;
        akPlanet = p;
      }
    }
  }
  const akD9 = computeDivisionalPosition(akPlanet.longitude, 9, false, scheme);
  return {
    planetId: akPlanet.id as ClassicalPlanetId,
    degreeInSign: akPlanet.degreeInSign,
    d1SignIndex: akPlanet.signIndex,
    d1SignName: RASHI_NAMES[akPlanet.signIndex].en,
    d9SignIndex: akD9.vargaSign,
    d9SignName: RASHI_NAMES[akD9.vargaSign].en,
  };
}

function buildAnalyticsFromPositions(
  chart: ChartCalculationResult,
  options: {
    mode: 'varga' | 'karakamsha_d9' | 'karakamsha_d1';
    division: number;
    chkVarg: boolean;
    scheme?: VargaScheme;
    viewId: ChartViewId;
    code: string;
    name: string;
    sanskrit: string;
    domain: string;
    title: string;
    subtitle: string;
    ruleBadge: string;
    ascSignIndex: number;
    ascVargaDeg: number;
    ascVargaLon: number;
    bodyPositions: Record<
      PlanetId,
      { vargaSign: number; vargaDegInSign: number; vargaLon: number; partIndex: number }
    >;
  }
): VargaAnalysisResult {
  const akInfo = findAtmakarakaInfo(chart, options.scheme ?? 'bphs');
  const meta = getVargaMeta(options.division);

  const vargaSignMap = {} as Record<PlanetId, number>;
  for (const p of chart.planets) {
    vargaSignMap[p.id] = options.bodyPositions[p.id].vargaSign;
  }

  const bySign: Record<number, VargaPlanetPlacement[]> = {};
  const byHouse: Record<number, VargaPlanetPlacement[]> = {};
  for (let i = 0; i < 12; i++) {
    bySign[i] = [];
    byHouse[i + 1] = [];
  }

  const placements: VargaPlanetPlacement[] = [];
  const bodies: VargaBodyRow[] = [];

  for (const p of chart.planets) {
    const pos = options.bodyPositions[p.id];
    const houseNumber = ((pos.vargaSign - options.ascSignIndex + 12) % 12) + 1;
    const uchchadi = computeVargaUchchadi(
      p.id,
      pos.vargaSign,
      pos.vargaDegInSign,
      vargaSignMap
    );

    const placement: VargaPlanetPlacement = {
      id: p.id,
      abbr: p.abbr,
      sanskritName: p.sanskritName,
      natalLongitude: p.longitude,
      natalDegreeInSign: p.degreeInSign,
      signIndex: pos.vargaSign,
      signName: RASHI_NAMES[pos.vargaSign].en,
      houseNumber,
      vargaDegree: pos.vargaDegInSign,
      isRetrograde: p.isRetrograde,
    };
    placements.push(placement);
    bySign[pos.vargaSign].push(placement);
    byHouse[houseNumber].push(placement);

    bodies.push({
      id: p.id,
      abbr: p.abbr,
      sanskritName: p.sanskritName,
      isClassical: CLASSICAL_SEVEN_IDS.includes(p.id as ClassicalPlanetId),
      isRetrograde: p.isRetrograde,
      isAtmakaraka: p.id === akInfo.planetId,
      natalLongitude: p.longitude,
      natalSignIndex: p.signIndex,
      vargaSign: pos.vargaSign,
      vargaSignName: RASHI_NAMES[pos.vargaSign].en,
      vargaDegInSign: pos.vargaDegInSign,
      vargaLon: pos.vargaLon,
      houseNumber,
      partIndex: pos.partIndex,
      isVargottama: pos.vargaSign === p.signIndex,
      uchchadi,
    });
  }

  // 7x7 Varga Panchadha Maitri & 7x7 Varga Sphuta Drishti
  const maitriMatrix = {} as Record<
    ClassicalPlanetId,
    Record<ClassicalPlanetId, VargaMaitriCell>
  >;
  const drishtiMatrix = {} as Record<
    ClassicalPlanetId,
    Record<ClassicalPlanetId, VargaDrishtiCell>
  >;
  const drishtiTotals = {} as Record<
    ClassicalPlanetId,
    { cast: number; received: number }
  >;

  for (const pId of CLASSICAL_SEVEN_IDS) {
    maitriMatrix[pId] = {} as Record<ClassicalPlanetId, VargaMaitriCell>;
    drishtiMatrix[pId] = {} as Record<ClassicalPlanetId, VargaDrishtiCell>;
    drishtiTotals[pId] = { cast: 0, received: 0 };
  }

  for (const srcId of CLASSICAL_SEVEN_IDS) {
    const srcLon = options.bodyPositions[srcId].vargaLon;
    for (const dstId of CLASSICAL_SEVEN_IDS) {
      const mCell = computeVargaFriendship(srcId, dstId, vargaSignMap);
      maitriMatrix[srcId][dstId] = mCell;

      if (srcId === dstId) {
        drishtiMatrix[srcId][dstId] = {
          virupas: 0,
          rounded: 0,
          friendship: 'Self',
        };
      } else {
        const dstLon = options.bodyPositions[dstId].vargaLon;
        const virupas = computeSphutaDrishtiVirupas(srcId, srcLon, dstLon);
        drishtiMatrix[srcId][dstId] = {
          virupas,
          rounded: Math.round(virupas),
          friendship: mCell.level,
        };
        drishtiTotals[srcId].cast += virupas;
        drishtiTotals[dstId].received += virupas;
      }
    }
  }

  const vargaData: VargaChartData = {
    viewId: options.viewId,
    code: options.code,
    name: options.name,
    sanskrit: options.sanskrit,
    domain: options.domain,
    isBhavaChalita: false,
    ascendantSignIndex: options.ascSignIndex,
    ascendantSignName: RASHI_NAMES[options.ascSignIndex].en,
    ascendantVargaDegree: options.ascVargaDeg,
    ascendantNatalDegree: chart.ascendant.degreeInSign,
    planets: placements,
    bySign,
    byHouse,
  };

  return {
    mode: options.mode,
    division: options.division,
    chkVarg: options.chkVarg,
    meta,
    title: options.title,
    subtitle: options.subtitle,
    ruleBadge: options.ruleBadge,
    ascendantSignIndex: options.ascSignIndex,
    ascendantSignName: RASHI_NAMES[options.ascSignIndex].en,
    ascendantVargaDeg: options.ascVargaDeg,
    ascendantVargaLon: options.ascVargaLon,
    atmakaraka: akInfo,
    vargaData,
    bodies,
    maitriMatrix,
    drishtiMatrix,
    drishtiTotals,
  };
}

/**
 * Compute complete Varga chart & A45_ShodashDrishti analytics for any division D1..D60.
 */
export function computeVargaAnalysis(
  chart: ChartCalculationResult,
  division: number,
  chkVarg = false,
  scheme: VargaScheme = 'bphs',
  d60Start: D60StartMode = 'sign'
): VargaAnalysisResult {
  const D = Math.max(1, Math.min(60, Math.round(division)));
  const meta = getVargaMeta(D);
  const ascPos = computeDivisionalPosition(
    chart.ascendant.longitude,
    D,
    chkVarg,
    scheme,
    d60Start
  );

  const bodyPositions = {} as Record<
    PlanetId,
    { vargaSign: number; vargaDegInSign: number; vargaLon: number; partIndex: number }
  >;
  for (const p of chart.planets) {
    const pos = computeDivisionalPosition(p.longitude, D, chkVarg, scheme, d60Start);
    bodyPositions[p.id] = {
      vargaSign: pos.vargaSign,
      vargaDegInSign: pos.vargaDegInSign,
      vargaLon: pos.vargaLon,
      partIndex: pos.partIndex,
    };
  }

  let ruleBadge: string;
  if (meta.isShodashavarga) {
    const schemeLabel =
      scheme === 'sitaramjha' ? 'Sitaram Jha (B04)' : 'Parashari (BPHS)';
    ruleBadge =
      D === 60
        ? `${schemeLabel} · D60 from ${d60Start === 'aries' ? 'Aries (chkD60)' : 'Sign'}`
        : `${schemeLabel} Shodashavarga`;
  } else {
    ruleBadge = chkVarg
      ? 'Odd-Forward / Even-Reverse (chkVarg)'
      : 'Continuous Harmonic (lon × D)';
  }

  return buildAnalyticsFromPositions(chart, {
    mode: 'varga',
    division: D,
    chkVarg,
    scheme,
    viewId: (meta.shodashaId ?? `D${D}`) as ChartViewId,
    code: meta.code,
    name: meta.name,
    sanskrit: meta.sanskrit,
    domain: meta.domain,
    title: `${meta.code} · ${meta.name}`,
    subtitle: meta.domain,
    ruleBadge,
    ascSignIndex: ascPos.vargaSign,
    ascVargaDeg: ascPos.vargaDegInSign,
    ascVargaLon: ascPos.vargaLon,
    bodyPositions,
  });
}

/**
 * Compute D9 Karakamsha (Navamsha rotated to AK's D9 sign) or
 * D1 Karakamsha / Swamsha (Rashi rotated to AK's D9 sign).
 */
export function computeKarakamshaAnalysis(
  chart: ChartCalculationResult,
  karakamshaMode: 'D9' | 'D1',
  scheme: VargaScheme = 'bphs'
): VargaAnalysisResult {
  const akInfo = findAtmakarakaInfo(chart, scheme);
  const division = karakamshaMode === 'D9' ? 9 : 1;

  const bodyPositions = {} as Record<
    PlanetId,
    { vargaSign: number; vargaDegInSign: number; vargaLon: number; partIndex: number }
  >;
  for (const p of chart.planets) {
    const pos = computeDivisionalPosition(p.longitude, division, false, scheme);
    bodyPositions[p.id] = {
      vargaSign: pos.vargaSign,
      vargaDegInSign: pos.vargaDegInSign,
      vargaLon: pos.vargaLon,
      partIndex: pos.partIndex,
    };
  }

  const akPos = bodyPositions[akInfo.planetId];
  const isD9 = karakamshaMode === 'D9';
  const schemeTag = scheme === 'sitaramjha' ? ' · Sitaram Jha (B04)' : '';

  return buildAnalyticsFromPositions(chart, {
    mode: isD9 ? 'karakamsha_d9' : 'karakamsha_d1',
    division,
    chkVarg: false,
    scheme,
    viewId: isD9 ? 'KARAKAMSHA_D9' : 'KARAKAMSHA_D1',
    code: isD9 ? 'KL-D9' : 'KL-D1',
    name: isD9 ? 'D9 Karakamsha' : 'D1 Karakamsha',
    sanskrit: isD9 ? 'Karakamsha Navamsha' : 'Swamsha Rashi',
    domain: isD9
      ? `Navamsha rotated to Atmakaraka (${akInfo.planetId}) D9 sign: ${akInfo.d9SignName}`
      : `Rashi chart rotated to Atmakaraka (${akInfo.planetId}) D9 sign: ${akInfo.d9SignName}`,
    title: isD9 ? 'D9 Karakamsha Kundali' : 'D1 Karakamsha (Swamsha)',
    subtitle: `House 1 = ${akInfo.d9SignName} (AK ${akInfo.planetId} Navamsha)`,
    ruleBadge: `A45 Karakamsha${schemeTag} · AK = ${akInfo.planetId} (${akInfo.degreeInSign.toFixed(2)}°)`,
    ascSignIndex: akInfo.d9SignIndex,
    ascVargaDeg: akPos.vargaDegInSign,
    ascVargaLon: akInfo.d9SignIndex * 30 + akPos.vargaDegInSign,
    bodyPositions,
  });
}

