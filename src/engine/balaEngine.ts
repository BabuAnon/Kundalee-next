/**
 * Exact Vinay Jha Shadbala, Ashtagati & Bhavabala Engine (v0.7a)
 *
 * Implements Vinay Jha's Kundalee (`A04_Bal`, `A07_DrigBal`, `A08_CheshtaaBal`,
 * `A12_BhaavBal`, and `A38_Bala`) formulas for the 7 classical Grahas
 * (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn) and 12 Sripati Bhavas.
 *
 * 100% deterministic client-side TypeScript (Zero external/AI API calls).
 * Does NOT modify any planetary position math in `suryaSiddhanta.ts`.
 */

import {
  ClassicalPlanetId,
  FriendshipLevel,
  RASHI_LORDS,
  computeSphutaDrishtiVirupas,
  computeUchchadiMap,
  getPanchadhaMaitri,
} from './kundaleeAnalysis';
import {
  CLASSICAL_BHAGANAS,
  ChartCalculationResult,
  KALIYUGA_EPOCH_JD_UT,
  MAHAYUGA_CIVIL_DAYS,
  PLANET_META,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  normalize360,
  positiveMod,
  shortestAngleDiff,
} from './suryaSiddhanta';
import { VargaId, computeVargaSign } from './vargas';

const DEG_TO_RAD = Math.PI / 180;

export const CLASSICAL_PLANETS: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const SAPTAVARGA_IDS: ReadonlyArray<VargaId> = [
  'D1',
  'D2',
  'D3',
  'D7',
  'D9',
  'D12',
  'D30',
];

const SHODASHVARGA_IDS: ReadonlyArray<VargaId> = [
  'D1',
  'D2',
  'D3',
  'D4',
  'D7',
  'D9',
  'D10',
  'D12',
  'D16',
  'D20',
  'D24',
  'D27',
  'D30',
  'D40',
  'D45',
  'D60',
];

// ---------------------------------------------------------------------------
// Exact Vinay Jha / BPHS Reference Constants
// ---------------------------------------------------------------------------

/** Exact Debilitation (Neecha) Longitudes in degrees (0-360) */
export const DEBILITATION_LONGITUDES: Record<ClassicalPlanetId, number> = {
  Sun: 190,
  Moon: 213,
  Mars: 118,
  Mercury: 345,
  Jupiter: 275,
  Venus: 177,
  Saturn: 20,
};

/** Exact Vinay Jha Moolatrikona spans in D1 (degrees 0-360) */
export const MOOLATRIKONA_SPANS: Record<ClassicalPlanetId, [number, number]> = {
  Sun: [120, 140], // Leo 0°-20°
  Moon: [33, 60], // Taurus 3°-30°
  Mars: [0, 12], // Aries 0°-12°
  Mercury: [150, 168], // Virgo 0°-18°
  Jupiter: [240, 250], // Sagittarius 0°-10°
  Venus: [180, 195], // Libra 0°-15°
  Saturn: [300, 320], // Aquarius 0°-20°
};

/** Powerless Bhava Madhya house (1-12) for Planetary Dig Bala */
const PLANET_POWERLESS_HOUSE: Record<ClassicalPlanetId, number> = {
  Sun: 4,
  Mars: 4,
  Moon: 10,
  Venus: 10,
  Mercury: 7,
  Jupiter: 7,
  Saturn: 1,
};

/** Classical Naisargika Bala (Natural Strength) in Virupas */
export const NAISARGIKA_BALA: Record<ClassicalPlanetId, number> = {
  Sun: 60,
  Moon: 51.43,
  Venus: 42.86,
  Jupiter: 34.29,
  Mercury: 25.71,
  Mars: 17.14,
  Saturn: 8.57,
};

/** Vinay Jha exact Shadbala minimum Virupa thresholds (A38_Bala) */
export const SHADBALA_MIN_VIRUPAS: Record<ClassicalPlanetId, number> = {
  Sun: 397,
  Moon: 360,
  Mars: 300,
  Mercury: 430,
  Jupiter: 390,
  Venus: 330,
  Saturn: 300,
};

/** Exact retrograde Shighra Kendra windows (degrees 0-360) for Ashtagati (A38_Bala) */
const RETROGRADE_WINDOWS: Record<
  'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn',
  [number, number]
> = {
  Mars: [169.392457, 190.607543],
  Mercury: [145.003089, 214.996911],
  Jupiter: [123.99965, 236.00035],
  Venus: [167.0, 193.0],
  Saturn: [114.8, 245.2],
};

// Constants mirrored from suryaSiddhanta.ts (read-only) to reconstruct Shighrochcha & Manda-corrected longitudes
const KUNDALEE_SOLAR_YEAR_DAYS = 365.2587564814815;
const KUNDALEE_KALPA_YEARS_AT_KALI = 1955880000.0;
const KUNDALEE_KALPA_TOTAL_YEARS = 4320000000.0;
const KUNDALEE_BIJA_BASE_RATE = 7.8038006420282402e-10;
const KUNDALEE_EOT_RATIO_MERCURY = 4.1520972222222223;
const KUNDALEE_EOT_RATIO_VENUS = 1.6255500000000001;

const SUPERIOR_MANDOCCA_REVS: Record<'Mars' | 'Jupiter' | 'Saturn', number> = {
  Mars: 204,
  Jupiter: 900,
  Saturn: 39,
};

const SUPERIOR_MANDA_PARAMS: Record<
  'Mars' | 'Jupiter' | 'Saturn',
  [number, number, number]
> = {
  Mars: [75, 3, 5.7697818168418697],
  Jupiter: [33, 1, 2.5499262884089302],
  Saturn: [49, 1, 3.83131302495],
};

const SUPERIOR_SHIGHRA_PARAMS: Record<
  'Mars' | 'Jupiter' | 'Saturn',
  [number, number, number]
> = {
  Mars: [235, 3, 0],
  Jupiter: [70, -2, 0],
  Saturn: [39, -1, 0],
};

// Standard classical Surya Siddhanta epicycles (cEven, cOdd) for non-vinayjha presets
const CLASSICAL_MANDA_EPICYCLE: Record<
  'Mars' | 'Jupiter' | 'Saturn',
  [number, number]
> = {
  Mars: [75.0, 72.0],
  Jupiter: [33.0, 32.0],
  Saturn: [49.0, 48.0],
};

const CLASSICAL_SHIGHRA_EPICYCLE: Record<
  'Mars' | 'Jupiter' | 'Saturn',
  [number, number]
> = {
  Mars: [235.0, 232.0],
  Jupiter: [70.0, 72.0],
  Saturn: [39.0, 40.0],
};

/** Exact modFinalBala Uchchadi baseCode (1..9) -> geometric exponent e */
const FINAL_BALA_EXPONENT_BY_UCHCHADI: Record<number, number> = {
  1: -1, // Neecha (Debilitated)
  2: 0, // Adhishatru (Great Enemy)
  3: 1, // Shatru (Enemy)
  4: 2, // Sama (Neutral)
  5: 3, // Mitra (Friend)
  6: 4, // Adhimitra (Great Friend)
  7: 5, // Swakshetra (Own)
  8: 5.5, // Moolatrikona
  9: 6, // Uchcha (Exalted)
};

// Weekday order: Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6
const WEEKDAY_LORDS: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const VARA_NAME_TO_LORD: Record<string, ClassicalPlanetId> = {
  Sunday: 'Sun',
  Monday: 'Moon',
  Tuesday: 'Mars',
  Wednesday: 'Mercury',
  Thursday: 'Jupiter',
  Friday: 'Venus',
  Saturday: 'Saturn',
};

// Chaldean planetary hour sequence (Hora)
const CHALDEAN_ORDER: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
  'Saturn',
  'Jupiter',
  'Mars',
];

// ---------------------------------------------------------------------------
// Exported Interfaces
// ---------------------------------------------------------------------------

export type SubalTier =
  | 'Nirbala'
  | 'Alpabali'
  | 'Madhyamabali'
  | 'Bali'
  | 'Atibali';

export type AshtagatiName =
  | 'Vakra'
  | 'Anuvakra'
  | 'Kutila'
  | 'Mandatara'
  | 'Manda'
  | 'Madhya'
  | 'Shighra'
  | 'Shighratara';

export interface AshtagatiInfo {
  name: AshtagatiName;
  sanskritNote: string;
  gatibala: number; // 7.5 | 15 | 30 | 45 | 60
  shighraKendra: number | null; // 0-360 for Tara Grahas, null for Sun/Moon
}

export interface VargaDignityEntry {
  vargaId: VargaId;
  signIndex: number;
  signName: string;
  signLord: ClassicalPlanetId;
  dignity: 'Moolatrikona' | 'Own' | FriendshipLevel;
  virupas: number;
}

export interface SthanaBalaBreakdown {
  uchcha: number;
  saptavargaja: number;
  shodashvargaja: number;
  varga16Delta: number;
  ojayugma: number;
  kendradi: number;
  drekkana: number;
  total: number;
  vargaDetails: VargaDignityEntry[];
}

export interface KalaBalaBreakdown {
  natonnata: number;
  paksha: number;
  tribhaga: number;
  abda: number;
  masa: number;
  vara: number;
  hora: number;
  ayanaBase: number; // 0-60 exact A08_CheshtaaBal Ayana
  ayana: number; // 2 * ayanaBase for Sun, ayanaBase for others (reference value)
  ayanaInKala: number; // Included in Kala Bala for Moon only; 0 for Sun & Tara Grahas (moved to Cheshta)
  total: number;
}

export interface PlanetShadbalaRow {
  planetId: ClassicalPlanetId;
  abbr: string;
  sanskritName: string;
  longitude: number;
  signName: string;
  bhavaHouse: number;
  isRetrograde: boolean;
  sthana: SthanaBalaBreakdown;
  dig: number;
  kala: KalaBalaBreakdown;
  cheshtaRaw: number; // Raw motion Cheshta (0-60) for Tara Grahas, 2*ayana for Sun, paksha for Moon
  cheshta: number; // A08_CheshtaaBal: cheshtaRaw + ayanaBase for Tara Grahas, 2*ayanaBase for Sun, paksha for Moon
  naisargika: number;
  drik: number;
  totalVirupas: number;
  totalRupas: number;
  minRequiredVirupas: number;
  subalPercent: number;
  subalTier: SubalTier;
  adjustedTotalVirupas: number;
  adjustedTotalRupas: number;
  adjustedSubalPercent: number;
  adjustedSubalTier: SubalTier;
  ashtagati: AshtagatiInfo;
  ishtaPhala: number;
  kashtaPhala: number;
  rank: number; // 1 = strongest by standard totalVirupas
  adjustedRank: number; // 1 = strongest by adjustedTotalVirupas
}

export type BhavaSignCategory = 'Nara' | 'Chatushpada' | 'Jalachara' | 'Keeta';

export type BhavaBalaMode = 'vinayjha' | 'classical';

export interface BhavaBalaRow {
  house: number; // 1-12
  cuspLongitude: number;
  signIndex: number;
  signName: string;
  degreeInSign: number;
  lord: ClassicalPlanetId;
  signCategory: BhavaSignCategory;
  digBala: number;
  /** Full Shadbala of the Bhava Madhya sign lord (used in Classical mode; 0 in Vinay Jha A12_BhaavBal) */
  adhipatiBala: number;
  /** Aspect Virupas cast by Bhava Madhya sign lord onto the Bhava Madhya divided by 4 (used in Vinay Jha A12_BhaavBal) */
  lordDrishti: number;
  drishtiBala: number;
  occupancyModifier: number;
  occupyingPlanets: ClassicalPlanetId[];
  diurnalSandhyaBonus: number;
  diurnalReason: string | null;
  /** Vinay Jha (A12_BhaavBal) default totals (without full Adhipati Shadbala, using lordDrishti) */
  totalExact: number;
  totalVirupas: number; // Rounded integer Virupas per A12_BhaavBal
  totalRupas: number;
  rank: number; // 1 = strongest .. 12 = weakest (Vinay Jha A12_BhaavBal)
  /** Classical (+Adhipati Shadbala) totals */
  classicalTotalExact: number;
  classicalTotalVirupas: number;
  classicalTotalRupas: number;
  classicalRank: number; // 1 = strongest .. 12 = weakest (Classical)
}

export interface KalaLordsInfo {
  abdaLord: ClassicalPlanetId;
  masaLord: ClassicalPlanetId;
  varaLord: ClassicalPlanetId;
  horaLord: ClassicalPlanetId;
  horaIndex: number; // 1-24
  tribhagaLord: ClassicalPlanetId;
  isDaytime: boolean;
  isSandhya: boolean;
  isWaxingMoon: boolean;
  isMercuryBenefic: boolean;
}

export interface FinalBalaRow {
  planetId: PlanetId;
  abbr: string;
  sanskritName: string;
  isNode: boolean;
  uchchadiCode: number; // 1..9 or 11..19 if combust
  uchchadiBaseCode: number; // 1..9
  isCombust: boolean;
  dignityLabel: string;
  exponent: number; // -1, 0, 1, 2, 3, 4, 5, 5.5, 6
  uchchadiWeight: number; // 2^e
  subalPercent: number | null; // Classical 7 only; null for Rahu/Ketu
  rawFinalBala: number; // 2^e * (subalPercent/100) for classical 7; 2^e for nodes
  normalizedFinalBalaPct: number; // (rawFinalBala * 100) / (64 * sqrt(2))
  rank: number; // 1 = strongest .. 9 = weakest
}

export interface BalaAnalysisResult {
  planets: PlanetShadbalaRow[];
  planetById: Record<ClassicalPlanetId, PlanetShadbalaRow>;
  finalBala: FinalBalaRow[];
  finalBalaById: Record<PlanetId, FinalBalaRow>;
  bhavas: BhavaBalaRow[];
  kalaLords: KalaLordsInfo;
  strongestPlanet: PlanetShadbalaRow;
  weakestPlanet: PlanetShadbalaRow;
  strongestBhava: BhavaBalaRow;
  weakestBhava: BhavaBalaRow;
  strongestBhavaClassical: BhavaBalaRow;
  weakestBhavaClassical: BhavaBalaRow;
}

// ---------------------------------------------------------------------------
// Core Angular & Mathematical Helpers
// ---------------------------------------------------------------------------

function circularMidpoint(a: number, b: number): number {
  return normalize360(a + shortestAngleDiff(b, a) / 2);
}

function fold180(deg: number): number {
  const n = normalize360(deg);
  return n <= 180 ? n : 360 - n;
}

export function classifySubalTier(subalPercent: number): SubalTier {
  if (subalPercent < 37.5) return 'Nirbala';
  if (subalPercent < 75) return 'Alpabali';
  if (subalPercent < 112.5) return 'Madhyamabali';
  if (subalPercent <= 150) return 'Bali';
  return 'Atibali';
}

/**
 * Reconstruct exact Mercury or Venus Shighrochcha longitude (0-360°)
 * deterministically from `chart.ahargana`, `chart.bhujantaraMinutes`, and `chart.config`,
 * mirroring `suryaSiddhanta.ts` without modifying it.
 */
function computeInferiorShighrochcha(
  chart: ChartCalculationResult,
  planetId: 'Mercury' | 'Venus'
): number {
  const { config, ahargana, bhujantaraMinutes } = chart;
  const key = planetId === 'Mercury' ? 'mercury' : 'venus';
  const baseBhagana = CLASSICAL_BHAGANAS[key];
  const bijaRev = config.bhaganaBija[key];
  const arcminOffset = config.arcminOffsets[key];

  if (config.preset === 'vinayjha') {
    const mahayugaFraction = ahargana / MAHAYUGA_CIVIL_DAYS;
    const rawRevFrac = positiveMod(mahayugaFraction * (baseBhagana + bijaRev), 1.0);
    const rawDeg = normalize360(rawRevFrac * 360 + arcminOffset / 60);

    const kaliYears = ahargana / KUNDALEE_SOLAR_YEAR_DAYS;
    const kalpaYears = kaliYears + KUNDALEE_KALPA_YEARS_AT_KALI;
    const bijaBase = kalpaYears * KUNDALEE_BIJA_BASE_RATE;
    const bhujantaraDays = bhujantaraMinutes / 1440.0;

    if (planetId === 'Mercury') {
      return normalize360(
        rawDeg + 4 * bijaBase + bhujantaraDays * KUNDALEE_EOT_RATIO_MERCURY
      );
    }
    return normalize360(
      rawDeg - 3 * bijaBase + bhujantaraDays * KUNDALEE_EOT_RATIO_VENUS
    );
  }

  // Classical & Makaranda presets shift Ahargana by Bhujantara days directly
  const effAhargana = ahargana + bhujantaraMinutes / 1440.0;
  const mahayugaFraction = effAhargana / MAHAYUGA_CIVIL_DAYS;
  const revFrac = positiveMod(mahayugaFraction * (baseBhagana + bijaRev), 1.0);
  return normalize360(revFrac * 360 + arcminOffset / 60);
}

// Parashari Sphuta Drishti (`A07_DrigBal`) is imported directly from `kundaleeAnalysis.ts`
// (`computeSphutaDrishtiVirupas`) as the single canonical implementation.

// ---------------------------------------------------------------------------
// A. Sthana Bala Helpers (`A04_Bal`)
// ---------------------------------------------------------------------------

function scoreVargaPlacement(
  planetId: ClassicalPlanetId,
  longitude: number,
  vargaId: VargaId,
  d1SignMap: Record<PlanetId, number>
): VargaDignityEntry {
  const { signIndex } = computeVargaSign(longitude, vargaId);
  const signLord = RASHI_LORDS[signIndex];

  let dignity: VargaDignityEntry['dignity'];
  let virupas: number;

  const [mtStart, mtEnd] = MOOLATRIKONA_SPANS[planetId];
  if (vargaId === 'D1' && longitude >= mtStart && longitude < mtEnd) {
    dignity = 'Moolatrikona';
    virupas = 45;
  } else if (signLord === planetId) {
    dignity = 'Own';
    virupas = 30;
  } else {
    const rel = getPanchadhaMaitri(planetId, signLord, d1SignMap);
    dignity = rel;
    switch (rel) {
      case 'Adhimitra':
        virupas = 22.5;
        break;
      case 'Mitra':
        virupas = 15;
        break;
      case 'Sama':
        virupas = 7.5;
        break;
      case 'Shatru':
        virupas = 3.75;
        break;
      case 'Adhishatru':
        virupas = 1.875;
        break;
      default:
        virupas = 30;
        break;
    }
  }

  return {
    vargaId,
    signIndex,
    signName: RASHI_NAMES[signIndex].en,
    signLord,
    dignity,
    virupas,
  };
}

function computeSthanaBala(
  planet: PlanetPosition,
  d1SignMap: Record<PlanetId, number>
): SthanaBalaBreakdown {
  const pid = planet.id as ClassicalPlanetId;

  // 1. Uchcha Bala
  const debil = DEBILITATION_LONGITUDES[pid];
  const distFromDebil = Math.abs(shortestAngleDiff(planet.longitude, debil));
  const uchcha = distFromDebil / 3;

  // 2. Saptavargaja (7 Vargas) & Shodashvargaja (16 Vargas)
  const vargaDetails = SHODASHVARGA_IDS.map((vid) =>
    scoreVargaPlacement(pid, planet.longitude, vid, d1SignMap)
  );
  const vargaScoreById = new Map<VargaId, number>();
  for (const entry of vargaDetails) {
    vargaScoreById.set(entry.vargaId, entry.virupas);
  }

  const saptavargaja = SAPTAVARGA_IDS.reduce(
    (sum, vid) => sum + (vargaScoreById.get(vid) ?? 0),
    0
  );
  const shodashvargaja = vargaDetails.reduce((sum, e) => sum + e.virupas, 0);
  const varga16Delta = (shodashvargaja * 7) / 16 - saptavargaja;

  // 3. Ojayugma Bala (D1 + D9 sign parity)
  const d1Sign = planet.signIndex;
  const d9Sign = computeVargaSign(planet.longitude, 'D9').signIndex;
  const prefersEven = pid === 'Moon' || pid === 'Venus';
  const matchD1 = prefersEven ? d1Sign % 2 === 1 : d1Sign % 2 === 0;
  const matchD9 = prefersEven ? d9Sign % 2 === 1 : d9Sign % 2 === 0;
  const ojayugma = (matchD1 ? 15 : 0) + (matchD9 ? 15 : 0);

  // 4. Kendradi Bala (Sripati Bhava house)
  const h = planet.bhavaHouse;
  const kendradi =
    h === 1 || h === 4 || h === 7 || h === 10
      ? 60
      : h === 2 || h === 5 || h === 8 || h === 11
        ? 30
        : 15;

  // 5. Drekkana Bala
  const deg = planet.degreeInSign;
  let drekkana = 0;
  if (deg < 10 && (pid === 'Sun' || pid === 'Mars' || pid === 'Jupiter')) {
    drekkana = 15;
  } else if (deg >= 10 && deg < 20 && (pid === 'Mercury' || pid === 'Saturn')) {
    drekkana = 15;
  } else if (deg >= 20 && (pid === 'Moon' || pid === 'Venus')) {
    drekkana = 15;
  }

  const total = uchcha + saptavargaja + ojayugma + kendradi + drekkana;

  return {
    uchcha,
    saptavargaja,
    shodashvargaja,
    varga16Delta,
    ojayugma,
    kendradi,
    drekkana,
    total,
    vargaDetails,
  };
}

// ---------------------------------------------------------------------------
// C. Kala Bala & Ayana Helpers (`A04_Bal` & `A08_CheshtaaBal`)
// ---------------------------------------------------------------------------

function computeKalaLords(
  chart: ChartCalculationResult,
  planetMap: Record<ClassicalPlanetId, PlanetPosition>
): KalaLordsInfo {
  const { julianDayUT, solarEvents, panchanga } = chart;
  const { sunriseJDUT, sunsetJDUT } = solarEvents;

  const isDaytime = julianDayUT >= sunriseJDUT && julianDayUT < sunsetJDUT;

  // Check proximity (<= 1.2 hours) to sunrise or sunset for Sandhya
  const minSunriseHours = Math.min(
    Math.abs(julianDayUT - sunriseJDUT),
    Math.abs(julianDayUT - (sunriseJDUT - 1)),
    Math.abs(julianDayUT - (sunriseJDUT + 1))
  ) * 24;
  const minSunsetHours = Math.min(
    Math.abs(julianDayUT - sunsetJDUT),
    Math.abs(julianDayUT - (sunsetJDUT - 1)),
    Math.abs(julianDayUT - (sunsetJDUT + 1))
  ) * 24;
  const isSandhya = Math.min(minSunriseHours, minSunsetHours) <= 1.2;

  // Tribhaga third lord
  let tribhagaLord: ClassicalPlanetId;
  if (isDaytime) {
    const dayDur = Math.max(0.05, sunsetJDUT - sunriseJDUT);
    const frac = Math.min(0.999999, Math.max(0, (julianDayUT - sunriseJDUT) / dayDur));
    const third = Math.floor(frac * 3);
    tribhagaLord = third === 0 ? 'Mercury' : third === 1 ? 'Sun' : 'Saturn';
  } else {
    const dayDur = Math.max(0.05, sunsetJDUT - sunriseJDUT);
    const nightDur = Math.max(0.05, 1.0 - dayDur);
    let elapsedNight: number;
    if (julianDayUT >= sunsetJDUT) {
      elapsedNight = julianDayUT - sunsetJDUT;
    } else {
      // Before today's sunrise: measure from previous evening's sunset
      elapsedNight = nightDur - (sunriseJDUT - julianDayUT);
    }
    const frac = Math.min(0.999999, Math.max(0, elapsedNight / nightDur));
    const third = Math.floor(frac * 3);
    tribhagaLord = third === 0 ? 'Moon' : third === 1 ? 'Venus' : 'Mars';
  }

  // Vara lord (sunrise-to-sunrise Vedic weekday)
  const varaLord: ClassicalPlanetId = VARA_NAME_TO_LORD[panchanga.vara] ?? 'Sun';

  // Hora lord (24 equal hours starting from sunrise in Chaldean order)
  const elapsedHoursFromSunrise = (panchanga.ishtakalaTotalGhatis / 60) * 24;
  const horaZeroIdx = positiveMod(Math.floor(elapsedHoursFromSunrise), 24);
  const varaChaldeanIdx = CHALDEAN_ORDER.indexOf(varaLord);
  const horaLord = CHALDEAN_ORDER[(varaChaldeanIdx + horaZeroIdx) % 7];

  // Abda (360-day Savana year) & Masa (30-day Savana month) lords from Kaliyuga Epoch (Friday = 5)
  // Computed from exact local civil day number so UTC-negative timezones never slip across Ujjain midnight.
  const effectiveSavanaDay =
    Math.floor(julianDayUT + chart.input.utcOffset / 24 + 0.5) -
    Math.floor(KALIYUGA_EPOCH_JD_UT + 0.5) -
    (panchanga.isPreSunriseVara ? 1 : 0);
  const yearStartDay = Math.floor(effectiveSavanaDay / 360) * 360;
  const monthStartDay = Math.floor(effectiveSavanaDay / 30) * 30;
  const abdaLord = WEEKDAY_LORDS[positiveMod(5 + yearStartDay, 7)];
  const masaLord = WEEKDAY_LORDS[positiveMod(5 + monthStartDay, 7)];

  // Waxing vs waning Moon (Shukla Paksha: Moon-Sun in 0..180°)
  const moonSunDiff = normalize360(
    planetMap.Moon.longitude - planetMap.Sun.longitude
  );
  const isWaxingMoon = moonSunDiff < 180;

  // Unafflicted Mercury check for Drik Bala:
  // Mercury is benefic unless exclusively associated with malefics in D1 sign
  const mercSign = planetMap.Mercury.signIndex;
  const hasMaleficWithMerc =
    planetMap.Sun.signIndex === mercSign ||
    planetMap.Mars.signIndex === mercSign ||
    planetMap.Saturn.signIndex === mercSign ||
    (!isWaxingMoon && planetMap.Moon.signIndex === mercSign);
  const hasBeneficWithMerc =
    planetMap.Jupiter.signIndex === mercSign ||
    planetMap.Venus.signIndex === mercSign ||
    (isWaxingMoon && planetMap.Moon.signIndex === mercSign);
  const isMercuryBenefic = !hasMaleficWithMerc || hasBeneficWithMerc;

  return {
    abdaLord,
    masaLord,
    varaLord,
    horaLord,
    horaIndex: horaZeroIdx + 1,
    tribhagaLord,
    isDaytime,
    isSandhya,
    isWaxingMoon,
    isMercuryBenefic,
  };
}

/**
 * Exact `A08_CheshtaaBal` Ayana Bala (0..60 integer Virupas).
 */
function computeAyanaBalaBase(
  planetId: ClassicalPlanetId,
  trueLon: number,
  ayanamsha: number
): number {
  const sLon = normalize360(trueLon + ayanamsha);
  let sgn: number;
  if (planetId === 'Mercury') {
    sgn = 1;
  } else if (planetId === 'Moon' || planetId === 'Saturn') {
    sgn = sLon <= 180 ? -1 : 1;
  } else {
    // Sun, Mars, Jupiter, Venus
    sgn = sLon <= 180 ? 1 : -1;
  }
  return Math.round(
    (90 + sgn * 90 * Math.abs(Math.sin(sLon * DEG_TO_RAD))) / 3
  );
}

// ---------------------------------------------------------------------------
// D. Ashtagati (8-Speed) & Gatibala (`A38_Bala`)
// ---------------------------------------------------------------------------

/**
 * Mirror exact kundlee.dll / Surya Siddhanta Manda-corrected longitude (`l3`)
 * for superior Tara Grahas (Mars, Jupiter, Saturn) without modifying `suryaSiddhanta.ts`.
 */
function computeSuperiorMandaTrueLon(
  chart: ChartCalculationResult,
  planetId: 'Mars' | 'Jupiter' | 'Saturn',
  meanLon: number,
  meanSun: number
): number {
  const revsPerKalpa = SUPERIOR_MANDOCCA_REVS[planetId];

  if (chart.config.preset === 'vinayjha') {
    const kaliYears = chart.ahargana / KUNDALEE_SOLAR_YEAR_DAYS;
    const epochRevs = (KUNDALEE_KALPA_YEARS_AT_KALI / 4320000) * (revsPerKalpa / 1000);
    const epochFrac = positiveMod(epochRevs, 1.0);
    const kaliRevs = (kaliYears / KUNDALEE_KALPA_TOTAL_YEARS) * revsPerKalpa;
    const mandocca = normalize360(positiveMod(epochFrac + kaliRevs, 1.0) * 360);

    const epicycleEq = (
      target: number,
      current: number,
      [cEven, cDiff, shiftDeg]: [number, number, number]
    ): number => {
      let delta = normalize360(target - current);
      let sign = 1;
      if (delta > 180) {
        delta = 360 - delta;
        sign = -1;
      }
      const k = Math.max(1e-14, delta);
      const kRad = k * DEG_TO_RAD;
      const kShiftRad = (k + shiftDeg * Math.sin(kRad)) * DEG_TO_RAD;
      const r = (cEven - cDiff * Math.sin(kRad)) / 360.0;
      return (
        ((Math.atan((r * Math.sin(kShiftRad)) / (1 + r * Math.cos(kShiftRad))) * 180) /
          Math.PI) *
        sign
      );
    };

    const mP = SUPERIOR_MANDA_PARAMS[planetId];
    const sP = SUPERIOR_SHIGHRA_PARAMS[planetId];
    const s1 = epicycleEq(meanSun, meanLon, sP);
    const l1 = normalize360(meanLon + 0.5 * s1);
    const m1 = epicycleEq(mandocca, l1, mP);
    const l2 = normalize360(l1 + 0.5 * m1);
    const m2 = epicycleEq(mandocca, l2, mP);
    return normalize360(meanLon + m2);
  }

  // Classical & Makaranda presets: standard Surya Siddhanta epicycles & Mandocca
  const effAhargana = chart.ahargana + chart.bhujantaraMinutes / 1440.0;
  const kalpaFraction = (452.75 + effAhargana / MAHAYUGA_CIVIL_DAYS) / 1000.0;
  const mandocca = normalize360(positiveMod(kalpaFraction * revsPerKalpa, 1.0) * 360);

  const classicalMandaEq = (
    apogee: number,
    lon: number,
    [cEven, cOdd]: [number, number]
  ): number => {
    const sinK = Math.sin(normalize360(apogee - lon) * DEG_TO_RAD);
    const epi = cEven - (cEven - cOdd) * Math.abs(sinK);
    const ratio = Math.max(-1, Math.min(1, (epi / 360.0) * sinK));
    return (Math.asin(ratio) * 180) / Math.PI;
  };

  const classicalShighraEq = (
    shighrochcha: number,
    lon: number,
    [cEven, cOdd]: [number, number]
  ): number => {
    const sRad = normalize360(shighrochcha - lon) * DEG_TO_RAD;
    const sinS = Math.sin(sRad);
    const cosS = Math.cos(sRad);
    const epi = cEven - (cEven - cOdd) * Math.abs(sinS);
    const r = epi / 360.0;
    return (Math.atan2(r * sinS, 1 + r * cosS) * 180) / Math.PI;
  };

  const mEpi = CLASSICAL_MANDA_EPICYCLE[planetId];
  const sEpi = CLASSICAL_SHIGHRA_EPICYCLE[planetId];
  const s1 = classicalShighraEq(meanSun, meanLon, sEpi);
  const l1 = normalize360(meanLon + 0.5 * s1);
  const m1 = classicalMandaEq(mandocca, l1, mEpi);
  const l2 = normalize360(l1 + 0.5 * m1);
  const m2 = classicalMandaEq(mandocca, l2, mEpi);
  return normalize360(meanLon + m2);
}

function classifyAshtagati(
  planet: PlanetPosition,
  shighraKendra: number | null
): AshtagatiInfo {
  const pid = planet.id as ClassicalPlanetId;
  if (pid === 'Sun' || pid === 'Moon' || shighraKendra === null) {
    return {
      name: 'Madhya',
      sanskritNote: 'Mean / Steady Luminary Motion',
      gatibala: 30,
      shighraKendra: null,
    };
  }

  const [retStart, retEnd] = RETROGRADE_WINDOWS[pid];
  const sk = normalize360(shighraKendra);
  const d = sk <= 180 ? sk : 360 - sk;

  // Inside retrograde window (`retStart <= d <= 180`):
  // Central opposition half -> Vakra (60); outer retrograde half -> Anuvakra (30)
  if (sk >= retStart && sk <= retEnd) {
    const vakraThreshold = (retStart + 180) / 2;
    if (d >= vakraThreshold) {
      return {
        name: 'Vakra',
        sanskritNote: 'Peak Retrograde Motion (Near Opposition)',
        gatibala: 60,
        shighraKendra: sk,
      };
    }
    return {
      name: 'Anuvakra',
      sanskritNote: 'Retrograde Motion (Outer Vakri Arc)',
      gatibala: 30,
      shighraKendra: sk,
    };
  }

  // Direct motion arc [0, retStart) partitioned into 6 classical speeds
  const ratio = d / Math.max(1, retStart);

  if (ratio < 1 / 6) {
    return {
      name: 'Shighratara',
      sanskritNote: 'Very Fast Direct Motion',
      gatibala: 45,
      shighraKendra: sk,
    };
  }
  if (ratio < 2 / 6) {
    return {
      name: 'Shighra',
      sanskritNote: 'Fast Direct Motion',
      gatibala: 30,
      shighraKendra: sk,
    };
  }
  if (ratio < 3 / 6) {
    return {
      name: 'Madhya',
      sanskritNote: 'Mean Direct Motion',
      gatibala: 30,
      shighraKendra: sk,
    };
  }
  if (ratio < 4 / 6) {
    return {
      name: 'Manda',
      sanskritNote: 'Slow Direct Motion',
      gatibala: 15,
      shighraKendra: sk,
    };
  }
  if (ratio < 5 / 6) {
    return {
      name: 'Mandatara',
      sanskritNote: 'Very Slow Direct Motion',
      gatibala: 7.5,
      shighraKendra: sk,
    };
  }
  return {
    name: 'Kutila',
    sanskritNote: 'Stationary / Transverse Near Retrograde Turn',
    gatibala: 15,
    shighraKendra: sk,
  };
}

// ---------------------------------------------------------------------------
// G. Bhavabala Helpers (`A12_BhaavBal`)
// ---------------------------------------------------------------------------

function getBhavaSignCategory(
  signIndex: number,
  degreeInSign: number
): { category: BhavaSignCategory; powerlessHouse: number } {
  // Nara (powerless at H7): Gem(2), Vir(5), Lib(6), Sag 0..15(8), Aqu(10)
  if (
    signIndex === 2 ||
    signIndex === 5 ||
    signIndex === 6 ||
    signIndex === 10 ||
    (signIndex === 8 && degreeInSign < 15)
  ) {
    return { category: 'Nara', powerlessHouse: 7 };
  }

  // Chatushpada (powerless at H4): Ari(0), Tau(1), Leo(4), Sag 15..30(8), Cap 0..15(9)
  if (
    signIndex === 0 ||
    signIndex === 1 ||
    signIndex === 4 ||
    (signIndex === 8 && degreeInSign >= 15) ||
    (signIndex === 9 && degreeInSign < 15)
  ) {
    return { category: 'Chatushpada', powerlessHouse: 4 };
  }

  // Jalachara (powerless at H10): Can(3), Cap 15..30(9), Pis(11)
  if (
    signIndex === 3 ||
    signIndex === 11 ||
    (signIndex === 9 && degreeInSign >= 15)
  ) {
    return { category: 'Jalachara', powerlessHouse: 10 };
  }

  // Keeta (powerless at H1): Sco(7)
  return { category: 'Keeta', powerlessHouse: 1 };
}

const DIURNAL_SIGNS = new Set([0, 1, 3, 8, 9]); // Ari, Tau, Can, Sag, Cap
const NOCTURNAL_SIGNS = new Set([2, 4, 5, 6, 10]); // Gem, Leo, Vir, Lib, Aqu
const SANDHYA_SIGNS = new Set([7, 11]); // Sco, Pis

// ---------------------------------------------------------------------------
// Master Engine Entry Point
// ---------------------------------------------------------------------------

export function computeBalaAnalysis(
  chart: ChartCalculationResult
): BalaAnalysisResult {
  // Map all 9 planets for Panchadha Maitri, plus 7 classical planets
  const d1SignMap = {} as Record<PlanetId, number>;
  const planetMap = {} as Record<ClassicalPlanetId, PlanetPosition>;
  for (const p of chart.planets) {
    d1SignMap[p.id] = p.signIndex;
    if ((CLASSICAL_PLANETS as ReadonlyArray<string>).includes(p.id)) {
      planetMap[p.id as ClassicalPlanetId] = p;
    }
  }

  const kalaLords = computeKalaLords(chart, planetMap);

  // Precompute Natonnata day/night strengths from Local Mean Time
  const lmt = positiveMod(chart.localMeanTimeHours, 24);
  const distFromMidnight = lmt <= 12 ? lmt : 24 - lmt; // 0 at midnight, 12 at noon
  const dayNatonnata = (distFromMidnight / 12) * 60;
  const nightNatonnata = 60 - dayNatonnata;

  // Precompute Paksha elongation (0..180 -> 0..60)
  const moonSunElongation = fold180(
    planetMap.Moon.longitude - planetMap.Sun.longitude
  );
  const pakshaBase = moonSunElongation / 3;

  // Precompute Mean Sun & Mercury/Venus Shighrochcha for Cheshta & Ashtagati
  const meanSun = planetMap.Sun.meanLongitude;
  const mercuryShighrochcha = computeInferiorShighrochcha(chart, 'Mercury');
  const venusShighrochcha = computeInferiorShighrochcha(chart, 'Venus');

  // Planetary beneficence for Drik Bala
  const isPlanetBeneficForDrik = (pid: ClassicalPlanetId): boolean => {
    if (pid === 'Jupiter' || pid === 'Venus') return true;
    if (pid === 'Moon') return kalaLords.isWaxingMoon;
    if (pid === 'Mercury') return kalaLords.isMercuryBenefic;
    return false;
  };

  // Compute all 7 classical planets
  const rows: PlanetShadbalaRow[] = CLASSICAL_PLANETS.map((pid) => {
    const planet = planetMap[pid];

    // A. Sthana Bala
    const sthana = computeSthanaBala(planet, d1SignMap);

    // B. Dig Bala
    const powerlessHouse = PLANET_POWERLESS_HOUSE[pid];
    const powerlessCusp = chart.bhavaCusps[powerlessHouse - 1].cusp;
    const dig = Math.abs(shortestAngleDiff(planet.longitude, powerlessCusp)) / 3;

    // C. Kala Bala
    const natonnata =
      pid === 'Mercury'
        ? 60
        : pid === 'Sun' || pid === 'Jupiter' || pid === 'Venus'
          ? dayNatonnata
          : nightNatonnata;

    const paksha =
      pid === 'Moon'
        ? 2 * pakshaBase
        : pid === 'Jupiter' || pid === 'Venus' || pid === 'Mercury'
          ? pakshaBase
          : 60 - pakshaBase;

    const tribhaga =
      (pid === 'Jupiter' ? 60 : 0) +
      (pid === kalaLords.tribhagaLord && pid !== 'Jupiter' ? 60 : 0);

    const abda = pid === kalaLords.abdaLord ? 15 : 0;
    const masa = pid === kalaLords.masaLord ? 30 : 0;
    const vara = pid === kalaLords.varaLord ? 45 : 0;
    const hora = pid === kalaLords.horaLord ? 60 : 0;

    const ayanaBase = computeAyanaBalaBase(
      pid,
      planet.longitude,
      chart.ayanamsha
    );
    const ayana = pid === 'Sun' ? 2 * ayanaBase : ayanaBase;

    // A08_CheshtaaBal & A38_Bala parity:
    // Ayana Bala stays in Kala Bala ONLY for Moon; for Sun and the 5 Tara Grahas
    // it is carried inside Cheshta Bala instead of Kala Bala.
    const ayanaInKala = pid === 'Moon' ? ayanaBase : 0;

    const kalaTotal =
      natonnata + paksha + tribhaga + abda + masa + vara + hora + ayanaInKala;

    const kala: KalaBalaBreakdown = {
      natonnata,
      paksha,
      tribhaga,
      abda,
      masa,
      vara,
      hora,
      ayanaBase,
      ayana,
      ayanaInKala,
      total: kalaTotal,
    };

    // D. Cheshta Bala & Ashtagati (`A08_CheshtaaBal`)
    let cheshtaRaw: number;
    let cheshta: number;
    let shighraKendra: number | null = null;

    if (pid === 'Sun') {
      cheshtaRaw = ayana; // 2 * ayanaBase
      cheshta = ayana;
    } else if (pid === 'Moon') {
      // Undoubled pakshaBase (e / 3) for Moon Cheshta Bala; Moon's Kala Paksha remains doubled
      cheshtaRaw = pakshaBase;
      cheshta = pakshaBase;
    } else if (pid === 'Mercury' || pid === 'Venus') {
      const shighrochcha =
        pid === 'Mercury' ? mercuryShighrochcha : venusShighrochcha;
      shighraKendra = normalize360(shighrochcha - meanSun);
      // Madhya = midpoint of mean longitude (meanSun) and true longitude
      const mid = circularMidpoint(meanSun, planet.longitude);
      const cheshtaKendra = fold180(shighrochcha - mid);
      cheshtaRaw = cheshtaKendra / 3;
      cheshta = cheshtaRaw + ayanaBase;
    } else {
      // Mars, Jupiter, Saturn: SK = normalize360(meanSun - mandaTrueLon)
      const mandaTrueLon = computeSuperiorMandaTrueLon(
        chart,
        pid,
        planet.meanLongitude,
        meanSun
      );
      shighraKendra = normalize360(meanSun - mandaTrueLon);
      const mid = circularMidpoint(planet.meanLongitude, planet.longitude);
      const cheshtaKendra = fold180(meanSun - mid);
      cheshtaRaw = cheshtaKendra / 3;
      cheshta = cheshtaRaw + ayanaBase;
    }

    const ashtagati = classifyAshtagati(planet, shighraKendra);

    // E. Naisargika Bala & Drik Bala
    const naisargika = NAISARGIKA_BALA[pid];

    let beneficAspectSum = 0;
    let maleficAspectSum = 0;
    for (const aspectorId of CLASSICAL_PLANETS) {
      if (aspectorId === pid) continue;
      const aspector = planetMap[aspectorId];
      const virupas = computeSphutaDrishtiVirupas(
        aspectorId,
        aspector.longitude,
        planet.longitude
      );
      if (isPlanetBeneficForDrik(aspectorId)) {
        beneficAspectSum += virupas;
      } else {
        maleficAspectSum += virupas;
      }
    }
    const drik = (beneficAspectSum - maleficAspectSum) / 4;

    // F. Totals, Subal %, Shodashvargiya-Adjusted & Ishta/Kashta Phala
    const totalVirupas =
      sthana.total + dig + kala.total + cheshta + naisargika + drik;
    const totalRupas = totalVirupas / 60;

    const minRequiredVirupas = SHADBALA_MIN_VIRUPAS[pid];
    const subalPercent = (totalVirupas / minRequiredVirupas) * 100;
    const subalTier = classifySubalTier(subalPercent);

    const adjustedTotalVirupas = totalVirupas + sthana.varga16Delta;
    const adjustedTotalRupas = adjustedTotalVirupas / 60;
    const adjustedSubalPercent =
      (adjustedTotalVirupas / minRequiredVirupas) * 100;
    const adjustedSubalTier = classifySubalTier(adjustedSubalPercent);

    // Ishta & Kashta Phala: use 0..60 bounded rays (ayanaBase for Sun, pakshaBase for Moon, cheshtaRaw for Tara Grahas)
    const uRay = Math.max(0, Math.min(60, sthana.uchcha));
    const cRay = Math.max(
      0,
      Math.min(
        60,
        pid === 'Sun' ? ayanaBase : pid === 'Moon' ? pakshaBase : cheshtaRaw
      )
    );
    const ishtaPhala = Math.sqrt(uRay * cRay);
    const kashtaPhala = Math.sqrt((60 - uRay) * (60 - cRay));

    return {
      planetId: pid,
      abbr: PLANET_META[pid].abbr,
      sanskritName: PLANET_META[pid].sanskrit,
      longitude: planet.longitude,
      signName: planet.signName,
      bhavaHouse: planet.bhavaHouse,
      isRetrograde: planet.isRetrograde,
      sthana,
      dig,
      kala,
      cheshtaRaw,
      cheshta,
      naisargika,
      drik,
      totalVirupas,
      totalRupas,
      minRequiredVirupas,
      subalPercent,
      subalTier,
      adjustedTotalVirupas,
      adjustedTotalRupas,
      adjustedSubalPercent,
      adjustedSubalTier,
      ashtagati,
      ishtaPhala,
      kashtaPhala,
      rank: 1,
      adjustedRank: 1,
    };
  });

  // Assign standard & adjusted planet ranks (1 = strongest)
  const stdOrder = [...rows].sort((a, b) => b.totalVirupas - a.totalVirupas);
  stdOrder.forEach((row, idx) => {
    row.rank = idx + 1;
  });

  const adjOrder = [...rows].sort(
    (a, b) => b.adjustedTotalVirupas - a.adjustedTotalVirupas
  );
  adjOrder.forEach((row, idx) => {
    row.adjustedRank = idx + 1;
  });

  const planetById = {} as Record<ClassicalPlanetId, PlanetShadbalaRow>;
  for (const row of rows) {
    planetById[row.planetId] = row;
  }

  // G. Exact Bhavabala (`A12_BhaavBal` default + Classical +Adhipati mode) for all 12 Sripati Bhavas
  const bhavas: BhavaBalaRow[] = chart.bhavaCusps.map((cusp) => {
    // 1. Bhava Digbala
    const { category, powerlessHouse } = getBhavaSignCategory(
      cusp.signIndex,
      cusp.degreeInSign
    );
    const powerlessCusp = chart.bhavaCusps[powerlessHouse - 1].cusp;
    const digBala =
      Math.abs(shortestAngleDiff(cusp.cusp, powerlessCusp)) / 3;

    // 2. Bhavadhipati Bala (full Shadbala for Classical mode) & Lord Drishti (for Vinay Jha A12_BhaavBal)
    const lord = RASHI_LORDS[cusp.signIndex];
    const adhipatiBala = planetById[lord].totalVirupas;
    const lordDrishti =
      computeSphutaDrishtiVirupas(lord, planetMap[lord].longitude, cusp.cusp) / 4;

    // 3. Bhava Drishti Bala (BPHS Ch. 27 v. 28 / A09_DrigBhaav:
    //    Jupiter & Mercury full aspect +1.0, Venus +0.25, Moon +/-0.25 by Paksha, Sun/Mars/Saturn -0.25)
    let drishtiBala = 0;
    for (const pid of CLASSICAL_PLANETS) {
      const p = planetMap[pid];
      const v = computeSphutaDrishtiVirupas(pid, p.longitude, cusp.cusp);
      if (pid === 'Jupiter' || pid === 'Mercury') {
        drishtiBala += v;
      } else if (pid === 'Venus') {
        drishtiBala += v * 0.25;
      } else if (pid === 'Moon') {
        drishtiBala += kalaLords.isWaxingMoon ? v * 0.25 : -v * 0.25;
      } else {
        // Sun, Mars, Saturn
        drishtiBala -= v * 0.25;
      }
    }

    // 4. Vinay Jha Occupancy Modifier (+60 per benefic, -60 per malefic, +/-60 for Moon by Paksha)
    const occupyingPlanets: ClassicalPlanetId[] = [];
    let occupancyModifier = 0;
    for (const pid of CLASSICAL_PLANETS) {
      if (planetMap[pid].bhavaHouse === cusp.house) {
        occupyingPlanets.push(pid);
        if (pid === 'Jupiter' || pid === 'Venus' || pid === 'Mercury') {
          occupancyModifier += 60;
        } else if (pid === 'Moon') {
          occupancyModifier += kalaLords.isWaxingMoon ? 60 : -60;
        } else {
          occupancyModifier -= 60;
        }
      }
    }

    // 5. Vinay Jha Diurnal / Nocturnal / Sandhya Sign Bonus (+15 Virupas)
    let diurnalSandhyaBonus = 0;
    let diurnalReason: string | null = null;
    if (SANDHYA_SIGNS.has(cusp.signIndex) && kalaLords.isSandhya) {
      diurnalSandhyaBonus = 15;
      diurnalReason = 'Sandhya sign near Sunrise/Sunset';
    } else if (DIURNAL_SIGNS.has(cusp.signIndex) && kalaLords.isDaytime) {
      diurnalSandhyaBonus = 15;
      diurnalReason = 'Diurnal sign (Daytime birth)';
    } else if (NOCTURNAL_SIGNS.has(cusp.signIndex) && !kalaLords.isDaytime) {
      diurnalSandhyaBonus = 15;
      diurnalReason = 'Nocturnal sign (Nighttime birth)';
    }

    // Vinay Jha (A12_BhaavBal): adhipatiBala = 0, includes lordDrishti instead
    const totalExact =
      digBala +
      lordDrishti +
      drishtiBala +
      occupancyModifier +
      diurnalSandhyaBonus;
    const totalVirupas = Math.round(totalExact);

    // Classical (+Adhipati Shadbala): includes full adhipatiBala
    const classicalTotalExact =
      digBala +
      adhipatiBala +
      drishtiBala +
      occupancyModifier +
      diurnalSandhyaBonus;
    const classicalTotalVirupas = Math.round(classicalTotalExact);

    return {
      house: cusp.house,
      cuspLongitude: cusp.cusp,
      signIndex: cusp.signIndex,
      signName: cusp.signName,
      degreeInSign: cusp.degreeInSign,
      lord,
      signCategory: category,
      digBala,
      adhipatiBala,
      lordDrishti,
      drishtiBala,
      occupancyModifier,
      occupyingPlanets,
      diurnalSandhyaBonus,
      diurnalReason,
      totalExact,
      totalVirupas,
      totalRupas: totalVirupas / 60,
      rank: 1,
      classicalTotalExact,
      classicalTotalVirupas,
      classicalTotalRupas: classicalTotalVirupas / 60,
      classicalRank: 1,
    };
  });

  // Rank 12 Bhavas (1 = strongest .. 12 = weakest) for Vinay Jha A12_BhaavBal mode
  const bhavaOrderVinayJha = [...bhavas].sort((a, b) => {
    if (b.totalVirupas !== a.totalVirupas) return b.totalVirupas - a.totalVirupas;
    return b.totalExact - a.totalExact;
  });
  bhavaOrderVinayJha.forEach((b, idx) => {
    b.rank = idx + 1;
  });

  // Rank 12 Bhavas (1 = strongest .. 12 = weakest) for Classical +Adhipati mode
  const bhavaOrderClassical = [...bhavas].sort((a, b) => {
    if (b.classicalTotalVirupas !== a.classicalTotalVirupas) {
      return b.classicalTotalVirupas - a.classicalTotalVirupas;
    }
    return b.classicalTotalExact - a.classicalTotalExact;
  });
  bhavaOrderClassical.forEach((b, idx) => {
    b.classicalRank = idx + 1;
  });

  // H. Vinay Jha Final Bala (`modFinalBala` — Geometric Uchchadi × Shadbala for all 9 Grahas)
  const uchchadiMap = computeUchchadiMap(chart.planets);
  const normDenom = 64 * Math.SQRT2; // 100% normalized ceiling (~90.51)

  const finalBala: FinalBalaRow[] = chart.planets.map((p) => {
    const u = uchchadiMap[p.id];
    const exponent = FINAL_BALA_EXPONENT_BY_UCHCHADI[u.baseCode] ?? 2;
    const uchchadiWeight = Math.pow(2, exponent);
    const isNode = p.id === 'Rahu' || p.id === 'Ketu';
    const subalPercent = isNode
      ? null
      : planetById[p.id as ClassicalPlanetId].subalPercent;
    const rawFinalBala = isNode
      ? uchchadiWeight
      : uchchadiWeight * ((subalPercent ?? 100) / 100);
    const normalizedFinalBalaPct = (rawFinalBala * 100) / normDenom;

    return {
      planetId: p.id,
      abbr: PLANET_META[p.id].abbr,
      sanskritName: PLANET_META[p.id].sanskrit,
      isNode,
      uchchadiCode: u.code,
      uchchadiBaseCode: u.baseCode,
      isCombust: u.isCombust,
      dignityLabel: u.dignityLabel,
      exponent,
      uchchadiWeight,
      subalPercent,
      rawFinalBala,
      normalizedFinalBalaPct,
      rank: 1,
    };
  });

  const finalBalaOrder = [...finalBala].sort(
    (a, b) => b.rawFinalBala - a.rawFinalBala
  );
  finalBalaOrder.forEach((row, idx) => {
    row.rank = idx + 1;
  });

  const finalBalaById = {} as Record<PlanetId, FinalBalaRow>;
  for (const row of finalBala) {
    finalBalaById[row.planetId] = row;
  }

  return {
    planets: rows,
    planetById,
    finalBala,
    finalBalaById,
    bhavas,
    kalaLords,
    strongestPlanet: stdOrder[0],
    weakestPlanet: stdOrder[stdOrder.length - 1],
    strongestBhava: bhavaOrderVinayJha[0],
    weakestBhava: bhavaOrderVinayJha[bhavaOrderVinayJha.length - 1],
    strongestBhavaClassical: bhavaOrderClassical[0],
    weakestBhavaClassical: bhavaOrderClassical[bhavaOrderClassical.length - 1],
  };
}
